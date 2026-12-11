#!/usr/bin/env python3
"""Cut out background + remove Gemini watermark from product shots, keep the hanger."""
import glob, os, sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session

SRC = os.path.join(os.path.dirname(__file__), "Products")
OUT = os.path.join(os.path.dirname(__file__), "assets", "products")

session = new_session(os.environ.get("REMBG_MODEL", "u2net"))


def hook_mask(orig: Image.Image) -> np.ndarray:
    """Silhouette of the hanger hook in the top strip (rembg drops thin metal)."""
    a = np.array(orig.convert("RGB")).astype(int)
    h, w, _ = a.shape
    top = int(h * 0.13)
    reg = a[:top]
    med = np.median(reg.reshape(-1, 3), axis=0)
    d = np.sqrt(((reg - med) ** 2).sum(2))
    m = d > 45
    m[:, : int(w * 0.34)] = False          # ignore wall vignetting at the sides
    m[:, int(w * 0.66):] = False
    m = np.array(Image.fromarray((m * 255).astype("uint8"))
                 .filter(ImageFilter.MaxFilter(5))
                 .filter(ImageFilter.MinFilter(5))) > 0

    H, W = m.shape
    seen = np.zeros_like(m, bool)
    best = None
    for y in range(H):
        for x in range(W):
            if m[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; comp = []
                while q:
                    cy, cx = q.popleft(); comp.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True; q.append((ny, nx))
                if best is None or len(comp) > len(best):
                    best = comp
    mask = np.zeros((h, w), bool)
    for y, x in best:
        mask[y, x] = True
    return mask


def restore_hook(orig: Image.Image, cut: Image.Image) -> Image.Image:
    mask = hook_mask(orig)
    alpha = Image.fromarray((mask * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7))
    hook = Image.composite(orig, Image.new("RGBA", orig.size, (0, 0, 0, 0)), alpha)
    out = cut.copy()
    out.alpha_composite(hook)
    return out


def _components(mask: np.ndarray):
    """8-connected components as (size, y0, x0, y1, x1)."""
    H, W = mask.shape
    seen = np.zeros_like(mask, bool)
    out = []
    for y in range(H):
        for x in range(W):
            if mask[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True
                n = 0; y0 = y1 = y; x0 = x1 = x
                while q:
                    cy, cx = q.popleft(); n += 1
                    y0, y1 = min(y0, cy), max(y1, cy)
                    x0, x1 = min(x0, cx), max(x1, cx)
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True; q.append((ny, nx))
                out.append((n, y0, x0, y1, x1))
    return out


def sparkle_masks(im: Image.Image):
    """Locate the Gemini sparkle and return (alpha_mask, rgb_mask).

    The sparkle is a four-pointed star stamped into the bottom-right corner. It
    shows up two ways: as a translucent white sticker floating on empty space
    (alpha ~80), and — where it overlaps the garment — as a patch lightened
    towards white. Testing for *shape in a corner* rather than for a bright
    colour is what keeps the garment safe: a hem or a cuff is never both small
    and detached, so it can never be mistaken for the star.
    """
    a = np.array(im.convert("RGBA"))
    h, w, _ = a.shape
    y0, x0 = int(h * 0.84), int(w * 0.68)
    alpha = a[y0:, x0:, 3]
    rgb = a[y0:, x0:, :3].astype(int)

    band = (alpha > 30) & (alpha < 215)          # the sticker, floating on nothing
    opaque = alpha > 215
    if opaque.any():                              # …and the half lying on the cloth
        cloth = np.median(rgb[opaque].reshape(-1, 3), axis=0)
        lit = opaque & (np.abs(rgb - cloth).max(axis=2) > 45)
    else:
        lit = np.zeros_like(opaque)
    content = band | lit
    if not content.any():
        return np.zeros((h, w), bool), np.zeros((h, w), bool)

    H, W = content.shape
    hits = np.zeros_like(content)
    for n, cy0, cx0, cy1, cx1 in _components(content):
        bw, bh = cx1 - cx0 + 1, cy1 - cy0 + 1
        if not (150 <= n <= 8000):                # the sparkle is a few hundred px
            continue
        if cy0 == 0 or cx0 == 0 or cy1 == H - 1 or cx1 == W - 1:
            continue                              # clipped by the window → it's cloth
        if not (0.35 <= bw / bh <= 2.8):          # the sparkle is close to square
            continue
        if not (0.10 <= n / (bw * bh) <= 0.70):   # four thin points, never solid
            continue
        hits[cy0:cy1 + 1, cx0:cx1 + 1] = True

    if not hits.any():
        return np.zeros((h, w), bool), np.zeros((h, w), bool)

    def grow(m):
        if not m.any():
            return m
        return np.array(Image.fromarray((m * 255).astype(np.uint8))
                        .filter(ImageFilter.MaxFilter(9))) > 0

    window = np.zeros((h, w), bool)
    window[y0:, x0:] = hits
    clear = np.zeros((h, w), bool)                 # sticker over empty space
    clear[y0:, x0:] = hits & band
    litm = np.zeros((h, w), bool)                  # sticker over cloth
    litm[y0:, x0:] = hits & lit
    return grow(clear), grow(window) | grow(litm)


def kill_watermark(im: Image.Image) -> Image.Image:
    """Erase the Gemini sparkle and leave everything else untouched."""
    clear, repaint = sparkle_masks(im)
    if not clear.any() and not repaint.any():
        return im
    a = np.array(im.convert("RGBA"))
    if repaint.any():
        # rebuild what the star is painted over, diffusing inwards from the edge
        rgb = a[:, :, :3].astype(np.float64)
        ring = np.array(Image.fromarray((repaint * 255).astype(np.uint8))
                        .filter(ImageFilter.MaxFilter(9))) > 0
        ring &= ~repaint
        seed = rgb[ring].reshape(-1, 3).mean(axis=0) if ring.any() else rgb[~repaint].reshape(-1, 3).mean(axis=0)
        work = rgb.copy()
        work[repaint] = seed
        span = int(max((repaint.any(0).sum(), repaint.any(1).sum())) ** 2) + 8
        for _ in range(min(span, 4000)):
            blur = work.copy()
            blur[1:-1, 1:-1] = (
                work[:-2, 1:-1] + work[2:, 1:-1] + work[1:-1, :-2] + work[1:-1, 2:]
            ) * 0.25
            work[repaint] = blur[repaint]
        a[:, :, :3] = np.clip(work, 0, 255).astype(np.uint8)
    if clear.any():
        a[clear, 3] = 0                            # the sticker itself: just drop it
    return Image.fromarray(a)


def process(path: str) -> str:
    name = os.path.basename(path)                       # 1_front.png
    product = os.path.basename(os.path.dirname(path))   # Evil_Prince
    slug = product.replace("_", "-").lower().rstrip("-")
    im = kill_watermark(Image.open(path).convert("RGBA"))
    cut = remove(im, session=session,
                 alpha_matting=False, force_crop=False)
    cut = restore_hook(im, cut)
    # trim fully transparent border so the garment fills the frame
    bbox = cut.getbbox()
    if bbox:
        cut = cut.crop(bbox)
    dst = os.path.join(OUT, slug, os.path.splitext(os.path.basename(path))[0] + ".png")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    cut.save(dst, optimize=True)
    return dst


if __name__ == "__main__":
    # pass explicit files (or a folder) to restrict the run — e.g. Products/OG
    # with no arguments the whole Products/ tree is processed, as before
    args = sys.argv[1:]
    if args:
        files = []
        for a in args:
            if os.path.isdir(a):
                files += [f for f in glob.glob(os.path.join(a, "*", "*")) if os.path.isfile(f)]
            else:
                files += [f for f in glob.glob(a) if os.path.isfile(f)]
        files = [f for f in files if not f.endswith(".txt")]
    else:
        files = [f for f in glob.glob(os.path.join(SRC, "*", "*")) if os.path.isfile(f)]
    for f in sorted(set(files)):
        print("→", process(f), flush=True)
    print("done")

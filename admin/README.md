# Adding a piece

The shop is a static site. There is no server and no database — every product
lives in `products.json`, and every photo lives in `assets/products/`. The admin
page writes both to the repo through GitHub's API, so publishing is just a
commit. GitHub Pages then serves the new version, usually in 1–10 minutes.

**The admin:** https://rv2hex.github.io/THYRD.777/admin/

Do not bookmark the admin on a shared computer — the GitHub token is kept in
that browser's local storage.

---

## One-time setup

1. GitHub → Settings → Developer settings → **Fine-grained personal access tokens** → Generate new token.
2. Repository access: **Only select repositories** → `rv2hex/THYRD.777`.
3. Permissions → Repository permissions → **Contents: Read and write**. Nothing else.
4. Copy the token, open the admin page, paste it into the token field.

The token is stored on that device only. If it leaks, revoke it on GitHub and
make a new one.

---

## Shooting the photos

Two different jobs. Don't shoot them the same way.

**Rack piece — on a hanger.** The site hangs it from a metal bar, so the hook
in the photo has to be at the top of the frame. Crop tight to the hook: if
there is an inch of wall above it, the hook slider runs out of travel.

- Plain wall, one garment on a hanger, no model, no props.
- Crop so the metal hook almost touches the top edge.
- Phone at chest height, straight on. Same distance for all three views.
- Daylight or one soft light. No flash — it flattens the fabric.
- Keep room at the sides and bottom so the cut-out doesn't clip.

**Grid piece — no hanger needed.** Flat on a plain surface, or on a model.
One front shot is enough, and any crop works because there is no bar to line
up with.

**Rack piece** — 3 shots, same garment, same distance:

| shot | what it shows |
|---|---|
| `front` | straight on |
| `side` | turned 90°, arm/sleeve clear of the body |
| `back` | straight on from behind |

**Grid piece** — 1 shot is enough. `front`, flat on a plain surface or on a
hanger, either is fine. Add a `back` if the back is worth seeing; it becomes a
flip.

A grid piece needs no hooks and no matching side view. That is the point: if it
is not a top seller, it does not have to be photographed like one.

---

## Publishing

1. Open the admin, paste the token, **Load catalogue**.
2. Fill in name, price, type, fit, tone, description.
3. Choose **Rack** or **Grid**.
4. Fill the three slots — **Front**, **Back**, **Side**. Each one opens the
   picker on its own, so you can add them all at once or one at a time. The
   site's fourth face, the other side, is the side photo mirrored: you never
   shoot or upload it.
5. Rack only: drag the **hook height** slider until the shoulders sit on the
   bar in the preview. This is the one thing that cannot be guessed — the
   garment's shoulder point has to land on the line.
6. **Publish**.

The log shows each file as it uploads. Images go first, then `products.json`,
then `catalogue.js` — that order matters. If the catalogue were written first,
the live site would briefly point at images that do not exist yet. The
`catalogue.js` copy is only for opening `index.html` straight from disk; the
published site reads `products.json`.

Wait a few minutes, then hard-refresh the shop.

---

## Fixing a price or a typo

Prices change more often than products. For a one-field change, skip the admin:
open `products.json` on GitHub, click the pencil, edit the value, commit. The
admin only adds — it does not edit or delete. If you also want the direct-open
`file://` preview to show the new price, update the matching number in
`catalogue.js` (the published site reads `products.json`).

To remove a piece, delete its object from `products.json` (careful with the
commas) and optionally its folder under `assets/products/`.

---

## When something goes wrong

| what you see | what it means |
|---|---|
| `Bad credentials` | token is wrong, expired, or pasted with a space |
| `Resource not accessible by personal access token` | token lacks **Contents: Read and write** |
| `sha wasn't supplied` | the file changed on GitHub after you loaded the catalogue — reload and publish again |
| image uploads but the shop is unchanged | Pages is still building, or the browser cached the old `products.json`. Wait, then hard-refresh. |
| `This browser can't convert images` | the browser cannot encode WebP — use Chrome or Edge |

Uploaded images are capped at 1200px on the long edge and converted to WebP at
86% quality, which lands around 150–300 KB each. That cap is deliberate: every
file ever committed stays in git history, so a 3 MB PNG per product costs you
forever.

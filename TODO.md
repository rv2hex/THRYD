# THRYD. — build status & handoff

Static storefront for **THRYD. / THIRD EYE**, built for RV2. No framework, no build
step, no backend. Open `index.html` directly — `catalogue.js` carries the
products for `file://` previews — or serve the folder:

```bash
cd /home/rv2/projects/Clothing-Store
python3 -m http.server 8099 --bind 127.0.0.1
# http://127.0.0.1:8099/
```

Served, the site reads `products.json`. Opened from disk, browsers block that
fetch, so `app.js` uses the `catalogue.js` snapshot instead. `/admin` writes
both files.

## Done

- **Hero rack** — five garments, drag / wheel / arrow keys to turn
  side → front → other side → back; click opens the product view; hanger hooks
  sit in the rack bar, which now has wall brackets at both ends; no rack legs.
  On desktop hover the piece turns to the front and the neighbours slide along
  the pipe / dim, so the rail reacts like the 21st.dev reference. On touch, a
  sideways swipe turns the piece and slides the neighbours; vertical swipes
  still scroll; a tap opens the piece. Rack is data-driven from
  `products.json` (`catalogue.js` carries the same list for `file://` previews).
- **Collection** — five cards using the same turn engine. Desktop: drag or
  keyboard to rotate, click the hanger / media to open the product view, direct
  WhatsApp booking on each card. On touch, tap a card to open it; swipes scroll.
- **Mobile rack** — pieces are `33.333vw` wide (roughly double the old size), so
  two full pieces sit between a half piece at each edge. The rail is pannable:
  drag the rail itself or use the **← SLIDE RACK →** pill at the bottom of the
  hero (44px arrow buttons). A sideways swipe on a garment turns it and the rack
  slides that piece to the middle so the wide front/back fits; vertical swipes
  scroll, a tap opens. Panning never starts on a garment. Travel now lets the
  first and last hanger reach the middle (the pipe just shows empty at that
  end).
- **Product view (the rail, up close)** — tapping any piece, on the hero or a
  collection card, opens a full-screen rail gallery modelled on the reference:
  a full-width pipe with wall brackets, the selected piece hanging **large**
  from its own hook (the pipe passes through the crook), the other four looping
  around it at the faded edges, a paper price tag on a red thread, and the buy
  panel underneath. Drag the piece to turn, click a neighbour / dot / arrow key to
  switch, wheel to spin. The panel is **not scrollable** and fits one screen at
  every size down to 320×568; the garment always stays fully above it.
- **Ordering** — every cloth links to **+91 91363 06780** on WhatsApp
  (`wa.me/919136306780`). The product view books one piece with size; bag holds
  multiple pieces; checkout collects name / phone / city / notes and opens a
  pre-filled WhatsApp order. No payment is taken on the site.
- **Clarity** — trust strip under the hero (ships from Bhopal, unisex XS–XL,
  order on WhatsApp, no payment here), three-step "how ordering works", and a
  short FAQ covering size help and shipping. Copy avoids checkout jargon.
- **Scale & type** — whole site scaled up ~20% (18px root, larger hero/rack,
  cards, headings and section spacing). Bone `#f5f1ea` / red `#e4002b` /
  ink `#141414`. Cards, tiles, buttons and chips use **2px corners** (G2).
- **Motion** — vanilla ports of BlurText, SpotlightCard, GlareHover, Magnet,
  ClickSpark, CountUp and TiltedCard; scroll progress; reduced-motion rules.
- **Assets** — brand logo, favicon, Apple touch icon, OG image, RV2 mark.
- **QA** — passes at 1440×900, 1024×768, 768×1024, 390×844, 390×667, 360×640
  and 320×568: no console/page errors, no horizontal overflow, all images load,
  tap-to-open, rail pan both ways, drag-to-turn, product view fit (no inner
  scroll, both CTAs visible, cloth above the buy panel, hook on the bar), and
  the bag → checkout → WhatsApp handoff verified. Screenshots in `progress/`.
  Phone pass: a sideways swipe on a hero garment turns it (slow 60px drag and
  fast flick both advance one face), the rack centres that piece, neighbours
  slide/dim, vertical swipes on the same garment still scroll, taps open, no
  hover tags/lifts, and the hero leaves 35–66px of the next section visible.

## Fixed in the UX passes

- **Product preview was too small** — the old bottom-sheet / side-drawer put a
  ~318px cut-out in a 444px sheet on a 390×844 phone, floating in dead space.
  Replaced with the full-screen rail gallery: the garment is ~507px tall on the
  same phone (and ~642px on a 1440×900 desktop), still hanging from the pipe.
  The buy panel is compact and never scrolls (short-screen tiers at 700px and
  600px drop the description and tighten the chips).
- **Hook / bar alignment** — the rack bar used to run *under* the hook's crook.
  The hero bar is lifted by `2.1%` of `--turn-h`
  (`translate:0 calc(-50% - var(--turn-h) * .021)`); the collection card bar uses
  `top:calc(12% - 1.6%)`. In the product view the piece's top sits on the bar's
  centreline and each view's image is offset by `-(hook - 0.1)%`, so the pipe
  passes through the crook. Verified on all five pieces at 1440 / 390 / 320 px.
- **Tap targets** — bag button, menu button and the rack arrows are now ≥44px.
  Header hamburger geometry was re-centred for the larger hit area.
- **Phone rack was full-screen** — reduced `--turn-h` ~8–25% on phones and set
  the hero to `min-height:calc(100svh - 72px)`, so the trust strip peeks
  (35–66px) and nothing overflows at 320×568. The slide-rack pill stays visible.
- **Swipe conflict** — the hero now locks a gesture to one axis: a sideways
  swipe turns the coat, a vertical swipe is handed to the browser and scrolls.
  `touch-action:pan-y` plus an 8px dead zone keeps taps working. Collection
  cards stay tap-only on phones; the product view keeps drag-to-turn.
- **Hover effects on phone** — the card lift/spotlight/tag, hero lift/tag and
  lookbook glare stay off under `(hover:none), (pointer:coarse)`. A turned hero
  piece does get the reference rail reaction — neighbours dim and slide — but no
  tag, no lift and no sticky hover state.
- **Flip overshoot** — the old fling coast could travel past the face a drag was
  aiming at (a 180° flip landed back on the side). Replaced with `settle()`:
  a drag lands on the nearest face, and a short flick advances exactly one.
- **Price tag** — rebuilt as a real clothing hang tag after the Pack AI Studio
  label template: 2 × 3.5 in proportions, clipped top corners, a punched hole
  1/4 in below the edge and a red thread. The product-view ticket carries the
  `THRYD.` wordmark, piece name, large price, selected size (updates with the
  size chips), `Made in Bhopal` and a barcode/SKU; the hero and collection
  hover tickets use the same paper shape. Hidden on touch with the other hover
  effects except the product-view ticket.
- **Safe area** — the product view and sheets pad with
  `env(safe-area-inset-bottom / -top)`.
- **Focus** — opening the product view focuses the dialog itself, not the back
  button, so no focus ring is painted over the stage for pointer users.

## Confirm with the client

- **Currency** — prices are in `$` for now. To use ₹, change `currency: "$"` in
  `STORE` (`app.js` ~line 10) and the initial `$0` in `index.html` (bag total).
- **Copy claims** — "ships from Bhopal", response time wording, and unisex
  XS–XL sizing should be confirmed by THRYD.
- **Contact** — WhatsApp `+91 91363 06780`, Instagram `@thryd.777`,
  `hello@thryd.co` (currently used across the site).
- **Photos / prices** — the five products are the supplied five. Swap them in
  `products.json` or through `/admin/`. Lookbook tiles are editorial and stay
  static in `index.html`.

## Drops, tiers and the admin

Products live in **`products.json`**, not in `app.js`. Everything that counts
pieces — stat band, card numbers, product-view total, the "5 pieces" copy, the
lookbook lede, JSON-LD — is derived from that file at load. `catalogue.js` is
the offline copy for `file://` previews; `/admin` rewrites it after every
publish. If you edit `products.json` by hand, update `catalogue.js` too or test
through a local server.

Two tiers:

- **`rack`** — a top seller. Hangs on the hero rail and gets the full four-face
  turn. Needs `side`, `front`, `back` and hand-tuned `hooks`. Keep it to 3–5.
- **`grid`** — everything else. No bar, no hook: a normal product card that
  still turns front→back, and tilts if you only shot one photo. `views.front`
  is enough; `views.back` is optional.

`tier` is optional and defaults to `rack`, so the existing five pieces behave
exactly as before.

**Adding a piece:** https://rv2hex.github.io/THRYD/admin/ — see
`admin/README.md` for the token, the photo rules and the hook slider. The admin
converts to WebP (1200 px, 86%), uploads images first and `products.json` last,
so the live site never points at a file that isn't there yet.

**By hand:** change a price in `products.json` on GitHub. To remove a piece,
delete its object and optionally its folder under `assets/products/`.

### Hook values

`hooks` is the distance from the top of the image to the metal hook, as a
percentage of image height. The three surfaces seat it differently — hero
`hook * 2 + 2`, collection card `hook + 1.4`, product view `hook - 0.1` — because
each sizes the image against a different box. Reuse the old value when a new
photo has the same crop; otherwise use the admin slider and check both the rail
and the card.

## Notes

- The page is intentionally framework-free; ReactBits is React-only, so its
  effects were hand-ported to CSS/JS.
- `qa-output/` and `process.py` are reference material from the build; the old
  `_*.html` probes have been removed.
- Not included: payment, inventory, analytics. WhatsApp is the checkout by
  design. Publishing is a GitHub commit, not a CMS.
- The demo alert is off (`DEMO.notice = ""` in `app.js`). Set it back to a string
  to show a preview banner again.

- 2026-12-19 pass: product images converted to WebP (q80, ~9% of PNG bytes), fonts self-hosted (Google Fonts links removed), centre rack side image preloaded + `fetchpriority=high`, stat/step label contrast raised to AA, `bagBtn` + RV2 credit accessible names aligned with visible text, about logo / lookbook images sized, and all `THYRD.777` URLs (canonical, OG, JSON-LD, sitemap, robots, admin repo name, README) repointed to the live `/THRYD/` path.

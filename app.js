/* THRYD. — Third Eye
   One rack, five pieces, five turning cards. Hover pulls out, drag turns,
   click opens details, WhatsApp takes the booking. No backend. */

/* Store config — the only thing to change for a new client. */
const STORE = {
  whatsapp: "919136306780",           // THRYD — from the @thryd.777 link-in-bio
  instagram: "https://www.instagram.com/thryd.777/",
  email: "hello@thryd.co",
  currency: "$",
};

/* Demo notice — set notice to "" when the store goes live. */
const DEMO = {
  notice: "",              // live store — no preview banner
  oncePerSession: true,
};

/* Phones turn a coat with a sideways swipe; vertical swipes still scroll. */
const COARSE = window.matchMedia("(hover:none), (pointer:coarse)");

/* ---------------- catalogue ----------------
   Products live in products.json so stock and prices can be changed from
   /admin without touching this file. */
let PRODUCTS = [];
let DROP = { label: "Drop 01" };

const CATALOG_URL = "products.json";

function catalogueList(data) {
  const list = Array.isArray(data) ? data : data.products;
  if (!Array.isArray(list)) throw new Error("products.json has no products array");
  if (data && data.drop) DROP.label = data.drop;
  return list.filter((p) => p && p.id && p.views && (p.views.front || p.views.side));
}

async function loadCatalog() {
  /* Opening index.html straight from disk sends file:// origins through a
     CORS wall, so catalogue.js carries the same data for the offline
     preview. A served site still reads products.json first. */
  const bundled = window.THRYD_CATALOGUE;
  if (location.protocol === "file:") {
    if (bundled) return catalogueList(bundled);
    throw new Error("catalogue.js is missing — keep it beside index.html");
  }
  try {
    const res = await fetch(CATALOG_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(`products.json -> HTTP ${res.status}`);
    return catalogueList(await res.json());
  } catch (err) {
    if (!bundled) throw err;
    console.warn("[THRYD.] products.json unavailable — using catalogue.js", err);
    return catalogueList(bundled);
  }
}

const VIEWS = ["side", "front", "sideRev", "back"];  // turn right: side → front → OTHER side → back
const STEP = 90;     // 360/4 = 90° per view
const SIZES = ["XS", "S", "M", "L", "XL"];

/* ---------------- two kinds of piece ----------------
   rack → four faces on the bar, hooks hand-tuned per garment.
   grid → a normal product card: front, plus a back if one was shot.
          A single photo still turns — it tilts under the finger. */
function layersFor(p) {
  const v = p.views || {};
  if (p.tier === "grid") {
    const out = [];
    if (v.front) out.push({ key: "front", src: v.front });
    if (v.back) out.push({ key: "back", src: v.back });
    return out;
  }
  return VIEWS.map((k) => ({
    key: k,
    src: k === "sideRev" ? (v.sideRev || v.side) : v[k],
    flip: k === "sideRev",
  })).filter((l) => l.src);
}

/* the image sits high so its hook lands on the bar — grid pieces have no bar */
function seat(p, key, mult, add) {
  if (p.tier === "grid") return "0";
  const hooks = p.hooks || {};
  const h = hooks[key.replace("Rev", "")];
  const v = Number.isFinite(h) ? h : (hooks.side || 0);
  return (-(v * mult + add)).toFixed(2) + "%";
}

function turnShape(imgs) {
  const n = Math.max(1, imgs.length);
  return { n, step: 360 / n, front: n >= 3 ? 90 : 0, single: n === 1 };
}

/* one photo can't spin a full turn — clamp it to a tilt instead */
function turnBy(st, deg) {
  const lim = st.n === 1 ? 42 : Infinity;
  st.angle = Math.max(-lim, Math.min(lim, st.angle + deg));
}

const money = (n) => STORE.currency + n.toLocaleString("en-US");

/* ---------------- colourways ----------------
   products.json carries a `colors` list when a piece ships in more than
   one colourway. Anything added without one falls back to the tones
   named in `tone`, so a hand-written product still gets a picker. */
const TONE_HEX = {
  ink:"#161514", black:"#161514", charcoal:"#3f4145", slate:"#57595c",
  silver:"#b8b6b0", bone:"#e9e3d6", "off-white":"#efe9de", white:"#f7f4ee",
  burgundy:"#5b1f26", oxblood:"#4a1518", espresso:"#3b2a22", brown:"#4a3a2c",
  gold:"#a8894f", "antique gold":"#a8894f", leather:"#2a2320", red:"#e4002b",
  crimson:"#9d1226", "washed black":"#2a2724", wine:"#5b1f26",
};
function productColors(p) {
  if (Array.isArray(p.colors) && p.colors.length) {
    return p.colors.filter((c) => c && c.name)
                   .map((c) => ({ name: c.name, hex: c.hex || "#8d8779" }));
  }
  const named = String(p.tone || "").split("/").map((s) => s.trim()).filter(Boolean);
  const out = named.map((n) => ({ name: n, hex: TONE_HEX[n.toLowerCase()] || "#8d8779" }));
  return out.length ? out : [{ name: "Ink", hex: "#161514" }];
}

/* ---------------- hang tags ----------------
   One paper ticket shape: clipped top corners, a punched hole and a red
   thread. These are the small tickets that ride on the hero rack and the
   collection cards. The product view has its own full-size ticket in the
   markup — half the screen, pegged to the wall. */
function hangTag(className, p, opts = {}) {
  const tag = document.createElement("span");
  tag.className = className;
  tag.setAttribute("aria-hidden", "true");

  const body = document.createElement("span");
  body.className = "ht-body";

  const brand = document.createElement("span");
  brand.className = "ht-brand";
  brand.textContent = "THRYD.";

  const name = document.createElement("span");
  name.className = "ht-name";
  name.textContent = p.name;

  const price = document.createElement("span");
  price.className = "ht-price";
  price.textContent = money(p.price);

  body.append(brand, name, price);

  if (!opts.compact) {
    const meta = document.createElement("span");
    meta.className = "ht-meta";

    const size = document.createElement("span");
    size.className = "ht-size";
    size.textContent = `Size ${opts.size || "M"} · Unisex`;

    const origin = document.createElement("span");
    origin.className = "ht-origin";
    origin.textContent = "Made in Bhopal";

    meta.append(size, origin);

    const barcode = document.createElement("span");
    barcode.className = "ht-barcode";

    const sku = document.createElement("span");
    sku.className = "ht-sku";
    sku.textContent = opts.code || "";

    body.append(meta, barcode, sku);
  }

  tag.appendChild(body);
  return tag;
}

const pieces = [];
let active = null;        // product-view piece currently on stage
let activeSize = "M";
let activeColor = null;      // { name, hex } picked on the tag
const bag = [];              // { product, size, colour, qty }

/* ---------------- WhatsApp booking ---------------- */
const waLink = (text) => `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`;
function waProductLink(p, size, colour) {
  const msg = `Hi THRYD! I'd like to book ${p.name} (${money(p.price)})` +
    (size ? ` — size ${size}` : ``) +
    (colour ? `, colour ${colour}` : ``) +
    (size || colour ? `.` : `. I'll confirm my size on chat.`);
  return waLink(msg);
}

/* ---------------- build the rail ---------------- */
function buildRack(products, mount, copies = 1) {
  const GAPS = [0, 12, 3, 16, 7];        // uneven spacing, like a real rail
  /* the drop repeats so the rail never runs out of clothes. The setback
     pattern restarts with every copy, so the copies are identical and the
     seam where the loop closes can't be seen. */
  for (let c = 0; c < copies; c++)
  products.forEach((p, i) => {
    const btn = document.createElement("button");
    btn.className = "rack-piece";
    btn.dataset.id = p.id;
    btn.style.setProperty("--hook", p.hooks.side);
    btn.style.marginInlineStart = (i ? GAPS[i % GAPS.length] : 0) + "px";
    btn.setAttribute("aria-label", COARSE.matches
      ? `${p.name} — ${money(p.price)}. Swipe sideways to turn, tap for details.`
      : `${p.name} — ${money(p.price)}. Drag to turn, click for details.`);

    const swing = document.createElement("span");   // this is what sways in the wind
    swing.className = "swing";

    const turn = document.createElement("div");
    turn.className = "turn";

    const ls = layersFor(p);
    const imgs = ls.map((l) => {
      const im = document.createElement("img");
      im.className = "turn-layer";
      im.src = l.src;
      im.alt = `${p.name} — ${l.key} view`;
      im.draggable = false;
      im.decoding = "async";
      // opening LCP candidate: centre piece of the middle copy, first layer
      if (c === 1 && i === Math.floor(products.length / 2) && l === ls[0]) im.fetchPriority = "high";
      if (l.flip) im.dataset.flip = "1";            // mirrored other-side view
      im.style.top = seat(p, l.key, 2, 2);          // bar rests in the hook's crook
      turn.appendChild(im);
      return im;
    });

    const tag = hangTag("tag", p, { compact: true });

    swing.append(turn, tag);
    btn.appendChild(swing);
    mount.appendChild(btn);

    const pc = { p, btn, swing, imgs, angle: 0, anim: null, pinned: false,
                 dragging: false, sw: 0, swv: 0, swOn: false, ...turnShape(imgs) };
    pieces.push(pc);
    wire(pc);
    paint(pc);
  });
}

/* ---------------- rotation ---------------- */
const norm = (d) => ((d + 180) % 360 + 360) % 360 - 180;

function paint(state) {
  const step = state.step || STEP;
  const lo = step * 0.5;                       // fully visible inside this
  const hi = step * 0.8333;                    // gone past this
  state.imgs.forEach((img, i) => {
    const d = norm(state.angle - i * step);
    const ad = Math.abs(d);
    const op = state.n === 1 ? 1 : Math.min(1, Math.max(0, (hi - ad) / (hi - lo)));
    img.style.opacity = op.toFixed(3);
    img.style.visibility = op > 0.004 ? "visible" : "hidden";
    img.style.zIndex = ad <= step / 2 ? 3 : 1;          // nearest face on top
    /* mirror the "other side" view — inline so it survives rotateY */
    img.style.transform = `translateX(-50%) perspective(1400px) rotateY(${d.toFixed(2)}deg)` +
      (img.dataset.flip ? " scaleX(-1)" : "");
  });
}

function spin(state, target, ms = 520) {
  cancelAnimationFrame(state.anim);
  const from = state.angle;
  const delta = target - from;
  if (Math.abs(delta) < 0.4) { state.angle = target; paint(state); return; }
  const t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = () => {
    const t = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
    state.angle = from + delta * ease(t);
    paint(state);
    if (t < 1) state.anim = requestAnimationFrame(step);
    else { state.angle = target; paint(state); state.anim = null; }
  };
  state.anim = requestAnimationFrame(step);
}

const nearest = (state, t) => t + 360 * Math.round((state.angle - t) / 360);
const toFront = (state) => spin(state, nearest(state, state.front ?? 90));
const toSide  = (state) => spin(state, nearest(state, 0));
const snap    = (state, ms = 420) => {
  const step = state.step || STEP;
  return spin(state, Math.round(state.angle / step) * step, ms);
};

/* Settle on the nearest face. A short flick — or a deliberate slow drag —
   advances exactly one face; it can never coast past the side the drag was
   aiming at. A one-photo piece just eases back to square. */
function settle(state, v = 0, moved = 0, startAngle = state.angle) {
  if (state.n === 1) { spin(state, 0, 420); return 0; }
  const step = state.step || STEP;
  const base = Math.round(state.angle / step) * step;
  const startBase = Math.round(startAngle / step) * step;
  const dir = Math.sign(v || (state.angle - startAngle));
  const flicked = Math.abs(v) > 0.08 || moved > 32;
  const target = moved < 90 && flicked && base === startBase && dir
    ? base + dir * step
    : base;
  spin(state, nearest(state, target), 380);
  return target;
}

/* ---------------- wind: every cloth sways on its own ---------------- */
/* neighbours feel it when one cloth is pulled, dragged or dropped */
function disturb(src, strength) {
  const si = pieces.indexOf(src);
  pieces.forEach((o, j) => {
    if (o === src) return;
    const d = Math.max(1, Math.abs(j - si));
    o.swv = Math.max(-10, Math.min(10, o.swv + strength * (j > si ? 1 : -1) / (d * d)));
  });
}

/* each coat has its own breath of air — different tempo, same breeze */
const GUST = [[0.52, 0.4], [0.71, 2.2], [0.44, 4.1], [0.63, 5.5], [0.57, 1.3]];
let windLast = performance.now();

function windTick(now) {
  const dt = Math.min(0.05, Math.max(0, (now - windLast) / 1000));
  windLast = now;
  const t = now / 1000;
  pieces.forEach((pc, i) => {
    const [f, ph] = GUST[i % GUST.length];
    const held = pc.btn.classList.contains("out") ? 0.22 : 1;   // in hand → nearly still
    const air = held * (0.7 * Math.sin(t * f + ph) + 0.25 * Math.sin(t * f * 2.7 + ph * 1.7));
    pc.swv += (air - 1.5 * pc.sw - 0.35 * pc.swv) * dt;         // light spring + damping
    pc.sw += pc.swv * dt;
    if (pc.sw > 4)  { pc.sw = 4;  pc.swv = Math.min(pc.swv, 0); }
    if (pc.sw < -4) { pc.sw = -4; pc.swv = Math.max(pc.swv, 0); }
    if (Math.abs(pc.sw) > 0.01 || Math.abs(pc.swv) > 0.01 || pc.swOn) {
      pc.swing.style.transform = `rotate(${pc.sw.toFixed(3)}deg)`;
      pc.swOn = Math.abs(pc.sw) > 0.01 || Math.abs(pc.swv) > 0.01;
    }
  });
  requestAnimationFrame(windTick);
}
requestAnimationFrame(windTick);

/* a stray breeze every few seconds so the rail never feels frozen */
setInterval(() => {
  const pc = pieces[(Math.random() * pieces.length) | 0];
  if (pc) pc.swv += (Math.random() * 2 - 1) * 1.1;
}, 4600);

/* ---------------- interaction ---------------- */
const railItems = document.getElementById("railItems");
let rackFocus = null;                // the piece currently held out (mouse)
let touchFocus = null;               // the piece turned out on a phone

/* The reference rail: the held piece turns to the front and the rest slide
   along the pipe to make room — the neighbours feel the hanger move. */
function rackSpread(focus, base = 26, step = 10) {
  const at = pieces.indexOf(focus);
  pieces.forEach((pc, i) => {
    if (pc === focus) { pc.btn.style.setProperty("--spread", "0px"); return; }
    const d = i - at;
    const push = base + Math.min(Math.abs(d) - 1, 2) * step;   // 26 / 36 / 46px
    pc.btn.style.setProperty("--spread", (Math.sign(d) * push).toFixed(1) + "px");
  });
}
function rackClearSpread() {
  pieces.forEach((pc) => pc.btn.style.setProperty("--spread", "0px"));
}
function rackFocusOn(pc, turn = true) {
  if (rackFocus && rackFocus !== pc) {
    rackFocus.btn.classList.remove("out");
    toSide(rackFocus);
  }
  rackFocus = pc;
  railItems.classList.add("focusing");
  pc.btn.classList.add("out");
  rackSpread(pc);
  if (turn) toFront(pc);
  disturb(pc, 1.7);                  // it pushes air → the others sway
}
function rackFocusOff(pc) {
  if (rackFocus !== pc || pc.pinned || pc.dragging) return;
  rackFocus = null;
  pc.btn.classList.remove("out");
  toSide(pc);
  disturb(pc, -1.1);
  if (touchFocus) {
    rackSpread(touchFocus, 32, 12);   // a turned phone piece keeps its room
  } else {
    railItems.classList.remove("focusing");
    rackClearSpread();
  }
}
function rackClearFocus(turnToSide = false) {
  rackFocus = null;
  touchFocus = null;
  railItems.classList.remove("focusing");
  pieces.forEach((pc) => {
    pc.btn.classList.remove("out");
    pc.btn.classList.remove("is-turned");
    pc.btn.style.setProperty("--spread", "0px");
    if (turnToSide && !pc.dragging) toSide(pc);
  });
}

/* on a phone the turned piece opens its neighbours up; no lift, no tag,
   just the same hanger reaction the mouse gets on desktop */
function rackTouchFocus(pc, angle) {
  const n = pc.n || 4;
  const face = ((Math.round(angle / (pc.step || STEP)) % n) + n) % n;
  if (face === 0) {
    if (touchFocus !== pc) return;
    touchFocus = null;
    pc.btn.classList.remove("is-turned");
    railItems.classList.remove("focusing");
    rackClearSpread();
    return;
  }
  if (touchFocus && touchFocus !== pc) {
    touchFocus.btn.classList.remove("is-turned");
    toSide(touchFocus);
  }
  touchFocus = pc;
  pc.btn.classList.add("is-turned");
  railItems.classList.add("focusing");
  rackSpread(pc, 32, 12);
  rackCenterPiece(pc);               // slide the rack so the wide face fits
}

function rackCenterPiece(pc) {
  if (!PHONE_RACK.matches || !rackRail) return;
  const cluster = rackCluster.getBoundingClientRect();
  const b = pc.btn.getBoundingClientRect();
  const inCluster = (b.left + b.width / 2) - cluster.left;
  const pieceCenter = rackCluster.offsetLeft + inCluster;
  rackSetOffset(rackPan.pos + (rackRail.clientWidth / 2 - pieceCenter), true);
}

function wire(pc) {
  const { btn } = pc;
  let startX = 0, startY = 0, startAngle = 0, moved = 0, lastX = 0, lastT = 0, vAng = 0;
  let axis = null;                   // null → undecided; "x" turns; "y" scrolls
  let touch = false;

  const pullOut = () => rackFocusOn(pc);
  const putBack = () => rackFocusOff(pc);

  btn.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "touch" || COARSE.matches || pc.dragging) return;
    pullOut();
  });
  btn.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "touch" || COARSE.matches) return;
    // Ignore the synthetic leave fired right after a drag: the pointer was
    // captured, so leaving the element then is not a real "moved away".
    if (pc.justDragged) { pc.justDragged = false; return; }
    putBack();
  });

  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    touch = e.pointerType !== "mouse";
    axis = null;
    pc.dragging = true; moved = 0; vAng = 0;
    startX = lastX = e.clientX;
    startY = e.clientY;
    startAngle = pc.angle;
    lastT = performance.now();
    cancelAnimationFrame(pc.anim);
    if (!touch) {
      try { btn.setPointerCapture(e.pointerId); } catch {}
      pullOut();
    }
    /* touch gets implicit pointer capture, and no lift/tag — just the turn */
  });

  btn.addEventListener("pointermove", (e) => {
    if (!pc.dragging) return;
    const dxTotal = e.clientX - startX;
    const dyTotal = e.clientY - startY;

    if (axis === null) {
      if (Math.abs(dxTotal) < 6 && Math.abs(dyTotal) < 6) return;
      /* a vertical swipe belongs to the page: let the browser scroll */
      if (touch && Math.abs(dyTotal) > Math.abs(dxTotal) * 0.9) {
        axis = "y";
        pc.dragging = false;
        return;
      }
      axis = "x";
    }
    if (axis !== "x") return;

    if (!touch && !btn.classList.contains("out")) pullOut();

    const now = performance.now();
    const dx = e.clientX - lastX;
    const dt = Math.max(1, now - lastT);
    const dAng = dx * 0.5;                   // drag left → turns the other way
    moved = Math.max(moved, Math.abs(dxTotal));
    turnBy(pc, dAng);
    vAng = dAng / dt;
    disturb(pc, dAng * 0.07);                // brushing past the others
    lastX = e.clientX; lastT = now;
    paint(pc);
  });

  btn.addEventListener("pointerup", () => {
    if (!pc.dragging) return;
    pc.dragging = false;
    if (axis === "y") return;
    if (moved < 8) {
      if (!touch) pc.justDragged = true;
      openPview(pc.p.id);
      return;
    }
    if (!touch) pc.justDragged = true;
    const target = settle(pc, vAng, moved, startAngle);
    if (touch) rackTouchFocus(pc, target);
  });

  /* a browser scroll cancels the pointer — don't treat that as a tap */
  btn.addEventListener("pointercancel", () => {
    if (!pc.dragging) return;
    pc.dragging = false;
    if (axis === "x") snap(pc, 300);
  });

  /* keyboard */
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      rackFocusOn(pc, false);
      const step = pc.step || STEP, n = pc.n || 4;
      const i = Math.round(pc.angle / step) + (e.key === "ArrowLeft" ? -1 : 1);
      spin(pc, nearest(pc, step * ((i % n + n) % n)));
    }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPview(pc.p.id); }
  });
}

/* ---------------- collection cards ---------------- */
const cardsMount = document.getElementById("cards");

function buildCards(products, mount) {
  products.forEach((p, i) => {
    const card = document.createElement("article");
    card.className = "card reveal";
    card.dataset.id = p.id;
    card.style.setProperty("--i", i);
    card.style.setProperty("--d", (i * 0.07).toFixed(2) + "s");

    const stage = document.createElement("div");
    stage.className = "card-stage";
    stage.tabIndex = 0;
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", COARSE.matches
      ? `${p.name} — tap for details`
      : `${p.name} — drag or use arrow keys to turn, Enter for details`);

    const isGrid = p.tier === "grid";
    card.classList.toggle("is-grid", isGrid);

    const bar = document.createElement("span");
    bar.className = "card-bar";

    const turn = document.createElement("div");
    turn.className = "card-turn";
    turn.style.setProperty("--hook", isGrid ? 0 : (p.hooks?.side ?? 0));

    const ls = layersFor(p);
    const imgs = ls.map((l) => {
      const im = document.createElement("img");
      im.className = "turn-layer";
      im.src = l.src;
      im.alt = `${p.name} — ${l.key} view`;
      im.draggable = false;
      im.loading = "lazy";
      if (l.flip) im.dataset.flip = "1";
      im.style.top = seat(p, l.key, 1, 1.4);   // hook sits over the card bar
      if (isGrid) im.style.backfaceVisibility = "hidden";   // clean front/back flip
      turn.appendChild(im);
      return im;
    });

    const priceTag = hangTag("card-tag", p, { compact: true });

    const hint = document.createElement("span");
    hint.className = "card-hint";
    hint.textContent = "↔ drag to turn";

    stage.append(...(isGrid ? [turn, priceTag, hint] : [bar, turn, priceTag, hint]));

    const info = document.createElement("div");
    info.className = "card-info";
    info.innerHTML = `
      <h3>${p.name}</h3>
      <p class="card-price">${money(p.price)}</p>
      <p class="card-meta">${p.fit} · ${p.tone}</p>`;

    const actions = document.createElement("div");
    actions.className = "card-actions";
    actions.innerHTML = `
      <a class="card-book" href="${waProductLink(p)}" target="_blank" rel="noopener">Book on WhatsApp <span>↗</span></a>
      <button class="card-open" type="button">Sizes &amp; details</button>`;

    const top = document.createElement("div");
    top.className = "card-top";
    top.innerHTML = `<span class="card-no">${String(i + 1).padStart(2, "0")}</span><span class="card-kind">${p.type}</span>`;

    card.append(top, stage, info, actions);
    mount.appendChild(card);

    /* state shaped like a rack piece so paint / spin / fling are shared */
    const st = { p, imgs, angle: isGrid ? 0 : 90, anim: null, dragging: false,
                 wheelTimer: null, justDragged: false, ...turnShape(imgs) };
    paint(st);
    wireCard(card, st, p);

    actions.querySelector(".card-open").addEventListener("click", () => openProduct(p.id));
  });
}

function wireCard(card, st, p) {
  const stage = card.querySelector(".card-stage");

  /* touch: tap opens; the page keeps its scroll */
  if (COARSE.matches) {
    stage.addEventListener("click", () => openProduct(p.id));
    stage.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProduct(p.id); }
    });
    return;
  }

  let startX = 0, lastX = 0, lastT = 0, v = 0, moved = 0, startAngle = st.angle;

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    st.dragging = true; moved = 0; v = 0;
    startX = lastX = e.clientX;
    startAngle = st.angle;
    lastT = performance.now();
    cancelAnimationFrame(st.anim);
    stage.setPointerCapture(e.pointerId);
    card.classList.add("turning");
  });

  stage.addEventListener("pointermove", (e) => {
    if (!st.dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    const dt = Math.max(1, now - lastT);
    moved = Math.max(moved, Math.abs(e.clientX - startX));
    turnBy(st, dx * 0.55);
    v = (dx * 0.55) / dt;
    lastX = e.clientX; lastT = now;
    paint(st);
  });

  stage.addEventListener("pointerup", () => {
    if (!st.dragging) return;
    st.dragging = false;
    card.classList.remove("turning");
    if (moved < 6) { openProduct(p.id); return; }
    st.justDragged = true;
    settle(st, v, moved, startAngle);
  });

  stage.addEventListener("pointercancel", () => {
    if (!st.dragging) return;
    st.dragging = false;
    card.classList.remove("turning");
    snap(st);
  });

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const step = st.step || STEP, n = st.n || 4;
      const i = Math.round(st.angle / step) + (e.key === "ArrowLeft" ? -1 : 1);
      spin(st, nearest(st, step * ((i % n + n) % n)));
    }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProduct(p.id); }
  });
}

/* open the rail gallery from a card — same view as the hero */
function openProduct(id) {
  openPview(id);
}

/* ---------------- product view ----------------
   The preview is the rail, not a cut-out floating in a sheet. The piece
   hangs from its own hook on a full-width pipe, neighbours peek in at the
   edges, and the buy panel sits under the rail. */
const pview    = document.getElementById("pview");
const pvStage  = document.getElementById("pvStage");
const pvRail   = document.getElementById("pvRail");
const pvSizes  = document.getElementById("pvSizes");
const pvDots   = document.getElementById("pvDots");
const pvBook   = document.getElementById("pvBook");
const pvAdd    = document.getElementById("pvAdd");
const pvClose  = document.getElementById("pvClose");
const pvSwatches = document.getElementById("pvSwatches");
const pvColorName = document.getElementById("pvColorName");
const bagPanel = document.getElementById("bag");
const ckPanel  = document.getElementById("checkoutPanel");
const scrim    = document.getElementById("scrim");
const menu     = document.getElementById("menu");
const menuBtn  = document.getElementById("menuBtn");

const pvPieces = [];
let pvActive = 0;
let pvLastFocus = null;
let pvWheelTimer = null;

/* keep the page still while an overlay is open */
function syncLock() {
  const open = !pview.hidden || !bagPanel.hidden || !ckPanel.hidden || !menu.hidden;
  document.body.classList.toggle("locked", open);
}

/* one hanging piece per product */
function buildProductView() {
  PRODUCTS.forEach((p, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pv-piece";
    btn.dataset.id = p.id;
    btn.style.setProperty("--hook", p.tier === "grid" ? 0 : (p.hooks?.side ?? 0));
    btn.setAttribute("aria-label", `${p.name} — ${money(p.price)}`);
    btn.classList.toggle("is-grid", p.tier === "grid");

    const swing = document.createElement("span");
    swing.className = "pv-swing";

    const turn = document.createElement("div");
    turn.className = "pv-turn";

    const ls = layersFor(p);
    const imgs = ls.map((l) => {
      const im = document.createElement("img");
      im.className = "turn-layer";
      im.src = l.src;
      im.alt = `${p.name} — ${l.key} view`;
      im.draggable = false;
      if (l.flip) im.dataset.flip = "1";
      /* same hook seating as the hero rack: the crook's centre lands on
         the bar's centreline, so the pipe passes through the hook */
      im.style.top = seat(p, l.key, 1, -0.1);
      if (p.tier === "grid") im.style.backfaceVisibility = "hidden";
      turn.appendChild(im);
      return im;
    });

    swing.append(turn);
    btn.appendChild(swing);
    pvRail.appendChild(btn);

    const st = { p, imgs, btn,
                 angle: p.tier === "grid" ? 0 : 90, anim: null,
                 dragging: false, ar: 0.6, index: i, ...turnShape(imgs) };
    paint(st);
    pvPieces.push(st);
    wirePviewPiece(st);

    /* the box is as wide as the widest view, so turning stays centred */
    const setAr = () => {
      let ar = 0;
      imgs.forEach((im) => {
        if (im.naturalWidth && im.naturalHeight) ar = Math.max(ar, im.naturalWidth / im.naturalHeight);
      });
      if (!ar) return;
      st.ar = ar;
      btn.style.setProperty("--ar", ar.toFixed(3));
      if (!pview.hidden && pvActive === i) pvLayout();
    };
    imgs.forEach((im) => {
      if (im.naturalWidth) setAr();
      else im.addEventListener("load", setAr, { once: true });
    });
  });

  pvDots.innerHTML = PRODUCTS.map((p, i) =>
    `<button type="button" class="pview-dot${i === 0 ? " on" : ""}" data-i="${i}" aria-label="${p.name} — ${money(p.price)}"></button>`).join("");

  pvDots.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (b) pvShow(Number(b.dataset.i));
  });
}

function wirePviewPiece(st) {
  const { btn } = st;
  let startX = 0, lastX = 0, lastT = 0, v = 0, moved = 0, startAngle = st.angle;

  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    st.dragging = true; moved = 0; v = 0;
    startX = lastX = e.clientX;
    startAngle = st.angle;
    lastT = performance.now();
    cancelAnimationFrame(st.anim);
    try { btn.setPointerCapture(e.pointerId); } catch {}
  });

  btn.addEventListener("pointermove", (e) => {
    if (!st.dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    const dt = Math.max(1, now - lastT);
    moved = Math.max(moved, Math.abs(e.clientX - startX));
    lastX = e.clientX; lastT = now;
    if (st.index !== pvActive) return;     // neighbours are a picker, not a turntable
    turnBy(st, dx * 0.5);
    v = (dx * 0.5) / dt;
    paint(st);
  });

  const end = () => {
    if (!st.dragging) return;
    st.dragging = false;
    if (moved < 6) {
      if (st.index !== pvActive) pvShow(st.index);
      return;
    }
    if (st.index !== pvActive) return;
    settle(st, v, moved, startAngle);
  };
  btn.addEventListener("pointerup", end);
  btn.addEventListener("pointercancel", end);
}

/* where every piece sits on the rail for the current selection */
function pvLayout() {
  if (pview.hidden) return;
  const stageH = pvStage.clientHeight;
  let h = Math.max(170, stageH - 24);
  const ar = pvPieces[pvActive] ? pvPieces[pvActive].ar : 0.6;
  const gridMode = !!(pvPieces[pvActive] && pvPieces[pvActive].p.tier === "grid");
  pvRail.classList.toggle("is-grid", gridMode);
  if (gridMode) {
    const maxW = pvStage.clientWidth * 0.86;      // a flat card must not overflow
    if (h * ar > maxW) h = maxW / ar;
  }
  pvRail.style.setProperty("--pv-h", h.toFixed(1) + "px");

  const boxW = h * ar;
  const spacing = Math.min(window.innerWidth * 0.42, Math.max(boxW * 0.82, 230));
  const n = pvPieces.length;

  pvPieces.forEach((st) => {
    /* a grid piece is a shop card, not a hanger — it sits alone, centred */
    if (gridMode) {
      const on = st.index === pvActive;
      st.slot = undefined;
      st.btn.style.transition = "";
      st.btn.style.setProperty("--dx", "0px");
      st.btn.style.setProperty("--s", "1");
      st.btn.style.opacity = on ? 1 : 0;
      st.btn.style.zIndex = on ? 12 : 0;
      st.btn.style.pointerEvents = on ? "" : "none";
      st.btn.classList.toggle("is-active", on);
      st.btn.tabIndex = on ? 0 : -1;
      return;
    }
    st.btn.style.pointerEvents = "";

    /* the rail loops: the last pieces hang to the left of the first one */
    let d = st.index - pvActive;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    const ad = Math.abs(d);

    /* the piece that wraps from one far end to the other would fly across
       the stage — it sits at the faded edge, so let it teleport there */
    const jump = st.slot !== undefined &&
      Math.abs(st.slot) === Math.floor(n / 2) && Math.abs(d) === Math.floor(n / 2) &&
      Math.sign(st.slot) !== Math.sign(d);
    if (jump) st.btn.style.transition = "none";
    st.slot = d;

    const s = ad === 0 ? 1 : Math.max(0.4, 0.6 - (ad - 1) * 0.04);
    st.btn.style.setProperty("--dx", (d * spacing).toFixed(1) + "px");
    st.btn.style.setProperty("--s", s.toFixed(3));
    st.btn.style.opacity = ad === 0 ? 1 : Math.max(0.16, 0.55 - (ad - 1) * 0.13);
    st.btn.style.zIndex = String(12 - ad);
    st.btn.classList.toggle("is-active", ad === 0);
    st.btn.tabIndex = ad === 0 ? 0 : -1;

    if (jump) {
      void st.btn.offsetWidth;          // commit the new spot with no tween
      st.btn.style.transition = "";
    }
  });
}

function updateBookLink() {
  if (!active) return;
  pvBook.href = waProductLink(active.p, activeSize, activeColor && activeColor.name);
}

function renderSizes() {
  if (!active) return;
  pvSizes.innerHTML = SIZES.map((s) =>
    `<button type="button" data-size="${s}" class="${s === activeSize ? "on" : ""}" aria-pressed="${s === activeSize}">${s}</button>`).join("");
  updateBookLink();
}

/* the colourway picker printed on the tag */
function renderColors() {
  if (!active) return;
  const list = productColors(active.p);
  if (!activeColor || !list.some((c) => c.name === activeColor.name)) activeColor = list[0];
  pvSwatches.innerHTML = list.map((c) => {
    const on = c.name === activeColor.name;
    return `<button type="button" class="swatch${on ? " on" : ""}" role="radio" aria-checked="${on}"` +
           ` data-colour="${c.name}" style="--sw:${c.hex}" aria-label="${c.name}"></button>`;
  }).join("");
  pvColorName.textContent = activeColor.name;
  updateBookLink();
}

function pvRender(p) {
  pview.classList.toggle("is-grid", p.tier === "grid");
  document.getElementById("pvIndex").textContent = String(pvActive + 1).padStart(2, "0");
  document.getElementById("pvKind").textContent = `${p.type} · ${p.fit} · ${p.tone}`;
  document.getElementById("pvName").textContent = p.name;
  document.getElementById("pvPrice").textContent = money(p.price);
  document.getElementById("pvDesc").textContent = p.desc;
  renderColors();
  renderSizes();
  [...pvDots.children].forEach((d, i) => d.classList.toggle("on", i === pvActive));
  pview.setAttribute("aria-label", `${p.name} — ${money(p.price)}`);
}

function pvShow(i) {
  const n = PRODUCTS.length;
  pvActive = ((i % n) + n) % n;
  activeSize = "M";
  activeColor = null;
  active = pvPieces[pvActive];
  pvRender(active.p);
  pvLayout();
}

function openPview(id) {
  const i = PRODUCTS.findIndex((p) => p.id === id);
  if (i < 0) return;
  closeMenu();
  bagPanel.hidden = true;
  ckPanel.hidden = true;
  scrim.hidden = true;
  pvLastFocus = document.activeElement;
  pvActive = i;
  activeSize = "M";
  activeColor = null;
  active = pvPieces[i];
  pvPieces.forEach((st) => st.btn.classList.remove("out"));
  spin(active, nearest(active, active.front ?? 90), 0);   // open on the front view
  pview.hidden = false;
  pview.classList.remove("closing");
  pvRender(active.p);
  pvLayout();
  pvAdd.textContent = "Add to bag";
  rackClearFocus(true);
  syncLock();
  requestAnimationFrame(() => pvLayout());
  pview.focus({ preventScroll: true });
}

function closePview(instant = false) {
  if (pview.hidden) return;
  const finish = () => {
    pview.hidden = true;
    pview.classList.remove("closing");
    active = null;
    syncLock();
  };
  if (instant || prefersReduced()) finish();
  else {
    pview.classList.add("closing");
    setTimeout(finish, 190);
  }
  rackClearFocus(true);
  if (pvLastFocus && pvLastFocus.focus) pvLastFocus.focus({ preventScroll: true });
}

/* wheel turns the piece on the rail, without trapping the page behind */
pvStage.addEventListener("wheel", (e) => {
  if (pview.hidden || !active) return;
  e.preventDefault();
  cancelAnimationFrame(active.anim);
  turnBy(active, -(e.deltaY || e.deltaX) * 0.25);
  paint(active);
  clearTimeout(pvWheelTimer);
  pvWheelTimer = setTimeout(() => snap(active, 300), 160);
}, { passive: false });

/* the rail keeps its proportions when the window changes */
window.addEventListener("resize", () => { if (!pview.hidden) pvLayout(); });

/* ---------------- phone rack pan ----------------
   The rail is a physical rack on phones: bigger pieces, two full in
   view, the neighbours cut off at the edges. Slide the empty rail or
   use the arrows. Dragging a coat still turns it — panning only starts
   on the rail itself. */
const rackRail = document.getElementById("rail");
const rackCluster = document.getElementById("cluster");
const rackBar = document.querySelector(".rail-bar");
const rackPrev = document.getElementById("rackPrev");
const rackNext = document.getElementById("rackNext");
const PHONE_RACK = window.matchMedia("(max-width: 600px)");
const rackPan = {
  enabled: false,
  loop: false,
  pos: 0,            // logical offset — may pass one whole drop; the render folds it
  shown: 0,          // the offset currently painted
  setW: 0,           // width of one full copy of the drop
  copies: 1,
  max: 0, piece: 0,
  startX: 0, startY: 0, startPos: 0,
  dragging: false, moved: false, pointerId: null, captureEl: null,
};
let rackPhone = PHONE_RACK.matches;

function rackRender(animate = true) {
  const w = rackPan.setW;
  let t = rackPan.pos;
  if (rackPan.loop && w > 0) {
    /* fold onto the copy nearest what is already on screen, so a glide always
       travels one hanger and never has to cross the seam */
    t -= Math.round((animate ? t - rackPan.shown : t) / w) * w;
  } else {
    t = Math.max(-rackPan.max, Math.min(rackPan.max, t));
    rackPan.pos = t;
  }
  rackPan.shown = t;
  rackCluster.classList.toggle("is-dragging", !animate);
  rackCluster.style.transform = Math.abs(t) > 0.5
    ? `translate3d(${t.toFixed(2)}px,0,0)`
    : "";
  /* the pipe has no ends to run into, so it just spans the rail */
  if (rackBar) rackBar.style.transform = rackPan.loop
    ? "translateX(-50%)"
    : `translateX(calc(-50% + ${t.toFixed(2)}px))`;
  if (rackPrev) rackPrev.disabled = !rackPan.enabled || (!rackPan.loop && t >= rackPan.max - 0.5);
  if (rackNext) rackNext.disabled = !rackPan.enabled || (!rackPan.loop && t <= -rackPan.max + 0.5);
}

/* once the glide has settled, slide the painted offset back onto the middle
   copy. The drop repeats, so the snap is invisible — it only keeps the
   numbers small. */
function rackCanon() {
  const w = rackPan.setW;
  if (!rackPan.loop || !w) return;
  const canon = rackPan.shown - Math.round(rackPan.shown / w) * w;
  if (Math.abs(canon - rackPan.shown) < 0.5) return;
  rackPan.shown = canon;
  rackPan.pos = canon;
  rackCluster.style.transition = "none";
  rackCluster.style.transform = Math.abs(canon) > 0.5
    ? `translate3d(${canon.toFixed(2)}px,0,0)` : "";
  void rackCluster.offsetWidth;
  rackCluster.style.transition = "";
}

function rackSetOffset(next, animate = true) {
  rackPan.pos = next;
  rackRender(animate);
}

function rackMeasure(initial = false) {
  const first = rackCluster.querySelector(".rack-piece");
  rackPan.piece = first ? first.offsetWidth : 0;
  /* the drop is endless — there is no end of the pipe to run into */
  rackPan.enabled = rackPan.piece > 0;
  rackPan.loop = rackPan.enabled;
  /* the class drops the rail's side padding — set it before measuring */
  rackRail.classList.toggle("is-loop", rackPan.loop);
  rackRail.classList.toggle("is-overflow", rackPan.loop);
  const itemsW = rackCluster.parentElement.clientWidth;   // the pipe's true span
  if (rackBar) {
    rackBar.style.width = (rackPan.loop
      ? itemsW
      : Math.max(itemsW, rackCluster.offsetWidth)) + "px";
    rackBar.style.transform = "translateX(-50%)";
  }
  if (!rackPan.loop) {
    rackPan.max = 0;
    rackPan.pos = rackPan.shown = 0;
    rackCluster.classList.remove("is-dragging");
    rackCluster.style.transform = "";
    if (rackPrev) rackPrev.disabled = true;
    if (rackNext) rackNext.disabled = true;
    return;
  }
  rackPan.max = 0;
  if (initial) {
    /* open with the first hanger of the middle copy on the left edge */
    rackPan.pos = rackPan.shown = rackPan.setW / 2 - itemsW / 2;
  }
  rackRender(true);
}

/* one copy of the drop isn't enough to fill the pipe and still be able to
   slide past it — repeat the set until it is */
function rackSetPieceCount() {
  const products = PRODUCTS.filter((p) => p.tier !== "grid");
  if (!products.length) return;
  rackRail.classList.add("is-loop");     // the loop padding must land before we measure
  const itemsW = rackCluster.parentElement.clientWidth;
  const mount = rackCluster;
  mount.replaceChildren();
  pieces.length = 0;
  buildRack(products, mount, 1);
  const n = products.length;
  const a = mount.children[0];
  const b = mount.children[n];
  const setW = a && b ? b.offsetLeft - a.offsetLeft : mount.scrollWidth || 1;
  const copies = Math.max(3, Math.ceil(itemsW / Math.max(1, setW)) + 1);
  if (copies > 1) {
    mount.replaceChildren();
    pieces.length = 0;
    buildRack(products, mount, copies);
  }
  rackPan.setW = setW;
  rackPan.copies = copies;
}

function rackStep(dir) {
  if (!rackPan.enabled) return;
  rackSetOffset(rackPan.pos - dir * rackPan.piece, true);   // → walks on down the drop
}

function rackEndPan(e) {
  if (!rackPan.dragging) return;
  rackPan.dragging = false;
  rackPan.moved = false;
  rackCluster.classList.remove("is-dragging");
  rackRail.classList.remove("is-panning");
  rackMove?.classList.remove("is-panning");
  const el = rackPan.captureEl;
  if (el && rackPan.pointerId != null && el.hasPointerCapture?.(rackPan.pointerId)) {
    try { el.releasePointerCapture(rackPan.pointerId); } catch {}
  }
  rackPan.captureEl = null;
  rackPan.pointerId = null;
  rackRender(true);
}

function rackPointerDown(e) {
  if (!rackPan.enabled) return;
  if (e.target.closest(".rack-piece") || e.target.closest(".rack-move button")) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  rackPan.startX = e.clientX;
  rackPan.startY = e.clientY;
  rackPan.startPos = rackPan.pos;
  rackPan.dragging = true;
  rackPan.moved = false;
  rackPan.pointerId = e.pointerId;
  rackPan.captureEl = e.currentTarget;
  rackCluster.classList.add("is-dragging");
  rackRail.classList.add("is-panning");
  rackMove?.classList.add("is-panning");
  try { rackPan.captureEl.setPointerCapture(e.pointerId); } catch {}
}

function rackPointerMove(e) {
  if (!rackPan.dragging || e.pointerId !== rackPan.pointerId) return;
  const dx = e.clientX - rackPan.startX;
  const dy = e.clientY - rackPan.startY;
  if (!rackPan.moved) {
    if (Math.abs(dx) < 6) return;
    if (Math.abs(dx) <= Math.abs(dy)) { rackEndPan(e); return; }
    rackPan.moved = true;
  }
  e.preventDefault();
  rackSetOffset(rackPan.startPos + dx, false);
}

function initRackPan() {
  if (!rackRail || !rackCluster) return;
  rackPrev?.addEventListener("click", () => rackStep(-1));
  rackNext?.addEventListener("click", () => rackStep(1));
  rackRail.addEventListener("pointerdown", rackPointerDown);
  rackMove?.addEventListener("pointerdown", rackPointerDown);
  window.addEventListener("pointermove", rackPointerMove, { passive: false });
  window.addEventListener("pointerup", rackEndPan);
  window.addEventListener("pointercancel", rackEndPan);
  /* the glide has landed — slide the painted offset back onto the middle copy */
  rackCluster.addEventListener("transitionend", (e) => {
    if (e.propertyName === "transform") rackCanon();
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const now = PHONE_RACK.matches;
      const switched = now !== rackPhone;
      rackPhone = now;
      /* a wider rail may need another copy of the drop to stay seamless */
      const itemsW = rackCluster.parentElement.clientWidth;
      const need = Math.max(3, Math.ceil(itemsW / Math.max(1, rackPan.setW)) + 1);
      if (need > rackPan.copies) rackSetPieceCount();
      rackMeasure(switched);
    }, 120);
  });

  requestAnimationFrame(() => rackMeasure(true));
}

pvClose.onclick = () => closePview();
pvSizes.addEventListener("click", (e) => {
  const b = e.target.closest("[data-size]");
  if (!b) return;
  activeSize = b.dataset.size;
  renderSizes();
});
pvSwatches.addEventListener("click", (e) => {
  const b = e.target.closest("[data-colour]");
  if (!b || !active) return;
  activeColor = productColors(active.p).find((c) => c.name === b.dataset.colour) || activeColor;
  renderColors();
});
/* the picker behaves like a radio group from the keyboard too */
pvSwatches.addEventListener("keydown", (e) => {
  if (!active || !["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].includes(e.key)) return;
  const list = productColors(active.p);
  const at = list.findIndex((c) => c.name === (activeColor && activeColor.name));
  const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
  e.preventDefault();
  activeColor = list[(at + step + list.length) % list.length];
  renderColors();
  pvSwatches.querySelector(".swatch.on").focus();
});
document.getElementById("pvBag").onclick = () => {
  closePview(true);
  openBag();
};

/* ---------------- bag ---------------- */
function renderBag() {
  const count = bag.reduce((n, i) => n + i.qty, 0);
  document.getElementById("bagCount").textContent = count;
  document.getElementById("bagBtn").setAttribute("aria-label", `Bag ${count} — open bag`);
  document.getElementById("pvBagCount").textContent = count;
  document.getElementById("bagTotal").textContent =
    money(bag.reduce((n, i) => n + i.qty * i.product.price, 0));

  document.getElementById("bagItems").innerHTML = bag.length
    ? bag.map((i) => `
      <li>
        <img src="${i.product.views.front}" alt="${i.product.name}" />
        <div class="bi">
          <strong>${i.product.name}</strong>
          <span>Size ${i.size}${i.colour ? ` · ${i.colour}` : ""} · ${money(i.product.price)} × ${i.qty}</span>
        </div>
        <button class="bi-del" data-del="${i.product.id}-${i.size}-${i.colour || ""}" aria-label="Remove">✕</button>
      </li>`).join("")
    : `<li class="bag-empty">Your bag is empty.</li>`;
}

pvAdd.onclick = () => {
  if (!active) return;
  const colour = activeColor ? activeColor.name : "";
  const line = bag.find((i) => i.product.id === active.p.id &&
                               i.size === activeSize && i.colour === colour);
  line ? line.qty++ : bag.push({ product: active.p, size: activeSize, colour, qty: 1 });
  renderBag();
  pvAdd.textContent = "Added ✓";
  setTimeout(() => { pvAdd.textContent = "Add to bag"; }, 1200);
};

function closeBag() {
  bagPanel.hidden = true;
  scrim.hidden = true;
  syncLock();
}
function openBag() {
  closeMenu();
  closeCheckout();
  closePview(true);
  bagPanel.hidden = false;
  scrim.hidden = false;
  syncLock();
}
document.getElementById("bagBtn").onclick = openBag;
document.getElementById("bagClose").onclick = closeBag;
scrim.onclick = () => {
  if (!ckPanel.hidden) closeCheckout();
  else if (!bagPanel.hidden) closeBag();
  else scrim.hidden = true;
  syncLock();
};

/* Drag a bottom sheet down to dismiss it. Only the sheet's head starts the
   gesture, so swiping on the sizes or the CTAs never closes the panel. */
function sheetSwipe(el, close) {
  let y0 = null, t0 = 0;
  el.addEventListener("touchstart", (e) => {
    if (e.target.closest("button,a,input,textarea,select")) return;
    if (e.touches[0].clientY - el.getBoundingClientRect().top > 130) return;
    y0 = e.touches[0].clientY;
    t0 = performance.now();
  }, { passive: true });
  el.addEventListener("touchmove", (e) => {
    if (y0 === null) return;
    const dy = e.touches[0].clientY - y0;
    if (dy > 0) el.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  const end = (e) => {
    if (y0 === null) return;
    const dy = e.changedTouches[0].clientY - y0;
    const vel = dy / Math.max(1, performance.now() - t0);
    y0 = null;
    el.style.transform = "";
    if (dy > 80 || vel > 0.55) close();
  };
  el.addEventListener("touchend", end, { passive: true });
  el.addEventListener("touchcancel", () => { y0 = null; el.style.transform = ""; }, { passive: true });
}
sheetSwipe(bagPanel, closeBag);
sheetSwipe(ckPanel, closeCheckout);
document.getElementById("bagItems").addEventListener("click", (e) => {
  const d = e.target.closest("[data-del]");
  if (!d) return;
  const i = bag.findIndex((x) => `${x.product.id}-${x.size}-${x.colour || ""}` === d.dataset.del);
  if (i > -1) bag.splice(i, 1);
  renderBag();
});

/* ---------------- checkout ----------------
   No payment gateway: the order is handed off on WhatsApp, which is how a
   small studio actually confirms size + delivery. */
const ckForm    = document.getElementById("ckForm");
const ckError   = document.getElementById("ckError");
const ckFields  = ["ckName", "ckPhone", "ckCity"].map((id) => document.getElementById(id));
const ckNotes   = document.getElementById("ckNotes");

const ckTotal = () => bag.reduce((n, i) => n + i.qty * i.product.price, 0);

function renderCheckout() {
  document.getElementById("ckItems").innerHTML = bag.map((i) => `
    <li>
      <div>${i.product.name}<em>Size ${i.size}${i.colour ? ` · ${i.colour}` : ""} · ${money(i.product.price)} × ${i.qty}</em></div>
      <span>${money(i.product.price * i.qty)}</span>
    </li>`).join("");
  document.getElementById("ckTotal").textContent = money(ckTotal());
}

function openCheckout() {
  if (!bag.length) return;
  closeMenu();
  renderCheckout();
  ckError.hidden = true;
  closePview(true);
  bagPanel.hidden = true;
  ckPanel.hidden = false;
  scrim.hidden = false;
  syncLock();
  ckFields[0].focus({ preventScroll: true });
}

function closeCheckout() {
  ckPanel.hidden = true;
  scrim.hidden = true;
  syncLock();
}

/* crude but honest: an Indian mobile, or anything with 7+ digits */
function phoneLooksValid(v) {
  return (v.match(/\d/g) || []).length >= 7;
}

function orderMessage() {
  const [name, phone, city] = ckFields.map((f) => f.value.trim());
  const lines = [
    "Hi THRYD! Order from the website.",
    "",
    ...bag.map((i) => `• ${i.product.name} — size ${i.size}${i.colour ? `, ${i.colour}` : ""}, qty ${i.qty} (${money(i.product.price * i.qty)})`),
    "",
    `Total: ${money(ckTotal())}`,
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `City: ${city}`,
  ];
  const notes = ckNotes.value.trim();
  if (notes) lines.push(`Notes: ${notes}`);
  return lines.join("\n");
}

ckForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const missing = ckFields.find((f) => !f.value.trim());
  const badPhone = ckFields[1].value.trim() && !phoneLooksValid(ckFields[1].value);

  ckFields.forEach((f) => f.removeAttribute("aria-invalid"));

  if (missing) {
    missing.setAttribute("aria-invalid", "true");
    ckError.textContent = "Please fill in your name, phone and city.";
    ckError.hidden = false;
    missing.focus();
    return;
  }
  if (badPhone) {
    ckFields[1].setAttribute("aria-invalid", "true");
    ckError.textContent = "That phone number looks too short — check it?";
    ckError.hidden = false;
    ckFields[1].focus();
    return;
  }

  ckError.hidden = true;
  const url = waLink(orderMessage());
  window.open(url, "_blank", "noopener");
});

document.getElementById("checkout").onclick = openCheckout;
document.getElementById("checkoutClose").onclick = closeCheckout;

/* ---------------- mobile menu ---------------- */
function openMenu() {
  if (!menu.hidden) return;
  closePview(true);
  bagPanel.hidden = true;
  ckPanel.hidden = true;
  scrim.hidden = true;
  menu.hidden = false;
  menuBtn.setAttribute("aria-expanded", "true");
  menuBtn.setAttribute("aria-label", "Close menu");
  document.body.classList.add("menu-open");
  syncLock();
}
function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.setAttribute("aria-label", "Open menu");
  document.body.classList.remove("menu-open");
  syncLock();
}
menuBtn.onclick = () => (menu.hidden ? openMenu() : closeMenu());
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));

/* ---------------- header, nav, reveals ---------------- */
const header = document.getElementById("top");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* close overlays when a page link is followed */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", () => {
    closePview(true);
    if (!bagPanel.hidden) closeBag();
    if (!ckPanel.hidden) closeCheckout();
    closeMenu();
  });
});

/* active nav link */
const navLinks = [...document.querySelectorAll("[data-nav]")];
const navSections = navLinks.map((a) => document.getElementById(a.dataset.nav)).filter(Boolean);
if ("IntersectionObserver" in window) {
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("active", a.dataset.nav === en.target.id));
    });
  }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });
  navSections.forEach((s) => navIO.observe(s));
}

/* scroll reveals */
function initReveals() {
  const els = [...document.querySelectorAll(".reveal")];
  if (!("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => io.observe(el));
}

/* ---------------- motion extras (ReactBits ports, vanilla) ---------------- */
const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* BlurText — split headings into words, blur them in */
function initSplits() {
  const els = [...document.querySelectorAll("[data-split]")];

  els.forEach((el) => {
    let idx = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          if (!child.textContent.trim()) return;
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement("span");
            w.className = "w";
            w.style.setProperty("--w", idx++);
            w.textContent = part;
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add("split");
  });

  if (prefersReduced() || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }

  const heroH1 = document.querySelector(".hero h1[data-split]");
  requestAnimationFrame(() => requestAnimationFrame(() => { if (heroH1) heroH1.classList.add("in"); }));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      io.unobserve(en.target);
    });
  }, { threshold: 0.18 });
  els.forEach((el) => { if (el !== heroH1) io.observe(el); });
}

function initMotion() {
  const reduced = prefersReduced();

  /* SpotlightCard — card glow follows the cursor */
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    });
  });

  /* Magnet — the red CTA leans toward the cursor */
  if (!reduced) {
    document.querySelectorAll(".btn-red").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${(x * 0.2).toFixed(1)}px, ${(y * 0.28).toFixed(1)}px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ClickSpark — red sparks from the pointer */
  if (!reduced) {
    const host = document.createElement("div");
    host.className = "sparks";
    document.body.appendChild(host);
    document.addEventListener("pointerdown", (e) => {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const s = document.createElement("i");
        const a = (i / n) * 360 + Math.random() * 20;
        const dist = 25 + Math.random() * 30;
        const rad = (a * Math.PI) / 180;
        s.style.left = e.clientX + "px";
        s.style.top = e.clientY + "px";
        s.style.setProperty("--a", a.toFixed(0) + "deg");
        s.style.setProperty("--dx", (Math.cos(rad) * dist).toFixed(1) + "px");
        s.style.setProperty("--dy", (Math.sin(rad) * dist).toFixed(1) + "px");
        s.style.animationDelay = (i * 3) + "ms";
        s.addEventListener("animationend", () => s.remove());
        host.appendChild(s);
      }
    }, { passive: true });
  }

  /* scroll progress */
  const bar = document.createElement("div");
  bar.className = "progress";
  document.body.appendChild(bar);
  const updateBar = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0})`;
  };
  window.addEventListener("scroll", updateBar, { passive: true });
  window.addEventListener("resize", updateBar);
  updateBar();

  /* CountUp — the red stat band */
  const band = document.querySelector(".stat-band");
  if (band) {
    const nums = [...band.querySelectorAll("[data-count]")];
    const run = () => nums.forEach((el) => {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      const target = Number(el.dataset.count) || 0;
      const pad = el.dataset.pad === "1";
      const padTo = el.textContent.trim().length;
      const t0 = performance.now();
      const dur = 1400;
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        const v = Math.round(target * (1 - Math.pow(1 - t, 3)));
        el.textContent = pad ? String(v).padStart(padTo, "0") : String(v);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (reduced || !("IntersectionObserver" in window)) run();
    else {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) { run(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(band);
    }
  }

  /* TiltedCard — the about logo sticker tilts under the cursor */
  const logoCard = document.querySelector(".about-logo");
  if (logoCard && !reduced) {
    logoCard.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = logoCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      logoCard.style.transform =
        `perspective(800px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
    });
    logoCard.addEventListener("pointerleave", () => { logoCard.style.transform = ""; });
  }
}

/* close the menu if the viewport grows past the mobile breakpoint */
window.addEventListener("resize", () => {
  if (window.innerWidth > 1000 && !menu.hidden) closeMenu();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeMenu();
    closeCheckout();
    bagPanel.hidden = true;
    closePview(true);
    scrim.hidden = true;
    syncLock();
    return;
  }
  if (!pview.hidden) {
    if (e.key === "ArrowRight") { e.preventDefault(); pvShow(pvActive + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); pvShow(pvActive - 1); }
  }
});

/* ---------------- copy that follows the drop ---------------- */
function renderMeta() {
  const n = PRODUCTS.length;
  const pad = String(n).padStart(2, "0");

  const stat = document.querySelector(".stat strong[data-count]");
  if (stat) { stat.dataset.count = n; stat.textContent = pad; }

  document.querySelectorAll("[data-drop-count]").forEach((el) => { el.textContent = n; });
  document.querySelectorAll("[data-drop-label]").forEach((el) => { el.textContent = DROP.label; });

  const total = document.getElementById("pvTotal");
  if (total) total.textContent = pad;

  /* product structured data follows the catalogue */
  const ld = document.getElementById("ldProducts");
  if (ld) ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `THRYD. ${DROP.label}`,
    numberOfItems: n,
    itemListElement: PRODUCTS.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.name,
        image: new URL(p.views.front || p.views.side, location.href).href,
        offers: {
          "@type": "Offer",
          price: p.price,
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        },
      },
    })),
  });
}

/* ---------------- go ---------------- */
async function boot() {
  try {
    PRODUCTS = await loadCatalog();
  } catch (err) {
    console.error("[THRYD.] catalogue failed:", err);
    const mount = document.getElementById("cluster");
    if (mount) {
      const note = document.createElement("p");
      note.textContent = "The rail could not be loaded. Refresh the page, or book on WhatsApp.";
      mount.replaceChildren(note);
    }
    return;
  }
  if (!PRODUCTS.length) return;

  rackSetPieceCount();
  buildProductView();
  initRackPan();
  buildCards(PRODUCTS, cardsMount);
  renderMeta();
  initSplits();
  initReveals();
  initMotion();
  PRODUCTS.forEach((p) => layersFor(p).forEach((l) => { new Image().src = l.src; }));
  renderBag();
  syncLock();
}

boot();

/* demo notice — once per session so reloads don't nag */
(function demoNotice() {
  if (!DEMO.notice) return;
  try {
    if (DEMO.oncePerSession && sessionStorage.getItem("thryd.demoSeen")) return;
    sessionStorage.setItem("thryd.demoSeen", "1");
  } catch (e) {}
  setTimeout(() => window.alert(DEMO.notice), 700);
})();

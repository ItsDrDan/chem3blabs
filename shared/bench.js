/* FCC CHEM 3B Virtual Lab Hub: shared test-tube bench (needs art.js and lab.js first).
   Most CHEM 3B experiments are test-tube tests: put a sample in a tube, add a reagent, mix, warm or wait, and decide what you see.
   This file gives every lab the same pieces:
     Bench.tube(K, o)      one test tube (layers, cloudiness, precipitate, bubbles, foam, solid pieces, silver mirror, drops on top)
     Bench.scene(o)        a full bench picture: room, rack, 1–6 tubes, optional water bath, dropper bottles, chips of what is happening
     Bench.bath(K, …)      a hot- or ice-water bath with a thermometer      Bench.bottle(K, …) a dropper bottle
     Bench.grid(cfg)       a "samples × tests" station: pick a cell, do the bench steps in order, watch the tube, write your own
                           observation (checked for what to look for, never for exact words), then call the result
                           (Positive / Negative or the lab's own choices), checked with the 3-try rule (a shown answer is marked “(shown)”).
   Colors are plain hex. Geometry is in viewBox units. Pure SVG strings.
   Written for Fresno City College CHEM 3B by Dr. Dan Kwasniewski. */
'use strict';
const Bench = (() => {
const n = v => +(+v).toFixed(2);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const hr = i => { const x = Math.sin(i * 12.9898 + 7.233) * 43758.5453; return x - Math.floor(x); }; /* repeatable "random" for drawings */
const order = (n, key) => Lab.order(n, key);   /* a fixed shuffle per student, so the careful choice is not always first */
let CLK = null;   /* the one running wait clock on the page */
const tubeD = (x, w, top, bot) => { const q = w / 2; return `M${n(x)} ${n(top)} V${n(bot - q)} A${n(q)} ${n(q)} 0 0 0 ${n(x + w)} ${n(bot - q)} V${n(top)}`; };

/* ---------------- one test tube ----------------
   o = {x, top, bot, w (default 34), px (viewBox units per mL, default 16), label (under the tube), tag (chip text beside it),
        layers: [{mL, c, op, cloud (0–1 milky), cc (cloud color), name}]  first = bottom layer,
        ppt: {mL, c}  settled solid at the bottom,  bubbles: count,  foam: 0–1,  solid: {c, kind:'chunks'|'powder'|'strip'|'oil', n},
        mirror: color of a coating on the wall (silver mirror, copper), drops: {c, n} droplets floating on the top layer,
        stopper: true, tilt: degrees, glow: color (a faint lit band, e.g. fluorescence), smoke: true (vapor wisps above the mouth)} */
function tube(K, o){ const w = o.w || 34, x = o.x, top = o.top, bot = o.bot, px = o.px || 16, d = tubeD(x, w, top, bot), cl = K.clip(d + 'Z');
  let c = '', y = bot - 1; const layers = (o.layers || []).filter(l => l && l.mL > 0);
  const tops = [];
  layers.forEach((l, i) => { const h = l.mL * px, y1 = y - h, last = i === layers.length - 1;
    c += K.liquid({xL: x - 2, xR: x + w + 2, y: y1, yb: y + (i ? 0.6 : 3), c: l.c, op: Math.max(.6, l.op == null ? .8 : l.op), d: last ? 2.2 : 0, surface: true, stroke: Art.dark(l.c, .5), sw: 1.3});
    if (l.cloud > 0.02){ c += `<rect x="${n(x)}" y="${n(y1)}" width="${w}" height="${n(h)}" fill="${l.cc || '#f3f5f7'}" opacity="${n(.92 * Math.min(1, l.cloud))}"/>`;
      for (let k = 0; k < Math.round(40 * l.cloud * Math.min(1, h / 40)); k++) c += `<circle cx="${n(x + 3 + hr(k + i * 31) * (w - 6))}" cy="${n(y1 + 2 + hr(k + 97 + i) * Math.max(2, h - 4))}" r=".9" fill="${l.cc ? Art.dark(l.cc, .35) : '#8a99a8'}" opacity=".75"/>`; }
    tops.push(y1); y = y1; });
  const yTop = layers.length ? y : bot;
  if (o.ppt && o.ppt.mL > 0){ const h = Math.max(3, o.ppt.mL * px), pc = o.ppt.c || '#f8fafc';
    c += `<path d="M${n(x)} ${n(bot - h - w / 2 + 2)} H${n(x + w)} V${n(bot)} H${n(x)} Z" fill="${pc}" stroke="${Art.dark(pc, .35)}" stroke-width=".7"/>`;
    for (let k = 0; k < Math.round(h * 2.4); k++) c += `<circle cx="${n(x + 2 + hr(k + 7) * (w - 4))}" cy="${n(bot - 2 - hr(k + 51) * (h + w / 2 - 4))}" r=".9" fill="${Art.dark(pc, .3)}" opacity=".7"/>`; }
  if (o.solid){ const s = o.solid, sc = s.c || '#e5e7eb', N = s.n || 5;
    if (s.kind === 'strip') c += `<rect x="${n(x + w / 2 - 3)}" y="${n(top + 10)}" width="6" height="${n(bot - top - 14)}" rx="1.4" fill="${sc}" stroke="${Art.dark(sc, .4)}" stroke-width=".8"/>`;
    else if (s.kind === 'oil') for (let k = 0; k < N; k++) c += `<ellipse cx="${n(x + 6 + hr(k + 3) * (w - 12))}" cy="${n(yTop + 3 + hr(k + 17) * 6)}" rx="${n(2.4 + hr(k) * 2.4)}" ry="1.6" fill="${sc}" stroke="${Art.dark(sc, .35)}" stroke-width=".5" opacity=".9"/>`;
    else if (s.kind === 'powder') c += `<path d="M${n(x + 2)} ${n(bot - w / 2 + 2)} Q${n(x + w / 2)} ${n(bot - w / 2 - 6)} ${n(x + w - 2)} ${n(bot - w / 2 + 2)} V${n(bot)} H${n(x + 2)} Z" fill="${sc}" stroke="${Art.dark(sc, .35)}" stroke-width=".7"/>`;
    else for (let k = 0; k < N; k++){ const cx = x + 6 + hr(k + 5) * (w - 12), cy = bot - 4 - hr(k + 11) * 9, r = 2.4 + hr(k + 2) * 2; c += `<path d="M${n(cx - r)} ${n(cy)} L${n(cx - r * .3)} ${n(cy - r)} L${n(cx + r)} ${n(cy - r * .4)} L${n(cx + r * .6)} ${n(cy + r * .8)} Z" fill="${sc}" stroke="${Art.dark(sc, .45)}" stroke-width=".6"/>`; } }
  if (o.drops) for (let k = 0; k < (o.drops.n || 6); k++) c += `<ellipse cx="${n(x + 5 + hr(k + 41) * (w - 10))}" cy="${n(yTop + 1.5)}" rx="${n(1.8 + hr(k) * 2)}" ry="1.2" fill="${o.drops.c || '#fde68a'}" stroke="${Art.dark(o.drops.c || '#fde68a', .4)}" stroke-width=".5"/>`;
  if (o.bubbles && layers.length){ for (let k = 0; k < o.bubbles; k++){ const bx = x + 5 + hr(k * 3 + 1) * (w - 10), by = yTop + 4 + hr(k * 7 + 2) * Math.max(4, bot - yTop - 14);
    c += `<circle class="bb" style="animation-delay:-${n(hr(k) * 1.4)}s" cx="${n(bx)}" cy="${n(by)}" r="${n(1.2 + hr(k + 9) * 1.4)}" fill="#fff" fill-opacity=".55" stroke="#64748b" stroke-width=".6"/>`; } }
  if (o.foam > 0.02 && layers.length){ const fh = 6 + 34 * Math.min(1, o.foam), fy = Math.max(top + 2, yTop - fh);
    c += `<rect x="${n(x)}" y="${n(fy)}" width="${w}" height="${n(yTop - fy + 2)}" fill="#fbfdff" opacity=".93"/>`;
    for (let k = 0; k < 16; k++) c += `<circle cx="${n(x + 3 + hr(k + 61) * (w - 6))}" cy="${n(fy + 2 + hr(k + 71) * Math.max(2, yTop - fy - 2))}" r="${n(1.6 + hr(k) * 2.2)}" fill="none" stroke="#94a3b8" stroke-width=".6"/>`; }
  if (o.glow) c += `<rect x="${n(x)}" y="${n(yTop)}" width="${w}" height="${n(bot - yTop)}" fill="${o.glow}" opacity=".35"/>`;
  let s = K.shadow(x + w / 2, bot + 2, w * .5, 2) + `<g clip-path="${cl}">${c}</g>`;
  if (o.mirror) s += `<g clip-path="${cl}"><rect x="${n(x)}" y="${n(Math.min(yTop + 2, bot - 8))}" width="${w}" height="${n(bot - Math.min(yTop + 2, bot - 8))}" fill="${o.mirror}" opacity=".88"/><rect x="${n(x + 4)}" y="${n(yTop + 6)}" width="3" height="${n(Math.max(2, bot - yTop - 16))}" fill="#fff" opacity=".7"/></g>`;
  s += K.glass(d, {sw: 1.5}) + K.rim(x - 1.5, x + w + 1.5, top, {sw: 2.6}) + K.hl(x + 3.5, top + 6, bot - w / 2 - 4, 2.4, .8);
  if (o.stopper) s += `<path d="M${n(x + 2)} ${n(top - 9)} H${n(x + w - 2)} L${n(x + w - 4)} ${n(top + 7)} H${n(x + 4)} Z" fill="${K.rubber()}" stroke="#6e1410" stroke-width=".7"/>`;
  if (o.smoke) for (let k = 0; k < 3; k++) s += `<path class="wisp" style="animation-delay:-${k * .8}s" d="M${n(x + w / 2 - 6 + k * 6)} ${n(top - 4)} q-6 -10 0 -18 q6 -8 0 -18" stroke="#94a3b8" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"/>`;
  if (o.label) s += K.label(x + w / 2, bot + 18, o.label, {fs: 10.5});
  if (o.tilt) s = `<g transform="rotate(${o.tilt} ${n(x + w / 2)} ${n(bot)})">${s}</g>`;
  return s; }

/* water bath: a 250-mL beaker of water on a hot plate (T > 30) or ice (T < 10), with a thermometer reading T °C. x = centre, yb = bench */
function bath(K, x, yb, T, o = {}){ const W = o.w || 120, H = o.h || 92, hot = T > 30, ice = T < 10, bt = yb - (hot ? 16 : 0), B = `M${x - W / 2} ${bt - H} V${bt - 6} Q${x - W / 2} ${bt} ${x - W / 2 + 6} ${bt} H${x + W / 2 - 6} Q${x + W / 2} ${bt} ${x + W / 2} ${bt - 6} V${bt - H}`;
  let s = '';
  if (hot) s += K.shadow(x, yb, W * .62, 3) + `<rect x="${x - W / 2 - 10}" y="${yb - 16}" width="${W + 20}" height="16" rx="3" fill="${K.enamel()}" stroke="#94a3b1"/><rect x="${x - W / 2 - 6}" y="${yb - 17}" width="${W + 12}" height="3" rx="1.5" fill="#64748b"/><circle cx="${x + W / 2 - 2}" cy="${yb - 8}" r="4" fill="#334155"/><circle cx="${x + W / 2 - 14}" cy="${yb - 8}" r="2.2" fill="#ef4444"/>`;
  else s += K.shadow(x, yb, W * .55, 3);
  s += K.liquid({xL: x - W / 2, xR: x + W / 2, y: bt - H * .7, yb: bt + 1, c: ice ? '#dbeafe' : '#bfdbfe', op: .7, d: 1.2, clip: K.clip(B + 'Z')});
  if (ice) for (let k = 0; k < 7; k++) s += `<rect x="${n(x - W / 2 + 8 + hr(k + 3) * (W - 26))}" y="${n(bt - H * .7 - 4 + hr(k + 8) * 22)}" width="14" height="12" rx="2.5" transform="rotate(${n(hr(k) * 40 - 20)} ${n(x - W / 2 + 15 + hr(k + 3) * (W - 26))} ${n(bt - H * .6)})" fill="#f8fbff" stroke="#93c5fd" stroke-width=".8" opacity=".95"/>`;
  if (hot && T > 70) for (let k = 0; k < 8; k++) s += `<circle class="bb" style="animation-delay:-${n(hr(k) * 1.4)}s" cx="${n(x - W / 2 + 8 + hr(k + 5) * (W - 16))}" cy="${n(bt - 6 - hr(k + 9) * H * .5)}" r="1.6" fill="#fff" fill-opacity=".6" stroke="#64748b" stroke-width=".5"/>`;
  s += K.glass(`M${x - W / 2 - 4} ${bt - H - 4} L${x - W / 2} ${bt - H}` + B.slice(B.indexOf(' V')).replace(/^ /, ' ') + ` L${x + W / 2 + 4} ${bt - H - 4}`, {sw: 1.6}) + K.hl(x - W / 2 + 4, bt - H + 4, bt - 8, 2.6);
  const tx = x + W / 2 - 16; s += `<rect x="${tx - 3}" y="${bt - H - 46}" width="6" height="${H + 36}" rx="3" fill="${K.glassFill()}" stroke="#5b7184" stroke-width=".8"/><rect x="${tx - 1}" y="${n(bt - 14 - Math.max(4, Math.min(1, (T + 10) / 110) * (H + 18)))}" width="2" height="${n(Math.max(4, Math.min(1, (T + 10) / 110) * (H + 18)))}" fill="#dc2626"/><circle cx="${tx}" cy="${bt - 12}" r="3.6" fill="#dc2626"/>`;
  s += K.label(tx, bt - H - 52, `${Math.round(T)} °C`, {fs: 10.5, fw: 750});
  return s; }

/* dropper bottle with a label (x = left, yb = bench) */
function bottle(K, x, yb, label, c, o = {}){ const w = o.w || 30, h = o.h || 44, y = yb - h; let s = K.shadow(x + w / 2, yb, w * .6, 2.2);
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c ? K.liq(c, .55) : K.plastic()}" stroke="#7b8a97" stroke-width="1"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${K.glassFill()}"/>` + K.hl(x + 3, y + 5, yb - 5, 2.2, .9);
  s += `<rect x="${x + w / 2 - 6}" y="${y - 9}" width="12" height="10" rx="2" fill="#1f2937"/><path d="M${x + w / 2 - 4} ${y - 9} Q${x + w / 2} ${y - 24} ${x + w / 2 + 4} ${y - 9} Z" fill="#111827"/>`;
  if (label) s += `<rect x="${x + 2}" y="${n(y + h * .32)}" width="${w - 4}" height="${n(h * .4)}" rx="1.5" fill="#fff" stroke="#c3ced8" stroke-width=".6"/><text x="${n(x + w / 2)}" y="${n(y + h * .32 + h * .2 + 3)}" font-size="${o.fs || 7.5}" font-weight="750" text-anchor="middle" fill="#1e293b">${esc(label)}</text>`;
  return s; }

/* full bench picture. o = {W (default 380), H (default 270), tubes: [tube specs without x/top/bot; label + tag allowed],
   bath: {T, x}, bottles: [[label, color]], chips: ['text', …] (shown top-left: what is happening now), alt: 'text',
   extra: (K, g) => svg drawn on top; g = {xs: tube left edges, tw, top, bot, by, W, H}} . Bench.litmus(x, y, color) and Bench.lamp(x, y) are ready-made extras. */
let GEO = null;
function scene(o){ const K = Art.kit(), W = o.W || 380, H = o.H || 270, by = H - 34, T = o.tubes || [], nT = T.length;
  let s = K.room(W, H, by) + (o.hood ? K.fumeHood(6, 6, W - 12, by - 6) : '');
  const bw = o.bath ? 140 : 0, bx = o.bath ? (o.bath.x || W - 82) : 0;
  const area = W - bw - (o.bottles && o.bottles.length ? o.bottles.length * 38 + 12 : 0) - 24, tw = nT > 4 ? 28 : nT > 2 ? 34 : 46, gap = o.gap || Math.min(30, Math.max(10, (area - nT * tw) / Math.max(1, nT))), x0 = 18 + Math.max(0, (area - nT * tw - (nT - 1) * gap) / 2);
  const top = 46, bot = by - 26;
  if (nT){ s += K.shadow(x0 + (nT * (tw + gap) - gap) / 2, by, (nT * (tw + gap)) / 2 + 10, 3.5);
    s += `<rect x="${n(x0 - 12)}" y="${n(by - 10)}" width="${n(nT * (tw + gap) - gap + 24)}" height="10" rx="3" fill="${K.plastic()}" stroke="#7b8a97"/>`; }
  T.forEach((t, i) => { const x = x0 + i * (tw + gap), inB = o.bath && t.inBath; if (inB) return;
    s += tube(K, Object.assign({w: tw, px: t.px || 13}, t, {x, top, bot, label: t.label, tag: null}));
    if (t.tag) s += K.label(x + tw / 2, top - 10, t.tag, {fs: 9.5, fw: 700}); });
  if (nT) s += `<rect x="${n(x0 - 14)}" y="${n(top + 44)}" width="${n(nT * (tw + gap) - gap + 28)}" height="9" rx="3" fill="${K.plastic()}" stroke="#7b8a97" opacity=".95"/>`;
  if (o.bath){ s += bath(K, bx, by, o.bath.T);
    T.forEach((t, i) => { if (!t.inBath) return; const x = bx - 40 + (i % 3) * 22; s += tube(K, Object.assign({w: 20, px: (t.px || 13) * .62}, t, {x, top: by - 150, bot: by - 26, label: '', tag: null})) + K.label(x + 10, by - 158, t.label || '', {fs: 9}); }); }
  (o.bottles || []).forEach(([lab, c], i) => { s += bottle(K, W - 40 - i * 38 - (o.bath ? bw : 0), by, lab, c); });
  /* where things sit in this picture (viewBox units), for the hands-on layer in grid() */
  GEO = {tubes: T.map((t, i) => o.bath && t.inBath ? null : [x0 + i * (tw + gap) - 4, top - 6, tw + 8, bot - top + 12]).filter(Boolean),
    bottles: (o.bottles || []).map(([lab], i) => ({lab: String(lab), box: [W - 44 - i * 38 - (o.bath ? bw : 0), by - 70, 38, 70]})),
    bath: o.bath ? [bx - 70, by - 160, 140, 160] : null,
    bathTube: o.bath && T.some(t => t.inBath) ? [bx - 44, by - 160, 30, 140] : null};
  if (o.extra) s += o.extra(K, {xs: T.map((t, i) => x0 + i * (tw + gap)), tw, top, bot, by, W, H});
  (o.chips || []).slice(0, 4).forEach((t, i) => { s += K.label(o.hood ? 20 : 10, (o.hood ? 42 : 20) + i * 17, t, {anchor: 'start', fs: 10.5, fw: 700}); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.alt || 'Test tubes in a rack.')}">${K.defs()}${s}</svg>`; }

/* a strip of litmus (or any test paper) held at x (centre), from y down 34 units; c = paper color */
const litmus = (x, y, c) => `<path d="M${n(x)} ${n(y - 26)} L${n(x + 18)} ${n(y - 40)}" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/><rect x="${n(x - 5)}" y="${n(y - 30)}" width="10" height="34" rx="1.5" fill="${c}" stroke="#334155" stroke-width=".7"/>`;
/* a bright desk lamp shining down-left from (x, y) */
const lamp = (x, y) => `<path d="M${n(x + 40)} ${n(y + 150)} V${n(y + 30)} L${n(x + 10)} ${n(y + 6)}" stroke="#475569" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${n(x - 18)} ${n(y + 16)} L${n(x + 6)} ${n(y - 8)} L${n(x + 22)} ${n(y + 12)} Z" fill="#334155"/><path d="M${n(x - 16)} ${n(y + 18)} L${n(x - 80)} ${n(y + 120)} L${n(x + 10)} ${n(y + 130)} L${n(x + 20)} ${n(y + 14)} Z" fill="#fef9c3" opacity=".45"/>`;

/* ---------------- the samples × tests station ----------------
   cfg = {key: 'A' (unique per grid in the lab), rows: [{id, name, short}], cols: [{id, name, short, reagent}],
     skip(row, col) → true if that pair is not done in the manual,
     steps(row, col) → [{id, label, kind: 'do'|'pick'|'wait', choices: [[label, value], …] (pick; fixed: true keeps their order, e.g. repeated drop buttons), secs (wait: what the hidden test button adds; also the least wait when there is no need), need (wait: total seconds to finish)}],
       kind 'drops': {n: drops the procedure asks for, reagent}: the student squeezes the dropper, counts, and decides when to stop; rec.val[id] = drops added.
         A plain 'do' step that says “Add 10 drops of …” becomes one by itself (dropN below), so every lab gets the dropper.
       kind 'mix': {need: taps for an even mix (default 8), vals: [mixed value, not-mixed value] (optional)}: the student taps the tube. With vals the
         student decides when to stop, and rec.val[id] is the first value only after enough taps. A plain “Tap/Swirl/Shake/Mix …” step becomes one by itself.
       tap: a selector of the lab's own add button (custom steps), so tapping the tube never ends the step,
     void(row, col, rec) → a message when the test does not count (sniffed, paper dipped in the tube): the tube has to be redone before a result can be called,
     hood(row, col, rec) → true when the step is done in the fume hood (draws the hood), rack: false to hide the finished tubes of this test,
     look(row, col, rec) → {tubes: [...], bath, bottles, chips, alt}   rec = {done: {stepId: true}, val: {stepId: value}, t: {stepId: seconds}, at: index of the next step}
     ask(row, col) → what to look for (shown above the observation box),
     keys(row, col) → [[RegExp, 'nudge question'], …]  every key must match the student's observation,
     choices(row, col) → ['Positive', 'Negative'] (default), want(row, col, rec) → the right choice for what the student actually did,
     why(row, col, rec) → one or two sentences shown after the call is right (why the result means what it means),
     wrong(row, col, rec) → {'wrong choice': 'why that call does not fit this tube'} (optional, shown instead of the generic message),
     hint(row, col) → hints for the call, minWords (default 4; at least 4 of the words must be different)}
   Bench.grid(cfg) returns {calc: CALC defs for Lab (merge them into cfg.calc), render(el), done(r, c), allDone(), table(), payload()} */
/* does this step's text name this bottle? Bottle labels are short, so some need the full name from the step */
const NICK = {'I₂/KI': 'iodine', 'SSA': 'sulfosalicylic', 'CuSO₄': 'biuret'};
const named = (bot, step) => { const t = String(step).toLowerCase(), b = String(bot).toLowerCase().replace(/\.$/, ''); return t.includes(b) || (!!NICK[bot] && t.includes(NICK[bot])); };
const nDrops = n => `${n} drop${+n === 1 ? '' : 's'}`;
/* “Add 10 drops of …” (one amount, one tube) → 10; anything else → 0 */
function dropN(t){ t = String(t).replace(/<[^>]+>/g, ''); if (/\beach\b|\bboth\b|\ball\b|\d\s*(mL|g|min)\b|\bthen\b/i.test(t) || !/^(?:[A-Z]\.\d+ )?(?:In the fume hood, )?(?:add|place|put)\b/i.test(t)) return 0;
  const m = t.match(/\b(\d+) (?:more )?drops?\b/g) || []; return m.length === 1 && !/[–-]\d+ drops/.test(t) ? +m[0].match(/\d+/)[0] : 0; }
const asStep = s => { if (s.kind !== 'do' || s.button || s.tap || s.plain) return s; const n = dropN(s.label);
  if (n > 1 && n <= 40) return Object.assign({}, s, {kind: 'drops', n});
  return /^(?:gently )?(?:tap|swirl|shake|mix)\b/i.test(s.label) && !/\d|\beach\b/.test(s.label) ? Object.assign({}, s, {kind: 'mix', button: /^(?:gently )?swirl/i.test(s.label) ? 'Swirl' : /^(?:gently )?shake/i.test(s.label) ? 'Shake' : 'Tap the tube'}) : s; };
function grid(cfg){ const L = Lab, S = () => L.S, G = () => { const st = S(); st.bench = st.bench || {}; return st.bench[cfg.key] = st.bench[cfg.key] || {cur: null, rec: {}}; };
  const pairs = () => { const out = []; cfg.rows.forEach(r => cfg.cols.forEach(c => { if (!(cfg.skip && cfg.skip(r, c))) out.push([r, c]); })); return out; };
  const kid = (r, c) => `${cfg.key}_${r.id}_${c.id}`;
  const rec = (r, c) => { const g = G(), k = r.id + '|' + c.id; return g.rec[k] = g.rec[k] || {done: {}, val: {}, t: {}, at: 0, obs: ''}; };
  const stepsOf = (r, c) => (cfg.steps(r, c) || []).map(asStep);
  /* work saved before a lab's step list grew: a tube whose result was already called stays finished (not after ↺ Redo) */
  const benchDone = (r, c) => { const R = rec(r, c), n = stepsOf(r, c).length; if (R.at > 0 && R.at < n && !R.redone && !R.slip && L.cdone(kid(r, c))) R.at = n; return R.at >= n; };
  const words = t => (String(t || '').trim().match(/\S+/g) || []).length;
  /* different words of two letters or more, or numbers. A tube whose result was already called in saved work is not asked again. */
  const diffWords = t => new Set((String(t || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 1 || /\p{N}/u.test(w))).size;
  const obsMiss = (r, c) => { const t = rec(r, c).obs || ''; if (words(t) < (cfg.minWords || 4)) return 'Write at least ' + (cfg.minWords || 4) + ' words about what you saw.'; if (diffWords(t) < 4 && !L.cdone(kid(r, c))) return 'Use at least 4 different words. Say what you saw.'; const k = (cfg.keys ? cfg.keys(r, c) : []).find(([re]) => !re.test(t)); return k ? k[1] : ''; };
  const obsOK = (r, c) => benchDone(r, c) && !(cfg.void && !L.cdone(kid(r, c)) && cfg.void(r, c, rec(r, c))) && !obsMiss(r, c);
  const done = (r, c) => obsOK(r, c) && L.cdone(kid(r, c));
  const calc = {}; pairs().forEach(([r, c]) => { calc[kid(r, c)] = {lab: `${r.name}: ${c.name}`, choice: cfg.choices ? cfg.choices(r, c) : ['Positive', 'Negative'], want: () => cfg.want(r, c, rec(r, c)),
    choiceHint: 'Not quite. Look at your tube again and compare it with what a positive test looks like (💡).', why: () => cfg.wrong ? cfg.wrong(r, c, rec(r, c)) : null, hints: () => cfg.hint ? cfg.hint(r, c) : ['Compare your tube with the description of a positive test in 📋 References.']}; });
  const allDone = () => pairs().every(([r, c]) => done(r, c));
  function pickHTML(){ const g = G(); return `<div class="bgrid" role="group" aria-label="Choose a sample and a test"><table><thead><tr><th scope="col"><span class="sr">Sample</span></th>${cfg.cols.map(c => `<th scope="col">${esc(c.short || c.name)}</th>`).join('')}</tr></thead><tbody>
    ${cfg.rows.map(r => `<tr><th scope="row">${esc(r.short || r.name)}</th>${cfg.cols.map(c => { if (cfg.skip && cfg.skip(r, c)) return '<td class="na">—</td>'; const k = r.id + '|' + c.id, d = done(r, c), st = rec(r, c).at > 0;
      return `<td><button type="button" class="btn cell ${d ? 'dn' : ''} ${mine() && g.cur === k ? 'cur' : ''}" data-bcell="${esc(k)}" aria-pressed="${mine() && g.cur === k}" aria-label="${esc(r.name + ', ' + c.name)}${d ? ': done' : st ? ': started' : ''}">${d ? '✓' : st ? '…' : '+'}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`; }
  /* after ↺ Redo this tube: when the new tube calls for a different result than the one already marked right, the call opens again
     (the first call stays in the notes as a slip). Without this the old ✅ stayed locked over a tube that now shows something else. */
  function recheck(r, c){ const R = rec(r, c), k = kid(r, c), C = L.S.calc; if (!R.redone || !benchDone(r, c) || !C.ok[k]) return;
    let w; try { w = cfg.want(r, c, R); } catch (e) { return; } if (w == null || C.v[k] === w) { R.redone = false; return; }
    const t = `Redid ${r.name} (${c.name}): the first call was “${C.v[k]}”; the new tube shows something else.`; if (!L.S.notes.includes(t)) L.S.notes.push(t);
    C.ok[k] = false; C.v[k] = ''; C.tried[k] = false; C.fb[k] = L.fb('Your tube changed. Call the result again.', 'info'); R.redone = false; L.save(); }
  function benchHTML(r, c){ benchDone(r, c); recheck(r, c); const R = rec(r, c), st = stepsOf(r, c), k = kid(r, c), lk = lookNow(r, c, R, k);
    const stepLi = (s, i) => { const cls = i < R.at ? 'ok' : i === R.at ? 'now' : '';
      let ctl = ''; if (i === R.at){ if (s.kind === 'pick') ctl = `<div class="chips" role="group" aria-label="${esc(s.label)}">${(s.fixed ? s.choices.map((_, j) => j) : order(s.choices.length, k + '|' + s.id)).map(j => `<button type="button" class="btn" data-bpick="${i}" data-bv="${j}">${esc(s.choices[j][0])}</button>`).join('')}</div>`;
        else if (s.kind === 'wait'){ const run = CLK && CLK.k === k && CLK.i === i, t = R.t[s.id] || 0; ctl = `<div class="btnrow clock"><button type="button" class="btn ${run ? '' : 'go'}" data-bclk="${i}">${run ? '⏸ Pause the clock' : `▶ ${t ? 'Start the clock again' : 'Start the clock'}`}</button>${t >= (s.need || s.secs) ? `<button type="button" class="btn primary" data-bnext="${i}">${esc(s.doneLabel || 'Done waiting →')}</button>` : ''}${L.TEST ? `<button type="button" hidden data-bwait="${i}">wait</button>` : ''}</div><p class="tip clockline" style="margin:4px 0 0;display:flex;gap:10px;align-items:center">${L.clockDial(t)}<span>⏱ <b data-bclkt="1">${fmtT(t)}</b>${(s.need || s.says) && !s.noSay ? ` (the procedure says ${s.saysText || fmtT(s.says || s.need)})` : ''}. ${t >= capOf(s) ? '<b>The clock stops here.</b> Tap the button to go on.' : t >= (s.need || s.secs) ? 'You decide when to stop.' : `The ${esc(s.doneLabel ? '“' + s.doneLabel.replace(/\s*→$/, '') + '”' : 'Done')} button opens at ${fmtT(s.need || s.secs)}.`} <small>(${L.clockNote(L.waitSecs(s))})</small></span></p>`; }
        else if (s.kind === 'drops') ctl = `<div class="btnrow"><button type="button" class="btn go hold" data-bdrop="${i}">💧 Squeeze a drop</button><button type="button" class="btn" data-bstop="${i}" ${R.val[s.id] ? '' : 'disabled'}>Stop adding →</button>${testDo(i)}</div><p class="tip" style="margin:4px 0 0">Tap for one drop, or hold for a steady drip. Count your drops, and stop when you have enough.</p>`;
        else if (s.kind === 'mix') ctl = `<div class="btnrow"><button type="button" class="btn go" data-btap="${i}">👆 ${esc(s.button || 'Tap the tube')}</button>${s.vals ? `<button type="button" class="btn" data-bstop="${i}">Stop mixing →</button>` : ''}${testDo(i)}</div><p class="tip" data-bmix="1" style="margin:4px 0 0">${mixWord(s, R)}</p>`;
        else ctl = `<div class="btnrow"><button type="button" class="btn go" data-bdo="${i}">${esc(s.button || 'Do it ✓')}</button></div>`; }
      const val = i < R.at && s.kind === 'drops' && R.val[s.id] != null ? ` <b>(you added ${R.val[s.id]})</b>` : s.kind === 'pick' && R.val[s.id] != null ? ` <b>(${esc((s.choices.find(([, v]) => v === R.val[s.id]) || [''])[0])})</b>` : s.kind === 'wait' && R.t[s.id] ? ` <b>(${fmtT(R.t[s.id])})</b>` : '';
      return `<li class="${cls}">${esc(s.label)}${val}${ctl}</li>`; };
    const bd = benchDone(r, c), vd = bd && cfg.void && !L.cdone(k) ? cfg.void(r, c, R) || '' : '', miss = obsMiss(r, c), rack = rackHTML(r, c), main = scene(lk);   /* the main picture last: hands() reads its geometry */
    return `<div class="bench"><div><div class="scene" id="bScene">${main}</div>${rack}</div><div class="ctl">
      <h3 style="margin-top:0">${esc(r.name)} + ${esc(c.name)}</h3>${c.reagent ? `<p class="tip" style="margin-top:0">Reagent: ${esc(c.reagent)}</p>` : ''}
      <ol class="steps">${st.map(stepLi).join('')}</ol>${R.slip ? L.fb(esc(R.slip), 'warn') : ''}${vd ? L.fb('⚠️ ' + esc(vd) + ' Redo this tube.', 'bad') : ''}
      ${bd && !vd ? `<div class="qbox"><label for="bobs"><b>📝 Your observation.</b> ${cfg.ask ? cfg.ask(r, c) : 'What do you see?'}</label><textarea id="bobs" rows="3">${esc(R.obs || '')}</textarea>
        <p class="tip" id="bmiss">${miss ? '👉 ' + miss : '✅ Saved.'}</p></div>
        <div class="qbox" id="bres" ${miss ? 'hidden' : ''}><b>Result</b>${L.cInput(k, 'What does this test show?')}${L.cdone(k) && cfg.why ? L.fb(cfg.why(r, c, R), 'good') : ''}</div>` : ''}
      <div class="btnrow">${bd || R.slip ? `<button type="button" class="btn" data-bredo="1">↺ Redo this tube</button>` : ''}${nextOpen(r, c) ? `<button type="button" class="btn primary" data-bnextcell="1">Next tube →</button>` : ''}</div></div></div>`; }
  const fmtT = t => L.fmtClock(t);
  /* tube tags name what the tube shows, so they stay hidden until this cell's result call is finished (right or shown) */
  const testDo = i => L.TEST ? `<button type="button" hidden data-bdo="${i}">do</button>` : '';
  const mixWord = (s, R) => { const f = ((R.mix || {})[s.id] || 0) / (s.need || 8); return f === 0 ? 'Not mixed yet.' : f < .5 ? 'It is starting to swirl.' : f < 1 ? 'Partly mixed. You can still see streaks.' : 'It looks even all through the tube.'; };
  /* while drops go in, the liquid rises with the drops really added: between the picture before the step and the picture after it */
  const rawLook = (r, c, R) => { const s = stepsOf(r, c)[R.at], q = s && s.kind === 'drops' ? R.val[s.id] || 0 : 0; if (!q) return Object.assign({}, cfg.look(r, c, R));
    const a = cfg.look(r, c, R) || {}, b = cfg.look(r, c, Object.assign({}, R, {done: Object.assign({}, R.done, {[s.id]: true}), at: R.at + 1})) || {}, f = Math.min(1.6, q / s.n);
    return Object.assign({}, b, {tubes: (b.tubes || []).map((t, i) => { const A = (((a.tubes || [])[i] || {}).layers || []).filter(Boolean); return Object.assign({}, t, {layers: (t.layers || []).filter(Boolean).map((l, j) => { const m0 = A[j] ? A[j].mL : 0; return Object.assign({}, l, {mL: Math.max(.05, m0 + (l.mL - m0) * f)}); })}); })}); };
  /* the finished tubes of the same test, side by side: compare an unknown with the knowns */
  function rackHTML(r, c){ if (cfg.rack === false) return ''; const ts = []; cfg.rows.forEach(x => { if ((cfg.skip && cfg.skip(x, c)) || !G().rec[x.id + '|' + c.id] || !benchDone(x, c)) return;
      let lk; try { lk = cfg.look(x, c, rec(x, c)) || {}; } catch (e) { return; } const t = (lk.tubes || []).length === 1 && lk.tubes[0]; if (t) ts.push(Object.assign({}, t, {tag: '', inBath: false, label: String(x.short || x.name).slice(0, 14)})); });
    if (ts.length < 2) return ''; const show = ts.slice(0, 8), W = Math.max(300, show.length * 74);
    return `<details class="rackbox" ${G().rackShut ? '' : 'open'}><summary><b>🧪 Your rack so far: ${esc(c.name)}</b></summary><div class="rackscroll" tabindex="0" role="region" aria-label="Your finished tubes for ${esc(c.name)}">${scene({W, H: 216, gap: 42, tubes: show, alt: 'Finished tubes side by side: ' + show.map(t => t.label).join(', ') + '.'})}</div></details>`; }
  const lookNow = (r, c, R, k) => { const lk = rawLook(r, c, R); if (cfg.hood && lk.hood == null) lk.hood = !!cfg.hood(r, c, R); if (L.cdone(k) || (L.S.calc.as || {})[k]) return lk;
    return Object.assign({}, lk, {tubes: (lk.tubes || []).map(t => t && t.tag ? Object.assign({}, t, {tag: ''}) : t)}); };
  /* a live clock for wait steps, the same speeds in every lab: each real second adds Lab.CLOCK_RATE lab seconds,
     so a 15-minute wait takes about 9 real seconds. A wait of 2 minutes or less runs at Lab.SLOW_RATE. A round dial's hand turns while it runs. The student stops it. */
  function clockStop(){ if (CLK){ clearInterval(CLK.id); CLK = null; } }
  const capOf = s => s.max || Math.max((s.need || s.secs) * 3, (s.need || 0) + 600);
  function clockStart(r, c, i){ clockStop(); const R = rec(r, c), s = stepsOf(r, c)[i], k = kid(r, c), cap = capOf(s); if ((R.t[s.id] || 0) >= cap){ L.announce('The clock stops here. Tap the button to go on.'); return; }
    CLK = {k, i, id: setInterval(() => { const sc = document.getElementById('bScene'), tt = document.querySelector('[data-bclkt]');
      if (!sc || !tt || R.at !== i){ clockStop(); return; }
      const before = R.t[s.id] || 0, now = Math.min(cap, before + L.clockRate(L.waitSecs(s), before) / 4); R.t[s.id] = now; L.save();
      if (now >= cap || (before < (s.need || s.secs) && now >= (s.need || s.secs))){ if (now >= cap){ clockStop(); L.announce('The clock stops here, at ' + fmtT(now) + '.'); } rer(); return; }
      tt.textContent = fmtT(now); L.setDial(tt.closest('.clockline'), now); const sv = sc.querySelector(':scope > svg'), h = scene(lookNow(r, c, R, k)); if (sv) sv.outerHTML = h; else sc.innerHTML = h; }, 250)}; }
  const nextOpen = (r, c) => done(r, c) && pairs().some(([a, b]) => !done(a, b));
  /* only one bench is open on a page (the grid tapped last), so ids like #bScene and #bobs stay unique */
  const mine = () => { const b = S().bench; return !b._active || b._active === cfg.key; };
  function render(el, intro){ const g = G(), cur = mine() && g.cur && g.cur.split('|'), r = cur && cfg.rows.find(x => x.id === cur[0]), c = cur && cfg.cols.find(x => x.id === cur[1]);
    el.innerHTML = (intro || '') + pickHTML() + (r && c ? benchHTML(r, c) : `<p class="tip">Tap a <b>+</b> square to start that test: the row is the sample, the column is the test.</p>`);
    wire(el, r, c); }
  /* redraw only the picture (each drop or tap), so the button under the finger stays */
  function repaint(r, c, tilt){ const sc = document.getElementById('bScene'); if (!sc) return; const lk = lookNow(r, c, rec(r, c), kid(r, c)); if (tilt && !L.reduceMotion()) lk.tubes = (lk.tubes || []).map(t => t && Object.assign({}, t, {tilt}));
    const h = scene(lk), sv = sc.querySelector(':scope > svg'); if (sv) sv.outerHTML = h; else sc.innerHTML = h; }
  function rer(){ const y = scrollY; L.render(); scrollTo(0, y); }
  /* hands-on picture (Lab.scene): tap the tubes to do the step in front of you, drag the named reagent bottle onto the tube,
     tap the water bath to wait. Each one presses the same button in the step list, so the keyboard path is unchanged. */
  function hands(el, s, R){ const sc = el.querySelector('#bScene'); if (!sc || !L.scene || !GEO || !s) return; const T = GEO.tubes; if (!T.length && !GEO.bath) return;
    const tb = T.length ? (() => { const xs = T.map(b => b[0]), x1 = Math.max(...T.map(b => b[0] + b[2])); return [Math.min(...xs), T[0][1], x1 - Math.min(...xs), T[0][3]]; })() : null;
    const items = [], lab = (s.label || '').toLowerCase();
    if (s.kind === 'drops' || s.kind === 'mix' || s.tap){ const btn = s.tap || (s.kind === 'mix' ? '[data-btap]' : '[data-bdrop]'), verb = s.kind === 'mix' ? 'tap to mix' : 'tap to add';
      if (s.kind !== 'mix') GEO.bottles.forEach(b => { if (!b.lab || named(b.lab, lab)) items.push({box: b.box, label: b.lab, tap: btn, verb, below: true, nolab: true}); });
      if (tb) items.push({box: tb, label: 'Tube', tap: btn, verb, inside: true}); }
    else if (s.kind === 'do'){ const bt = GEO.bottles.find(b => b.lab && lab.includes(b.lab.toLowerCase().replace(/[^a-z0-9₀-₉ ]/gi, '').trim()));
      if (bt && tb) items.push({box: bt.box, label: bt.lab, drag: [{to: tb, btn: '[data-bdo]', label: 'the tube'}], below: true});
      if (tb) items.push({box: tb, label: 'Tube', tap: '[data-bdo]', verb: 'tap to do this step', inside: true}); }
    else if (s.kind === 'wait'){ const z = GEO.bath || tb; if (z) items.push({box: z, label: GEO.bath ? 'Water bath' : 'Tube', tap: '[data-bclk]', verb: 'tap to start or pause the clock', inside: !GEO.bath});
      if (GEO.bath && GEO.bathTube) items.push({box: GEO.bathTube, label: 'Tube', tap: '[data-bnext]', verb: 'tap to take it out'}); }
    L.scene(sc, items); }
  function wire(el, r, c){ const g = G();
    el.querySelectorAll('[data-bcell]').forEach(b => b.onclick = () => { clockStop(); g.cur = b.dataset.bcell; S().bench._active = cfg.key; L.save(); rer(); const sc = document.getElementById('bScene'); if (sc && sc.getBoundingClientRect().top > innerHeight * .6) sc.scrollIntoView({block: 'start', behavior: L.reduceMotion() ? 'auto' : 'smooth'}); });
    if (!r || !c) return; const R = rec(r, c), st = stepsOf(r, c);
    const adv = () => { R.at++; L.save(); rer(); };
    el.querySelectorAll('[data-bdo]:not([hidden])').forEach(b => b.onclick = () => { const s = st[+b.dataset.bdo]; R.done[s.id] = true; L.announce(s.label + ': done.'); adv(); });
    /* test script only: the hidden button does the step the way the procedure says */
    el.querySelectorAll('button[hidden][data-bdo]').forEach(b => b.onclick = () => { const s = st[+b.dataset.bdo]; if (s.kind === 'drops') R.val[s.id] = s.n; else if (s.vals) R.val[s.id] = s.vals[0]; R.done[s.id] = true; adv(); });
    const slip = t => { R.slip = t; const n = `${r.name} (${c.name}): ${t}`; if (!L.S.notes.includes(n)) L.S.notes.push(n); };
    el.querySelectorAll('[data-bdrop]').forEach(b => { const s = st[+b.dataset.bdrop]; let acc = 0; const one = () => { if ((R.val[s.id] || 0) >= 60) return; R.val[s.id] = (R.val[s.id] || 0) + 1; L.save(); repaint(r, c); const x = el.querySelector('[data-bstop]'); if (x) x.disabled = false; };
      L.hold(b, {start: () => { acc = 0; one(); }, tick: dt => { acc += dt; if (acc > .4){ acc -= .28; one(); } }}); });
    el.querySelectorAll('[data-btap]').forEach(b => b.onclick = () => { const s = st[+b.dataset.btap]; R.mix = R.mix || {}; const n = R.mix[s.id] = (R.mix[s.id] || 0) + 1; L.save(); repaint(r, c, n % 2 ? 5 : -5); setTimeout(() => { if (R.at === +b.dataset.btap && b.isConnected) repaint(r, c); }, 130);
      const w = el.querySelector('[data-bmix]'); if (w) w.textContent = mixWord(s, R); if (!s.vals && n >= (s.need || 8)){ R.done[s.id] = true; L.announce('Mixed.'); adv(); } });
    el.querySelectorAll('[data-bstop]').forEach(b => b.onclick = () => { const s = st[+b.dataset.bstop];
      if (s.kind === 'drops'){ const q = R.val[s.id] || 0; if (!q) return; if (Math.abs(q - s.n) > Math.max(1, s.n * .2)) slip(`You added ${q} ${q === 1 ? 'drop' : 'drops'}. The procedure says ${s.n}.`); L.announce(`You added ${q} drops.`); }
      else R.val[s.id] = ((R.mix || {})[s.id] || 0) >= (s.need || 8) ? s.vals[0] : s.vals[1];
      R.done[s.id] = true; adv(); });
    const rk = el.querySelector('.rackbox'); if (rk) rk.ontoggle = () => { G().rackShut = !rk.open; L.save(); };
    el.querySelectorAll('[data-bpick]').forEach(b => b.onclick = () => { const s = st[+b.dataset.bpick]; R.val[s.id] = s.choices[+b.dataset.bv][1]; R.done[s.id] = true; adv(); });
    el.querySelectorAll('[data-bwait]').forEach(b => b.onclick = () => { const s = st[+b.dataset.bwait]; R.t[s.id] = (R.t[s.id] || 0) + s.secs; L.save(); rer(); });
    el.querySelectorAll('[data-bclk]').forEach(b => b.onclick = () => { const i = +b.dataset.bclk; if (CLK && CLK.k === kid(r, c) && CLK.i === i){ clockStop(); L.announce('Clock paused at ' + fmtT(R.t[st[i].id] || 0) + '.'); } else { clockStart(r, c, i); L.announce('Clock running.'); } rer(); });
    el.querySelectorAll('[data-bnext]').forEach(b => b.onclick = () => { clockStop(); const s = st[+b.dataset.bnext]; R.done[s.id] = true; adv(); });
    const ta = document.getElementById('bobs'); if (ta){ ta.onpaste = e => { e.preventDefault(); L.toast('Pasting is off here. Type what you saw in your own words.'); }; ta.ondrop = e => e.preventDefault();
      ta.oninput = () => { const was = done(r, c); R.obs = ta.value; L.save(); const m = obsMiss(r, c), p = document.getElementById('bmiss'), rb = document.getElementById('bres'); if (p) p.innerHTML = m ? '👉 ' + m : '✅ Saved.'; if (rb) rb.hidden = !!m; clearTimeout(ta.t); ta.t = setTimeout(() => L.announce(m ? m : 'Saved. Now call the result.'), 1500);
        if (done(r, c) !== was){ const pos = ta.selectionStart; rer(); const t2 = document.getElementById('bobs'); if (t2){ t2.focus({preventScroll: true}); try { t2.setSelectionRange(pos, pos); } catch (e) {} } } }; }
    L.wireCalc(el);
    const rd = el.querySelector('[data-bredo]'); if (rd) rd.onclick = () => { if (!confirm('Empty this tube and do the test again? Your observation is kept. If the new tube shows something different, you call the result again.')) return; clockStop(); Object.assign(R, {done: {}, val: {}, t: {}, mix: {}, slip: '', at: 0, redone: true}); L.save(); rer(); };
    hands(el, st[R.at], R);
    const nx = el.querySelector('[data-bnextcell]'); if (nx) nx.onclick = () => { const p = pairs().find(([a, b]) => !done(a, b)); if (p){ S().bench._active = cfg.key; g.cur = p[0].id + '|' + p[1].id; L.save(); rer(); } }; }
  /* report table: one row per sample, one column per test: the student's observation and call */
  function table(){ return `<table><thead><tr><th>Sample</th>${cfg.cols.map(c => `<th>${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${cfg.rows.map(r => `<tr><th>${esc(r.name)}</th>${cfg.cols.map(c => {
      if (cfg.skip && cfg.skip(r, c)) return '<td>—</td>'; const R = rec(r, c), k = kid(r, c);
      return `<td>${esc(R.obs || '').replace(/\n/g, '<br>') || '—'}${L.S.calc.v[k] ? `<br><b>${esc(L.S.calc.v[k])}</b>${L.SA(k)}` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`; }
  const payload = () => Object.fromEntries(pairs().map(([r, c]) => [r.id + '|' + c.id, {obs: rec(r, c).obs, call: L.S.calc.v[kid(r, c)] || '', val: rec(r, c).val, t: rec(r, c).t}]));
  return {calc, render, done: (r, c) => done(r, c), allDone, table, payload, rec, pairs, kid, obsOK, benchDone}; }

/* ---------------- a report-sheet table of checked choices ----------------
   cfg = {key, rows: [{id, name}], cols: [{id, name, choice: [...] or (row) => [...], want: (row) => value, hints: (row) => [...], open: (row) => bool,
     why: {'wrong choice': 'why it is wrong'} or (row) => {...}, right: (row) => 'why the right answer is right'}]}
   together: true = one button checks all the answers at once, and a wrong set does not say which answer is wrong (for naming an unknown).
   Every cell is a Lab choice box with the 3-try rule. Returns {calc, html(only), wire(el), done(), table()}; html(['rowId', …]) draws only those rows,
   so a Questions station can keep its menus and written answers in question order. */
function choiceTable(cfg){ const L = Lab, kid = (r, c) => `${cfg.key}_${r.id}_${c.id}`, calc = {};
  cfg.rows.forEach(r => cfg.cols.forEach(c => { if (c.skip && c.skip(r)) return; calc[kid(r, c)] = {lab: `${r.name}: ${c.name}`, choice: typeof c.choice === 'function' ? c.choice(r) : c.choice, want: () => c.want(r),
    choiceHint: c.choiceHint || 'Not quite. Tap 💡 Hint.', why: c.why ? () => (typeof c.why === 'function' ? c.why(r) : c.why) : null, right: c.right ? () => c.right(r) : '', hints: () => c.hints ? c.hints(r) : ['Look at your observations and 📋 References.']}; }));
  const cells = () => cfg.rows.flatMap(r => cfg.cols.filter(c => !(c.skip && c.skip(r))).map(c => kid(r, c)));
  /* together: the open menus have one Check button. L.S.together[key] = {n: wrong checks, first: the first wrong set, h: hints used, msg} */
  const TG = () => { const s = L.S; s.together = s.together || {}; return s.together[cfg.key] = s.together[cfg.key] || {n: 0, first: null, h: 0, msg: ''}; }, left = () => cells().filter(k => !L.cdone(k));
  const openCell = (k, name) => { const ch = calc[k].choice, ord = ch.length < 3 ? ch.map((_, i) => i) : L.order(ch.length, 'c|' + k), v = L.S.calc.v[k];
    return `<div class="crow"><div><label for="c_${k}">${name}</label><select class="num" id="c_${k}"><option value="">choose…</option>${ord.map(j => `<option ${v === ch[j] ? 'selected' : ''}>${esc(ch[j])}</option>`).join('')}</select></div><button type="button" hidden data-ck="${k}">check</button><button type="button" hidden data-cs="${k}">show</button></div>`; };
  const cell = (r, c) => cfg.together && !L.cdone(kid(r, c)) ? openCell(kid(r, c), c.name) : L.cInput(kid(r, c), c.name);
  const foot = () => { if (!cfg.together || !left().length) return ''; const T = TG(); return `<div class="btnrow"><button type="button" class="btn go" data-tg="check">Check my answers together</button><button type="button" class="btn hint" data-tg="hint">💡 Hint</button>${T.n >= 3 ? '<button type="button" class="btn show" data-tg="show">👀 Show answers</button>' : ''}</div><div data-tgm="1">${T.msg || ''}</div>`; };
  function wireTG(el){ el.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { const T = TG(), C = L.S.calc, act = b.dataset.tg, ks = left(), press = a => ks.forEach(k => { const x = document.querySelector(`#station [data-${a}="${k}"]`); if (x) x.click(); });
      ks.forEach(k => { const s = document.getElementById('c_' + k); if (s) C.v[k] = s.value; });
      if (act === 'show'){ T.msg = ''; press('cs'); return; }
      if (act === 'hint'){ const H = ks.flatMap(k => calc[k].hints()); T.h = Math.min(H.length, T.h + 1); ks.forEach(k => { C.h[k] = (C.h[k] || 0) + (k === ks[0] ? 1 : 0); }); T.msg = `<div class="hintbox">${H.slice(0, T.h).join('<br>')}${T.h < H.length ? '<br><small>Tap 💡 Hint again for the next step.</small>' : ''}</div>`; }
      else if (ks.some(k => !C.v[k])) T.msg = L.fb('Answer every question first. They are checked together.', 'warn');
      else { const bad = ks.filter(k => C.v[k] !== calc[k].want()); if (!bad.length){ T.msg = ''; press('ck'); return; }
        T.n++; if (!T.first) T.first = Object.fromEntries(ks.map(k => [k, C.v[k]])); bad.forEach(k => { C.tries[k] = (C.tries[k] || 0) + 1; C.tried[k] = true; });
        T.msg = L.fb('Not all of these answers fit your results. Look at your results again, and change what does not fit.' + (T.n >= 3 ? '<br><small>Still stuck? Tap 👀 Show answers. Your report will say you used it.</small>' : ''), 'bad'); }
      L.save(); const y = scrollY; L.render(); scrollTo(0, y); L.announce(T.msg); const f = document.querySelector(`#station [data-tg="${act}"]`); if (f) f.focus({preventScroll: true}); }); }
  const tgNote = () => { const T = cfg.together && L.S.together && L.S.together[cfg.key]; return T && T.n ? `<p>Checked together: ${T.n} wrong ${T.n === 1 ? 'check' : 'checks'}. First answers: ${cfg.rows.flatMap(r => cfg.cols.filter(c => T.first[kid(r, c)]).map(c => `${esc(cfg.rows.length > 1 ? r.name : c.name)} <b>${esc(T.first[kid(r, c)])}</b>`)).join('; ')}.</p>` : ''; };
  const html = only => cfg.rows.filter(r => !only || only.includes(r.id)).map(r => `<div class="qbox"><b>${esc(r.name)}</b>${r.note ? `<p class="tip" style="margin:2px 0">${r.note}</p>` : ''}${cfg.cols.map(c => (c.skip && c.skip(r)) || (c.open && !c.open(r)) ? '' : cell(r, c)).join('')}</div>`).join('') + foot();
  const table = () => `<table><thead><tr><th></th>${cfg.cols.map(c => `<th>${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${cfg.rows.map(r => `<tr><th>${esc(r.name)}</th>${cfg.cols.map(c => c.skip && c.skip(r) ? '<td>—</td>' : `<td>${esc(L.S.calc.v[kid(r, c)] || '—')}${L.SA(kid(r, c))}</td>`).join('')}</tr>`).join('')}</tbody></table>` + tgNote();
  return {calc, html, wire: el => { L.wireCalc(el); if (cfg.together) wireTG(el); }, done: () => cells().every(L.cdone), table, kid}; }

/* ---------------- waste sorting (the manual's four containers + trash) ----------------
   Dr. Dan's rule: halogenated = organic halides and Br₂/I₂ solutions only; non-halogenated organic = any tube with organic compounds
   (even with acid or metal ions mixed in); aqueous = other dissolved chemicals in water, soluble metals included; solid = solids.
   items: [{id, q: 'A test tube from the bromine test', want: 'hal'|'non'|'aq'|'solid'|'trash'|'drain', why: {container: 'why that is wrong'}}]
   Returns {html(), wire(el, rerender), done(), list()} ; state in S().waste[key] */
const BINS = {hal: 'Halogenated waste', non: 'Non-halogenated organic waste', aq: 'Aqueous waste', solid: 'Solid waste', trash: 'Trash', drain: 'Down the drain', glass: 'Broken glass box', bench: 'Bench waste beaker (hood)', lfi: 'Container labeled “Leftover Iodine”'};
const BINWHY = {hal: 'Halogenated waste is only for halogen compounds: organic halides (like CH₂Cl₂) and Br₂ or I₂ solutions.', non: 'Non-halogenated organic waste is for organic solvents and the organic compounds tested in them, even with HCl or a metal reagent added, as long as no halogen compound is in the tube.',
  aq: 'Aqueous waste is for chemicals dissolved in water with no organic compound: acids, bases and dissolved metal salts.', solid: 'Solid waste is for solid chemicals and solids with chemicals on them. Used pH and litmus paper, and paper, gloves and cloth with nothing hazardous on them, go in the trash.', trash: 'The trash is only for used pH and litmus paper, and paper, gloves, tape and cloth with no hazardous chemical on them.', drain: 'Only what the manual’s Waste Instructions list goes down the drain, with plenty of water.', glass: 'The broken glass box is only for glass: capillaries, pipets and broken glassware.'};
function waste(cfg){ const L = Lab, st = () => { const s = L.S; s.waste = s.waste || {}; return s.waste[cfg.key] = s.waste[cfg.key] || {ok: {}, miss: {}}; }, bins = cfg.bins || ['hal', 'non', 'aq', 'solid', 'trash'];
  const plain = t => t.replace(/<[^>]+>/g, ''), cur = () => cfg.items.find(it => !st().ok[it.id]);
  const btns = it => { const W = st(), ok = W.ok[it.id]; return `<div class="chips" role="group" aria-label="${esc(plain(it.q))}">${bins.map(b => `<button type="button" class="btn ${ok && b === it.want ? 'sel' : ''}" data-wst="${it.id}|${b}" ${ok ? 'disabled' : ''}>${ok && b === it.want ? '✓ ' : ''}${BINS[b]}</button>`).join('')}</div>`; };
  /* the waste bench: carry the thing in front of you to a container (drag, or use the buttons). Items with rinse: true get a first rinse, poured into the same container. */
  const COL = {hal: '#f59e0b', non: '#dc2626', aq: '#2563eb', solid: '#7c3aed', trash: '#64748b', drain: '#0e7490', glass: '#475569', bench: '#0f766e', lfi: '#92400e'}, SHORT = {hal: ['Halogenated'], non: ['Non-', 'halogenated', 'organic'], aq: ['Aqueous'], solid: ['Solid'], trash: ['Trash'], drain: ['Drain'], glass: ['Broken glass'], bench: ['Bench beaker'], lfi: ['Leftover', 'iodine']};
  const pic = it => { const K = Art.kit(), W = 420, H = 222, by = 176, n0 = bins.length, w = Math.min(70, (W - 96) / n0 - 8); geo = [];
    let s = K.room(W, H, by); const paper = it.want === 'trash' || it.want === 'solid' || it.want === 'glass';
    s += paper ? K.shadow(42, by, 22, 3) + `<path d="M22 ${by - 2} L28 ${by - 30} L52 ${by - 34} L62 ${by - 4} Z" fill="#fff" stroke="#94a3b8"/><path d="M30 ${by - 20} L54 ${by - 24}" stroke="#cbd5e1" stroke-width="2"/>` : tube(K, {x: 26, top: by - 106, bot: by - 4, w: 32, px: 13, layers: [{mL: 2.4, c: it.c || '#cbd5b1', op: .7}], label: ''});
    bins.forEach((b, i) => { const x = 92 + i * ((W - 96) / n0), h = b === 'drain' ? 34 : 74, y = by - h; geo.push([b, [x - 2, y - 8, w + 4, h + 10]]);
      s += K.shadow(x + w / 2, by, w * .5, 3) + (b === 'drain' ? `<path d="M${n(x)} ${y} H${n(x + w)} L${n(x + w - 6)} ${by} H${n(x + 6)} Z" fill="#dbe4ea" stroke="#64748b"/><path d="M${n(x + w / 2)} ${y} v-26 h14 v8" fill="none" stroke="#94a3b8" stroke-width="5"/>`
        : `<rect x="${n(x)}" y="${y}" width="${n(w)}" height="${h}" rx="${b === 'trash' || b === 'glass' ? 3 : 9}" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>${b === 'trash' || b === 'glass' ? `<rect x="${n(x - 2)}" y="${y - 4}" width="${n(w + 4)}" height="8" rx="3" fill="#475569"/>` : `<rect x="${n(x + w / 2 - 9)}" y="${y - 9}" width="18" height="10" rx="2" fill="${COL[b]}"/>`}<rect x="${n(x + 3)}" y="${y + 22}" width="${n(w - 6)}" height="${h - 34}" rx="2" fill="${COL[b]}"/>`);
      (SHORT[b] || [BINS[b]]).forEach((t, k) => { s += `<text x="${n(x + w / 2)}" y="${by + 14 + k * 11}" text-anchor="middle" font-size="${n0 > 4 ? 8.5 : 9.5}" font-weight="700" fill="#1e293b">${esc(t)}</text>`; }); });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Waste containers on the bench: ${bins.map(b => BINS[b]).join(', ')}.">${K.defs()}${s}</svg>`; };
  let geo = [];
  const html = () => { const W = st(), c = cur(); return cfg.items.filter(it => W.ok[it.id]).map(it => `<div class="qbox"><b>${it.q}</b>${L.fb('✅ ' + BINS[it.want] + (it.because ? ': ' + it.because : '.'), 'good')}</div>`).join('')
      + (c ? `<div class="qbox"><b>In front of you: ${c.q}</b><div class="scene wastescene" style="max-width:560px;margin:8px 0">${pic(c)}</div>${(W.pour || {})[c.id] ? `<p class="tip" style="margin:4px 0">It is empty now, but there is still a film of chemical on the glass.</p><div class="btnrow"><button type="button" class="btn go" data-wrin="${c.id}">Rinse it with a little water, and pour the rinse into the same container</button></div>` : `<p class="tip" style="margin:4px 0">Drag it to a container, or use the buttons.</p>${btns(c)}`}<div>${W.miss[c.id] && !(W.pour || {})[c.id] ? L.fb(W.miss[c.id], 'warn') : ''}</div></div>` : ''); };
  const wire = (el, rer) => { const say = it => L.announce('✅ ' + BINS[it.want] + (it.because ? ': ' + it.because : '.'));
    el.querySelectorAll('[data-wst]').forEach(b => b.onclick = () => { const [id, bin] = b.dataset.wst.split('|'), it = cfg.items.find(x => x.id === id), W = st();
      if (bin === it.want){ if (it.rinse && !L.isAuto()){ W.pour = W.pour || {}; W.pour[id] = 1; } else W.ok[id] = 1; }
      else { W.miss[id] = ((it.why && it.why[bin]) || BINWHY[bin]) + ' Which container is right instead?'; L.S.notes.push(`Waste: first chose “${BINS[bin]}” for ${plain(it.q).replace(/^[A-Z](?=[a-z])/, ch => ch.toLowerCase())}.`); }
      L.save(); rer(); if (W.ok[id]) say(it); else L.announce((W.pour || {})[id] ? 'Poured. Now rinse it.' : W.miss[id]); });
    el.querySelectorAll('[data-wrin]').forEach(b => b.onclick = () => { const it = cfg.items.find(x => x.id === b.dataset.wrin); st().ok[it.id] = 1; L.save(); rer(); say(it); });
    const sc = el.querySelector('.wastescene'), c = cur(); if (sc && c && L.scene && !(st().pour || {})[c.id]) L.scene(sc, [{box: [16, 66, 56, 110], label: '', drag: geo.map(([b, to]) => ({to, btn: `[data-wst="${c.id}|${b}"]`, label: ''})), inside: true}]); };
  return {html, wire, done: () => cfg.items.every(it => st().ok[it.id]), list: () => cfg.items.map(it => `${it.q.replace(/<[^>]+>/g, '')} → ${BINS[it.want]}`)}; }

/* ---------------- get dressed for lab ----------------
   gear({gloves: 'why this lab asks for gloves' or false}) : the student picks what to wear or put away before the first bench step.
   Returns {html(), wire(el, rerender), done()}. Work saved before this existed counts as done. */
const GEAR = [['gog', '🥽', 'Chemical splash goggles'], ['coat', '🥼', 'Lab coat'], ['shoe', '👟', 'Closed shoes, legs covered'], ['hair', '🎀', 'Long hair tied back'], ['phone', '📵', 'Phone and earbuds put away'], ['drink', '🚰', 'Water bottle on the bench'], ['sand', '🩴', 'Sandals'], ['lens', '🕶️', 'Sunglasses for eye protection']];
const GEARNO = {drink: 'No food or drink in the lab, even water.', sand: 'Sandals leave your feet open to spills and broken glass.', lens: 'Only chemical splash goggles seal around your eyes.'};
function gear(cfg = {}){ const L = Lab, items = GEAR.concat([['glove', '🧤', 'Gloves']]), st = () => L.S.gear = L.S.gear || {on: {}, msg: ''}, need = id => id === 'glove' ? !!cfg.gloves : !GEARNO[id];
  const done = () => !!(L.S.gear && L.S.gear.ok) || !!(L.S.bench && Object.values(L.S.bench).some(g => g && g.rec && Object.values(g.rec).some(R => R.at > 0)));
  const html = () => { const G = st(), d = done(); return `<div class="qbox"><b>Get ready to go in</b><p class="tip" style="margin:2px 0 6px">Tap everything you need for this lab.</p><div class="gearrow" role="group" aria-label="Get ready for lab">${order(items.length, 'gear').map(i => items[i]).map(([id, ic, t]) => `<button type="button" class="btn gear ${G.on[id] ? 'sel' : ''}" data-gear="${id}" aria-pressed="${!!G.on[id]}" ${d ? 'disabled' : ''}><span aria-hidden="true">${ic}</span>${esc(t)}</button>`).join('')}</div>
     ${d ? L.fb('✅ You are ready. Come in.' + (cfg.gloves ? ' ' + cfg.gloves : ''), 'good') : `<div class="btnrow"><button type="button" class="btn go" data-gearin="1">Enter the lab</button></div>${G.msg ? L.fb(G.msg, 'warn') : ''}`}</div>`; };
  const wire = (el, rer) => { el.querySelectorAll('[data-gear]').forEach(b => b.onclick = () => { const G = st(), id = b.dataset.gear; if (G.on[id]) delete G.on[id]; else G.on[id] = 1; G.msg = ''; L.save(); rer(); });
    el.querySelectorAll('[data-gearin]').forEach(b => b.onclick = () => { const G = st(), bad = items.find(([id]) => G.on[id] && !need(id)), miss = items.find(([id]) => need(id) && !G.on[id]);
      if (L.isAuto()) G.ok = 1; else if (bad) G.msg = GEARNO[bad[0]] || 'This lab does not ask for gloves. Leave them in the box.'; else if (miss) G.msg = 'Look in the mirror: something is still missing. Check the safety rules at the front of your manual.'; else G.ok = 1;
      if (!G.ok && !G.told){ G.told = 1; L.S.notes.push('Gear: stopped at the door the first time.'); } L.save(); rer(); L.announce(G.ok ? 'You are ready. Come in.' : G.msg); }); };
  return {html, wire, done}; }

/* ---------------- set up and check a water bath ----------------
   bathSet({key, lo, hi, about: 'about 60 °C', text: 'what the manual says to do', old: () => true for work saved before this card}) :
   the student heats the water, reads the thermometer, and decides when it is ready. Returns {html(), wire(el, rerender), done(), T()}. State in S().baths[key] */
function bathSet(cfg){ const L = Lab, st = () => { const s = L.S; s.baths = s.baths || {}; return s.baths[cfg.key] = s.baths[cfg.key] || {T: 22, ok: false, msg: ''}; }, sel = `bath_${cfg.key}`;
  const done = () => { const B = (L.S.baths || {})[cfg.key]; return !!(B && B.ok) || !!(cfg.old && cfg.old()); };
  const html = () => { const B = st(), K = Art.kit(), art = K.room(300, 236, 206) + (cfg.hood === false ? '' : K.fumeHood(6, 6, 288, 200)) + bath(K, 150, 206, B.T, {w: 120, h: 84}),
      svg = `<svg viewBox="0 0 300 236" role="img" aria-label="Water bath on a hot plate. The thermometer reads ${Math.round(B.T)} degrees Celsius.">${K.defs()}${art}</svg>`;
    return `<div class="bench" id="${sel}"><div class="scene">${svg}</div><div class="ctl"><p>${cfg.text}</p><div class="btnrow"><button type="button" class="btn go" data-bh="u">🔥 Heat for 1 min</button><button type="button" class="btn" data-bh="d">Turn it down for 1 min</button><button type="button" class="btn primary" data-bh="k">The bath is ready</button></div>${B.msg ? L.fb(B.msg, 'warn') : ''}</div></div>`; };
  const wire = (el, rer) => { const box = el.querySelector('#' + sel); if (!box) return; const B = st(), mid = (cfg.lo + cfg.hi) / 2;
    box.querySelectorAll('[data-bh]').forEach(b => b.onclick = () => { const k = b.dataset.bh; B.msg = '';
      if (k === 'u') B.T = Math.min(98, B.T + (L.isAuto() ? mid - B.T : B.T < cfg.lo - 12 ? 9 : 4)); else if (k === 'd') B.T = Math.max(22, B.T - 3);
      else if (B.T >= cfg.lo && B.T <= cfg.hi) B.ok = true; else { B.msg = `Read the thermometer again. The bath is too ${B.T < cfg.lo ? 'cool' : 'hot'}. You need ${cfg.about}.`; if (!B.told){ B.told = 1; L.S.notes.push(`Water bath (${cfg.about}): called it ready at ${Math.round(B.T)} °C the first time.`); } }
      L.save(); rer(); L.announce(B.ok ? 'The bath is ready.' : B.msg || `The thermometer reads ${Math.round(B.T)} °C.`); });
    L.scene(box.querySelector('.scene'), [{box: [80, 184, 140, 26], label: 'Hot plate', tap: `#${sel} [data-bh="u"]`, verb: 'tap to heat 1 min'}]); };
  return {html, wire, done, T: () => Math.round(((L.S.baths || {})[cfg.key] || {}).T || (cfg.lo + cfg.hi) / 2)}; }

return {nDrops, bathSet, tube, tubeD, bath, bottle, scene, litmus, lamp, grid, choiceTable, waste, gear, BINS, hr};
})();

/* FCC CHEM 3B Virtual Lab Hub: shared buret (needs art.js and lab.js first). Global: Buret.
   The buret is a plain object the lab keeps in its saved state:
     b = {R: reading at the meniscus (mL, 0 at the top), c: strength of the liquid inside (any unit per mL), film: strength of the wall film,
          filled, fills, bubble: mL of air in the tip (0 = none), funnel: true while a funnel sits in the top}
   Physics:
     Buret.vol(R)                 mL inside from the meniscus to the tip (25-mL buret, 2.0 mL below the 25 line)
     Buret.primeFilm(film, c)     the wall film after a 3-mL prime with titrant of strength c (a washed buret holds 0.5 mL of water)
     Buret.firstFill(b, c, R)     first fill to reading R: the titrant mixes with the film; a random air bubble sits in the tip
     Buret.refill(b, c, R)        top up to reading R (mixes with what is left)
     Buret.flow(b, dv, fast)      deliver dv mL; on a fast flow a tip bubble shoots out (the reading jumps by its volume). Returns
                                  {bubbleOut: mL that left as air, delivered: mL of titrant, amount: dv × c (what went into the flask)}
   Picture:
     Buret.scene(b, o) → full <svg> (360 × 440): bench, stand, clamp, 25-mL buret with its scale, the liquid, tip bubble, funnel, stopcock,
       a falling drop or a stream, and the titrant bottle. o = {color: titrant color, open, slow, drop (show one falling drop),
       label: ['Iodine', 'solution'] for the bottle, flask: (K, g) => svg drawn under the tip (g = {x: 173, y: 414}) or null for a waste beaker,
       note: text chip near the top, alt: the aria-label text}
   Written for Fresno City College CHEM 3B by Dr. Dan Kwasniewski. */
'use strict';
const Buret = (() => {
const W0 = 0.5, TIPV = 2.0, SIZE = 25;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const vol = R => SIZE - R + TIPV;
const primeFilm = (film, c) => (film * W0 + c * 3) / (W0 + 3);
function firstFill(b, c, R, bubble){ const V = vol(R); b.c = (b.film * W0 + c * (V - W0)) / V; b.R = R; b.filled = true; b.fills = 1;
  b.bubble = bubble != null ? bubble : +(0.12 + Math.random() * 0.18).toFixed(3); }
function refill(b, c, R){ if (R >= b.R) return; const Vold = vol(b.R), add = b.R - R; b.c = (b.c * Vold + c * add) / (Vold + add); b.R = R; b.fills = (b.fills || 0) + 1; }
function flow(b, dv, fast){ let out = 0; if (fast && b.bubble > 0){ out = b.bubble; b.R += b.bubble; b.bubble = 0; }
  b.R = +(b.R + dv).toFixed(4); return {bubbleOut: out, delivered: dv, amount: dv * b.c}; }
function scene(b, o = {}){ const y = r => 34 + r * 10.4, K = Art.kit(), C = o.color || '#9a4a17', esc = Lab.esc;
  let s = K.room(360, 440, 420);
  s += K.shadow(244, 420, 80, 3) + K.rod(262, 8, 412, 7) + K.base(150, 410, 150, 10) + K.bar(180, 116, 80, 7) + K.boss(257, 111, 17, 17) + K.jaw(173, 110, 14, 19);
  if (b.filled){ s += K.liquid({xL: 167, xR: 179, y: y(clamp(b.R, -1.6, 26.4)), yb: 316, c: C, op: .82, d: 1.8, stroke: Art.dark(C, .5), sw: 1});
    s += `<path d="M169 326 L171.5 348 H174.5 L177 326 Z" fill="${b.bubble > 0 ? '#fff' : K.liq(C, .82)}"/>`;
    if (b.bubble > 0) s += `<ellipse cx="173" cy="338" rx="2.2" ry="5" fill="#fff" stroke="#64748b" stroke-width=".8"/>`; }
  s += K.glass('M166 14 V316 H180 V14', {sw: 1.4}) + K.rim(165.3, 180.7, 14, {sw: 2.2}) + K.hl(168.6, 18, 312, 2, .85);
  for (let r = 0; r <= SIZE; r++){ const yy = y(r); s += `<line x1="166" x2="${r % 5 ? 170 : 174}" y1="${yy}" y2="${yy}" stroke="#22303c" stroke-width="${r % 5 ? .75 : 1}"/>`; if (r % 5 === 0) s += `<text x="161" y="${yy + 3.5}" font-size="10" font-weight="600" text-anchor="end" fill="#22303c">${r}</text>`; }
  if (b.funnel) s += `<path d="M154 0 H192 L176 13 V22 H170 V13 Z" fill="${K.glassFill()}" stroke="#5b7184" stroke-width="1.2"/>`;
  s += K.stopcock({cx: 173, y: 316, w: 20, h: 10, open: !!o.open, lo: 30, lc: 46, t: 5}) + K.glass('M168 326 L171 349 H175 L178 326', {sw: 1.3});
  if (o.drop || (o.open && o.slow)) s += `<ellipse cx="173" cy="358" rx="2" ry="3" fill="${K.liq(C)}" stroke="#64748b" stroke-width=".6"/>`;
  if (o.open && !o.slow) s += `<rect x="172" y="349" width="2" height="30" fill="${C}" opacity=".8"/>`;
  if (o.flask) s += o.flask(K, {x: 173, y: 414});
  else s += K.shadow(173, 416, 32, 2.5) + K.glass('M142 369 L145 372 V414 Q145 416 147 416 H199 Q201 416 201 414 V372 L204 369', {sw: 1.5}) + K.hl(148.5, 376, 412, 2.2, .75) + K.label(173, 404, 'waste');
  const lab = o.label || ['Titrant', ''];
  s += K.shadow(44, 416, 26, 2.5) + `<path d="M30 340 h28 v-10 h-6 v-8 h-16 v8 h-6 z" fill="#3b2a1a" stroke="#1f160e"/><rect x="22" y="340" width="44" height="76" rx="6" fill="${K.liq(Art.dark(C, .35), .95)}" stroke="#2b1708" stroke-width="1.4"/>` + K.hl(26, 346, 410, 2.4, .6) + `<rect x="26" y="362" width="36" height="24" rx="2" fill="#fff" stroke="#94a3b8"/><text x="44" y="373" font-size="8" font-weight="700" text-anchor="middle" fill="#111">${esc(lab[0])}</text><text x="44" y="382" font-size="7" text-anchor="middle" fill="#111">${esc(lab[1] || '')}</text>`;
  if (o.note) s += K.label(250, 60, o.note, {fs: 9.5});
  return `<svg viewBox="0 0 360 440" role="img" aria-label="${esc(o.alt || '25-mL buret on a stand.')}">${K.defs()}${s}</svg>`; }
return {vol, primeFilm, firstFill, refill, flow, scene, W0, TIPV, SIZE};
})();

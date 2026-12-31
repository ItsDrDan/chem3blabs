/* FCC CHEM 3B Virtual Lab Hub: shared lab kit (global LabKit), used by labs e09, e10 and e11:
     LabKit.Flow(cfg)     a numbered list of bench steps (do / pick / wait / custom) for stations that are not samples × tests grids
     LabKit.ph            universal pH paper: the paper shows the chart color nearest the true pH; chart and strip pictures
     LabKit.TLC           thin-layer chromatography: solvent front (Lucas-Washburn: height² ∝ time), spots at Rf × distance, mistakes
                       (origin below the solvent, overloading, under-loading, ink line, fingerprints, front run off the top, front marked late),
                       plate and developing-chamber pictures, and a magnified ruler the student reads (0 at the plate edge or at the origin).
   Needs art.js, lab.js and bench.js first. Written for Fresno City College CHEM 3B by Dr. Dan Kwasniewski. */
'use strict';
const LabKit = (() => {
const L = Lab, esc = L.esc, n = v => +(+v).toFixed(2), hr = Bench.hr;
const rer = () => { const y = scrollY; L.render(); scrollTo(0, y); };
const fmt = (v, u) => u === 'min' ? `${+(+v).toFixed(1)} min` : u === 'drop' ? `${v} drop${v === 1 ? '' : 's'}` : v >= 60 ? `${+(v / 60).toFixed(1)} min` : `${Math.round(v)} s`;

/* ---------------- step runner ----------------
   Flow({key, steps: R => [...], on(id, val, R)})   R = {at, done, val, t}
   step: {id, label, kind: 'do' | 'pick' | 'wait' | 'custom'}
     do: button (text)      pick: choices [[label, value, ok]] (shown in a fixed shuffled order per student; ok marks the careful choice, written to the page only in test mode for autoPlay)
     wait: unit 's' | 'min', adds [amounts] (one button each), press(a) label, need (shown "done" button after this much), doneLabel, goal (text), info(R), more(R) → [[label, fn(R)]]
     custom: html(R) and wire(el, adv, R) */
const secOf = (t, unit) => unit === 'min' ? t * 60 : t;   /* Flow wait times are in the step's unit; the dial counts lab seconds */
let RUN = null;   /* the one running Flow wait clock on the page */
function Flow(cfg){ const G = () => { const s = L.S; s.flow = s.flow || {}; return s.flow[cfg.key] = s.flow[cfg.key] || {at: 0, done: {}, val: {}, t: {}}; };
  const st = () => cfg.steps(G());
  function html(){ const R = G(), list = st();
    return `<ol class="steps">${list.map((s, i) => { const cls = i < R.at ? 'ok' : i === R.at ? 'now' : ''; let ctl = '';
      if (i === R.at){
        if (s.kind === 'pick') ctl = `<div class="chips" role="group" aria-label="${esc(String(s.label).replace(/<[^>]+>/g, ''))}">${L.order(s.choices.length, cfg.key + '|' + s.id).map(j => { const c = s.choices[j]; return `<button type="button" class="btn" data-fpick="${cfg.key}|${j}"${c[2] && L.TEST ? ' data-fok="1"' : ''}>${esc(c[0])}</button>`; }).join('')}</div>`;
        else if (s.kind === 'wait'){ const t = R.t[s.id] || 0;
          ctl = `<div class="btnrow">${(s.adds || [1]).map((a, j) => `<button type="button" class="btn ${j ? '' : 'go'}" data-fwait="${cfg.key}|${a}">⏱ ${esc(s.press ? s.press(a) : 'Wait ' + fmt(a, s.unit))}</button>`).join('')}${(s.more ? s.more(R) : []).map(([lab], j) => `<button type="button" class="btn" data-fmore="${cfg.key}|${j}">${esc(lab)}</button>`).join('')}${t >= (s.need || 0) && t > 0 ? `<button type="button" class="btn primary" data-fnext="${cfg.key}">${esc(s.doneLabel || 'Done')}</button>` : ''}</div>
            <p class="tip clockline" style="margin:4px 0 0;display:flex;gap:10px;align-items:center">${L.clockDial(secOf(t, s.unit))}<span><span data-fclkt="1">${t ? fmt(t, s.unit) + ' so far. ' : ''}</span>${s.goal ? esc(s.goal) : ''}${s.info ? ' ' + s.info(R) : ''}</span></p>`; }
        else if (s.kind === 'custom') ctl = s.html(R);
        else ctl = `<div class="btnrow"><button type="button" class="btn go" data-fdo="${cfg.key}">${esc(s.button || s.label)}</button></div>`; }
      const v = s.kind === 'pick' && R.val[s.id] != null && i < R.at ? ` <b>(${esc((s.choices.find(c => c[1] === R.val[s.id]) || [''])[0])})</b>` : s.kind === 'wait' && R.t[s.id] && i < R.at ? ` <b>(${fmt(R.t[s.id], s.unit)})</b>` : '';
      return `<li class="${cls}">${s.label}${v}${ctl}</li>`; }).join('')}</ol>`; }
  function wire(el, after){ const R = G(), list = st(), s = list[R.at]; if (!s) return; const re = after || rer;
    const adv = val => { R.done[s.id] = true; if (val !== undefined) R.val[s.id] = val; R.at++; if (cfg.on) cfg.on(s.id, R.val[s.id], R); L.save(); re(); };
    el.querySelectorAll(`[data-fdo="${cfg.key}"]`).forEach(b => b.onclick = () => { L.announce(String(s.label).replace(/<[^>]+>/g, '') + ': done.'); adv(); });
    el.querySelectorAll(`[data-fpick^="${cfg.key}|"]`).forEach(b => b.onclick = () => { const c = s.choices[+b.dataset.fpick.split('|')[1]]; L.announce(String(s.label).replace(/<[^>]+>/g, '') + ': ' + c[0] + '.'); adv(c[1]); });
    /* a wait button runs the lab clock (the same speeds in every lab, Lab.clockRate; only a time of 2 minutes or less named in the label is slow) with the dial turning, then adds the time; never instant,
       never lab time (his call 2026-12-02). The robot's autoPlay skips the animation. */
    const addT = a => { R.t[s.id] = +((R.t[s.id] || 0) + a).toFixed(3); if (s.tick) s.tick(R); L.save(); };
    el.querySelectorAll(`[data-fwait^="${cfg.key}|"]`).forEach(b => b.onclick = () => { const a = +b.dataset.fwait.split('|')[1];
      if (L.isAuto() || RUN){ if (!RUN){ addT(a); re(); } return; }
      const row = b.closest('.btnrow'), line = row && row.nextElementSibling, tt = line && line.querySelector('[data-fclkt]'), t0 = secOf(R.t[s.id] || 0, s.unit), dur = secOf(a, s.unit);
      if (row) row.querySelectorAll('button').forEach(x => { x.disabled = true; }); L.announce('Clock running.');
      let lab = 0; RUN = setInterval(() => { lab = Math.min(dur, lab + L.clockRate(s.says || L.labelSecs(s.label), t0 + lab) / 4);
        if (!b.isConnected){ clearInterval(RUN); RUN = null; addT(a); return; }
        L.setDial(line, t0 + lab); if (tt) tt.textContent = L.fmtClock(t0 + lab) + ' so far. ';
        if (lab >= dur){ clearInterval(RUN); RUN = null; addT(a); L.announce(fmt(R.t[s.id], s.unit) + ' so far.'); re(); } }, 250); });
    el.querySelectorAll(`[data-fmore^="${cfg.key}|"]`).forEach(b => b.onclick = () => { s.more(R)[+b.dataset.fmore.split('|')[1]][1](R); L.save(); re(); });
    el.querySelectorAll(`[data-fnext="${cfg.key}"]`).forEach(b => b.onclick = () => adv());
    if (s.kind === 'custom' && s.wire) s.wire(el, adv, R); }
  return {rec: G, html, wire, done: () => G().at >= st().length, reset: () => { const R = G(); Object.keys(R).forEach(k => delete R[k]); Object.assign(R, {at: 0, done: {}, val: {}, t: {}}); }, step: () => st()[G().at], key: cfg.key}; }

/* ---------------- pH paper ---------------- */
const PHC = ['#d7263d', '#e8432b', '#f26b1d', '#f6a01a', '#f2c81f', '#cfd629', '#8cc63f', '#3fae49', '#1f9a8a', '#2477b8', '#2f4fa3', '#4b3b97', '#5e2f8a', '#6b2477'];
const ph = {
  read: pH => Math.max(1, Math.min(14, Math.round(pH))),          /* what the paper shows (whole numbers) */
  color: pH => PHC[ph.read(pH) - 1],
  chart: () => `<svg viewBox="0 0 294 46" role="img" aria-label="pH color chart from 1 (red) to 14 (purple)" style="max-width:100%;display:block">${PHC.map((c, i) => `<rect x="${i * 21}" y="2" width="20" height="24" rx="3" fill="${c}"/><text x="${i * 21 + 10}" y="40" font-size="11" font-weight="700" text-anchor="middle" fill="#1e293b">${i + 1}</text>`).join('')}</svg>`,
  strip: (K, x, y, pH) => `<rect x="${x}" y="${y}" width="40" height="12" rx="2" fill="#f7f3e8" stroke="#8a8478" stroke-width=".7"/><rect x="${x + 14}" y="${y + 1}" width="12" height="10" rx="1" fill="${pH == null ? '#f2d27a' : ph.color(pH)}"/>`};

/* ---------------- TLC ----------------
   run R = {W, H, origin, p (solvent depth), k (cm²/min), t (min in the chamber), lanes: [{x, label, comps: [{id, rf, amt, c, faint}]}],
     load: 'ok' | 'over' | 'under', extra (faint samples spotted twice as often), ink, finger: {x, y} | null, spray: 'light' | 'soak',
     warm (min), stain: 'nin' | 'uv', stop (stop line, cm from the bottom), mark (pencil front, cm from the bottom) , marked, spotted} */
const T = {};
T.hv = R => R.p + Math.sqrt(Math.max(0, R.k * R.t));                    /* where the front would be on an endless plate */
T.frontH = R => Math.min(T.hv(R), R.H);
T.ranOff = R => T.hv(R) > R.H + 1e-9;
T.sub = R => R.origin <= R.p + 0.05;                                     /* spots sit in the solvent pool: they dissolve into it */
T.strength = R => R.stain === 'uv' ? (R.uv ? 1 : 0) : (1 - Math.exp(-(R.warm || 0) / 1.4)) * (R.sprayed ? 1 : 0);
T.spots = (R, li) => { const ln = R.lanes[li], trav = Math.max(0, T.hv(R) - R.origin), top = R.H - R.origin - 0.12, out = [];
  if (!R.spotted) return [];
  ln.comps.forEach((cp, j) => { let amt = (cp.amt || 1) * (R.load === 'over' ? 2.6 : R.load === 'under' ? .45 : 1) * (cp.faint && !R.extra ? .45 : 1);
    let d = Math.min(top, cp.rf * trav), r = .1 + .045 * Math.min(2.6, amt) + .014 * d, tail = 0;
    if (R.load === 'over'){ r *= 1.6; tail = Math.min(d, .35 + .06 * trav); d = Math.min(top, d + .025 * trav); }
    if (T.sub(R)){ amt *= .07; r *= 2.4; d *= .3; }
    if (R.spray === 'soak') r *= 1.45;
    out.push({d, r, c: cp.c, amt, tail, ids: [cp.id], k: j}); });
  out.sort((a, b) => a.d - b.d); const m = [];
  out.forEach(s => { const q = m[m.length - 1]; if (q && Math.abs(s.d - q.d) < (s.r + q.r) * .75){ const w = q.amt + s.amt; q.d = (q.d * q.amt + s.d * s.amt) / w; q.r = Math.max(q.r, s.r) + Math.abs(s.d - q.d) / 2; q.amt = w; q.ids.push(...s.ids); q.tail = Math.max(q.tail, s.tail); } else m.push(Object.assign({}, s)); });
  return m; };
T.seen = (R, li) => T.spots(R, li).filter(s => s.amt * T.strength(R) >= .2);
/* the plate: o = {x, y, U (units per cm), wet, show (spots developed and visible), circled, uv, ruler: 'edge' | 'origin', lab (lane labels), bg} */
T.plate = (R, o) => { const U = o.U, X = c => n(o.x + c * U), Y = h => n(o.y + (R.H - h) * U), pen = '#7b8794';
  const uv = o.uv && R.uv; let s = `<rect x="${X(0)}" y="${Y(R.H)}" width="${n(R.W * U)}" height="${n(R.H * U)}" rx="1.5" fill="${uv ? '#a7f3c0' : o.bg || '#fbfaf5'}" stroke="#94a3b8" stroke-width="1"/>`;
  if (o.wet && R.t > 0) s += `<rect x="${X(0)}" y="${Y(T.frontH(R))}" width="${n(R.W * U)}" height="${n(T.frontH(R) * U)}" fill="#bcd3e6" opacity=".45"/>`;
  if (R.ink && R.t > 0) R.lanes.forEach(ln => { const t2 = Math.max(0, T.frontH(R) - R.origin) * .85; s += `<rect x="${n(X(ln.x) - U * .18)}" y="${Y(R.origin + t2)}" width="${n(U * .36)}" height="${n(t2 * U)}" rx="${n(U * .15)}" fill="#3b5bdb" opacity=".35"/>`; });
  if (R.stop) s += `<line x1="${X(0)}" x2="${X(R.W)}" y1="${Y(R.stop)}" y2="${Y(R.stop)}" stroke="${pen}" stroke-width=".7" stroke-dasharray="3 2"/>`;
  if (R.marked){ s += `<line x1="${X(0)}" x2="${X(R.W)}" y1="${Y(R.origin)}" y2="${Y(R.origin)}" stroke="${R.ink ? '#1d4ed8' : pen}" stroke-width="${R.ink ? 1.3 : .8}"/>`;
    R.lanes.forEach(ln => { s += `<line x1="${X(ln.x)}" x2="${X(ln.x)}" y1="${n(Y(R.origin) - 2)}" y2="${n(Y(R.origin) + 2)}" stroke="${pen}" stroke-width=".8"/>`;
      if (o.lab !== false) s += `<text x="${X(ln.x)}" y="${n(Y(R.origin) + Math.max(8, U * .42))}" font-size="${n(Math.max(7, U * .3))}" font-weight="700" text-anchor="middle" fill="#334155">${esc(ln.label)}</text>`; }); }
  if (R.spotted && R.t === 0) R.lanes.forEach(ln => { const r = (R.load === 'over' ? .28 : R.load === 'under' ? .08 : .13) * U; s += `<circle cx="${X(ln.x)}" cy="${Y(R.origin)}" r="${n(r)}" fill="#dfe6ee" stroke="#b6c2ce" stroke-width=".6"/>`; });
  if (o.show){ const str = T.strength(R);
    if (R.finger && R.stain === 'nin' && str > .2){ const fx = X(R.finger.x), fy = Y(R.finger.y); s += `<ellipse cx="${fx}" cy="${fy}" rx="${n(U * .55)}" ry="${n(U * .7)}" fill="#8e4fb5" opacity="${n(.25 * str)}"/>`;
      for (let k = 0; k < 4; k++) s += `<ellipse cx="${fx}" cy="${fy}" rx="${n(U * (.15 + k * .1))}" ry="${n(U * (.22 + k * .12))}" fill="none" stroke="#7c3aad" stroke-width=".7" opacity="${n(.35 * str)}"/>`; }
    R.lanes.forEach((ln, li) => T.spots(R, li).forEach(sp => { const a = sp.amt * str; if (a < .06) return; const cx = X(ln.x), cy = Y(R.origin + sp.d), col = uv ? '#3b3355' : sp.c, op = n(Math.min(.92, .2 + .55 * a));
      if (sp.tail) s += `<path d="M${n(cx - sp.r * U * .7)} ${cy} Q${cx} ${n(cy + (sp.tail + .1) * U * 2)} ${n(cx + sp.r * U * .7)} ${cy} Z" fill="${col}" opacity="${n(op * .55)}"/>`;
      s += `<ellipse cx="${cx}" cy="${cy}" rx="${n(sp.r * U * 1.15)}" ry="${n(sp.r * U)}" fill="${col}" opacity="${op}"/>`;
      if (o.circled && a >= .2) s += `<ellipse cx="${cx}" cy="${cy}" rx="${n(sp.r * U * 1.15 + 2)}" ry="${n(sp.r * U + 2)}" fill="none" stroke="${pen}" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="1.3" fill="#1f2937"/>`; })); }
  if (R.mark != null) s += `<line x1="${X(0)}" x2="${X(R.W)}" y1="${Y(R.mark)}" y2="${Y(R.mark)}" stroke="#4b5563" stroke-width="1"/>`;
  if (o.ruler) s += T.rulerSide(R, o, X, Y);
  return s; };
T.rulerSide = (R, o, X, Y) => { const U = o.U, z = o.ruler === 'origin' ? R.origin : 0, x1 = X(0) - U * .9, x2 = X(0) - 1; let s = `<rect x="${n(x1)}" y="${Y(R.H + .1)}" width="${n(x2 - x1)}" height="${n((R.H + .2) * U)}" fill="#f5e9c8" stroke="#a38b52" stroke-width=".8"/>`;
  for (let v = Math.ceil(-z * 10); v / 10 + z <= R.H + 1e-9; v++){ const h = v / 10 + z, big = v % 10 === 0, mid = v % 5 === 0; s += `<line x1="${n(x2 - (big ? U * .4 : mid ? U * .28 : U * .16))}" x2="${n(x2)}" y1="${Y(h)}" y2="${Y(h)}" stroke="#5b4a22" stroke-width="${big ? .9 : .5}"/>`;
    if (big && v >= 0) s += `<text x="${n(x1 + 2)}" y="${n(Y(h) + 3)}" font-size="${n(U * .32)}" font-weight="700" fill="#3f3214">${v / 10}</text>`; }
  return s; };
/* magnified ruler beside one spot (or the front): o = {h (cm from the plate bottom), lane (lane x, cm) , zero: 'edge' | 'origin', title} */
T.zoom = (R, o) => { const Z = 70, lo = Math.max(-.3, Math.min(R.H - 1.5, o.h - .8)), hi = lo + 1.8, H0 = 14, Hh = n((hi - lo) * Z + H0 * 2), Y = h => n(H0 + (hi - h) * Z), z = o.zero === 'origin' ? R.origin : 0;
  const cx = 150, X = c => n(cx + (c - o.lane) * Z), pen = '#6b7280';
  let s = `<rect x="80" y="0" width="200" height="${Hh}" fill="${R.uv && R.stain === 'uv' ? '#d1fadf' : '#fbfaf5'}"/>`;
  if (lo < 0) s += `<rect x="80" y="${Y(0)}" width="200" height="${n(Hh - Y(0))}" fill="#e2e8f0"/><text x="276" y="${n(Y(0) + 12)}" font-size="10" text-anchor="end" fill="#475569">below the plate</text>`;
  if (R.origin > lo && R.origin < hi) s += `<line x1="80" x2="280" y1="${Y(R.origin)}" y2="${Y(R.origin)}" stroke="${R.ink ? '#1d4ed8' : pen}" stroke-width="1.6"/><text x="276" y="${n(Y(R.origin) - 4)}" font-size="10" text-anchor="end" fill="#475569">origin</text>`;
  if (R.mark != null && R.mark > lo && R.mark < hi) s += `<line x1="80" x2="280" y1="${Y(R.mark)}" y2="${Y(R.mark)}" stroke="#374151" stroke-width="1.8"/><text x="276" y="${n(Y(R.mark) - 4)}" font-size="10" text-anchor="end" fill="#475569">solvent front</text>`;
  if (o.spots) o.spots.forEach(sp => { const h = R.origin + sp.d; if (h < lo - .5 || h > hi + .5) return; const cy = Y(h), col = R.stain === 'uv' ? '#3b3355' : sp.c;
    if (sp.tail) s += `<path d="M${n(cx - sp.r * Z * .7)} ${cy} Q${cx} ${n(cy + (sp.tail + .1) * Z * 2)} ${n(cx + sp.r * Z * .7)} ${cy} Z" fill="${col}" opacity=".3"/>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${n(sp.r * Z * 1.15)}" ry="${n(sp.r * Z)}" fill="${col}" opacity="${n(Math.min(.85, .2 + .5 * sp.amt * T.strength(R)))}"/><ellipse cx="${cx}" cy="${cy}" rx="${n(sp.r * Z * 1.15 + 3)}" ry="${n(sp.r * Z + 3)}" fill="none" stroke="${pen}" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="2.2" fill="#111827"/>`; });
  /* the ruler lies on the plate, its scale edge 0.45 cm left of the spot centre */
  const re = cx - .45 * Z; s += `<rect x="${n(re - 62)}" y="0" width="62" height="${Hh}" fill="#f5e9c8" stroke="#a38b52" stroke-width="1" opacity=".97"/>`;
  for (let v = Math.ceil((lo - z) * 10 - 1e-9); v / 10 + z <= hi + 1e-9; v++){ const h = v / 10 + z, big = v % 10 === 0, mid = v % 5 === 0, y = Y(h);
    if (y < 0 || y > Hh) continue; s += `<line x1="${n(re - (big ? 26 : mid ? 18 : 11))}" x2="${n(re)}" y1="${y}" y2="${y}" stroke="#3f3214" stroke-width="${big ? 1.8 : mid ? 1.3 : 1}"/>`;
    if (big) s += `<text x="${n(re - 30)}" y="${n(y + 6)}" font-size="17" font-weight="800" text-anchor="end" fill="#3f3214">${v < 0 ? '−' + (-v / 10) : v / 10}</text>`; }
  s += `<text x="${n(re - 58)}" y="12" font-size="10" fill="#5b4a22">cm</text>`;
  const desc = `Magnified view of ${o.title || 'the plate'} with a centimeter ruler beside it, marked every millimeter. The ruler's 0 is at the ${o.zero === 'origin' ? 'origin line' : 'bottom edge of the plate'}.`;
  return `<svg class="zoom" viewBox="0 0 280 ${Hh}" role="img" aria-label="${esc(desc)}" style="max-height:none;width:100%;max-width:340px">${s}</svg>`; };
/* a 600-mL (or 400-mL) beaker developing chamber with plates in it. runs = [R, …] (the first is in front). o = {W, H, cover, inside, label, empty (no solvent poured yet)} */
T.chamber = (runs, o = {}) => { const K = Art.kit(), W = o.W || 380, H = o.H || 270, by = H - 30, U = o.U || 15, bw = o.bw || 150, bh = o.bh || 180, cx = W / 2, R0 = runs[0];
  let s = K.room(W, H, by); const xl = cx - bw / 2, xr = cx + bw / 2, top = by - bh, B = `M${xl} ${top} V${by - 6} Q${xl} ${by} ${xl + 6} ${by} H${xr - 6} Q${xr} ${by} ${xr} ${by - 6} V${top}`;
  s += K.shadow(cx, by, bw * .6, 3);
  if (R0 && R0.p && !o.empty){ const ys = by - R0.p * U;
    s += K.liquid({xL: xl, xR: xr, y: ys, yb: by + 1, c: '#9fc1e3', op: .95, d: 1.2, clip: K.clip(B + 'Z')});
    /* a shallow clear solvent is hard to see on a phone: draw its surface and, before the plates go in, mark its depth */
    s += `<path d="M${xl + 1.5} ${ys + 1} Q${cx} ${ys + 3} ${xr - 1.5} ${ys + 1}" stroke="#4f7fa8" stroke-width="1.6" fill="none" opacity=".85"/>`;
    if (!o.inside){ const mx = xr + 12; s += `<g stroke="#334155" stroke-width="1.2"><path d="M${mx - 4} ${ys} H${mx + 4} M${mx} ${ys} V${by} M${mx - 4} ${by} H${mx + 4}"/></g>` + K.label(mx + 8, (ys + by) / 2 - 1, (Math.round(R0.p * 10) / 10) + ' cm', {anchor: 'start', fs: 10.5, fw: 700}); } }
  if (o.inside) runs.slice().reverse().forEach((R, i, a) => { const back = i < a.length - 1, x = cx - R.W * U / 2 + (back ? 7 : 0); s += `<g${back ? ' opacity=".55"' : ''}>${T.plate(R, {x, y: by - 2 - R.H * U, U, wet: true, lab: false})}</g>`; });
  s += K.glass(`M${xl - 4} ${top - 4} L${xl} ${top}` + B.slice(B.indexOf(' V')) + ` L${xr + 4} ${top - 4}`, {sw: 1.6}) + K.hl(xl + 4, top + 6, by - 8, 2.6);
  if (o.cover) s += `<path d="M${xl - 6} ${top - 3} Q${cx} ${top - 10} ${xr + 6} ${top - 3}" stroke="#94a3b8" stroke-width="3" fill="none" opacity=".8"/>`;
  if (o.label) s += K.label(cx, top - 16, o.label, {fs: 10});
  (o.chips || []).forEach((t, i) => { s += K.label(10, 20 + i * 17, t, {anchor: 'start', fs: 10.5, fw: 700}); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.alt || 'Developing chamber.')}">${K.defs()}${s}</svg>`; };
/* plates on the bench (after the run) */
T.bench = (runs, o = {}) => { const K = Art.kit(), W = o.W || 380, U = o.U || 16, H = o.H || (runs[0].H * U + 70), by = H - 18; let s = K.room(W, H, by);
  const gap = (W - runs.reduce((a, R) => a + R.W * U, 0)) / (runs.length + 1); let x = gap + (o.ruler ? U * .45 : 0);
  runs.forEach((R, i) => { s += `<g>${T.plate(R, Object.assign({}, o, {x, y: by - 4 - R.H * U, U}))}</g>` + (o.names ? K.label(x + R.W * U / 2, 16, o.names[i], {fs: 10.5}) : ''); x += R.W * U + gap; });
  if (o.lamp) s += `<path d="M10 4 H${W - 10}" stroke="#6d28d9" stroke-width="6" stroke-linecap="round" opacity=".7"/>` + K.label(W - 70, 22, 'UV lamp 254 nm', {fs: 9.5});
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.alt || 'TLC plates on a paper towel.')}">${K.defs()}${s}</svg>`; };
/* distance and Rf checks: dist(getTrue, getOrigin) → calc def for a distance read off the ruler (± 0.1 cm) */
T.distDef = (lab, getTrue, getOrigin) => ({lab, dec: 1, tolAbs: .1, sci: false, want: () => +(getTrue() || 0).toFixed(1),
  hints: () => ['Use the magnified ruler. Read where the pencil dot (or the front line) sits, to the nearest 0.1 cm (one small line = 0.1 cm).', 'Distances are measured from the origin line, not from the bottom edge of the plate. Slide the ruler so its 0 sits on the origin, or subtract the origin height.'],
  wrong: v => Math.abs(v - (getTrue() + getOrigin())) <= .12 ? 'That is measured from the bottom edge of the plate. Measure from the origin line (subtract ' + getOrigin() + ' cm, or slide the ruler).' : Math.abs(v - getTrue()) <= .35 ? 'Close. Read the ruler again right at the pencil dot.' : ''});
T.rfDef = (lab, dk, fk, getD, getF) => ({lab, sf: [2], sci: false, want: () => L.use(dk, getD()) / L.use(fk, getF()),
  hints: () => ['Rf = (distance moved by the spot) ÷ (distance moved by the solvent), both from the origin.', 'Use your own two measurements. Give the answer to 2 significant figures; Rf has no units.'],
  wrong: v => { const d = L.use(dk, getD()), f = L.use(fk, getF()); return Math.abs(v - f / d) < .02 ? 'That is solvent ÷ spot. Rf = spot ÷ solvent (always less than 1).' : v > 1 ? 'An Rf is always between 0 and 1.' : ''; }});

return {Flow, fmt, ph, TLC: T, rer};
})();

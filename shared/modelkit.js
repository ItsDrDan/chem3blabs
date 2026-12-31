/* CHEM 3B virtual model kit, shared by labs/e01 (Functional Groups), labs/e02 (Structures of Alkanes) and labs/wchir (Chirality Stations).
   Load it from shared/modelkit.js after art.js and lab.js. Global: Kit.
   Adapted from the CHEM 3A Exp 6a model kit: graph model {a:[{el}], b:[{i,j,o}]}, isomorphism check (any atom order is accepted,
   isomers are told apart), tap-to-build kit with real per-kit ball limits, 2-D layout (grid for chains, polygon for one ring),
   VSEPR 3-D ball-and-stick viewer (ideal 109.5/120/180 degree angles; rings are drawn flat with exo bonds above and below),
   condensed-formula reader (CH3CH(CH3)CH3, (CH3)3CBr, CH2ClCHClCH3 ...), and 3-try answer boxes (Show answer marked SA).
   Written for Fresno City College CHEM 3B by Dr. Dan Kwasniewski. */
'use strict';
const Kit = (() => {
const L = Lab, $ = L.$, esc = L.esc, fb = L.fb, clamp = L.clamp;
const S = () => L.S, save = () => L.save();
const rer = () => { const y = scrollY; L.render(); scrollTo(0, y); };
const SHOW = 3;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const fm = f => esc(f).replace(/(\d+)/g, '<sub>$1</sub>');

/* ---------------- elements (kit colors as in the manual's Table 3) ---------------- */
const EL = {
  C: {name: 'Carbon', color: 'black', c: '#2a2e33', tx: '#ffffff', holes: 4, m: 12.01, r: .42, cov: .77},
  H: {name: 'Hydrogen', color: 'white', c: '#f4f4f1', tx: '#1e293b', holes: 1, m: 1.008, r: .30, cov: .37},
  O: {name: 'Oxygen', color: 'red', c: '#cf2f2b', tx: '#ffffff', holes: 2, m: 16.00, r: .42, cov: .73},
  N: {name: 'Nitrogen', color: 'blue', c: '#2f62d0', tx: '#ffffff', holes: 3, m: 14.01, r: .42, cov: .73},
  Cl: {name: 'Chlorine', color: 'green', c: '#46ad4f', tx: '#0b1f10', holes: 1, m: 35.45, r: .50, cov: .99},
  Br: {name: 'Bromine', color: 'orange', c: '#ef8d2c', tx: '#2a1600', holes: 1, m: 79.90, r: .54, cov: 1.14},
  I: {name: 'Iodine', color: 'purple', c: '#7d47b8', tx: '#ffffff', holes: 1, m: 126.90, r: .58, cov: 1.33}};
const ELS = ['C', 'H', 'O', 'N', 'Cl', 'Br', 'I'];
/* group balls (one ball stands for a whole group; used by the chirality stations) */
const GRP = (lab, c, tx, r) => ({name: lab, color: '', c, tx, holes: 1, m: 0, r, cov: .95, lab, grp: 1});
Object.assign(EL, {OH: GRP('OH', '#cf2f2b', '#fff', .5), NH2: GRP('NH₂', '#2f62d0', '#fff', .54), CH3: GRP('CH₃', '#3f464e', '#fff', .55), Et: GRP('CH₂CH₃', '#3f464e', '#fff', .64),
  COOH: GRP('COOH', '#7a2e2a', '#fff', .64), CHO: GRP('CHO', '#9a3b2b', '#fff', .58), CH2OH: GRP('CH₂OH', '#a1453a', '#fff', .64), CH2COOH: GRP('CH₂COOH', '#6b3330', '#fff', .7)});

/* ---------------- graph model ---------------- */
const G0 = () => ({a: [], b: []});
const cp = g => ({a: g.a.map(x => ({el: x.el})), b: g.b.map(x => ({i: x.i, j: x.j, o: x.o}))});
const bsum = (g, i) => g.b.reduce((s, x) => s + (x.i === i || x.j === i ? x.o : 0), 0);
const nbrs = (g, i) => g.b.filter(x => x.i === i || x.j === i).map(x => ({k: x.i === i ? x.j : x.i, o: x.o}));
const findB = (g, i, j) => g.b.findIndex(x => (x.i === i && x.j === j) || (x.i === j && x.j === i));
const counts = g => { const m = {}; g.a.forEach(x => { m[x.el] = (m[x.el] || 0) + 1; }); return m; };
const holesLeft = (g, i) => EL[g.a[i].el].holes - bsum(g, i);
const idealLP = (g, i) => g.a[i].el === 'H' ? 0 : Math.max(0, (8 - 2 * bsum(g, i)) / 2);
function pieces(g){ const n = g.a.length, seen = new Array(n).fill(false); let c = 0;
  for (let s = 0; s < n; s++){ if (seen[s]) continue; c++; const st = [s]; seen[s] = true; while (st.length){ const v = st.pop(); nbrs(g, v).forEach(x => { if (!seen[x.k]){ seen[x.k] = true; st.push(x.k); } }); } }
  return c; }
function idxOf(g, i){ const el = g.a[i].el; let k = 0, tot = 0; g.a.forEach((x, j) => { if (x.el === el){ tot++; if (j <= i) k++; } }); return {k, tot}; }
const nm = (g, i) => { const {k, tot} = idxOf(g, i); return g.a[i].el + (tot > 1 ? k : ''); };
const longNm = (g, i) => { const {k, tot} = idxOf(g, i); return EL[g.a[i].el].name + (tot > 1 ? ' ' + k : ''); };
/* molecule from a compact spec: atoms 'C C O', bonds '0-1 1=2' (- single, = double, # triple); fillH adds the hydrogens */
function T(atoms, bonds){ const g = {a: atoms.split(' ').filter(Boolean).map(el => ({el})), b: []};
  (bonds || '').split(' ').filter(Boolean).forEach(t => { const m = /^(\d+)([-=#])(\d+)$/.exec(t); g.b.push({i: +m[1], j: +m[3], o: {'-': 1, '=': 2, '#': 3}[m[2]]}); });
  return g; }
function fillH(g){ const h = cp(g), n = h.a.length; for (let i = 0; i < n; i++){ let k = holesLeft(h, i); while (k-- > 0){ h.a.push({el: 'H'}); h.b.push({i, j: h.a.length - 1, o: 1}); } } return h; }
const HX = (atoms, bonds) => fillH(T(atoms, bonds));
function hill(g){ const c = counts(g), ks = Object.keys(c); const ord = c.C ? ['C', 'H', ...ks.filter(x => x !== 'C' && x !== 'H').sort()] : ks.sort();
  return ord.filter(x => c[x]).map(x => x + (c[x] > 1 ? c[x] : '')).join(''); }
const molarMass = g => g.a.reduce((s, x) => s + EL[x.el].m, 0);
const SUBD = '₀₁₂₃₄₅₆₇₈₉';
/* molecular formula, any order (CH3OH = CH4O) */
/* iPhone keyboards in all-caps mode type CL and BR: neither can mean anything else here */
const capsFix = t => t.replace(/CL/g, 'Cl').replace(/BR/g, 'Br');
function parseF(raw){ const s = capsFix(String(raw ?? '').replace(/[₀-₉]/g, d => SUBD.indexOf(d)).replace(/\s+/g, ''));
  if (!s) return {msg: 'Type a formula first.', empty: true};
  if (/^[a-z]/.test(s) || /(^|[^A-Z])[a-z]/.test(s.replace(/[A-Z][a-z]/g, 'X'))) return {msg: 'Element symbols start with a capital letter (Cl, not cl).'};
  if (/[()=≡–-]/.test(s)) return {msg: 'A molecular formula is just symbols and numbers, like C₂H₆O (no bonds or parentheses).'};
  const m = {}; const rest = s.replace(/([A-Z][a-z]?)(\d*)/g, (all, el, n) => { m[el] = (m[el] || 0) + (n === '' ? 1 : +n); return ''; });
  if (rest) return {msg: 'Use element symbols and numbers only.'};
  for (const el in m){ if (!EL[el]) return {msg: `“${esc(el)}” is not an element in this lab.`}; if (!m[el]) return {msg: 'A subscript cannot be 0.'}; }
  return {m}; }
const sameCounts = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if ((a[x] || 0) !== (b[x] || 0)) return false; return true; };

/* backtracking match of two small graphs on element labels and bond orders */
function iso(A, B){ const n = A.a.length;
  if (n !== B.a.length || A.b.length !== B.b.length) return false;
  const adj = g => { const m = g.a.map(() => new Map()); g.b.forEach(b => { m[b.i].set(b.j, b.o); m[b.j].set(b.i, b.o); }); return m; };
  const aA = adj(A), aB = adj(B);
  const sig = (g, m, i) => g.a[i].el + '|' + [...m[i]].map(([j, o]) => g.a[j].el + o).sort().join(',');
  const sA = A.a.map((_, i) => sig(A, aA, i)), sB = B.a.map((_, i) => sig(B, aB, i));
  if ([...sA].sort().join(';') !== [...sB].sort().join(';')) return false;
  const order = [], seen = new Set(); for (let s = 0; s < n; s++){ if (seen.has(s)) continue; const q = [s]; seen.add(s); while (q.length){ const v = q.shift(); order.push(v); aA[v].forEach((_, w) => { if (!seen.has(w)){ seen.add(w); q.push(w); } }); } }
  const map = new Array(n).fill(-1), used = new Array(n).fill(false);
  const rec = k => { if (k === n) return true; const i = order[k];
    for (let j = 0; j < n; j++){ if (used[j] || sA[i] !== sB[j]) continue; let ok = true;
      for (const [p, o] of aA[i]){ if (map[p] < 0) continue; const q = map[p]; if (!aB[j].has(q) || aB[j].get(q) !== o){ ok = false; break; } }
      if (!ok) continue; map[i] = j; used[j] = true; if (rec(k + 1)) return true; map[i] = -1; used[j] = false; }
    return false; };
  return rec(0); }
/* one ring (atom list in order around it) or null */
function findCycle(g){ const n = g.a.length, par = new Array(n).fill(-2), dep = new Array(n).fill(0);
  for (let s = 0; s < n; s++){ if (par[s] !== -2) continue; par[s] = -1; const st = [s];
    while (st.length){ const v = st.pop(); for (const {k} of nbrs(g, v)){ if (k === par[v]) continue;
      if (par[k] === -2){ par[k] = v; dep[k] = dep[v] + 1; st.push(k); }
      else { /* back edge v-k: walk both up to the common ancestor */ let a = v, b = k; const A = [a], B = [b];
        while (a !== b){ if (dep[a] >= dep[b]){ a = par[a]; A.push(a); } else { b = par[b]; B.push(b); } if (a < 0 || b < 0) break; }
        if (a === b && a >= 0){ B.pop(); return [...A, ...B.reverse()]; } } } } }
  return null; }
const dist = (g, i, j) => { const d = new Map([[i, 0]]), q = [i]; while (q.length){ const v = q.shift(); if (v === j) return d.get(v); nbrs(g, v).forEach(x => { if (!d.has(x.k)){ d.set(x.k, d.get(v) + 1); q.push(x.k); } }); } return -1; };

/* ---------------- condensed structural formula reader ----------------
   C, N and O are chain atoms; H and halogens written after a chain atom are bonded to it (before the first one: to the next one);
   a (group)n after a chain atom is n branches on it, before any chain atom it goes on the next one; = and ≡ set the next chain bond. */
const CHAIN = el => el === 'C' || el === 'N' || el === 'O';
function parseCond(raw){ const s = capsFix(String(raw ?? '').replace(/[₀-₉]/g, d => SUBD.indexOf(d)).replace(/\s+/g, '').replace(/[–—−-]/g, '').replace(/#/g, '≡'));
  if (!s) return {msg: 'Type a condensed structural formula first.', empty: true};
  const toks = [], re = /([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)|(=)|(≡)/y; let at = 0;
  while (at < s.length){ re.lastIndex = at; const m = re.exec(s);
    if (!m) return {msg: /[a-z]/.test(s[at]) ? 'Element symbols start with a capital letter (Cl, not cl).' : `“${esc(s.slice(at, at + 3))}” can’t be read. Use element symbols, numbers, parentheses, = or ≡.`};
    at = re.lastIndex;
    if (m[1]){ if (!EL[m[1]]) return {msg: `“${esc(m[1])}” is not an element in this lab.`}; toks.push({t: 'el', el: m[1], n: m[2] === '' ? 1 : +m[2]}); }
    else if (m[3]) toks.push({t: '('}); else if (m[4]) toks.push({t: ')', n: m[5] === '' ? 1 : +m[5]}); else toks.push({t: 'bond', o: m[6] ? 2 : 3}); }
  const g = G0(); let p = 0; const add = el => { g.a.push({el}); return g.a.length - 1; };
  function chain(){ let cur = null, ord = 1, first = null; const pendT = [], pendB = [];
    while (p < toks.length){ const k = toks[p];
      if (k.t === ')') break;
      if (k.t === 'bond'){ ord = k.o; p++; continue; }
      if (k.t === '('){ p++; const a0 = g.a.length, b0 = g.b.length, r = chain(); if (r.msg) return r;
        if (!toks[p] || toks[p].t !== ')') return {msg: 'A parenthesis is not closed.'};
        if (r.first == null) return {msg: 'Empty parentheses.'};
        const n = toks[p].n; p++; const GA = g.a.slice(a0), GB = g.b.slice(b0), roots = [r.first];
        for (let c = 1; c < n; c++){ const off = g.a.length - a0; GA.forEach(x => g.a.push({el: x.el})); GB.forEach(b => g.b.push({i: b.i + off, j: b.j + off, o: b.o})); roots.push(r.first + off); }
        if (cur != null) roots.forEach(x => g.b.push({i: cur, j: x, o: 1})); else pendB.push(...roots); continue; }
      p++;
      if (CHAIN(k.el)){ if (k.n > 1) return {msg: `Write each ${EL[k.el].name.toLowerCase()} atom separately with the atoms on it (CH₃CH₂CH₃, not C₃H₈: that is the molecular formula).`};
        const i = add(k.el); if (cur != null) g.b.push({i: cur, j: i, o: ord}); ord = 1; if (first == null) first = i; cur = i;
        pendT.splice(0).forEach(el => g.b.push({i: add(el), j: i, o: 1})); pendB.splice(0).forEach(x => g.b.push({i: x, j: i, o: 1})); }
      else for (let c = 0; c < k.n; c++){ if (cur != null) g.b.push({i: add(k.el), j: cur, o: 1}); else pendT.push(k.el); } }
    if (cur == null){ if (pendT.length === 1 && !pendB.length) return {first: add(pendT[0])}; if (pendT.length || pendB.length) return {msg: 'Every group needs a carbon (or N or O) to sit on.'}; }
    return {first}; }
  const r = chain(); if (r.msg) return r; if (p < toks.length) return {msg: 'There is a “)” with no “(” before it.'};
  if (!g.a.length) return {msg: 'Type a condensed structural formula first.', empty: true};
  let cn = 0; const lab = g.a.map(x => x.el === 'C' ? 'carbon ' + (++cn) : EL[x.el].name.toLowerCase());
  for (let i = 0; i < g.a.length; i++){ const h = holesLeft(g, i); if (h < 0) return {msg: `In your formula, ${lab[i]} has ${bsum(g, i)} bonds, but ${EL[g.a[i].el].name.toLowerCase()} makes ${EL[g.a[i].el].holes}. Check the atoms written with it.`};
    if (h > 0 && g.a[i].el !== 'H') return {msg: `In your formula, ${lab[i]} has only ${plural(bsum(g, i), 'bond')}; ${EL[g.a[i].el].name.toLowerCase()} makes ${EL[g.a[i].el].holes}. Check the number of H atoms written with it.`}; }
  return {g}; }
/* condensed formula of a tree (for answers): longest carbon chain, branches in parentheses */
function condensed(g){ const heavy = g.a.map((x, i) => i).filter(i => g.a[i].el !== 'H'); if (!heavy.length) return hill(g);
  const hn = i => nbrs(g, i).filter(x => g.a[x.k].el === 'H').length, hal = i => nbrs(g, i).filter(x => !CHAIN(g.a[x.k].el) && g.a[x.k].el !== 'H').map(x => g.a[x.k].el);
  const far = s => { const d = new Map([[s, 0]]), q = [s]; let last = s; while (q.length){ const v = q.shift(); last = v; nbrs(g, v).filter(x => CHAIN(g.a[x.k].el)).forEach(x => { if (!d.has(x.k)){ d.set(x.k, d.get(v) + 1); q.push(x.k); } }); } return last; };
  const pathTo = (a, b) => { const par = new Map([[a, -1]]), q = [a]; while (q.length){ const v = q.shift(); nbrs(g, v).filter(x => CHAIN(g.a[x.k].el)).forEach(x => { if (!par.has(x.k)){ par.set(x.k, v); q.push(x.k); } }); } const p = []; for (let v = b; v !== -1; v = par.get(v)) p.unshift(v); return p; };
  const c0 = heavy.find(i => CHAIN(g.a[i].el)); if (c0 == null) return hill(g);
  const e1 = far(c0), e2 = far(e1); let path = pathTo(e1, e2);
  const unit = (i, skip) => { const h = hn(i), X = hal(i), cnt = {}; X.forEach(e => { cnt[e] = (cnt[e] || 0) + 1; });
    let t = g.a[i].el + (h ? 'H' + (h > 1 ? h : '') : '') + Object.keys(cnt).map(e => e + (cnt[e] > 1 ? cnt[e] : '')).join('');
    const br = nbrs(g, i).filter(x => CHAIN(g.a[x.k].el) && !skip.includes(x.k)); const subs = br.map(x => sub(x.k, i)); const sc = {}; subs.forEach(z => { sc[z] = (sc[z] || 0) + 1; });
    return t + Object.keys(sc).map(z => `(${z})${sc[z] > 1 ? sc[z] : ''}`).join(''); };
  const sub = (i, from) => { const out = []; let v = i, prev = from; while (true){ const nx = nbrs(g, v).filter(x => CHAIN(g.a[x.k].el) && x.k !== prev); if (nx.length !== 1){ out.push(unit(v, [prev])); break; } out.push(unit(v, [prev, nx[0].k])); prev = v; v = nx[0].k; } return out.join(''); };
  return path.map((v, k) => (k && nbrs(g, v).find(x => x.k === path[k - 1]).o > 1 ? ['', '', '=', '≡'][nbrs(g, v).find(x => x.k === path[k - 1]).o] : '') + unit(v, [path[k - 1], path[k + 1]].filter(x => x != null))).join(''); }

/* ---------------- builder operations (pure) ---------------- */
const BW = ['', 'single', 'double', 'triple'];
function canAdd(g, i, add){ const A = g.a[i], E = EL[A.el], have = bsum(g, i); if (have + add > E.holes) return {msg: `${E.name} has only ${plural(E.holes, 'hole')}.`, note: `Tried a ${['', '1st', '2nd', '3rd', '4th', '5th'][have + add] || (have + add) + 'th'} bond on ${A.el}.`}; return null; }
function opAdd(g, el, lim, sel){ const have = counts(g)[el] || 0, max = lim[el] || 0, E = EL[el];
  if (have >= max) return {msg: `No more ${E.color} balls: this kit has ${max} ${E.name.toLowerCase()}.`, note: `Ran out of ${E.color} balls (the kit has ${max}).`};
  const h = cp(g); h.a.push({el}); const i = h.a.length - 1;
  if (sel != null && sel < g.a.length){ const r = opBond(h, sel, i);
    if (r.g) return {g: r.g, msg: `Added ${nm(r.g, i)}, bonded to ${nm(r.g, sel)}. ${nm(r.g, EL[el].holes > 1 ? i : sel)} is selected${EL[el].holes > 1 ? ' now' : ''}.`, selNew: EL[el].holes > 1 ? i : sel};   /* a new C, N or O becomes the selected one, so C, C, C builds a chain. H and the halogens have one hole, so the atom they are on stays selected */
    return {g: h, msg: `Added ${nm(h, i)} on its own: ${r.msg}`, note: r.note, selNew: i}; }
  return {g: h, msg: `Added ${nm(h, i)}. It is selected: tap a ball in the kit to bond a new atom to it.`, selNew: i}; }
function opBond(g, i, j){ if (i === j) return {msg: ''};
  const bi = findB(g, i, j); if (bi >= 0) return opCycle(g, bi);
  const x = canAdd(g, i, 1) || canAdd(g, j, 1); if (x) return x;
  const ring = dist(g, i, j), h = cp(g); h.b.push({i, j, o: 1});
  let msg = `Bonded ${nm(h, i)} and ${nm(h, j)} with a single bond.`;
  if (ring > 0){ const n = ring + 1; msg += ` That closes a ring of ${n} atoms.` + (n <= 4 ? ` The flexible bonds bend a lot (about ${n === 3 ? 60 : 90}° instead of 109.5°): a strained ring. Bend them gently, pointed away from your face.` : ''); }
  return {g: h, msg}; }
function opCycle(g, bi){ const b = g.b[bi], o = b.o, o2 = o % 3 + 1, h = cp(g), lab = `${nm(g, b.i)}–${nm(g, b.j)}`;
  if (o2 === 1){ h.b[bi].o = 1; return {g: h, msg: `${lab} is a single bond again.`}; }
  const z = canAdd(g, b.i, o2 - o) || canAdd(g, b.j, o2 - o);
  if (!z){ h.b[bi].o = o2; return {g: h, msg: `${lab} is now a ${BW[o2]} bond (${o2} flexible connectors).`}; }
  if (o === 1) return {msg: z.msg + ' It stays single.', note: z.note};
  h.b[bi].o = 1; return {g: h, msg: z.msg + ` ${lab} is a single bond again.`, note: z.note}; }
function opRmAtom(g, i){ const lab = nm(g, i);
  const h = {a: g.a.filter((_, k) => k !== i).map(x => ({...x})), b: g.b.filter(x => x.i !== i && x.j !== i).map(x => ({i: x.i > i ? x.i - 1 : x.i, j: x.j > i ? x.j - 1 : x.j, o: x.o}))};
  return {g: h, msg: `Removed ${lab} and its bonds.`}; }
function opRmBond(g, bi){ const b = g.b[bi], h = cp(g); h.b.splice(bi, 1); return {g: h, msg: `Removed the ${nm(g, b.i)}–${nm(g, b.j)} bond.`}; }
function opFillH(g, lim){ let h = cp(g), added = 0; const n = h.a.length; const left = () => (lim.H || 0) - (counts(h).H || 0);
  const open = h.a.map((x, i) => i).filter(i => i < n && h.a[i].el !== 'H' && holesLeft(h, i) > 0);
  if (!open.length) return {msg: 'Every hole on C, N, O is already filled.'};
  for (const i of open){ let k = holesLeft(h, i); while (k-- > 0){ if (left() <= 0) return {g: h, msg: `Added ${added} H. Out of white balls: this kit has ${lim.H}.`, note: `Ran out of white balls (the kit has ${lim.H}).`}; h.a.push({el: 'H'}); h.b.push({i, j: h.a.length - 1, o: 1}); added++; } }
  return {g: h, msg: `Added ${plural(added, 'white H ball')}: every open hole on C, N and O now holds an H.`}; }

/* ---------------- 2-D layout ---------------- */
const narrow = () => (($('station') || document.body).clientWidth || innerWidth) < 560;
/* chains: a tree walk on a square grid (heavy atoms keep going straight, H and halogens to the sides) */
function gridLayout(g, maxCols){ const n = g.a.length, P = new Array(n), heavy = i => g.a[i].el !== 'H' && nbrs(g, i).length > 1, adjl = i => nbrs(g, i).map(x => x.k);
  const seen = new Array(n).fill(false), comps = [];
  const lin = i => nbrs(g, i).length === 2 && g.a[i].el !== 'H' && bsum(g, i) >= 4;
  for (let s = 0; s < n; s++){ if (seen[s]) continue; const comp = [], st = [s]; seen[s] = true; while (st.length){ const v = st.pop(); comp.push(v); adjl(v).forEach(w => { if (!seen[w]){ seen[w] = true; st.push(w); } }); } comps.push(comp.sort((a, b) => a - b)); }
  const blocks = comps.map(comp => { const occ = new Map(), Q = [], pos = new Map(), key = (x, y) => x + ',' + y;
    const put = (v, x, y) => { pos.set(v, [x, y]); occ.set(key(x, y), v); };
    const crowd = (x, y) => { let c = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (occ.has(key(x + dx, y + dy))) c++; return c; };
    const ecc = i => { const d = new Map([[i, 0]]), q = [i]; let m = 0; while (q.length){ const v = q.shift(); adjl(v).forEach(w => { if (!d.has(w)){ d.set(w, d.get(v) + 1); m = Math.max(m, d.get(w)); q.push(w); } }); } return m; };
    let root = comp[0]; const sc = i => -ecc(i) * 100 + adjl(i).length * 10 + (g.a[i].el !== 'H' ? 1 : 0); comp.forEach(i => { if (sc(i) > sc(root)) root = i; });
    put(root, 0, 0); Q.push({v: root, d: null});
    while (Q.length){ const {v, d} = Q.shift(), [x, y] = pos.get(v);
      const kids = adjl(v).filter(w => !pos.has(w)).sort((a, b) => heavy(b) - heavy(a) || a - b);
      for (const w of kids){ let cand;
        if (!d) cand = [[1, 0], [-1, 0], [0, -1], [0, 1]];
        else { const p1 = [-d[1], d[0]], p2 = [d[1], -d[0]], pp = crowd(x + p1[0], y + p1[1]) <= crowd(x + p2[0], y + p2[1]) ? [p1, p2] : [p2, p1]; cand = heavy(w) || lin(v) ? [d, ...pp] : [...pp, d]; }
        let done = false;
        for (const dd of cand){ if (!occ.has(key(x + dd[0], y + dd[1]))){ put(w, x + dd[0], y + dd[1]); Q.push({v: w, d: dd}); done = true; break; } }
        if (!done){ outer: for (let r = 1; r < 6; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++){ if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || occ.has(key(x + dx, y + dy))) continue;
            put(w, x + dx, y + dy); Q.push({v: w, d: [Math.sign(dx), dx ? 0 : Math.sign(dy)]}); break outer; } } } }
    let mx = Infinity, my = Infinity, Mx = -Infinity, My = -Infinity; pos.forEach(([x, y]) => { mx = Math.min(mx, x); my = Math.min(my, y); Mx = Math.max(Mx, x); My = Math.max(My, y); });
    return {pos, mx, my, w: Mx - mx + 1, h: My - my + 1, single: comp.length === 1}; });
  const order = [...blocks.filter(b => !b.single), ...blocks.filter(b => b.single)];
  let cx = 0, cy = 0, rowH = 0, W = 0, H = 0, prevSingle = null;
  order.forEach(b => { const gap = cx > 0 ? (prevSingle && b.single ? 0.15 : 0.45) : 0;
    if (cx > 0 && cx + gap + b.w > maxCols + 0.01){ cx = 0; cy += rowH + 0.35; rowH = 0; }
    const ox = cx + (cx > 0 ? gap : 0); b.pos.forEach(([x, y], v) => { P[v] = [ox + x - b.mx, cy + y - b.my]; });
    cx = ox + b.w; rowH = Math.max(rowH, b.h); W = Math.max(W, cx); H = Math.max(H, cy + b.h); prevSingle = b.single; });
  return {P, W, H}; }
/* one ring: a regular polygon, everything else spread outward */
function ringLayout(g, ring){ const n = g.a.length, m = ring.length, R = 1.25 / (2 * Math.sin(Math.PI / m)), P = new Array(n), Q = [];
  ring.forEach((v, k) => { const a = -Math.PI / 2 + 2 * Math.PI * k / m; P[v] = [R * Math.cos(a), R * Math.sin(a)]; });
  const place = (v, ang, len) => [P[v][0] + Math.cos(ang) * len, P[v][1] + Math.sin(ang) * len];
  ring.forEach(v => { const out = Math.atan2(P[v][1], P[v][0]), ex = nbrs(g, v).filter(x => !P[x.k]).map(x => x.k), sp = ex.length === 1 ? [0] : ex.length === 2 ? [-.62, .62] : [-.9, 0, .9];
    ex.forEach((w, k) => { P[w] = place(v, out + sp[k], 1); Q.push([w, out + sp[k]]); }); });
  while (Q.length){ const [v, a] = Q.shift(), ex = nbrs(g, v).filter(x => !P[x.k]).map(x => x.k).sort((p, q) => (g.a[q].el !== 'H') - (g.a[p].el !== 'H')), sp = ex.length === 1 ? [0] : ex.length === 2 ? [-1.05, 1.05] : [-1.4, 0, 1.4];
    ex.forEach((w, k) => { P[w] = place(v, a + sp[k], 1); Q.push([w, a + sp[k]]); }); }
  for (let i = 0; i < n; i++) if (!P[i]) P[i] = [R + 1.5, 0];
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  return {P: P.map(p => [p[0] - x0, p[1] - y0]), W: Math.max(...xs) - x0 + 1, H: Math.max(...ys) - y0 + 1}; }
const layout = (g, cols) => { const r = findCycle(g); return r ? ringLayout(g, r) : gridLayout(g, cols); };
function frame(Lo, m = .75, minW = 300, minH = 170){ let VW = (Lo.W - 1 + 2 * m) * 100, VH = (Lo.H - 1 + 2 * m) * 100; const ox = Math.max(0, (minW - VW) / 2), oy = Math.max(0, (minH - VH) / 2);
  VW = Math.max(VW, minW); VH = Math.max(VH, minH); const C = Lo.P.map(p => p ? [(p[0] + m) * 100 + ox, (p[1] + m) * 100 + oy] : [VW / 2, VH / 2]); return {VW, VH, C}; }
const CANDS = [-90, 90, 180, 0, -135, -45, 135, 45].map(d => d * Math.PI / 180), AXES = [-90, 90, 180, 0].map(d => d * Math.PI / 180);
const adiff = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
function slotAngles(g, C, i, count){ const B = nbrs(g, i).map(x => Math.atan2(C[x.k][1] - C[i][1], C[x.k][0] - C[i][0])), out = [];
  for (let k = 0; k < count; k++){ let best = null, bs = -1;
    const freeAx = AXES.filter(a => !out.some(o => adiff(o, a) < 0.1) && B.every(b => adiff(b, a) > 0.5));
    (freeAx.length ? freeAx : CANDS).forEach(a => { if (out.some(o => adiff(o, a) < 0.1)) return; const taken = [...B, ...out]; const s = taken.length ? Math.min(...taken.map(t => adiff(t, a))) : Math.PI; if (s > bs + 1e-6){ bs = s; best = a; } });
    out.push(best == null ? k : best); }
  return out; }
const f1 = v => (+v).toFixed(1);
const lineS = (x1, y1, x2, y2, c, w) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
/* bonds plus lone pairs ('lewis'), empty holes ('model') or nothing ('full' = complete structural formula) */
function core(g, C, mode, o = {}){ let s = ''; const trim = o.trim || 0, d0 = o.dist || 46, model = mode === 'model';
  g.b.forEach(b => { const [x1, y1] = C[b.i], [x2, y2] = C[b.j]; let dx = x2 - x1, dy = y2 - y1; const L0 = Math.hypot(dx, dy) || 1; dx /= L0; dy /= L0; const nx = -dy, ny = dx;
    const ax = x1 + dx * trim, ay = y1 + dy * trim, bx = x2 - dx * trim, by = y2 - dy * trim, offs = b.o === 1 ? [0] : b.o === 2 ? [-1, 1] : [-1, 0, 1];
    if (model){ if (b.o === 1) s += lineS(ax, ay, bx, by, '#4b5563', 13) + lineS(ax, ay, bx, by, '#aab2bb', 8.5) + lineS(ax + nx * 2, ay + ny * 2, bx + nx * 2, by + ny * 2, '#e5e9ed', 2);
      else offs.forEach(k => { const off = k * (b.o === 2 ? 9 : 11), mx = (ax + bx) / 2 + nx * off * 1.7, my = (ay + by) / 2 + ny * off * 1.7, p = `M${f1(ax + nx * off * .5)} ${f1(ay + ny * off * .5)} Q${f1(mx)} ${f1(my)} ${f1(bx + nx * off * .5)} ${f1(by + ny * off * .5)}`;
        s += `<path d="${p}" stroke="#4b5563" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="${p}" stroke="#b9c0c8" stroke-width="4.2" fill="none" stroke-linecap="round"/>`; }); }
    else offs.forEach(k => { const off = k * (b.o === 2 ? 6 : 8); s += lineS(ax + nx * off, ay + ny * off, bx + nx * off, by + ny * off, '#1e293b', 3.6); }); });
  if (mode !== 'full') g.a.forEach((x, i) => { const n = model ? Math.max(0, holesLeft(g, i)) : idealLP(g, i); if (!n) return;
    slotAngles(g, C, i, n).forEach(a => { const px = C[i][0] + Math.cos(a) * d0, py = C[i][1] + Math.sin(a) * d0;
      if (model) s += `<circle cx="${f1(px)}" cy="${f1(py)}" r="7.5" fill="#fff" stroke="#334155" stroke-width="2.4"/>`;
      else { const qx = -Math.sin(a) * 6.5, qy = Math.cos(a) * 6.5; s += `<circle cx="${f1(px + qx)}" cy="${f1(py + qy)}" r="4.6" fill="#1e293b"/><circle cx="${f1(px - qx)}" cy="${f1(py - qy)}" r="4.6" fill="#1e293b"/>`; } }); });
  return s; }
const ballGrad = el => { const c = EL[el].c; return el === 'H' ? 'radial-gradient(circle at 35% 30%,#ffffff,#eceee9 55%,#a9aea6)' : `radial-gradient(circle at 35% 30%,${Art.light(c, .5)},${c} 55%,${Art.dark(c, .38)})`; };
let GID = 0;
function gradDefs(p, els){ return [...new Set(els)].map(el => { const c = EL[el].c, hi = el === 'H' ? '#ffffff' : Art.light(c, .55), lo = el === 'H' ? '#a3a89f' : Art.dark(c, .45);
  return `<radialGradient id="${p}${el}" cx=".36" cy=".32" r=".72"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`; }).join(''); }
/* static 2-D picture: 'model' (kit balls), 'lewis' (symbols, bonds, lone pairs) or 'full' (complete structural formula) */
function drawSVG(g, mode, o = {}){ if (!g.a.length) return '<p class="tip">—</p>';
  const Lo = layout(g, o.cols || 6), F = frame(Lo, .62, 200, 140), C = F.C, p = 'd' + (++GID) + '_', model = mode === 'model';
  let s = core(g, C, mode, {trim: model ? 0 : 23, dist: model ? 38 : 31});
  g.a.forEach((x, i) => { const [cx, cy] = C[i];
    if (model){ const r = 15 + EL[x.el].r * 30; s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="url(#${p}${x.el})" stroke="${x.el === 'H' ? '#7b8178' : Art.dark(EL[x.el].c, .5)}" stroke-width="1.5"/><text x="${f1(cx)}" y="${f1(cy + 8)}" text-anchor="middle" font-size="22" font-weight="800" fill="${EL[x.el].tx}">${x.el}</text>`; }
    else s += `<text x="${f1(cx)}" y="${f1(cy + 12)}" text-anchor="middle" font-size="34" font-weight="800" fill="#14232f">${x.el}</text>`; });
  return `<svg viewBox="0 0 ${f1(F.VW)} ${f1(F.VH)}" role="img" aria-label="${esc(o.label || (model ? 'Model drawing' : 'Structural formula'))}" style="width:100%;max-width:${o.max || 260}px;height:auto"><defs>${model ? gradDefs(p, g.a.map(x => x.el)) : ''}</defs>${s}</svg>`; }
const bondListTxt = g => g.b.map(b => `${nm(g, b.i)}–${nm(g, b.j)} ${BW[b.o]}`).join(', ');

/* ---------------- 3-D geometry, picture and viewer ---------------- */
const V3 = {add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2])};
const unit = a => V3.mul(a, 1 / (V3.len(a) || 1));
const ALPHA = {2: Math.PI, 3: 2 * Math.PI / 3, 4: Math.acos(-1 / 3)};
function idealSet(k, a, u, th){ const w = V3.cross(a, u), out = [a]; if (k < 2) return out; const al = ALPHA[k];
  for (let j = 0; j < k - 1; j++){ const ph = th + j * 2 * Math.PI / (k - 1);
    out.push(unit(V3.add(V3.mul(a, Math.cos(al)), V3.mul(V3.add(V3.mul(u, Math.cos(ph)), V3.mul(w, Math.sin(ph))), Math.sin(al))))); }
  return out; }
const perpOf = a => unit(V3.cross(a, Math.abs(a[0]) < .9 ? [1, 0, 0] : [0, 1, 0]));
const BR = el => EL[el].r * 1.3;
const ELS_ALL = Object.keys(EL);
const blen = (g, i, j, o) => (EL[g.a[i].el].cov + EL[g.a[j].el].cov) * [1, .87, .78][o - 1] * 1.45;
/* positions (not centered); lone-pair directions in LPD */
function geom3d(g){ const n = g.a.length, P = new Array(n), LPD = g.a.map(() => []), lp = g.a.map((_, i) => idealLP(g, i)), F = new Array(n);
  const heavy = i => g.a[i].el !== 'H', steric = i => nbrs(g, i).length + lp[i];
  const sorted = i => nbrs(g, i).sort((x, y) => heavy(y.k) - heavy(x.k) || x.k - y.k);
  const walk = Q => { while (Q.length){ const i = Q.shift(), fr = F[i], k = Math.max(1, steric(i)), nb = sorted(i), kids = nb.filter(x => x.k !== fr.par && !P[x.k]);
      if (!nb.length && !lp[i]) continue;
      const set = fr.ax ? idealSet(k, fr.ax, fr.u, fr.th) : idealSet(k, [1, 0, 0], [0, 1, 0], 0);
      const doms = fr.ax ? set.slice(1) : set.slice();
      kids.forEach((x, m) => { const d = doms[m]; if (!d) return; P[x.k] = V3.add(P[i], V3.mul(d, blen(g, i, x.k, x.o)));
        const ax = V3.mul(d, -1); let u = null, th = Math.PI;
        const pool = [...(fr.ax ? [set[0]] : []), ...doms.slice(0, kids.length).filter(v => v !== d), ...doms.slice(kids.length)];
        for (const v of pool){ const pr = V3.sub(v, V3.mul(d, V3.dot(v, d))); if (V3.len(pr) > .2){ u = unit(pr); break; } }
        if (!u){ u = V3.len(V3.sub(fr.u, V3.mul(d, V3.dot(fr.u, d)))) > .2 ? unit(V3.sub(fr.u, V3.mul(d, V3.dot(fr.u, d)))) : perpOf(d);
          const other = fr.ax ? fr.po : (m > 0 ? kids[0].o : 0); th = (fr.ax ? fr.th : 0) + (other === 2 && x.o === 2 ? Math.PI / 2 : 0) + (fr.ax ? 0 : Math.PI); }
        F[x.k] = {ax, u, th, par: i, po: x.o}; Q.push(x.k); });
      LPD[i] = doms.slice(kids.length, kids.length + lp[i]); } };
  const ring = findCycle(g); let compX = 0;
  if (ring){ const m = ring.length, bl = blen(g, ring[0], ring[1], 1), R = bl / (2 * Math.sin(Math.PI / m)), z = [0, 0, 1], be = 54.75 * Math.PI / 180, Q = [];
    ring.forEach((v, k) => { const a = 2 * Math.PI * k / m; P[v] = [R * Math.cos(a), R * Math.sin(a), 0]; });
    ring.forEach(v => { const r = unit([P[v][0], P[v][1], 0]), ex = nbrs(g, v).filter(x => !ring.includes(x.k));
      const dirs = ex.length === 1 ? [r] : [V3.add(V3.mul(r, Math.cos(be)), V3.mul(z, Math.sin(be))), V3.add(V3.mul(r, Math.cos(be)), V3.mul(z, -Math.sin(be)))];
      ex.forEach((x, m2) => { const d = dirs[m2] || r; P[x.k] = V3.add(P[v], V3.mul(d, blen(g, v, x.k, x.o))); F[x.k] = {ax: V3.mul(d, -1), u: perpOf(d), th: Math.PI, par: v, po: x.o}; Q.push(x.k); }); });
    walk(Q); compX = 3 * R + 4; }
  for (let s0 = 0; s0 < n; s0++){ if (P[s0]) continue;
    let root = s0; const comp = [], st = [s0], vis = new Set([s0]); while (st.length){ const v = st.pop(); comp.push(v); nbrs(g, v).forEach(x => { if (!vis.has(x.k)){ vis.add(x.k); st.push(x.k); } }); }
    const sc = i => nbrs(g, i).length * 10 + (heavy(i) ? 1 : 0); comp.forEach(i => { if (sc(i) > sc(root)) root = i; });
    P[root] = [compX, 0, 0]; F[root] = {ax: null, u: [0, 1, 0], th: 0, par: -1, po: 0}; compX += 6; walk([root]); }
  return {P, LPD, lp}; }
/* atoms on the far side of a bond: everything reached from start without passing through from */
function branch(g, from, start){ const seen = new Set([from, start]), q = [start]; while (q.length){ const v = q.shift(); nbrs(g, v).forEach(x => { if (!seen.has(x.k)){ seen.add(x.k); q.push(x.k); } }); } seen.delete(from); return [...seen]; }
/* invert one chiral carbon c: swap two of its groups by reflecting those two branches through the plane that bisects them.
   The two smallest branches that hold no other listed center are used, so the rest of the model does not move. */
function invert(g, geo, c, centers = []){ const nb = nbrs(g, c).map(x => ({k: x.k, br: branch(g, c, x.k)})).filter(x => !x.br.some(a => centers.includes(a) && a !== c)).sort((a, b) => a.br.length - b.br.length);
  if (nb.length < 2) return geo; const [A, B] = nb, P0 = geo.P[c], nrm = unit(V3.sub(unit(V3.sub(geo.P[A.k], P0)), unit(V3.sub(geo.P[B.k], P0))));
  const P = geo.P.map(p => p.slice()); [...A.br, ...B.br].forEach(a => { const d = V3.dot(V3.sub(P[a], P0), nrm); P[a] = V3.sub(P[a], V3.mul(nrm, 2 * d)); });
  return {P, LPD: geo.LPD, lp: geo.lp}; }
const centroid = P => P.reduce((s, p) => V3.add(s, p), [0, 0, 0]).map(v => v / Math.max(1, P.length));
const rotP = (yaw, pitch) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cpp = Math.cos(pitch), sp = Math.sin(pitch);
  return p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1]; return [x, y * cpp - z * sp, y * sp + z * cpp]; }; };
/* atoms of B that have no atom of the same element within tol in A (and the other way): what does not line up when stacked */
function mismatch(gA, PA, gB, PB, tol = .5){ const badA = [], badB = [];
  gB.a.forEach((x, i) => { if (!gA.a.some((y, j) => y.el === x.el && V3.len(V3.sub(PA[j], PB[i])) < tol)) badB.push(i); });
  gA.a.forEach((x, i) => { if (!gB.a.some((y, j) => y.el === x.el && V3.len(V3.sub(PB[j], PA[i])) < tol)) badA.push(i); });
  return {badA, badB}; }
/* ball-and-stick picture. o: {w, h, label, noSym, hi (Set: blue glow), bad (Set: red ring), ghost: {g, P, bad}, cen, fit, style, lp} */
function svg3d(g, geo, v, o = {}){ const W = o.w || 360, H = o.h || 270, R = rotP(v.yaw, v.pitch), p = 'q' + (++GID) + '_', items = [];
  const cen = o.cen || centroid(geo.P); let rad = 2.3; geo.P.forEach((q, i) => { rad = Math.max(rad, V3.len(V3.sub(q, cen)) + BR(g.a[i].el) + .1); });
  if (o.ghost) o.ghost.P.forEach((q, i) => { rad = Math.max(rad, V3.len(V3.sub(q, cen)) + BR(o.ghost.g.a[i].el) + .1); });
  const Q = geo.P.map(q => R(V3.sub(q, cen))); let s = Math.min(W, H) * .49 / rad, ox = 0, oy = 0;
  if (o.fit){ let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; Q.forEach((q, i) => { const r = BR(g.a[i].el); x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r); });
    s = Math.min(W * .9 / (x1 - x0), H * .9 / (y1 - y0), Math.min(W, H) * .49 / 2.3); ox = -(x0 + x1) / 2; oy = -(y0 + y1) / 2; }
  const X = q => W / 2 + s * (q[0] + ox), Y = q => H / 2 - s * (q[1] + oy);
  const atoms = (gg, QQ, ghost, bad) => { gg.a.forEach((x, i) => { const q = QQ[i], r = BR(x.el) * s, cx = X(q), cy = Y(q), E = EL[x.el];
    let d = ghost ? `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${E.c}" fill-opacity=".28" stroke="${x.el === 'H' ? '#64748b' : Art.dark(E.c, .3)}" stroke-width="2" stroke-dasharray="5 3"/>`
      : `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="url(#${p}${x.el})" stroke="${x.el === 'H' ? '#868b83' : Art.dark(E.c, .55)}" stroke-width="1.2"/><ellipse cx="${f1(cx - r * .33)}" cy="${f1(cy - r * .38)}" rx="${f1(r * .3)}" ry="${f1(r * .2)}" fill="#fff" opacity=".45"/>`;
    if (!ghost && o.hi && o.hi.has(i)) d = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r + 5)}" fill="none" stroke="#2563eb" stroke-width="4" opacity=".85"/>` + d;
    if (bad && bad.has(i)) d += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r + 4)}" fill="none" stroke="#dc2626" stroke-width="3.5"/>`;
    if (!o.noSym && !ghost){ const t = E.lab || x.el, fz = r * .95 * Math.min(1, 2.3 / Math.max(2, t.length)); d += `<text x="${f1(cx)}" y="${f1(cy + fz * .36)}" text-anchor="middle" font-size="${f1(fz)}" font-weight="800" fill="${E.tx}">${esc(t)}</text>`; }
    items.push({z: q[2] + (ghost ? .02 : 0), d}); }); };
  const bonds = (gg, QQ, ghost) => gg.b.forEach(b => { const qa = QQ[b.i], qb = QQ[b.j], ax = X(qa), ay = Y(qa), bx = X(qb), by = Y(qb), mx = (ax + bx) / 2, my = (ay + by) / 2; let dx = bx - ax, dy = by - ay; const l = Math.hypot(dx, dy);
    let nx = 0, ny = 1; if (l > 1e-3){ nx = -dy / l; ny = dx / l; }
    const half = (x1, y1, x2, y2) => { if (ghost) return lineS(x1, y1, x2, y2, '#94a3b8', f1(.06 * s));
      if (b.o === 1) return lineS(x1, y1, x2, y2, '#4b5563', f1(.17 * s)) + lineS(x1, y1, x2, y2, '#a9b1ba', f1(.11 * s)) + lineS(x1 + nx * .03 * s, y1 + ny * .03 * s, x2 + nx * .03 * s, y2 + ny * .03 * s, '#e8ecef', f1(.025 * s));
      return (b.o === 2 ? [-1, 1] : [-1, 0, 1]).map(k => { const off = k * .12 * s, c1x = x1 + nx * off * .5, c1y = y1 + ny * off * .5, ex = x2 + nx * off * 1.5, ey = y2 + ny * off * 1.5, kx = (x1 + x2) / 2 + nx * off * 1.25, ky = (y1 + y2) / 2 + ny * off * 1.25;
        const d = `M${f1(c1x)} ${f1(c1y)} Q${f1(kx)} ${f1(ky)} ${f1(ex)} ${f1(ey)}`; return `<path d="${d}" stroke="#4b5563" stroke-width="${f1(.09 * s)}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#bcc3ca" stroke-width="${f1(.05 * s)}" fill="none" stroke-linecap="round"/>`; }).join(''); };
    items.push({z: qa[2] - 1e-3, d: half(ax, ay, mx, my)}); items.push({z: qb[2] - 1e-3, d: half(bx, by, mx, my)}); });
  bonds(g, Q, false); atoms(g, Q, false, o.bad);
  if (o.lp) g.a.forEach((x, i) => (geo.LPD[i] || []).forEach(d => { const q = Q[i], q2 = R(d), lc = V3.add(q, V3.mul(q2, BR(x.el) + .36)), ex = X(lc), ey = Y(lc), sxy = Math.hypot(q2[0], q2[1]);
    const rot = Math.atan2(-q2[1], q2[0]) * 180 / Math.PI, rx = .42 * s * (.42 + .58 * sxy), ry = .27 * s;
    items.push({z: q[2] + q2[2] * .6, d: `<g transform="translate(${f1(ex)} ${f1(ey)}) rotate(${f1(rot)})"><ellipse rx="${f1(rx)}" ry="${f1(ry)}" fill="#8b5cf6" fill-opacity=".22" stroke="#7c3aed" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 3"/></g>`}); }));
  if (o.ghost){ const GQ = o.ghost.P.map(q => R(V3.sub(q, cen))); bonds(o.ghost.g, GQ, true); atoms(o.ghost.g, GQ, true, o.ghost.bad); }
  items.sort((a, b) => a.z - b.z);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Ball-and-stick model')}"${o.style ? ` style="${o.style}"` : ''}><defs>${gradDefs(p, g.a.map(x => x.el))}</defs>${items.map(x => x.d).join('')}</svg>`; }
function bestView(g, geo){ let best = {yaw: .6, pitch: .35}, bs = -1;
  [.3, .65, 1.0, 1.35, 1.9, 2.5].forEach(yaw => [.3, .55, -.35, .85].forEach(pitch => { const R = rotP(yaw, pitch), Q = geo.P.map(R); let m = 9;
    for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++){ const d = Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]) / (BR(g.a[i].el) + BR(g.a[j].el)); m = Math.min(m, d); }
    if (m > bs + .02){ bs = m; best = {yaw, pitch}; } }));
  return best; }
const snapSVG = (g, label, w = 200, h = 150, o = {}) => { if (!g || !g.a.length) return '—'; const geo = o.geo || geom3d(g); return svg3d(g, geo, o.view || bestView(g, geo), Object.assign({w, h, label: label || 'Model sketch', fit: true, style: 'width:100%;max-width:' + w + 'px;height:auto'}, o)); };
function describe(g){ if (g.a.some(x => EL[x.el].grp)) return 'Balls: ' + g.a.map((x, i) => EL[x.el].lab || x.el).join(', ') + '. Bonds: ' + g.b.map(b => `${EL[g.a[b.i].el].lab || g.a[b.i].el}–${EL[g.a[b.j].el].lab || g.a[b.j].el}`).join(', ') + '.';
  const c = counts(g), hb = g.b.filter(b => g.a[b.i].el !== 'H' && g.a[b.j].el !== 'H'), hv = g.a.map((x, i) => i).filter(i => g.a[i].el !== 'H' && nbrs(g, i).some(y => g.a[y.k].el === 'H'));
  return 'Atoms: ' + ELS.filter(e => c[e]).map(e => `${c[e]} ${EL[e].color} ${e}`).join(', ') + '. ' + (hb.length ? 'Bonds between the non-H atoms: ' + hb.map(b => `${nm(g, b.i)}–${nm(g, b.j)} ${BW[b.o]}`).join(', ') + '. ' : '')
    + (hv.length ? 'H atoms: ' + hv.map(i => `${nbrs(g, i).filter(y => g.a[y.k].el === 'H').length} on ${nm(g, i)}`).join(', ') + '.' : ''); }
const VIEWS = {}, VIEWERS = {};
/* o: {geo, label, desc, hi, ghost, bad, view, lp} */
function viewerHTML(vk, g, o = {}){ const geo = o.geo || geom3d(g), V = VIEWS[vk] || (VIEWS[vk] = Object.assign({}, o.view || bestView(g, geo)));
  VIEWERS[vk] = {g, geo, o};
  return `<div class="v3" id="v3_${vk}"><div class="v3box" id="v3b_${vk}" tabindex="0" role="group" aria-label="${esc(o.label || '3-D model')}. Drag sideways, use the turn buttons, or press the arrow keys to turn it." aria-describedby="v3d_${vk}">${svg3d(g, geo, V, viewOpts(o))}</div>
   <div class="v3ctl"><button type="button" class="btn" data-rot="l" aria-label="Turn left">↺ Left</button><button type="button" class="btn" data-rot="r" aria-label="Turn right">↻ Right</button><button type="button" class="btn" data-rot="u" aria-label="Tilt the top away">⤒ Tilt</button><button type="button" class="btn" data-rot="d" aria-label="Tilt the top toward you">⤓ Tilt</button></div>
   <p class="tip v3d" id="v3d_${vk}">${esc(o.desc || describe(g))}</p></div>`; }
const viewOpts = o => ({lp: o.lp, noSym: o.noSym, label: o.label || '3-D ball-and-stick model', hi: o.hi, bad: o.bad, ghost: o.ghost, cen: o.cen});
function wireViewer(vk, onTurn){ const box = $('v3b_' + vk), W0 = VIEWERS[vk]; if (!box || !W0) return; const V = VIEWS[vk], wrap = $('v3_' + vk);
  let raf = 0; const draw = () => { raf = 0; box.innerHTML = svg3d(W0.g, W0.geo, V, viewOpts(W0.o)); };
  const sched = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const turned = () => { if (!V.turned){ V.turned = 1; if (onTurn) onTurn(); } };
  const turn = (dy, dp) => { V.yaw += dy; V.pitch = clamp(V.pitch + dp, -1.45, 1.45); turned(); draw(); };
  wrap.querySelectorAll('[data-rot]').forEach(b => b.onclick = () => { const r = b.dataset.rot; turn(r === 'l' ? -.4 : r === 'r' ? .4 : 0, r === 'u' ? -.35 : r === 'd' ? .35 : 0); });
  box.addEventListener('keydown', e => { const m = {ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.3], ArrowDown: [0, .3]}[e.key]; if (m){ e.preventDefault(); turn(m[0], m[1]); } });
  let dr = null;
  box.addEventListener('pointerdown', e => { if (e.button > 0) return; dr = {x: e.clientX, y: e.clientY, yaw: V.yaw, pitch: V.pitch, t: e.pointerType}; try { box.setPointerCapture(e.pointerId); } catch (_) {} });
  box.addEventListener('pointermove', e => { if (!dr) return; V.yaw = dr.yaw + (e.clientX - dr.x) * .012; if (dr.t !== 'touch') V.pitch = clamp(dr.pitch + (e.clientY - dr.y) * .012, -1.45, 1.45); if (Math.abs(e.clientX - dr.x) > 6) turned(); sched(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => box.addEventListener(t, () => { dr = null; })); }
const wireViewers = root => root.querySelectorAll('.v3box').forEach(b => wireViewer(b.id.slice(4)));

/* ---------------- 3-try answer boxes (builders, picture picks, typed formulas) ---------------- */
const CK = k => { const s = S(); s.ck = s.ck || {}; return s.ck[k] || (s.ck[k] = {t: 0, ok: false, as: false, fb: '', h: 0, v: '', wrong: []}); };
const tryMsg = '<br><small>Still stuck? Tap 👀 Show answer. Your report will say you used it.</small>';
function failK(k, msg){ const c = CK(k); c.t++; c.fb = fb(msg + (c.t >= SHOW ? tryMsg : ''), 'bad'); }
function passK(k, msg){ const c = CK(k); c.ok = true; c.fb = fb('✅ ' + (msg || 'Correct.'), 'good'); }
function showK(k, msg){ const c = CK(k); c.ok = true; c.as = true; S().calc.as[k] = true; c.fb = fb('👀 ' + (msg || 'Here is the answer.') + ' (your report marks it “(shown)”)', 'info'); }
const SAk = k => CK(k).as ? ' <i>(shown)</i>' : '';
const HINTS = {}, CHECKS = {}, SHOWS = {}, CHOICE = {};
function footHTML(k, label){ const c = CK(k); if (c.ok) return `<div aria-live="polite" data-kfb="${k}">${c.fb}</div>`;
  return `<div class="btnrow">${label ? `<button type="button" class="btn primary" data-kc="${k}">${label}</button>` : ''}<button type="button" class="btn hint" data-kh="${k}">💡 Hint</button>${c.t >= SHOW ? `<button type="button" class="btn show" data-ks="${k}">👀 Show answer</button>` : ''}</div><div aria-live="polite">${c.fb}</div>`; }
function wireFoot(root){
  root.querySelectorAll('[data-kh]').forEach(b => b.onclick = () => { const k = b.dataset.kh, c = CK(k), H = HINTS[k] ? HINTS[k]() : ['Look at 📋 References.']; c.h = Math.min(H.length, (c.h || 0) + 1);
    c.fb = `<div class="hintbox">${H.slice(0, c.h).join('<br>')}${c.h < H.length ? '<br><small>Tap 💡 Hint again for the next hint.</small>' : ''}</div>`; save(); rer(); L.announce(c.fb); });
  root.querySelectorAll('[data-kc]').forEach(b => b.onclick = () => { const k = b.dataset.kc, was = CK(k).ok; if ($('t_' + k)) CK(k).v = capsFix($('t_' + k).value); CHECKS[k](); save(); rer(); L.announce(CK(k).fb);
    if (!was && CK(k).ok){ const f = document.querySelector(`[data-kfb="${k}"]`); if (f){ const t = f.getBoundingClientRect().top; if (t < 0 || t > innerHeight * .7) scrollBy(0, t - 80); } } });
  root.querySelectorAll('[data-ks]').forEach(b => b.onclick = () => { SHOWS[b.dataset.ks](); save(); rer(); L.announce(CK(b.dataset.ks).fb); }); }
/* picture or text choices as buttons: opts = [{v, html}] or ['text']; d = {want(), why(v) → reason, right: 'why the right answer is right'} */
function choiceHTML(k, opts, label, o = {}){ const c = CK(k); opts = opts.map(x => typeof x === 'string' ? {v: x, html: esc(x)} : x);
  return `<div class="lab2" id="lb_${k}">${label}${SAk(k)}</div><div class="chips ${o.cls || ''}" role="group" aria-labelledby="lb_${k}">${opts.map(x => { const sel = c.ok && c.v === x.v, no = !c.ok && c.wrong.includes(x.v);
    return `<button type="button" class="btn ${sel ? 'sel' : no ? 'nope' : ''}" data-cg="${k}" data-v="${esc(x.v)}" ${c.ok ? 'disabled' : ''} aria-pressed="${sel}"${x.aria ? ` aria-label="${esc(x.aria)}${sel ? ' (your answer)' : no ? ' (tried)' : ''}"` : ''}>${sel ? '✓ ' : no ? '✗ ' : ''}${x.html}</button>`; }).join('')}</div>${footHTML(k)}`; }
function wireChoice(root){ root.querySelectorAll('[data-cg]').forEach(b => b.onclick = () => { const k = b.dataset.cg, v = b.dataset.v, d = CHOICE[k], c = CK(k); if (c.ok) return;
  c.v = v; if (v === d.want()) passK(k, (d.label ? d.label(v) : esc(v)) + '.' + (d.right ? ' ' + (typeof d.right === 'function' ? d.right() : d.right) : ''));
  else if (c.wrong.includes(v)) L.toast('You already tried that one. Pick a different answer.');
  else { c.wrong.push(v); failK(k, (d.why && d.why(v)) || 'Not quite. Tap 💡 Hint.'); }
  save(); rer(); L.announce(c.fb); }); }
function regChoice(k, want, why, right, hints, label){ CHOICE[k] = {want, why, right, label}; SHOWS[k] = () => { CK(k).v = want(); showK(k, (label ? label(want()) : esc(want())) + '.'); }; if (hints) HINTS[k] = hints; }
/* typed text box (formulas) */
function textHTML(k, lab, o = {}){ const c = CK(k);
  if (c.ok) return `<div class="fld done"><div class="lab2">${lab}</div><div class="ans">${fm(c.v)}${SAk(k)}</div>${footHTML(k)}</div>`;
  return `<div class="fld"><label class="lab2" for="t_${k}" style="display:block">${lab}</label><div class="inline"><input class="num ${c.t ? 'no' : ''}" id="t_${k}" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="${esc(o.ph || '')}" value="${esc(c.v || '')}"><button type="button" class="btn primary" data-kc="${k}" aria-label="Check ${esc(lab.replace(/<[^>]+>/g, ''))}">✓ Check</button></div>${o.note ? `<p class="tip" style="margin:4px 0 0">${o.note}</p>` : ''}${footHTML(k)}</div>`; }
function wireText(root){ root.querySelectorAll('input[id^="t_"]').forEach(el => { const k = el.id.slice(2); el.oninput = () => { CK(k).v = el.value; save(); };
  el.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); CK(k).v = capsFix(el.value); const box = el.parentElement.closest('[id]'), bid = box && box.id !== 'station' ? box.id : ''; CHECKS[k](); save(); rer(); L.announce(CK(k).fb);
    const n = $('t_' + k) || (CK(k).ok && bid && $(bid) && $(bid).querySelector('input.num:not([readonly]):not([disabled])')); if (n) n.focus({preventScroll: true}); } }; }); }
/* a typed condensed formula checked against a target graph (or a function giving one) */
function regCond(k, target, o = {}){ const tg = () => typeof target === 'function' ? target() : target;
  HINTS[k] = () => o.hints || ['Write each carbon with the H atoms on it (CH₃, CH₂, CH), left to right along the chain.', 'A branch goes in parentheses right after the carbon it is on: CH₃CH(CH₃)CH₃. A halogen is written with its carbon: CH₃CHClCH₃.'];
  CHECKS[k] = () => { const c = CK(k), r = parseCond(c.v); if (r.msg){ if (r.empty) c.fb = fb(r.msg, 'bad'); else failK(k, r.msg); return; }
    const T0 = tg(); if (!T0 || !T0.a.length){ c.fb = fb('Build the model first.', 'bad'); return; }
    if (iso(r.g, T0)) return passK(k, 'That condensed formula matches the model.');
    const a = counts(r.g), b = counts(T0); failK(k, !sameCounts(a, b) ? `Your formula has ${hill(r.g)}, but the model is ${hill(T0)}. Count the atoms on each carbon.` : 'Right atoms, but they are connected differently (that is an isomer). Follow the model’s chain one carbon at a time.'); };
  SHOWS[k] = () => { CK(k).v = condensed(tg()); showK(k, fm(CK(k).v)); }; }

/* ---------------- builder UI (the model kit) ----------------
   ctx = {key, lim: {el: balls in the kit}, ck (answer key), label (check button), start (optional graph)}; the graph lives in S().mol[key].g */
const molOf = key => { const s = S(); s.mol = s.mol || {}; return s.mol[key] || (s.mol[key] = {g: G0(), notes: []}); };
const noteOf = (key, t) => { const n = molOf(key).notes; if (t && !n.includes(t) && n.length < 10) n.push(t); };
const UIS = {}; const ui = key => UIS[key] || (UIS[key] = {sel: null, tool: 'bond', hist: [], msg: '', cls: ''});
const TIPS = {bond: 'Tap a ball in the kit to add it: it bonds to the selected atom (orange ring), and a new C, N or O becomes the selected one, so C, C, C makes a chain. When you add an H or a halogen, the same atom stays selected. To build on a different atom, tap the selected atom to let go, then tap the atom you want. With an atom selected, tapping another atom bonds the two. Tap a bond again for double, then triple.',
  rm: 'Tap an atom or a bond to remove it.'};
function holesText(g){ const L2 = g.a.map((_, i) => [i, holesLeft(g, i)]).filter(x => x[1] > 0), tot = L2.reduce((s, x) => s + x[1], 0);
  return {tot, txt: L2.slice(0, 5).map(([i, h]) => h + ' on ' + nm(g, i)).join(', ') + (L2.length > 5 ? ', …' : '')}; }
function builderHTML(ctx){ const g = molOf(ctx.key).g, U = ui(ctx.key), cn = counts(g);
  const tray = `<div class="lab2" id="ty_${ctx.key}">Model kit</div><div class="tray" role="group" aria-labelledby="ty_${ctx.key}">${ELS.filter(e => ctx.lim[e]).map(e => { const left = ctx.lim[e] - (cn[e] || 0), E = EL[e];
    return `<button type="button" class="btn ${left ? '' : 'out'}" data-add="${e}"><span class="ball" style="background:${ballGrad(e)};color:${E.tx}" aria-hidden="true">${e}</span><span><span class="sr">Add ${E.name.toLowerCase()}: ${E.color} ball, ${plural(E.holes, 'hole')}, </span><small>${left} left</small></span></button>`; }).join('')}</div>`;
  const tools = `<div class="tools" role="group" aria-label="Tools"><button type="button" class="btn" data-tool="bond" aria-pressed="${U.tool === 'bond'}">🔗 Bond</button><button type="button" class="btn" data-tool="rm" aria-pressed="${U.tool === 'rm'}">✕ Remove</button><button type="button" class="btn" data-fillh="1">+H Fill holes</button><button type="button" class="btn" data-undo="1" ${U.hist.length ? '' : 'disabled'}>↶ Undo</button></div>`;
  const h = holesText(g), stat = `<b>Holes left: ${h.tot}</b>${h.tot ? ` (${esc(h.txt)})` : g.a.length ? ' ✓ every hole is filled' : ''} · ${hill(g) || 'no atoms yet'}`;
  const lists = g.a.length ? `<details class="blx"><summary>Atom and bond list (for keyboards and screen readers)</summary><div class="lab2">Bonds</div><div class="blist">${g.b.length ? g.b.map((b, bi) => `<button type="button" class="btn" data-b="${bi}" data-w="list">${nm(g, b.i)}–${nm(g, b.j)}: ${BW[b.o]}</button>`).join('') : '<span class="tip">No bonds yet.</span>'}</div>
    <div class="lab2">Atoms</div><div class="blist">${g.a.map((x, i) => `<button type="button" class="btn" data-a="${i}" data-w="list" aria-pressed="${U.sel === i}">${nm(g, i)}: ${Math.max(0, holesLeft(g, i))} open</button>`).join('')}</div></details>` : '';
  return `<div class="bld" id="bld_${ctx.key}">${tray}${tools}<div class="bstat" aria-live="polite">${stat}</div><div class="bmsg ${U.cls}" role="status">${U.msg}</div>
   ${areaHTML(ctx, g, U)}<p class="btip">${TIPS[U.tool]}</p>${footHTML(ctx.ck, ctx.label || '✓ Check my model')}${lists}${g.a.length ? `<div class="btnrow"><button type="button" class="btn danger" data-clear="1" style="flex:0 1 auto">Take it apart: start over</button></div>` : ''}</div>`; }
function areaHTML(ctx, g, U){ if (!g.a.length) return `<div class="area empty" role="group" aria-label="Work area">Tap a ball in the kit to put an atom here.</div>`;
  const Lo = layout(g, narrow() ? 4 : 7), F = frame(Lo), C = F.C, pc = (v, t) => (v / t * 100).toFixed(2), wB = `max(40px,${(50 / F.VW * 100).toFixed(2)}%)`;
  const svg = `<svg viewBox="0 0 ${f1(F.VW)} ${f1(F.VH)}" aria-hidden="true" focusable="false">${core(g, C, 'model', {dist: 47})}</svg>`;
  const hs = g.b.map((b, bi) => { const mx = (C[b.i][0] + C[b.j][0]) / 2, my = (C[b.i][1] + C[b.j][1]) / 2;
    return `<button type="button" class="bh" data-b="${bi}" data-w="area" style="left:${pc(mx, F.VW)}%;top:${pc(my, F.VH)}%" aria-label="Bond ${nm(g, b.i)} to ${nm(g, b.j)}, ${BW[b.o]}. ${U.tool === 'rm' ? 'Tap to remove it.' : 'Tap to change it.'}">${['', '–', '=', '≡'][b.o]}</button>`; }).join('');
  const as = g.a.map((x, i) => { const {k, tot} = idxOf(g, i), E = EL[x.el];
    return `<button type="button" class="ab mb ${U.sel === i ? 'sel' : ''}" data-a="${i}" data-w="area" style="left:${pc(C[i][0], F.VW)}%;top:${pc(C[i][1], F.VH)}%;width:${wB};background:${ballGrad(x.el)};color:${E.tx};border-color:${x.el === 'H' ? '#9aa097' : Art.dark(E.c, .45)}" aria-pressed="${U.sel === i}" aria-label="${esc(longNm(g, i) + ', ' + E.color + ' ball, ' + bsum(g, i) + ' of ' + plural(E.holes, 'hole') + ' filled' + (U.sel === i ? ', selected' : ''))}">${x.el}${tot > 1 && x.el !== 'H' ? `<small aria-hidden="true">${k}</small>` : ''}</button>`; }).join('');
  const minW = Math.round((Lo.W + .5) * 46);
  return `<div class="areawrap" style="overflow-x:auto"><div class="area" role="group" aria-label="Work area: your model" style="max-width:${Math.round(F.VW * .9)}px;min-width:min(${minW}px,${Math.round(F.VW * .9)}px);aspect-ratio:${f1(F.VW)}/${f1(F.VH)}">${svg}${hs}${as}</div></div>`; }
function bApply(ctx, r, focus){ const U = ui(ctx.key), m = molOf(ctx.key);
  if (r.note) noteOf(ctx.key, r.note);
  if (r.g){ U.hist.push(cp(m.g)); if (U.hist.length > 40) U.hist.shift(); m.g = r.g; }
  U.msg = r.msg || ''; U.cls = r.note ? 'warn' : ''; save(); bRebuild(ctx, focus); }
function bRebuild(ctx, focus){ const host = $('bld_' + ctx.key); if (!host) return; const t = document.createElement('div'); t.innerHTML = builderHTML(ctx); const nb = t.firstElementChild; host.replaceWith(nb); wireBuilder(ctx);
  if (ctx.onChange) ctx.onChange(); { const U0 = ui(ctx.key); if (U0.msg) L.announce(U0.msg); }
  if (focus){ const el = nb.querySelector(focus) || nb.querySelector('[data-add]'); if (el) el.focus({preventScroll: true}); } }
function wireBuilder(ctx){ const root = $('bld_' + ctx.key); if (!root) return; const U = ui(ctx.key), m = () => molOf(ctx.key);
  root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const el = b.dataset.add, sel = U.tool === 'bond' ? U.sel : null, r = opAdd(m().g, el, ctx.lim, sel); U.tool = 'bond';
    if (r.g){ if (r.selNew != null) U.sel = r.selNew; else if (!r.keepSel) U.sel = null; }
    bApply(ctx, r, `[data-add="${el}"]`); });
  root.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { U.tool = b.dataset.tool; U.sel = null; U.msg = ''; U.cls = ''; bRebuild(ctx, `[data-tool="${U.tool}"]`); });
  root.querySelector('[data-fillh]').onclick = () => { U.sel = null; bApply(ctx, opFillH(m().g, ctx.lim), '[data-fillh]'); };
  const ub = root.querySelector('[data-undo]'); if (ub) ub.onclick = () => { if (!U.hist.length) return; m().g = U.hist.pop(); U.sel = null; U.msg = 'Undone.'; U.cls = ''; save(); bRebuild(ctx, '[data-undo]'); };
  const cb = root.querySelector('[data-clear]'); if (cb) cb.onclick = () => { U.hist.push(cp(m().g)); m().g = G0(); U.msg = 'Taken apart. ↶ Undo puts it back together.'; U.sel = null; U.cls = ''; save(); bRebuild(ctx, '[data-add]'); };
  root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const i = +b.dataset.a, w = b.dataset.w, g = m().g, f = `[data-a="${i}"][data-w="${w}"]`;
    if (U.tool === 'rm'){ U.sel = null; return bApply(ctx, opRmAtom(g, i), '[data-add]'); }
    if (U.sel == null || U.sel >= g.a.length){ U.sel = i; U.msg = `${nm(g, i)} is selected. Tap a ball in the kit to bond a new atom to it, or tap another atom to bond them. Tap ${nm(g, i)} again to let go.`; U.cls = ''; return bRebuild(ctx, f); }
    if (U.sel === i){ U.sel = null; U.msg = `${nm(g, i)} is no longer selected.`; U.cls = ''; return bRebuild(ctx, f); }
    const r = opBond(g, U.sel, i); U.sel = null; bApply(ctx, r, f); });
  root.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const bi = +b.dataset.b, w = b.dataset.w, g = m().g;
    if (U.tool === 'rm') return bApply(ctx, opRmBond(g, bi), '[data-add]');
    U.sel = null; bApply(ctx, opCycle(g, bi), `[data-b="${bi}"][data-w="${w}"]`); });
  wireFoot(root); }
/* register the check of a builder against a target graph (or a check function returning {ok, msg}) */
function regBuild(ctx, target, o = {}){ const k = ctx.ck, tg = () => typeof target === 'function' ? target() : target;
  HINTS[k] = () => o.hints || ['Every hole must be filled: C takes 4 bonds, N 3, O 2, and H and the halogens 1.', 'Build the carbon chain (and any O, N or halogen) first, then tap “+H Fill holes”.', 'For a double bond, tap the bond between the two atoms once more (triple: twice).'];
  CHECKS[k] = () => { const g = molOf(ctx.key).g; if (!g.a.length){ CK(k).fb = fb('Add balls from the kit first.', 'bad'); return; }
    if (o.check){ const r = o.check(g); return r.ok ? passK(k, r.msg) : r.soft ? (CK(k).fb = fb(r.msg, 'bad')) : failK(k, r.msg); }
    const T0 = tg(), ca = counts(g), ct = counts(T0);
    for (const el of new Set([...Object.keys(ct), ...Object.keys(ca)])) if ((ca[el] || 0) !== (ct[el] || 0)) return failK(k, `This molecule has ${plural(ct[el] || 0, EL[el].color + ' ' + el + ' ball')}. Your model has ${ca[el] || 0}.`);
    const p = pieces(g); if (p > 1) return failK(k, `Every atom has to be joined into one molecule. Your model is in ${p} separate pieces.`);
    const h = holesText(g); if (h.tot) return failK(k, `Holes left: ${h.tot} (${h.txt}). A finished model has every hole filled.`);
    if (iso(g, T0)) return passK(k, o.okMsg || 'Every hole is filled, and the atoms are bonded the way the structure shows.');
    failK(k, o.isoMsg || 'Every hole is filled, but the atoms are connected differently from the structure (an isomer). Compare which atom is bonded to which.'); };
  SHOWS[k] = () => { molOf(ctx.key).g = cp(tg()); ui(ctx.key).hist = []; showK(k, 'Here is the model.'); }; }

/* drives a builder through its own buttons (used by autoPlay): heavy atoms in index order, ring closures, bond orders, then +H */
function autoBuild(key, target){ const q = s => document.querySelector(`#bld_${key} ${s}`), click = s => { const b = q(s); if (b) b.click(); return !!b; };
  click('[data-clear]'); click('[data-tool="bond"]');
  const t = target, heavy = t.a.map((x, i) => i).filter(i => t.a[i].el !== 'H'), placed = new Map();
  const desel = () => { const s = q('.ab[aria-pressed="true"]'); if (s) s.click(); };
  heavy.forEach((i, n) => { const par = n ? t.b.filter(b => (b.i === i && placed.has(b.j)) || (b.j === i && placed.has(b.i))).map(b => b.i === i ? b.j : b.i)[0] : null;
    desel(); if (par != null) click(`.ab[data-a="${placed.get(par)}"]`); click(`[data-add="${t.a[i].el}"]`); placed.set(i, n); });
  const pb = () => { const g = molOf(key).g; return g; };
  t.b.forEach(b => { if (!placed.has(b.i) || !placed.has(b.j)) return; const g = pb(), A = placed.get(b.i), B = placed.get(b.j);
    if (findB(g, A, B) < 0){ desel(); click(`.ab[data-a="${A}"]`); click(`.ab[data-a="${B}"]`); } });
  t.b.forEach(b => { if (!placed.has(b.i) || !placed.has(b.j)) return; for (let k = 1; k < b.o; k++){ const g = pb(), bi = findB(g, placed.get(b.i), placed.get(b.j)); click(`.bh[data-b="${bi}"]`); } });
  desel(); click('[data-fillh]'); }

const CSS = `.bld{border:1px solid var(--line);border-radius:12px;background:#fff;padding:10px;margin:8px 0}
.tray{display:flex;flex-wrap:wrap;gap:6px}.tray .btn{display:inline-flex;align-items:center;gap:6px;padding:4px 9px 4px 5px;flex:0 1 auto;font-size:15px;touch-action:manipulation}
.tray .btn small{font-weight:600;color:var(--muted);font-size:12.5px}.tray .btn.out{border-style:dashed;background:#f8fafc}
.ball{width:30px;height:30px;border-radius:50%;display:inline-grid;place-items:center;font-size:13px;font-weight:800;border:1px solid #64748b;flex:none}
.tools{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}.tools .btn{flex:1 1 auto;min-width:0;white-space:nowrap;padding:6px 4px;font-size:13.5px;touch-action:manipulation}
.tools .btn[aria-pressed="true"]{background:#e3eef8;border-color:var(--navy2);box-shadow:inset 0 0 0 2px var(--navy2)}
.btip{font-size:13.5px;color:var(--muted);margin:6px 0 0}.bstat{font-size:14.5px;margin:8px 0 0;padding:6px 10px;background:#f8fafc;border:1px solid var(--line);border-radius:9px}
.bmsg{min-height:1.4em;font-size:14.5px;margin:4px 0 0}.bmsg.warn{color:#8a5a00;font-weight:600}
.area{position:relative;margin:8px auto 0;background:#fbfcfe;border:1px dashed #b8c6d2;border-radius:12px;touch-action:manipulation;width:100%}
.area svg{position:absolute;inset:0;width:100%;height:100%}.area.empty{display:grid;place-items:center;min-height:110px;color:var(--muted);font-size:14.5px;text-align:center;padding:10px}
.ab{position:absolute;transform:translate(-50%,-50%);border-radius:50%;aspect-ratio:1/1;min-width:40px;min-height:40px;padding:0;display:grid;place-items:center;font-weight:800;font-size:17px;cursor:pointer;border:2px solid #cbd5e1;line-height:1;z-index:2;touch-action:manipulation;box-shadow:0 2px 4px #0003}
.ab.sel{outline:4px solid #f59e0b;outline-offset:2px}.ab:focus-visible,.bh:focus-visible{outline:3px solid var(--navy2);outline-offset:3px}
.ab small{position:absolute;right:-4px;bottom:-5px;font-size:10.5px;font-weight:800;color:#334155;background:#fff;border:1px solid #cbd5e1;border-radius:7px;padding:0 3px;line-height:1.3}
.bh{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;border:1.5px solid #64748b;background:rgba(255,255,255,.9);font-size:14px;font-weight:800;padding:0;z-index:1;cursor:pointer;color:#334155;line-height:1;touch-action:manipulation}
.bh::before{content:"";position:absolute;inset:-8px;border-radius:50%}
.blist{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.blist .btn{flex:0 1 auto;padding:5px 10px;font-size:14px;min-height:44px}
.blx summary{cursor:pointer;font-size:13.5px;color:var(--muted);margin-top:8px}
.v3{border:1px solid var(--line);border-radius:12px;background:linear-gradient(180deg,#f7fafc,#e8eef3);padding:8px;margin:8px 0}
.v3box{touch-action:pan-y;cursor:grab;border-radius:10px}.v3box:focus-visible{outline:3px solid var(--navy2)}
.v3box svg{display:block;width:100%;max-width:400px;height:auto;margin:0 auto;user-select:none;-webkit-user-select:none}
.v3ctl{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px}.v3ctl .btn{flex:0 1 auto;padding:6px 8px;font-size:14px}
.v3 .tip{margin:6px 2px 0;font-size:13.5px}
.lab2{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:10px 0 2px}
.chips .btn.sel{background:var(--okbg);border-color:var(--ok)}.chips .btn.nope{background:var(--badbg);border-color:#d07a72}
.fld>svg,.fld>div>svg{display:block;margin:0 auto}
.fld{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:#fff;margin:8px 0}.fld.done{background:var(--okbg);border-color:#a7d7b9}.fld .ans{font-size:19px;font-weight:700}
.rowcard{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0;background:#f8fafc}.rowcard>h3{margin:0 0 6px;font-size:18px}
.pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;margin:6px 0}
.pk .btn{text-align:left;display:grid;gap:1px;min-height:50px;padding:6px 8px;font-size:15px}.pk .btn small{font-weight:600;color:var(--muted);font-size:12.5px}
.pk .btn.dn{border-color:var(--ok);background:var(--okbg)}.pk .btn[aria-current="true"]{box-shadow:inset 0 0 0 3px var(--navy2)}
.pic .btn{padding:4px;min-width:0}.pic .btn svg,.pic .btn img{display:block;max-width:150px;height:auto}
.given{display:block;max-width:230px;width:100%;height:auto;margin:6px auto;background:#fff;border:1px solid var(--line);border-radius:10px;padding:6px}
#report svg{max-width:150px;height:auto}`;
(() => { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); })();

return {EL, ELS, G0, cp, T, HX, fillH, bsum, nbrs, findB, counts, holesLeft, idealLP, pieces, hill, molarMass, parseF, sameCounts, iso, findCycle, parseCond, condensed,
  opAdd, opBond, opCycle, opRmAtom, opRmBond, opFillH, layout, drawSVG, geom3d, invert, branch, mismatch, centroid, svg3d, bestView, snapSVG, viewerHTML, wireViewer, wireViewers, describe, VIEWS, V3, unit, rotP,
  CK, failK, passK, showK, SAk, HINTS, CHECKS, SHOWS, CHOICE, footHTML, wireFoot, choiceHTML, wireChoice, regChoice, textHTML, wireText, regCond,
  molOf, noteOf, ui, builderHTML, wireBuilder, regBuild, autoBuild, holesText, fm, plural, cap1, nm, BR};
})();

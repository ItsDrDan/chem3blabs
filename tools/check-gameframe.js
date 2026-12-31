#!/usr/bin/env node
/* Model-building frames (shared/gameframe.js) in Exp 3, 4, 5, 6, 7, 11 and 12 (round C 2026-12-02 added e05 A.5/A.7, e06 B.1, e07 A.1/A.4/D.1/D.3,
   e11 A.2–A.4 and e12 A.1, the student's own amino acid): the station shows the real game in an iframe, pre-set to one model,
   and the step unlocks only when that frame posts done for the right id. Serves github/ itself on 127.0.0.1 (so the frame loads the
   sibling lewisstructures/ and organicreactions/ folders, the same way GitHub Pages serves them), at a 375 px phone width:
   - the frame loads the right game and id, says ready, and nothing on the page is wider than the phone;
   - a done message for another id, or from another window, unlocks nothing;
   - a correct build inside the frame (the game's own Check Answer) marks the model built and opens its question row and the next model;
   - with the game blocked (offline), the plain fallback line appears and lets the student go on.
   Round D (2026-12-02): e11 A.1 serine opens from the student's alanine (&from=alanine), e07 A.4 from methylamine (&from=methylamine),
   and e11 A.2–A.4 are Peptide Party! (aminoacids) Zwitterion & pH frames (q mode=zw&aa=gly&form=…, done ids gly-zw …), built here by taps
   in the frame: move the –OH hydrogen onto N, set N + and O −, type the net charge, Check Answer. Each case may name a piece the frame's src
   must hold (srcHas); the frame's data-id must be the id.
   2026-12-03 (INTERACTIVE-2026-12-03.md): the manuals' instructor checks are builds checked against a key: e03 A.2 trans from cis, e07 A.3
   isomers + propylamine, A.4 methylamine + HCl (Bond Voyage!), D.1/D.3 model changes (acetic acid ⇄ acetamide), e05 A.2 propanal/propanone and
   A.6 (now the look task: mark the atoms bonded to the carbonyl C of the student's propanone), e15 A.1 ribose from deoxyribose, e15 A.2 nucleotide
   (studio kit, P ball) and A.3/A.4 base pairs and strand (Peptide Party! Nucleic Acid Bench, by taps), and e12 A.2/A.4 in Peptide Party! (mode=build&seq=…&task=join|cut, by taps).
   Usage (from github/):  NODE_PATH=node_modules ~/.local/node/bin/node chem3blabs/tools/check-gameframe.js */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const GH = path.join(__dirname, '..', '..');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.pdf': 'application/pdf'};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(GH, p); if (!f.startsWith(GH) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
/* lab, station, frame key, first id (or a page function that returns it), next id (or ''), how to build it correctly inside the frame,
   the question that must open after the build, and an optional page function that reaches the frame (earlier steps done the quick way:
   ok(regex source) marks those choice cells right, as a student would after answering them) */
const LEWIS = async fr => { await fr.evaluate(() => { const g = organicLayout(q.g, true); atoms = g.atoms; bonds = copy(q.g.bonds); draw(); }); await fr.click('#check'); };
/* Peptide Party! glycine zwitterion by taps (kit view at phone width): H 9 is on the –OH oxygen 4, N is atom 0 */
const ZWB = async (fr, pg) => { const tap = async sel => { const h = await fr.$(sel); await h.scrollIntoViewIfNeeded(); const bb = await h.boundingBox(); await pg.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); };
  await tap('.zw-kit [data-za="9"]'); await tap('.zw-kit [data-za="0"]'); await tap('.zw-kit [data-za="0"]'); await fr.click('.zw-bar [data-zch="1"]');
  await tap('.zw-kit [data-za="4"]'); await fr.click('.zw-bar [data-zch="-1"]'); await fr.fill('.zw-net input', '0'); await fr.click('#checkBtn'); };
/* Peptide Party! class-peptide steps by taps: your amino acid after the chain, the chain's –OH (oh-1) and your H (h-2) out as water; then the bond to yours (pb-1) */
const PEPJ = async (fr, pg) => { await fr.evaluate(() => { document.querySelector(`#questionArea .chip[data-k="${pepUrl.seq[2]}"]`).click();
    ['oh-1', 'h-2'].forEach(g => document.querySelector(`#questionArea .grp.hit[data-g="${g}"]`).dispatchEvent(new MouseEvent('click', {bubbles: true}))); document.querySelector('#questionArea .cutbtn').click(); });
  await pg.waitForTimeout(900); await fr.click('#checkBtn'); };
const PEPC = async fr => { await fr.evaluate(() => { document.querySelector('#questionArea .grp.hit[data-g="pb-1"]').dispatchEvent(new MouseEvent('click', {bubbles: true})); document.querySelector('#questionArea .addw').click(); }); await fr.click('#checkBtn'); };
/* Exp 5 A.6 look task: mark the atoms bonded to the C of C=O on the student's own propanone (the kit refuses nothing here; the marks are the answer) */
const LOOK = async fr => { await fr.evaluate(() => { const c = atoms.find(a => a.s === 'C' && bonds.some(b => b.order === 2 && (b.a === a.id || b.b === a.id))); bonds.filter(b => b.a === c.id || b.b === c.id).forEach(b => { atoms.find(a => a.id === (b.a === c.id ? b.b : b.a)).mk = 1; }); draw(); }); await fr.click('#check'); };
/* Peptide Party! Nucleic Acid Bench by taps (2026-12-03): push, draw each key line (or ✋), check; the strand: H from C3′ + –OH from the phosphate, labels, turn */
const NAP = async fr => { await fr.evaluate(() => { const t = g => document.querySelector(`#questionArea .grp.hit[data-g="${g}"]`).dispatchEvent(new MouseEvent('click', {bubbles: true}));
    document.querySelector('#questionArea .pushbtn').click(); const k = naKey(naUrl.x, naUrl.y); if (!k.fit) document.querySelector('#questionArea .nonebtn').click(); else k.rows.forEach(i => { t('L' + i); t('R' + i); }); }); await fr.click('#checkBtn'); };
/* the strand (any length; the lab sends each student's own): H from C3′ + –OH from the phosphate, ✂️ until every nucleotide is joined, labels,
   the partner's bases (the complement of each), turn, the partner's labels */
const NAS = async fr => { await fr.evaluate(() => { const c = s => document.querySelector('#questionArea ' + s).click(); c('[data-p="h3"]'); c('[data-p="ohp"]'); c('.cutbtn');
    for (let i = 0; i < 10 && !document.querySelector('#questionArea .cutbtn').disabled; i++) c('.cutbtn');
    [...naUrl.seq].forEach((b, i) => { const e = document.querySelector(`#questionArea [data-pb="${i}"]`); e.value = naComp(b); e.dispatchEvent(new Event('change')); });
    c('.turnbtn'); c('[data-end="t"]'); c('[data-end="b"]'); c('[data-end="b"]'); c('[data-end="pf"]'); c('[data-end="pt"]'); c('[data-end="pt"]'); }); await fr.click('#checkBtn'); };
const RX = smi => async fr => { await fr.evaluate(w => { document.getElementById('padSmiles').value = w; }, smi); await fr.click('#checkBtn'); };
/* "1/4" runs the first quarter of the cases, so four copies can run side by side */
const [PART, OF] = (process.argv[2] || '1/1').split('/').map((v, i) => i ? +v : v - 1);
const CASES = [
  ['e03', 'xmod', 'a1x', 'ethene', 'propene', LEWIS, () => !!document.querySelector('#c_mod_ethene_s')],
  ['e04', 'models', 'a3', '1-butanol', '2-butanol', LEWIS, () => !!document.querySelector('#c_a3_b1_f')],
  ['e11', 'models', 'a1', 'glycine', 'alanine', LEWIS, () => !!document.querySelector('#c_a1_gly_w')],
  /* round D: serine is made from the student's own alanine */
  ['e11', 'models', 'a1', 'serine', '', LEWIS, () => !!document.querySelector('#c_a1_ser_w'), () => { GFM.mark('glycine', 'y'); GFM.mark('alanine', 'y'); }, 'from=alanine'],
  ['e04', 'lprod', 'a4', 'lucas', '', RX('CC(C)(C)Cl'), () => !!document.querySelector('#c_a45_eq_a')],
  /* round C */
  ['e11', 'models', 'a2', 'gly-zw', 'gly-base', ZWB, () => !!document.querySelector('#c_a2q_z'), () => GFM.cfg.items.forEach(it => GFM.mark(it.id, 'y')), 'aminoacids/?embed=1&mode=zw&aa=gly&form=zw'],
  ['e07', 'a', 'iso', 'propylamine', 'isopropylamine', LEWIS, () => !!document.querySelector('#c_isoc_pr_f')],
  ['e07', 'a', 'a4', 'methylammonium', '', LEWIS, () => !!document.querySelector('#c_a4_bonds_a'), () => { GFI.cfg.items.forEach(it => GFI.mark(it.id, 'y')); ok('^isoc_|^a4_site_'); }, 'mol=methylammonium&from=methylamine'],
  ['e07', 'dm', 'd1', 'acetamide', '', RX('CC(=O)N'), () => !!document.querySelector('#c_dm1_eq_a'), () => { ok('^dm1_rm_'); GFM1.mark('acetamide', 'y'); }],
  ['e07', 'dm', 'd3', 'acetamideHydrolysis', '', RX('CC(=O)O'), () => !!document.querySelector('#c_dm3_hq_a'), () => { GFM1.mark('acetamide', 'y'); GFD1.mark('acetamide', 'y'); GFM3.mark('acetic-acid', 'y'); ok('^dm1_|^dm3_brk_'); }],
  /* 2026-12-03 (INTERACTIVE-2026-12-03.md): the manuals' instructor checks, built against a key */
  ['e03', 'models', 'a3', 'trans-2-butene', '', LEWIS, () => !!document.querySelector('[data-go="props"]'), () => { GFA.cfg.items.forEach(it => GFA.mark(it.id, 'y')); ok('^a3|^a2n_'); }, 'mol=trans-2-butene&from=cis-2-butene'],
  ['e07', 'a', 'a4eq', 'methylamineHCl', '', RX('C[NH3+]'), () => !!document.querySelector('#c_a4i_eq_a'), () => { GFI.cfg.items.forEach(it => GFI.mark(it.id, 'y')); GF4.mark('methylammonium', 'y'); ok('^isoc_|^a4_(site|bonds)_|^a4q$'); }],
  ['e07', 'dm', 'm1', 'acetamide', '', LEWIS, () => !!document.querySelector('iframe[data-gf="d1"]'), () => { ok('^dm1_rm_'); }, 'mol=acetamide&from=acetic-acid'],
  ['e07', 'dm', 'm3', 'acetic-acid', '', LEWIS, () => !!document.querySelector('iframe[data-gf="d3"]'), () => { GFM1.mark('acetamide', 'y'); GFD1.mark('acetamide', 'y'); ok('^dm1_|^dm3_brk_'); }, 'mol=acetic-acid&from=acetamide'],
  ['e05', 'models', 'a4', 'propanone', '', LEWIS, () => !!document.querySelector('#c_aq_mf_a'), () => { ok('^a13_'); DEMOS[0].gf.mark('propanal', 'y'); }],
  ['e05', 'models', 'a6', 'propanone-try', '', LOOK, () => !!document.querySelector('#c_aq_k_a'), () => { ok('^a13_|^aq_(cf1|cf2|ty|mf|iso|ox)_'); DEMOS[0].gf.cfg.items.forEach(it => DEMOS[0].gf.mark(it.id, 'y')); DEMOS[1].gf.mark('propanalOx', 'y'); }, 'mol=propanone-try&from=propanone'],
  ['e15', 'mod', 'a1', 'ribose', '', LEWIS, () => !!document.querySelector('#c_a1_dna_a'), () => { GFS.mark('deoxyribose', 'y'); }, 'mol=ribose&from=deoxyribose'],
  /* NUCLEIC-2026-12-03.md: e15 nucleotide (optional Extra in a closed panel, opened first as a student does; studio kit, from the student's ribose), A.3 pairs and A.4 strand (Peptide Party! Nucleic Acid Bench) */
  ['e15', 'mod', 'a2n', 'nucleotide', '', LEWIS, () => !!document.querySelector('#c_a2_p_a') && document.querySelector('#c_a2_p_a').offsetParent !== null, () => { GFS.cfg.items.forEach(it => GFS.mark(it.id, 'y')); }, 'mol=nucleotide&from=ribose'],
  ['e15', 'mod', 'a3p', 'pair-at', 'pair-gc', NAP, () => !!document.querySelector('#c_a3_AT_n'), null, 'mode=na&task=pair&bases=AT'],
  ['e15', 'mod', 'a3p', 'pair-ac', '', NAP, () => !!document.querySelector('#c_a3_AC_n'), () => { GFP.mark('pair-at', 'y'); GFP.mark('pair-gc', 'y'); }, 'mode=na&task=pair&bases=AC'],
  /* A.4: the student's own 8-base strand (2026-12-03, "lets make all dna strands different") */
  ['e15', 'mod', 'a4s', () => GFT.cfg.items[0].id, '', NAS, () => !!document.querySelector('#c_a4_e5_a'), null, 'mode=na&task=strand&seq='],
  ['e12', 'pep', 'a2', () => { Lab.go('pep'); document.querySelector('[data-aa]:not([data-aa="gly"])' + S().A.pre.map(p => `:not([data-aa="${p}"])`).join('')).click(); gfA1().mark(gfA1().cfg.items[0].id, 'y');
    Lab.go('pep'); if (document.querySelector('iframe[data-gf="a2"]')) return 'peptide-open-before-the-side-chain-question'; ok('^sc_'); const A = S().A; A.added = A.si; Lab.save(); return gfPep('join').cfg.items[0].id; }, '', PEPJ, () => !!document.querySelector('#c_a2s'), null, '&task=join'],
  ['e12', 'pep', 'a4', () => { Lab.go('pep'); document.querySelector('[data-aa]:not([data-aa="gly"])' + S().A.pre.map(p => `:not([data-aa="${p}"])`).join('')).click(); gfA1().mark(gfA1().cfg.items[0].id, 'y');
    ok('^sc_'); const A = S().A; A.added = A.si; gfPep('join').mark(gfPep('join').cfg.items[0].id, 'y'); Lab.go('pep'); ok('^a2|^a3'); A.added = A.n; A.removed = A.n - 1 - A.si; Lab.save(); return gfPep('cut').cfg.items[0].id; }, '', PEPC, () => !!document.querySelector('#apart'), null, '&task=cut'],
  ['e12', 'pep', 'a1', () => { Lab.go('pep'); document.querySelector('[data-aa]:not([data-aa="gly"])' + S().A.pre.map(p => `:not([data-aa="${p}"])`).join('')).click(); return STUDIO_AA[S().A.mine]; }, '', LEWIS, () => !!document.querySelector('[id^="c_sc_"]')],
  ['e05', 'models', 'a5', 'propanalOx', '', RX('CCC(=O)O'), () => !!document.querySelector('#c_aq_ox_a'), () => { ok('^a13_|^aq_(cf1|cf2|ty|mf|iso)_'); S().demo.iso = 1; }],
  ['e05', 'models', 'a7', 'propanoneRed', '', RX('CC(O)C'), () => !!document.querySelector('#c_aq_red_a'), () => { ok('^a13_|^aq_(cf1|cf2|ty|mf|iso|ox|k|pred)_'); S().demo.iso = S().demo.k = 1; DEMOS[1].gf.mark('propanalOx', 'y'); }],
  ['e06', 'esters', 'b1', 'methylAcetate', 'methylAcetateHydrolysis', RX('CC(=O)OC'), () => !!document.querySelector('#c_b1_e_p')]];
(async () => { await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch(); let fails = 0, n = 0; const fail = (c, m) => { fails++; console.log('FAIL', c, m); };
  for (const [lab, st, key, id0, next, build, rowOpen, prep, srcHas] of CASES.filter((c, i) => i % OF === PART)) { n++; let id = typeof id0 === 'string' ? id0 : '', tag = `${lab} ${key} ${id}`;
    const ctx = await b.newContext({viewport: {width: 375, height: 812}}), pg = await ctx.newPage(), errs = [];
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort());
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await pg.goto(`${base}/chem3blabs/labs/${lab}/?reset=1`); await pg.waitForTimeout(400);
    /* reach the frame: finish the safety check (and, for the Lucas frame, the A.1 and A.3 models) the quick way */
    await pg.evaluate(([st, prep]) => { window.ok = src => { for (const [k, d] of Object.entries(Lab.cfg.calc)) if (new RegExp(src).test(k)) { Lab.S.calc.v[k] = d.want(); Lab.S.calc.ok[k] = 1; } };
      ok('^saf'); Lab.go(st); if (prep) (0, eval)('(' + prep + ')')(); Lab.save(); Lab.go(st); }, [st, prep ? prep.toString() : '']);
    if (!id) { id = await pg.evaluate(f => (0, eval)('(' + f + ')')(), id0.toString()); tag += id; await pg.evaluate(st => Lab.go(st), st); }
    /* a frame in a closed optional panel: open the panel with a tap, as a student does */
    const shut = await pg.$(`details:not([open]):has(iframe[data-gf="${key}"]) > summary`); if (shut) await shut.click();
    await pg.waitForTimeout(2500);
    const sel = `iframe[data-gf="${key}"]`, fe = await pg.$(sel);
    if (!fe) { fail(tag, 'no game frame on the station'); await ctx.close(); continue; }
    const src = await fe.getAttribute('src'), game = src.includes('organicreactions') ? 'organicreactions' : src.includes('/aminoacids/') ? 'aminoacids' : 'lewisstructures';
    if (!src.includes(`embed=1`) || !src.includes(srcHas || `=${id}`) || !src.startsWith(base + '/') || await fe.getAttribute('data-id') !== id) fail(tag, 'frame src ' + src);
    if (!await fe.evaluate(f => f.dataset.ready === '1')) fail(tag, 'game frame never said ready');
    if (await pg.evaluate(s => !document.querySelector(s).parentNode.querySelector('.gf-off').hidden, sel)) fail(tag, 'fallback shows while the game is loaded');
    const wide = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.tablewrap,.bgrid,[style*="overflow"],.stations,.side,dialog'); }).map(e => e.tagName + '.' + e.className).slice(0, 3));
    if (wide.length) fail(tag, '375px overflow: ' + wide.join(', '));
    if (await pg.evaluate(rowOpen)) fail(tag, 'question row open before the model is built');
    /* forged messages unlock nothing: wrong id from the frame, right id from the lab page itself */
    const fr = await fe.contentFrame();
    await fr.evaluate(([g]) => parent.postMessage({source: 'drdan-game', game: g, id: 'nonsense', done: true}, '*'), [game]);
    await pg.evaluate(([id, g]) => postMessage({source: 'drdan-game', game: g, id, done: true}, '*'), [id, game]); await pg.waitForTimeout(200);
    if (await pg.evaluate(([k, id]) => !!((Lab.S.gf || {})[k] || {done: {}}).done[id], [key, id])) fail(tag, 'a forged done message unlocked the step');
    /* the real build */
    try { await build(fr, pg); } catch (e) { fail(tag, 'the build stopped: ' + e.message.split('\n')[0]); await ctx.close(); continue; } await pg.waitForTimeout(800);
    if (await pg.evaluate(([k, id]) => ((Lab.S.gf || {})[k] || {done: {}}).done[id], [key, id]) !== 'y') fail(tag, 'a correct build did not unlock the step');
    if (!await pg.evaluate(rowOpen)) fail(tag, 'question row did not open after the build');
    if (next) { const s2 = await pg.getAttribute(sel, 'data-id'); if (s2 !== next) fail(tag, 'next model not loaded: ' + s2); }
    if (game === 'aminoacids' && /mode=zw/.test(src) && await pg.evaluate(([k, id]) => Lab.S.gf[k].charge[id], [key, id]) !== 0) fail(tag, 'the net charge from the done message was not kept');
    errs.forEach(e => fail(tag, 'console: ' + e)); await ctx.close(); }
  /* e15 A.4 per-student strands: the same strand after a reload, a different one for another student (another start time), 8 bases;
     a student who finished the old 5′-GA-3′ strand keeps it (built, and the page and report show GA) */
  { n++; const strand = async pg => pg.evaluate(() => { Lab.go('mod'); const f = document.querySelector('iframe[data-gf="a4s"]'); return {src: f ? f.getAttribute('src') : '', id: f ? f.dataset.id : '', mine: myStrand()}; });
    const ctxA = await b.newContext({viewport: {width: 375, height: 812}}), pA = await ctxA.newPage(), ctxB = await b.newContext({viewport: {width: 375, height: 812}}), pB = await ctxB.newPage();
    for (const p of [pA, pB]) await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort());
    await pA.goto(`${base}/chem3blabs/labs/e15/?reset=1`); await pA.waitForTimeout(400); const a1 = await strand(pA);
    await pA.goto(`${base}/chem3blabs/labs/e15/`); await pA.waitForTimeout(600); const a2 = await strand(pA);
    await pB.waitForTimeout(5); await pB.goto(`${base}/chem3blabs/labs/e15/?reset=1`); await pB.waitForTimeout(400); const b1 = await strand(pB);
    if (!/^[ACGT]{8}$/.test(a1.mine) || !a1.src.includes('seq=' + a1.mine) || a1.id !== 'strand-' + a1.mine.toLowerCase()) fail('e15 strand', 'not an 8-base strand of the student\'s own: ' + JSON.stringify(a1));
    if (a2.mine !== a1.mine || a2.src !== a1.src) fail('e15 strand', 'the strand changed after a reload: ' + a1.mine + ' → ' + a2.mine);
    if (b1.mine === a1.mine) fail('e15 strand', 'two students got the same strand: ' + a1.mine);
    const g = await pA.evaluate(() => { Lab.S.gf = Lab.S.gf || {}; Lab.S.gf.a4s = {done: {'strand-ga': 'y'}}; Lab.save(); return 1; });
    await pA.goto(`${base}/chem3blabs/labs/e15/`); await pA.waitForTimeout(600);
    const old = await pA.evaluate(() => { GFS.cfg.items.forEach(it => GFS.mark(it.id, 'y')); Lab.go('mod'); return {mine: myStrand(), done: GFT.allDone(), frame: !!document.querySelector('iframe[data-gf="a4s"]'), text: document.getElementById('station').textContent, report: document.body.innerHTML.length}; });
    if (!g || old.mine !== 'GA' || !old.done || old.frame || !/5′-GA-3′/.test(old.text)) fail('e15 strand', 'a finished 5′-GA-3′ strand was not kept: ' + JSON.stringify(old).slice(0, 200));
    if (!/Phosphorus has 5 holes in this kit: in phosphate it makes 5 bonds \(P=O plus three P–O\), so it goes past the octet rule\./.test(old.text)) fail('e15 A.2', 'the phosphorus expanded-octet note is missing');
    await ctxA.close(); await ctxB.close(); }
  /* offline: the game cannot load, so the fallback line shows and lets the student go on */
  { n++; const ctx = await b.newContext({viewport: {width: 375, height: 812}}), pg = await ctx.newPage();
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort()); await pg.route(/\/lewisstructures\//, rt => rt.abort());
    await pg.goto(`${base}/chem3blabs/labs/e03/?reset=1`); await pg.waitForTimeout(400); await pg.evaluate(() => Lab.go('models')); await pg.waitForTimeout(10600);
    const off = await pg.$('[data-gfoff="a1"]'); if (!off || !await off.isVisible()) fail('offline', 'no fallback line after 10 s');
    else { await off.click(); await pg.waitForTimeout(200); if (await pg.evaluate(() => Lab.S.gf.a1.done['cis-2-butene']) !== 'off' || !await pg.$('iframe[data-gf="a3"]')) fail('offline', 'fallback did not let the student go on'); }
    await ctx.close(); }
  await b.close(); srv.close(); console.log(n + ' game-frame checks: ' + (fails ? fails + ' FAILED' : 'all passed')); process.exit(fails ? 1 : 0); })();

#!/usr/bin/env node
/* CHEM 3B Virtual Lab Hub checks: for every lab (or the ids given), in Chromium at desktop and 375 px phone width:
   page loads with no console errors, window.selfTest() returns 'OK', an axe WCAG 2.1 AA scan of the first station is clean,
   and nothing overflows the phone width. If the lab defines window.autoPlay (an async function that finishes every station
   through the page's own controls), it is run too and every station must end done.
   After autoPlay, every finished station must end with a button to the next one. Then one robot case per blocker from the
   2026-12-02 student-eye review (units in number boxes, numbered scale lines, the e14/e15 untared-balance dead end, the e06 bath
   clock cap, the bench redo lock), plus the idea checklist (no idea named before typing; one per 💡 Hint tap) and the kind technique line;
   run them alone with the argument "fixes".
   Usage (from github/):  ~/.local/node/bin/node chem3blabs/tools/check.js [e03 e04 … | fixes]
   Serves the folder on 127.0.0.1 itself; loads the shared tour script from the sibling games/ folder (no network). */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), GH = path.join(ROOT, '..');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ids = process.argv.slice(2).filter(a => a !== 'fixes').length ? process.argv.slice(2).filter(a => a !== 'fixes') : fs.readdirSync(path.join(ROOT, 'labs')).filter(d => fs.existsSync(path.join(ROOT, 'labs', d, 'index.html'))).sort();
const TYPES = {'.gs': 'text/plain', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json'};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end('nf'); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async () => { await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, base = `http://127.0.0.1:${port}`;
  const b = await chromium.launch(); let fails = 0;
  for (const id of ids) { const res = [];
    for (const vp of [{width: 1280, height: 900}, {width: 375, height: 812}]) {
      const ctx = await b.newContext({viewport: vp}), pg = await ctx.newPage(), errs = [];
      /* Playwright runs the LAST matching route first, so the catch-all abort goes first and the tour route after it */
      await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort());
      await pg.route(/itsdrdan\.github\.io\/games\/brand\/tour\.v1\.js/, rt => rt.fulfill({path: path.join(ROOT, 'shared', 'tour.v1.js'), contentType: 'text/javascript'}));
      pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
      await pg.goto(`${base}/labs/${id}/?reset=1`); await pg.waitForTimeout(400);
      const st = await pg.evaluate(() => typeof selfTest === 'function' ? selfTest() : 'no selfTest()').catch(e => 'selfTest threw: ' + e.message);
      if (JSON.stringify(st) !== '"OK"') res.push(`${vp.width}px selfTest: ${JSON.stringify(st)}`);
      if (vp.width === 1280) { await pg.addScriptTag({content: AXE}); const ax = await pg.evaluate(async () => (await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa']})).violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes[0].target}`));
        ax.forEach(v => res.push('axe ' + v)); }
      else { const ov = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.tablewrap,.bgrid,[style*="overflow"],.stations,.side,dialog'); }).slice(0, 4).map(e => e.tagName + '.' + e.className + ' right=' + Math.round(e.getBoundingClientRect().right)));
        ov.forEach(o => res.push('375px overflow: ' + o)); }
      const hasAuto = await pg.evaluate(() => typeof autoPlay === 'function');
      if (hasAuto && vp.width === 1280) { const r = await pg.evaluate(async () => { try { await autoPlay(); } catch (e) { return 'autoPlay threw: ' + e.message; } return Lab.cfg.stations.slice(0, -1).filter(m => !m.done()).map(m => m.id).join(', '); });
        if (r) res.push('autoPlay left undone: ' + r); else { const rep = await pg.evaluate(() => Lab.cfg.report.data().length + Lab.cfg.report.calc().length); if (rep < 800) res.push('report looks empty');
          /* every finished station ends with a way forward (a button to the next station), even when typing finished it */
          const dead = await pg.evaluate(() => { const st = Lab.cfg.stations, out = []; for (let i = 0; i < st.length - 1; i++){ Lab.go(st[i].id); if (!document.querySelector('#station [data-go]')) out.push(st[i].id); } return out.join(', '); });
          if (dead) res.push('finished station with no next button: ' + dead); } }
      errs.forEach(e => res.push(`${vp.width}px ${e}`)); await ctx.close(); }
    if (res.length) fails++; console.log(`${res.length ? '✗' : '✓'} ${id}${res.length ? '\n   ' + [...new Set(res)].join('\n   ') : ''}`); }
  if (!process.argv.slice(2).length || process.argv.slice(2).includes('fixes')) { /* student-eye review 2026-12-02: one case for each blocker, so it cannot come back */
    const ctx = await b.newContext({viewport: {width: 375, height: 812}}), pg = await ctx.newPage(), bad = []; pg.on('dialog', d => d.accept());
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort());
    const typeDisplay = async () => { await pg.waitForTimeout(1300); const d = (await pg.textContent('#br_bal')).replace(/\s*g$/, ''); await pg.fill('#bi_bal', d + ' g'); await pg.click('[data-br="bal"]'); return d; };
    /* number boxes read a number typed with its unit, store the clean number, and never print NaN */
    await pg.goto(`${base}/labs/e15/?reset=1`); await pg.waitForTimeout(400);
    const nums = await pg.evaluate(() => [['16.8304 g', 16.8304], ['100 mg', 100], ['9 min', 9], ['801 °C', 801], ['20 bonds', 20], ['2.7 cm³', 2.7], ['723.7 mmHg', 723.7], ['434.1 nm', 434.1], ['21.6 °C', 21.6]].filter(([t, v]) => { const r = Lab.readNum(t); return r.v !== v || r.txt !== String(v); }).map(x => x[0]));
    if (nums.length) bad.push('number boxes cannot read: ' + nums.join(', '));
    if (await pg.evaluate(() => !/Type/.test(Lab.readNum('zero').msg || ''))) bad.push('an unreadable entry does not say how to type it');
    /* a scale close-up with no "every" still has numbered lines (the soap cylinder had none) */
    const lab = await pg.evaluate(() => { Lab.readScale({title: 't', value: 3.85, minor: .1, dec: 2, unit: 'mL'}, () => {}); const n = [...document.querySelectorAll('#eyeSvg text')].filter(t => /^\d/.test(t.textContent)).length; Lab.closeDlg(); return n; });
    if (lab < 1) bad.push('scale close-up without every: has no numbered lines');
    if (!/minor: \.1, every: 1, dec: 2, unit: 'mL'/.test(fs.readFileSync(path.join(ROOT, 'labs/soap/index.html'), 'utf8'))) bad.push('soap cylinder: readScale has no every');
    /* e15 B.1: strawberry in the boat before Tare is not a dead end; the recorded mass is the clean number */
    await pg.evaluate(() => Lab.go('dna')); await pg.click('[data-bp="bal"]'); await pg.click('#inBoat'); await typeDisplay();
    if (!/Take the strawberry out/.test(await pg.textContent('#bf_bal')) || !/Take the strawberry out/.test(await pg.textContent('#inBoat'))) bad.push('e15 B.1: no way to take the strawberry out after an untared weighing');
    await pg.click('#inBoat'); await pg.click('[data-bz="bal"]'); await pg.click('#inBoat'); const d15 = await typeDisplay();
    if (await pg.evaluate(() => BR().wRec) !== d15) bad.push('e15 B.1: strawberry mass not recorded as the clean number after the fix-up');
    /* e14 B: same for the tablet */
    await pg.goto(`${base}/labs/e14/?reset=1`); await pg.waitForTimeout(400);
    await pg.evaluate(() => Lab.go('std')); await pg.click('#new_B'); await pg.click('#pd'); await pg.click('[data-bp="bal"]'); await pg.click('#tabIn'); await typeDisplay();
    if (!/Take the tablet out/.test(await pg.textContent('#tabIn'))) bad.push('e14 B: no way to take the tablet out after an untared weighing');
    await pg.click('#tabIn'); await pg.click('[data-bz="bal"]'); await pg.click('#tabIn'); const d14 = await typeDisplay();
    if (await pg.evaluate(() => S().tabRec) !== d14 || /NaN/.test(await pg.textContent('#station'))) bad.push('e14 B: tablet mass not recorded as the clean number (or NaN shown)');
    /* e06 B.3: the ester bath clock runs past 15 min (to 30) and says when it stops */
    await pg.goto(`${base}/labs/e06/?reset=1`); await pg.waitForTimeout(400);
    await pg.evaluate(() => { Lab.S.bench = {_active: 'b3', b3: {cur: 'm3|od', rec: {'m3|od': {done: {mx: true, cat: true}, val: {mx: 'hood', cat: 15}, t: {bh: 1000}, at: 2, obs: ''}}}}; Lab.go('esters'); });
    await pg.click('[data-bclk]'); await pg.waitForTimeout(1300); await pg.click('[data-bclk]');
    if (!(await pg.evaluate(() => BG.rec({id: 'm3'}, {id: 'od'}).t.bh) > 1000)) bad.push('e06 B.3: the bath clock still stops at 15 min');
    await pg.evaluate(() => { BG.rec({id: 'm3'}, {id: 'od'}).t.bh = 1800; Lab.save(); Lab.render(); });
    if (!/The clock stops here/.test(await pg.textContent('#station'))) bad.push('e06 B.3: no "The clock stops here" line at the cap');
    /* shared bench: after ↺ Redo this tube, a tube that now shows something else opens its result call again */
    await pg.goto(`${base}/labs/e09/?reset=1`); await pg.waitForTimeout(400);
    const tube = async mix => { await pg.click('[data-bdo]'); await pg.click('[data-bdo]'); await pg.evaluate(m => { [...document.querySelectorAll('[data-bpick]')].find(b => b.textContent.includes(m)).click(); }, mix);
      await pg.evaluate(() => { document.querySelector('[data-bwait]').click(); document.querySelector('[data-bwait]').click(); }); await pg.click('[data-bnext]'); };
    await pg.evaluate(() => Lab.go('dcm')); await pg.click('[data-bcell="ole|d"]'); await tube('Do not mix'); await pg.fill('#bobs', 'two layers sit in the tube, oil on top');
    await pg.selectOption('#c_ad_ole_d', await pg.evaluate(() => Lab.cfg.calc.ad_ole_d.want())); await pg.click('[data-ck="ad_ole_d"]');
    await pg.click('[data-bredo]'); await tube('Swirl gently');
    if (await pg.evaluate(() => !!Lab.S.calc.ok.ad_ole_d)) bad.push('bench redo: the old result call stays locked over a changed tube');
    /* idea checklist (his call 2026-12-02): before typing no idea is named; each 💡 Hint tap names exactly one more idea; the report notes it */
    await pg.goto(`${base}/labs/e12/?reset=1`); await pg.waitForTimeout(400); await pg.evaluate(() => Lab.go('qs'));
    const strip = t => String(t).replace(/<[^>]+>/g, '').trim(), labels = (await pg.evaluate(() => QW[0].ideas.map(x => x[0]))).map(strip);
    const named = async () => { const t = await pg.textContent('#station'); return labels.filter(l => t.includes(l)).length; };
    if (await named()) bad.push('idea checklist: an idea is named before typing or any hint');
    if (!/should cover \d+ key idea/.test(await pg.textContent('#ideas0'))) bad.push('idea checklist: no "should cover N key ideas" line before typing');
    await pg.fill('#ans0', 'zzz qqq'); if (await named() || !/One more idea to find/.test(await pg.textContent('#ideas0'))) bad.push('idea checklist: typing names a missing idea, or no "One more idea to find" line');
    for (let n = 1; n <= Math.min(2, labels.length); n++){ await pg.click('[data-qh="0"]'); if (await named() !== n) bad.push(`idea checklist: after ${n} hint tap(s), ${await named()} ideas are named (want ${n})`); }
    if (await pg.evaluate(() => (Lab.S.ideaHint[0] || []).length) !== Math.min(2, labels.length)) bad.push('idea checklist: hint reveals are not saved');
    await pg.evaluate(() => Lab.go('qs')); if (await named() !== Math.min(2, labels.length)) bad.push('idea checklist: revealed ideas are lost after a re-render');
    if (!/idea hint/.test(await pg.evaluate(() => Lab.answersHTML(QW)))) bad.push('idea checklist: the report does not note hint use');
    /* 2026-12-02 gate: 15 characters alone is not enough; half the key ideas (rounded up) or every missing idea hinted */
    { const g = await pg.evaluate(() => { const Q = []; Q[40] = {ideas: [['a', /zebra/i], ['b', /quokka/i], ['c', /narwhal/i]]}; const S = Lab.S; S.ideaHint = S.ideaHint || []; const o = [];
        S.ans[40] = 'zzzz zzzz zzzz zzzz'; S.ideaHint[40] = []; o.push(Lab.discDone(Q)); S.ans[40] = 'zebra and quokka here'; o.push(Lab.discDone(Q));
        S.ans[40] = 'zebra is my idea here'; o.push(Lab.discDone(Q)); S.ans[40] = 'zzzz zzzz zzzz zzzz'; S.ideaHint[40] = [0, 1, 2]; o.push(Lab.discDone(Q));
        S.ans[40] = ''; S.ideaHint[40] = []; return o.join(); });
      if (g !== 'false,true,false,true') bad.push(`ideas gate: want no-idea/2-of-3/1-of-3/all-hinted = false,true,false,true, got ${g}`); }
    /* technique summary line is practice feedback, never "score x/y" */
    if (/Technique score/.test(await pg.evaluate(() => document.documentElement.outerHTML + Lab.techLine([[1], [0]]))) || !/not your grade/.test(await pg.evaluate(() => Lab.techLine([[1], [0]]) + Lab.techLine([[1]])))) bad.push('technique line still reads like a grade');
    for (const f of fs.readdirSync(path.join(ROOT, 'labs'))) { const p = path.join(ROOT, 'labs', f, 'index.html'); if (fs.existsSync(p) && /Technique score/.test(fs.readFileSync(p, 'utf8'))) bad.push('Technique score text left in ' + f); }
    await ctx.close(); if (bad.length) fails++; console.log(`${bad.length ? '✗' : '✓'} student-eye fixes${bad.length ? '\n   ' + bad.join('\n   ') : ''}`); }
  { /* the live site must ignore autoPlay(): load one lab from a non-local host (routed to these files) */
    const ctx = await b.newContext(), pg = await ctx.newPage();
    await pg.route(/^https?:\/\/(?!live\.chem3b\.test)/, rt => rt.abort());
    await pg.route(/^https?:\/\/live\.chem3b\.test\//, rt => { let p = decodeURIComponent(new URL(rt.request().url()).pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
      return fs.existsSync(f) ? rt.fulfill({path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream'}) : rt.fulfill({status: 404, body: 'nf'}); });
    await pg.goto('http://live.chem3b.test/labs/' + ids[0] + '/?reset=1'); await pg.waitForTimeout(400);
    const live = await pg.evaluate(() => ({ap: typeof window.autoPlay, fok: document.querySelectorAll('[data-fok]').length, lic: !!document.querySelector('#licBox')}));
    if (live.ap !== 'undefined' || live.fok || !live.lic){ fails++; console.log('✗ live-host check: ' + JSON.stringify(live)); } else console.log('✓ live-host check (autoPlay off, no careful marker, license card)');
    await ctx.close(); }
  await b.close(); srv.close(); process.exit(fails ? 1 : 0); })();

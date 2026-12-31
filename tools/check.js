#!/usr/bin/env node
/* CHEM 3B Virtual Lab Hub checks: for every lab (or the ids given), in Chromium at desktop and 375 px phone width:
   page loads with no console errors, window.selfTest() returns 'OK', an axe WCAG 2.1 AA scan of the first station is clean,
   and nothing overflows the phone width. If the lab defines window.autoPlay (an async function that finishes every station
   through the page's own controls), it is run too and every station must end done.
   After autoPlay, every finished station must end with a button to the next one. Then one robot case per blocker from the
   2026-12-02 student-eye review (units in number boxes, numbered scale lines, the e14/e15 untared-balance dead end, the e06 bath
   clock cap, the bench redo lock), plus the idea checklist (no idea named before typing; one per 💡 Hint tap) and the kind technique line;
   run them alone with the argument "fixes". Batch 2026-12-02B adds: one clock speed with a dial, ± only on signed boxes, questions in order,
   pH paper to the trash, no raw <sub> in Lab detective, the hub's phone length.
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
    /* observations need different words, and the answers that name an unknown are checked together (Exp 5 E.2, Exp 9 C.7) */
    await pg.goto(`${base}/labs/e05/?reset=1`); await pg.waitForTimeout(400);
    const fake = await pg.evaluate(async () => { await autoPlay(); const out = [], q = s => document.querySelector(s), C = Lab.S.calc, ks = Object.keys(UNK.calc);
      ks.forEach(k => { delete C.ok[k]; delete C.v[k]; }); Lab.go('unk'); const set = f => ks.forEach((k, i) => { const s = q('#c_' + k); s.value = f(k, i); s.dispatchEvent(new Event('change')); });
      set((k, i) => i ? UNK.calc[k].want() : UNK.calc[k].choice.find(x => x !== UNK.calc[k].want())); q('[data-tg="check"]').click();
      if (ks.some(k => C.ok[k]) || !/Not all/.test(q('[data-tgm]').textContent)) out.push('a wrong set of unknown answers shows which one is right');
      set(k => UNK.calc[k].want()); q('[data-tg="check"]').click(); if (!UNK.done()) out.push('the right set of unknown answers is not accepted');
      const [r, c] = B3.pairs()[0], k = B3.kid(r, c); B3.rec(r, c).obs = 'clear clear clear clear'; if (!B3.done(r, c)) out.push('a finished tube in saved work opened again'); delete C.ok[k]; if (B3.obsOK(r, c)) out.push('one word typed four times passes as an observation'); return out; });
    bad.push(...fake);
    /* number boxes read a number typed with its unit, store the clean number, and never print NaN */
    await pg.goto(`${base}/labs/e15/?reset=1`); await pg.waitForTimeout(400);
    const nums = await pg.evaluate(() => [['16.8304 g', 16.8304], ['100 mg', 100], ['9 min', 9], ['801 °C', 801], ['20 bonds', 20], ['2.7 cm³', 2.7], ['723.7 mmHg', 723.7], ['434.1 nm', 434.1], ['21.6 °C', 21.6]].filter(([t, v]) => { const r = Lab.readNum(t); return r.v !== v || r.txt !== String(v); }).map(x => x[0]));
    if (nums.length) bad.push('number boxes cannot read: ' + nums.join(', '));
    if (await pg.evaluate(() => !/Type/.test(Lab.readNum('zero').msg || ''))) bad.push('an unreadable entry does not say how to type it');
    /* a scale close-up with no "every" still has numbered lines (the soap cylinder had none) */
    const lab = await pg.evaluate(() => { Lab.readScale({title: 't', value: 3.85, minor: .1, dec: 2, unit: 'mL'}, () => {}); const n = [...document.querySelectorAll('#eyeSvg text')].filter(t => /^\d/.test(t.textContent)).length; Lab.closeDlg(); return n; });
    if (lab < 1) bad.push('scale close-up without every: has no numbered lines');
    if (!/minor: \.1, every: 1, dec: 2, unit: 'mL'/.test(fs.readFileSync(path.join(ROOT, 'labs/soap/index.html'), 'utf8'))) bad.push('soap cylinder: readScale has no every');
    /* e14 B: same for the tablet */
    await pg.goto(`${base}/labs/e14/?reset=1`); await pg.waitForTimeout(400);
    await pg.evaluate(() => Lab.go('std')); await pg.click('#new_B'); await pg.click('#pd'); await pg.click('[data-bp="bal"]'); await pg.click('#tabIn'); await typeDisplay();
    if (!/Take the tablet out/.test(await pg.textContent('#tabIn'))) bad.push('e14 B: no way to take the tablet out after an untared weighing');
    await pg.click('#tabIn'); await pg.click('[data-bz="bal"]'); await pg.click('#tabIn'); const d14 = await typeDisplay();
    if (await pg.evaluate(() => S().tabRec) !== d14 || /NaN/.test(await pg.textContent('#station'))) bad.push('e14 B: tablet mass not recorded as the clean number (or NaN shown)');
    /* e06 B.2: the ester bath clock runs past 15 min (to 30) and says when it stops */
    await pg.goto(`${base}/labs/e06/?reset=1`); await pg.waitForTimeout(400);
    await pg.evaluate(() => { Lab.S.bench = {_active: 'b3', b3: {cur: 'm3|od', rec: {'m3|od': {done: {mx: true, cat: true}, val: {mx: 'hood', cat: 15}, t: {bh: 1000}, at: 2, obs: ''}}}}; Lab.go('esters'); });
    await pg.click('[data-bclk]'); await pg.waitForTimeout(1300); await pg.click('[data-bclk]');
    if (!(await pg.evaluate(() => BG.rec({id: 'm3'}, {id: 'od'}).t.bh) > 1000)) bad.push('e06 B.2: the bath clock still stops at 15 min');
    await pg.evaluate(() => { BG.rec({id: 'm3'}, {id: 'od'}).t.bh = 1800; Lab.save(); Lab.render(); });
    if (!/The clock stops here/.test(await pg.textContent('#station'))) bad.push('e06 B.2: no "The clock stops here" line at the cap');
    /* shared bench: after ↺ Redo this tube, a tube that now shows something else opens its result call again */
    await pg.goto(`${base}/labs/e12/?reset=1`); await pg.waitForTimeout(400);
    const tube = async mix => { await pg.click('[data-bdo]'); await pg.click('[data-bdo]'); await pg.evaluate(m => { [...document.querySelectorAll('[data-bpick]')].find(b => b.textContent.includes(m)).click(); }, mix);
      await pg.evaluate(() => { document.querySelector('[data-bwait]').click(); document.querySelector('[data-bwait]').click(); }); await pg.click('[data-bnext]'); };
    await pg.evaluate(() => { Lab.S.alb = true; Lab.go('den'); }); await pg.click('[data-bcell="b4|t"]'); await tube('Leave it without mixing');
    /* a failed key test must be redone: the tube says why, and its observation and result stay closed */
    if (await pg.$('#bobs') || !/did not mix this tube[^]*Redo this tube/.test(await pg.textContent('#station'))) bad.push('e12 C.6: an unmixed tube can still be called');
    /* saved work that already called such a tube still counts */
    await pg.evaluate(() => { const c = Lab.S.calc, d = Lab.cfg.calc.B_b4_t; BG.rec({id: 'b4'}, {id: 't'}).obs = 'the liquid stays clear with a white cloudy line, two layers'; c.v.B_b4_t = d.want(); c.ok.B_b4_t = true; Lab.save(); Lab.render(); });
    if (!(await pg.evaluate(() => BG.done({id: 'b4'}, {id: 't'})))) bad.push('e12 C.6: a tube already called in saved work no longer counts');
    await pg.click('[data-bredo]'); await tube('Tap the tube');
    if (await pg.evaluate(() => !!Lab.S.calc.ok.B_b4_t)) bad.push('bench redo: the old result call stays locked over a changed tube');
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
    /* batch 2026-12-02B (Agent A): one clock speed with a dial, ± only on signed boxes, questions in order, pH paper to the trash,
       no raw <sub> in Lab detective, urinalysis patient 3 within tolerance (selfTest), the hub's phone length */
    { const b2 = []; const pg2 = await ctx.newPage(); pg2.on('dialog', d => d.accept()); await pg2.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort());
      await pg2.goto(`${base}/labs/e12/?reset=1`); await pg2.waitForTimeout(400);
      await pg2.evaluate(() => { Lab.S.alb = true; Lab.go('den'); }); await pg2.click('[data-bcell="b4|t"]'); await pg2.click('[data-bdo]'); await pg2.click('[data-bdo]');
      await pg2.evaluate(() => { [...document.querySelectorAll('[data-bpick]')][0].click(); });
      if (await pg2.$('[data-bspd]')) b2.push('clock: the 1×/4× toggle is still there');
      if (!(await pg2.$('#station .clockline [data-dial]'))) b2.push('clock: no dial on a bench wait');
      const a0 = await pg2.evaluate(() => document.querySelector('[data-dh]').style.transform);
      await pg2.click('[data-bclk]'); await pg2.waitForTimeout(1050); await pg2.click('[data-bclk]');
      const lt = await pg2.evaluate(() => { const g = Lab.S.bench.B.rec['b4|t']; return Object.values(g.t)[0] || 0; }).catch(() => -1);
      if (!(lt >= 7.5 && lt <= 15)) b2.push(`clock: on a 1-minute watch, 1 real second should add about 10 lab seconds, got ${lt}`);
      /* tube b1 heats for 5 minutes: the normal speed */
      await pg2.click('[data-bcell="b1|t"]'); await pg2.click('[data-bdo]'); await pg2.click('[data-bdo]');
      await pg2.click('[data-bclk]'); await pg2.waitForTimeout(1050); await pg2.click('[data-bclk]');
      const lt2 = await pg2.evaluate(() => Object.values(Lab.S.bench.B.rec['b1|t'].t)[0] || 0);
      if (!(lt2 >= 75 && lt2 <= 150)) b2.push(`clock: on a 5-minute wait, 1 real second should add about 100 lab seconds, got ${lt2}`);
      if (await pg2.evaluate(() => Lab.CLOCK_RATE) !== 100) b2.push('clock: Lab.CLOCK_RATE is not 100 lab seconds per real second');
      /* waits of 2 minutes or less run ten times slower; a longer time named in the label wins over a short need */
      const rt = await pg2.evaluate(() => [Lab.clockRate(60), Lab.clockRate(120), Lab.clockRate(121), Lab.clockRate(0), Lab.clockRate(60, 120), Lab.waitSecs({label: 'Heat for 3–4 minutes', need: 60}), Lab.waitSecs({label: 'Let it stand', need: 30}), Lab.waitSecs({label: 'Watch for 60 seconds'})].join());
      if (rt !== '10,10,100,100,100,240,30,60') b2.push('clock: short-wait speeds, got ' + rt);
      if (a0 === await pg2.evaluate(() => document.querySelector('[data-dh]').style.transform)) b2.push('clock: the dial hand did not move');
      for (const f of fs.readdirSync(path.join(ROOT, 'labs'))) { const p = path.join(ROOT, 'labs', f, 'index.html'); if (fs.existsSync(p) && /clockSpd|data-[br]spd|id="aSpd"/.test(fs.readFileSync(p, 'utf8'))) b2.push('clock: a speed toggle is left in ' + f); }
      /* ± by meaning: a temperature box has it, a mass/time/distance box does not */
      await pg2.goto(`${base}/labs/e02/?reset=1`); await pg2.waitForTimeout(400);
      const pm = await pg2.evaluate(() => { const d = document.createElement('div'), has = k => { d.innerHTML = Lab.cInput(k); return !!d.querySelector('[data-sn]'); }; return [has('bp_bu'), Object.keys(Lab.cfg.calc).filter(k => !Lab.cfg.calc[k].choice && !/point/.test(Lab.cfg.calc[k].lab)).some(has)]; });
      if (!pm[0] || pm[1]) b2.push(`±: want it on a boiling point and nowhere unsigned in e02, got ${pm}`);
      /* question order on the Questions station (labs outside Agent B's e03, e04, e11) */
      for (const id of ['e01', 'e05', 'e06', 'e07', 'e09', 'e10', 'e13', 'e14', 'e15', 'soap', 'wcarb']) { await pg2.goto(`${base}/labs/${id}/?reset=1`); await pg2.waitForTimeout(250);
        const seq = await pg2.evaluate(() => { Lab.go('qs'); const n = s => { const m = s.match(/^\s*\(?Q\.\s?(\d+)([a-z])?(?:\s?\(([a-z])\))?/); return m ? +m[1] + ((m[2] || m[3] || 'a').charCodeAt(0) - 97) / 100 : null; };
          return [...document.querySelectorAll('#station label,#station b,#station h3')].map(e => n(e.textContent)).filter(x => x != null); });
        const bad = seq.findIndex((x, i) => i && x < seq[i - 1]); if (bad > 0) b2.push(`question order in ${id}: ${seq.map(x => 'Q.' + x).join(' ')}`);
        if (id === 'e01'){ const t = await pg2.textContent('#station'), ix = ['(a) Lactic acid', '(b) Molar mass of lactic acid', '(c) Strongest IMF in pure lactic acid'].map(x => t.indexOf(x)); if (!(ix[0] >= 0 && ix[0] < ix[1] && ix[1] < ix[2])) b2.push('e01 Q.6 parts out of order: ' + ix); } }
      /* used pH paper goes to the trash in every lab */
      for (const f of fs.readdirSync(path.join(ROOT, 'labs'))) { const p = path.join(ROOT, 'labs', f, 'index.html'); if (!fs.existsSync(p)) continue;
        const bad = (fs.readFileSync(p, 'utf8').match(/q: '[^']*pH paper[^']*', want: '(\w+)'/g) || []).filter(m => !/want: 'trash'/.test(m)); if (bad.length) b2.push('pH paper not to the trash in ' + f + ': ' + bad[0].slice(0, 60)); }
      /* Lab detective prints formulas with real subscripts, never <sub> tags */
      for (const id of ['e01', 'e02']) { await pg2.goto(`${base}/labs/${id}/?reset=1`); await pg2.waitForTimeout(300);
        const raw = await pg2.evaluate(async () => { await autoPlay(); Object.keys(Lab.cfg.calc).forEach(k => { Lab.S.calc.tries[k] = 1; }); Lab.go('det'); return /&lt;su[bp]/.test(document.getElementById('station').innerHTML); });
        if (raw) b2.push(id + ' Lab detective shows raw <sub> tags'); }
      /* the hub on a phone: shorter, nothing wider than the screen */
      await pg2.goto(`${base}/`); await pg2.waitForTimeout(400);
      const hub = await pg2.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth]);
      if (hub[0] > 7000 || hub[1] > 375) b2.push(`hub at 375 px: ${hub[0]} px tall (want under 7,000), ${hub[1]} px wide`);
      await pg2.close(); if (b2.length) bad.push(...b2); }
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

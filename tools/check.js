#!/usr/bin/env node
/* CHEM 3B Virtual Lab Hub checks: for every lab (or the ids given), in Chromium at desktop and 375 px phone width:
   page loads with no console errors, window.selfTest() returns 'OK', an axe WCAG 2.1 AA scan of the first station is clean,
   and nothing overflows the phone width. If the lab defines window.autoPlay (an async function that finishes every station
   through the page's own controls), it is run too and every station must end done.
   Usage (from github/):  ~/.local/node/bin/node chem3blabs/tools/check.js [e03 e04 …]
   Serves the folder on 127.0.0.1 itself; loads the shared tour script from the sibling games/ folder (no network). */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), GH = path.join(ROOT, '..');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(ROOT, 'labs')).filter(d => fs.existsSync(path.join(ROOT, 'labs', d, 'index.html'))).sort();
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
        if (r) res.push('autoPlay left undone: ' + r); else { const rep = await pg.evaluate(() => Lab.cfg.report.data().length + Lab.cfg.report.calc().length); if (rep < 800) res.push('report looks empty'); } }
      errs.forEach(e => res.push(`${vp.width}px ${e}`)); await ctx.close(); }
    if (res.length) fails++; console.log(`${res.length ? '✗' : '✓'} ${id}${res.length ? '\n   ' + [...new Set(res)].join('\n   ') : ''}`); }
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

/* CHEM 3B Virtual Lab Hub: build a lab's model in the real game, inside the station (Dr. Dan, 2026-12-02:
   "build the models using the lewis structure repo but its pre-programmed for that specific model or the bond voyage reactions
   games for that specific reaction").
   GameFrame.make({key, game: 'lewisstructures'|'organicreactions'|'aminoacids', param: 'mol'|'rx', noun: 'model', items: [{id, label, from, q, tip}]})
   returns {html(), wire(el, rerender), done(id), allDone(), line(), mark(id, how), charge(id)}.
   - The models are built one at a time, in order. The frame loads <game>/?embed=1&<param>=<id>: from this site's own origin when
     the hub is served as …/chem3blabs/… (GitHub Pages, or github/ served on localhost), otherwise from https://itsdrdan.github.io.
   - Round D (2026-12-02): item.from adds &from=<previous id>, so Lewis Structure Studio starts from the student's own last model and
     the student changes it (H → OH, move H⁺, add or take H⁺), as the manuals do. item.q replaces <param>=<id> when the game takes
     other settings: Peptide Party! (aminoacids) Zwitterion & pH mode is q 'mode=zw&aa=gly&form=zw', and it posts id 'gly-zw'.
     item.tip replaces the line above the frame.
   - The game posts {source:'drdan-game', game, id, ready|height|done, assisted, charge}. A done message from that frame, for the id it
     was opened with, marks the model built ('y', or 'sa' after the game's Show Answer) and opens the next one. charge (the net charge
     the game checked, when it sends one) is kept for the lab's report: charge(id).
   - If the game has not said ready after 10 s (offline, blocked), a plain fallback line lets the student build it with the kit or
     on paper and go on ('off'), so no one gets stuck. autoPlay calls mark() directly.
   State: Lab.S.gf[key] = {done: {id: 'y'|'sa'|'off'}, charge: {id: n}}. Pure DOM + postMessage; no other shared file is changed. */
window.GameFrame = (() => {
  const NAMES = {lewisstructures: 'Lewis Structure Studio', organicreactions: 'Bond Voyage!', aminoacids: 'Peptide Party!'};
  /* the line above the frame: the studio opens lab models in its model kit, then the student draws the Lewis structure (as the manuals ask) */
  const TIP = {lewisstructures: it => it.from ? `Change your model in the kit below, then switch to ✏️ Draw it, add lone pairs and any charges, and tap Check Answer.` : `Build it with the model kit below, then switch to ✏️ Draw it, add the lone pairs, and tap Check Answer.`,
    aminoacids: () => 'Change the model in Peptide Party! below, set the charges, and tap Check Answer.'};
  const reg = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const base = g => (/\/chem3blabs\//.test(location.pathname) ? location.origin + location.pathname.replace(/\/chem3blabs\/.*$/, '/') : 'https://itsdrdan.github.io/') + g + '/';
  if (!document.getElementById('gfStyle')) { const st = document.createElement('style'); st.id = 'gfStyle';
    st.textContent = '.gframe{border:1px solid var(--line,#d7dde5);border-radius:12px;overflow:hidden;background:#fff;margin:8px 0}.gframe iframe{display:block;width:100%;height:640px;border:0}.gframe .gf-off{padding:12px}.gf-done{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.gf-done span{border:1px solid var(--line,#d7dde5);border-radius:999px;padding:2px 10px;font-size:14px;background:#fff}';
    document.head.appendChild(st); }
  addEventListener('message', e => { const d = e.data; if (!d || d.source !== 'drdan-game') return;
    const fr = [...document.querySelectorAll('.gframe iframe')].find(f => f.contentWindow === e.source); if (!fr) return;
    const w = reg[fr.dataset.gf]; if (!w || d.game !== w.cfg.game || d.id !== fr.dataset.id) return;
    if (d.ready || d.height) { fr.dataset.ready = '1'; const off = fr.parentNode.querySelector('.gf-off'); if (off) off.hidden = true; }
    if (d.height > 100) fr.style.height = Math.min(4000, Math.max(400, Math.round(d.height))) + 'px';
    if (d.done){ if (typeof d.charge === 'number' && isFinite(d.charge)){ const s = Lab.S; s.gf = s.gf || {}; const W = s.gf[w.cfg.key] = s.gf[w.cfg.key] || {done: {}}; (W.charge = W.charge || {})[d.id] = d.charge; }
      w.mark(d.id, d.assisted ? 'sa' : 'y'); } });
  function make(cfg){ const L = Lab, game = NAMES[cfg.game] || cfg.game, noun = cfg.noun || 'model';
    const st = () => { const s = L.S; s.gf = s.gf || {}; return s.gf[cfg.key] = s.gf[cfg.key] || {done: {}}; };
    const done = id => !!st().done[id], allDone = () => cfg.items.every(it => done(it.id)), cur = () => cfg.items.find(it => !done(it.id));
    const tag = h => h === 'sa' ? ' (shown)' : h === 'off' ? ' (built offline)' : '';
    let rer = () => L.render();
    const w = {cfg,
      done, allDone, charge: id => (st().charge || {})[id],
      mark(id, how){ const W = st(); if (W.done[id]) return; W.done[id] = how || 'y'; L.save(); const it = cfg.items.find(x => x.id === id);
        if (L.announce) L.announce(`✅ ${it ? it.label : id} built.`); rer(); },
      line: () => cfg.items.map(it => `${it.label}: ${done(it.id) ? 'built in ' + game + tag(st().done[it.id]) : '—'}`).join('; ') + '.',
      html(){ const W = st(), c = cur(), n = cfg.items.indexOf(c) + 1;
        const chips = cfg.items.some(it => done(it.id)) ? `<div class="gf-done">${cfg.items.filter(it => done(it.id)).map(it => `<span>✓ ${esc(it.label)}${tag(W.done[it.id])}</span>`).join('')}</div>` : '';
        if (!c) return chips;
        const tip = c.tip || (TIP[cfg.game] ? TIP[cfg.game](c) : `Build it in ${game} below, then tap its Check Answer.`);
        const q = c.q || cfg.param + '=' + encodeURIComponent(c.id) + (c.from ? '&from=' + encodeURIComponent(c.from) : '');
        return `${chips}<p class="tip"><b>${cfg.items.length > 1 ? `${noun[0].toUpperCase() + noun.slice(1)} ${n} of ${cfg.items.length}: ` : ''}${esc(c.label)}.</b> ${esc(tip)} The next step opens when it is right.</p>
          <div class="gframe"><iframe data-gf="${esc(cfg.key)}" data-id="${esc(c.id)}" title="${esc(game)}: ${esc(c.label)}" src="${esc(base(cfg.game) + '?embed=1&' + q)}"></iframe>
          <div class="gf-off" hidden><p>${esc(game)} did not load (no internet?). Build <b>${esc(c.label)}</b> with your model kit or draw it on paper, then go on.</p><div class="btnrow"><button type="button" class="btn" data-gfoff="${esc(cfg.key)}">I built it on paper</button></div></div></div>`; },
      wire(el, rerender){ if (rerender) rer = rerender;
        const fr = el.querySelector(`iframe[data-gf="${cfg.key}"]`); if (!fr) return;
        const off = () => { if (fr.isConnected && !fr.dataset.ready) fr.parentNode.querySelector('.gf-off').hidden = false; };
        if (navigator.onLine === false) off(); else setTimeout(off, 10000);
        const b = el.querySelector(`[data-gfoff="${cfg.key}"]`); if (b) b.onclick = () => w.mark(fr.dataset.id, 'off'); }};
    reg[cfg.key] = w; return w; }
  return {make, base};
})();

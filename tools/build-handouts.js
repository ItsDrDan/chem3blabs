#!/usr/bin/env node
/* Builds handouts/index.html from every handouts/*.md (instructor handouts, CC BY 4.0).
   No dependencies: a small Markdown-to-HTML step for headings, lists, bold, italics, code, tables, links and paragraphs.
   Order: the hub's order (Spring 2027 lab manual, workshops, Extra Labs, drafts), then any other handouts by name.
   Usage (from github/):  ~/.local/node/bin/node chem3blabs/tools/build-handouts.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'handouts');
const LICENSE = 'CHEM 3B Virtual Lab Hub © 2026 Daniel Kwasniewski, Fresno City College · procedures from the CHEM 3B Laboratory Manual by Alexandra Aloia and Daniel Kwasniewski · CC BY 4.0';
const ORDER = ['e03', 'e04', 'e07', 'e05', 'e06', 'e08', 'e09', 'e10', 'e15', 'e12', 'e14', 'wcarb', 'wchir', 'e01', 'e02', 'e11', 'e13', 'soap', 'digest', 'urine'];

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* inline: code spans first (kept literal), then links, bold, italics */
function inline(s){
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (m, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    const ext = /^https?:/.test(u);
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`; });
  s = s.replace(/\*\*([^*]+?)\*\*/g, '<b>$1</b>').replace(/__([^_]+?)__/g, '<b>$1</b>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<i>$2</i>').replace(/(^|[^\w])_([^_\s][^_]*?)_(?![\w])/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => codes[+i]);
}

const cells = line => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));

/* block level. hShift moves Markdown "#" to <h2> (the page has its own <h1>). Heading ids get a prefix so they stay unique. */
function md(src, idp, hShift = 1){
  const lines = src.replace(/\r/g, '').split('\n'), out = []; let i = 0, para = [], nt = 0;
  const flush = () => { if (para.length){ out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const slug = t => idp + '-' + t.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  while (i < lines.length){
    const l = lines[i];
    if (!l.trim()){ flush(); i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))){ flush(); const n = Math.min(6, m[1].length + hShift), h = inline(m[2]);
      out.push(m[1].length === 1 ? `<h${n} class="htitle">${h}</h${n}>` : `<h${n} id="${slug(m[2])}">${h}</h${n}>`); i++; continue; }
    if (/^\s*(---+|\*\*\*+)\s*$/.test(l)){ flush(); out.push('<hr>'); i++; continue; }
    if (/^\s*```/.test(l)){ flush(); const buf = []; i++; while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]); i++;
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    if (/^\s*\|/.test(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])){ flush();
      const head = cells(l), al = cells(lines[i + 1]).map(c => /^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : ''); i += 2; const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      const st = k => al[k] ? ` style="text-align:${al[k]}"` : '';
      out.push(`<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(head.map(c => c.replace(/[*`_]/g, "")).join(", ").slice(0, 80))} (${idp} table ${++nt})"><table class="t"><thead><tr>${head.map((c, k) => `<th scope="col"${st(k)}>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${head.map((_, k) => `<td${st(k)}>${inline(r[k] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)){ flush(); const items = [];
      while (i < lines.length){ const x = lines[i], mm = x.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
        if (mm){ items.push({ind: mm[1].replace(/\t/g, '  ').length, ol: /\d/.test(mm[2]), start: parseInt(mm[2], 10), text: mm[3]}); i++; }
        else if (x.trim() && /^\s+/.test(x) && items.length){ items[items.length - 1].text += ' ' + x.trim(); i++; }
        else break; }
      out.push(list(items, 0, items.length)); continue; }
    para.push(l.trim()); i++;
  }
  flush(); return out.join('\n');
}
/* nested lists: items deeper than the first item's indent nest under the item above */
function list(items, a, b){
  const base = items[a].ind, ol = items[a].ol, tag = ol ? 'ol' : 'ul', start = ol && items[a].start !== 1 ? ` start="${items[a].start}"` : '';
  let s = `<${tag}${start}>`, k = a;
  while (k < b){ let j = k + 1; while (j < b && items[j].ind > base) j++;
    s += `<li>${inline(items[k].text)}${j > k + 1 ? list(items, k + 1, j) : ''}</li>`; k = j; }
  return s + `</${tag}>`;
}

const files = fs.readdirSync(DIR).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3));
const rank = id => { const k = ORDER.indexOf(id); return k < 0 ? 1000 : k; };
files.sort((x, y) => rank(x) - rank(y) || x.localeCompare(y));

const docs = files.map(id => { const src = fs.readFileSync(path.join(DIR, id + '.md'), 'utf8');
  const t = (src.match(/^#\s+(.+)$/m) || [, id])[1].replace(/\s+[—-]\s+instructor handout\s*$/i, '').replace(/[*_`]/g, '');
  return {id, title: t, html: md(src, id)}; });

const page = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Instructor handouts · CHEM 3B Virtual Lab Hub</title>
<meta name="author" content="Daniel Kwasniewski"><link rel="license" href="https://creativecommons.org/licenses/by/4.0/">
<meta name="description" content="One instructor handout per CHEM 3B virtual lab: purpose, stations, skills, data, answer methods, make-up use, time and known limits.">
<link rel="stylesheet" href="../shared/lab.css?v=7"><link rel="stylesheet" href="../shared/fcc.css?v=5"><script src="../shared/badges.js?v=2"></script>
<!-- Built by tools/build-handouts.js from handouts/*.md. Edit the .md files, then run the script again. -->
<style>
.doc{max-width:900px}.doc h1{font-size:clamp(26px,3.6vw,36px);margin:10px 0 6px}
.doc p,.doc li{font-size:16px;line-height:1.5}
.doc code{background:#eef2f6;border-radius:6px;padding:1px 6px;font-size:14px;word-break:break-all}
.doc pre{background:#f4f7fa;border-radius:8px;padding:10px;overflow-x:auto}
.toc{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 18px;padding:0;list-style:none}
.toc a{display:inline-block;font-size:14px;font-weight:700;text-decoration:none;border:1px solid #c5d1db;border-radius:999px;padding:8px 12px;background:#fff;min-height:24px}
.handout{background:#fff;border:1px solid var(--line);border-radius:14px;padding:6px 18px 14px;margin:18px 0;box-shadow:var(--shadow)}
.handout .htitle{font-size:24px;margin:12px 0 4px}
.handout h3{font-size:19px;margin:20px 0 6px;padding-top:6px;border-top:1px solid var(--line)}
.handout h4{font-size:17px;margin:14px 0 4px}
.handout table.t{border-collapse:collapse;width:100%;font-size:14.5px;margin:8px 0}
.handout table.t th,.handout table.t td{border:1px solid #cfd9e2;padding:5px 7px;text-align:left;vertical-align:top}
.handout table.t th{background:#eef3f7}
.tablewrap{overflow-x:auto}
.top{font-size:14px;margin:6px 0 0}
.lic{font-size:14px;color:#334155}
@media print{
  .fccstrip,.topbar,.toc,.top,a.sr,.noprint,footer.site{display:none!important}
  #main.doc>section.handout{display:block!important}
  .doc{max-width:none}.handout{border:0;box-shadow:none;padding:0;margin:0;break-before:page;page-break-before:always}
  .handout:first-of-type{break-before:auto;page-break-before:auto}
  .intro{display:none}
  .handout h3,.handout h4{break-after:avoid;page-break-after:avoid}
  .handout table.t{font-size:11.5px}.handout tr,.handout li{break-inside:avoid}
  .tablewrap{overflow:visible}
  .doc p,.doc li{font-size:12pt}
  a{color:inherit;text-decoration:none}
  .lic{display:block}
}
</style>
</head><body>
<a class="sr" href="#main">Skip to the handouts</a>
<div role="region" aria-label="Fresno City College"><div class="fccstrip"><div class="in"><span>Fresno City College · <a href="https://www.fresnocitycollege.edu/academics/divisions/math-science-and-engineering-division/chemistry.html">Chemistry Department</a></span><a href="https://www.fresnocitycollege.edu/">fresnocitycollege.edu</a></div></div></div>
<header class="topbar"><div class="in"><a class="brand" href="../"><span class="mk" aria-hidden="true" id="hubLogo"></span><span>CHEM 3B Virtual Lab Hub<small>Fresno City College · Chemistry</small></span></a>
 <nav aria-label="Hub"><a href="../#labs">All labs</a><a href="../#skills">Lab skills</a><a href="../faculty.html">For instructors</a></nav></div></header>
<main class="wrap doc" id="main">
<div class="intro">
<h1>Instructor handouts</h1>
<p>One handout per lab. Each one gives the purpose, the stations, the skills and how they are judged, the data the sim makes, how to check answers, how to use the lab as a make-up, the time it takes and its known limits.</p>
<p>Print this page to get one handout per sheet. The Markdown source of each handout is in the <code>handouts/</code> folder of the repo.</p>
<nav aria-label="Handouts"><ul class="toc">${docs.map(d => `<li><a href="#${d.id}">${esc(d.title)}</a></li>`).join('')}</ul></nav>
</div>
${docs.map(d => `<section class="handout" id="${d.id}" aria-labelledby="${d.id}-title">
${d.html.replace('<h2 class="htitle">', `<h2 class="htitle" id="${d.id}-title">`)}
<p class="top noprint"><a href="#main">Back to the list of handouts</a></p>
</section>`).join('\n')}
</main>
<script>document.getElementById('hubLogo').innerHTML = Badges.logo('3B');</script>
<footer class="site">${esc(LICENSE)} · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noopener">license</a> · <a href="../credits.html">Credits</a><br><span class="tm">The Fresno City College name, ram logo and colors belong to Fresno City College and are not covered.</span></footer>
</body></html>
`;
fs.writeFileSync(path.join(DIR, 'index.html'), page);
console.log(`handouts/index.html: ${docs.length} handouts (${docs.map(d => d.id).join(', ')})`);

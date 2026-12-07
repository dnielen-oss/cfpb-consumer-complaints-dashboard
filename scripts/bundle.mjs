// Build the website into docs/, fix a Windows-only malloyyo bug, and recolor the top bar.
//
//   node scripts/bundle.mjs            (builds docs/, then serve it with: malloyyo dashboard bundle -p 4181)
//
// The bug (malloyyo 0.2.81): `malloyyo dashboard bundle` builds each dashboard's path
// with path.join("dashboards", file), which on Windows gives "dashboards\overview.malloy".
// The bundler then can't follow the dashboard's import to complaints.malloy, so it never
// learns that the model reads docs/cfpb_complaints.parquet. The bundled page shows:
//   IO Error: No files found that match the pattern "docs/cfpb_complaints.parquet"
// This script runs the bundle and then writes the missing path mapping itself
// (exactly what malloyyo writes on Mac/Linux). On Mac/Linux it changes nothing.
import { execSync } from 'node:child_process';
import fs from 'node:fs';

execSync('malloyyo dashboard bundle --out docs --title "CFPB Consumer Complaints" --no-serve', { stdio: 'inherit' });

// Every duckdb.table('docs/....parquet') in the model's .malloy files.
const refs = new Set();
for (const f of fs.readdirSync('.').filter((f) => f.endsWith('.malloy'))) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/\btable\(\s*['"](docs\/[^'"]+\.parquet)['"]/g)) refs.add(m[1]);
}
const map = Object.fromEntries([...refs].map((r) => [r, './' + r.slice('docs/'.length)]));

const file = 'docs/assets/model-files.js';
const js = fs.readFileSync(file, 'utf8');
if (js.includes('window.__TABLE_FILES__ = {};')) {
  fs.writeFileSync(file, js.replace('window.__TABLE_FILES__ = {};', `window.__TABLE_FILES__ = ${JSON.stringify(map)};`));
  console.log('fixed table paths:', map);
} else {
  console.log('table paths already set by malloyyo, nothing to fix');
}

// malloyyo's own top bar (page switcher) is black, with no setting to change it.
// Recolor it navy (#0B2545) to match the dashboard's header bar.
const css = 'docs/assets/site.css';
const before = fs.readFileSync(css, 'utf8');
let after = before.replace(/(\.dash-nav\{[^}]*?background:)#000\b/g, '$1#0B2545');
// Its page switcher repeats the dashboard's own page tabs and leaves an empty strip above them, so
// hide it. The start page stays one click away: the "CFPB Consumer Complaints" title links to it.
if (!after.includes('/* hide dash-nav */')) after += '\n/* hide dash-nav */ .dash-nav{display:none!important}\n';
fs.writeFileSync(css, after);
console.log(after !== before ? 'top bar recolored navy' : 'WARNING: top bar color not found in site.css');

// malloyyo lists the pages alphabetically by file name (Companies, Geography, Overview, ...) on the
// start page (index.html) and in the top bar's page switcher. Put both in the same order as the
// page tabs. (Renaming the files would also do it, but would change every page's address.)
const ORDER = ['overview', 'companies', 'products', 'geography', 'response', 'advice', 'evaluation'];
const rank = (html) => {
  const m = html.match(/href="\.\/([a-z-]+)\.html"/);
  const i = m ? ORDER.indexOf(m[1]) : -1;
  return i < 0 ? ORDER.length : i;
};
// Reorders the items matched by `item` inside every block matched by `block`.
function reorder(html, block, item) {
  return html.replace(block, (whole, open, inner, close) => {
    const items = inner.match(item);
    if (!items || items.length < 2 || items.join('') !== inner) return whole;   // only touch a clean list of items
    return open + [...items].sort((a, b) => rank(a) - rank(b)).join('') + close;
  });
}
let reordered = 0;
for (const f of fs.readdirSync('docs').filter((f) => f.endsWith('.html'))) {
  const p = 'docs/' + f;
  const html = fs.readFileSync(p, 'utf8');
  let out = reorder(html, /(<ul[^>]*>)((?:<li>[\s\S]*?<\/li>)+)(<\/ul>)/g, /<li>[\s\S]*?<\/li>/g);           // start page cards
  out = reorder(out, /(<div class="kids">)((?:<a class="leaf[^"]*"[^>]*>[\s\S]*?<\/a>)+)(<\/div>)/g,         // top bar switcher
    /<a class="leaf[^"]*"[^>]*>[\s\S]*?<\/a>/g);
  if (out !== html) { fs.writeFileSync(p, out); reordered++; }
}
console.log(`pages put in tab order in ${reordered} HTML file(s)`);

// Start page: replace malloyyo's generated list (every page with its long model description) with
// the hand-written page in scripts/start-page.html, in the same style as the dashboards.
fs.copyFileSync('scripts/start-page.html', 'docs/index.html');
console.log('start page replaced');

// Favicon: a navy square with an orange "C" (scripts/favicon.svg), declared on every page so the
// browser does not ask the server for /favicon.ico (which GitHub Pages answers with a 404).
fs.copyFileSync('scripts/favicon.svg', 'docs/favicon.svg');
const ICON = '<link rel="icon" type="image/svg+xml" href="./favicon.svg">';
let iconed = 0;
for (const f of fs.readdirSync('docs').filter((f) => f.endsWith('.html'))) {
  const p = 'docs/' + f;
  const html = fs.readFileSync(p, 'utf8');
  if (html.includes('rel="icon"')) continue;
  fs.writeFileSync(p, html.replace('</head>', ICON + '\n</head>'));
  iconed++;
}
console.log(`favicon declared in ${iconed} page(s)`);

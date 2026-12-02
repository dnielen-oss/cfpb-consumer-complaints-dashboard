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
const after = before.replace(/(\.dash-nav\{[^}]*?background:)#000\b/g, '$1#0B2545');
fs.writeFileSync(css, after);
console.log(after !== before ? 'top bar recolored navy' : 'WARNING: top bar color not found in site.css');

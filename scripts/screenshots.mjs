// Full-page screenshots of the BUNDLED site (docs/) with different menu choices, for the
// assignment. Uses Microsoft Edge in headless mode via the DevTools protocol.
//   node scripts/serve.mjs        (in one terminal: serves docs/ at http://localhost:4181)
//   node scripts/screenshots.mjs  (in another; takes about a minute per screenshot)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = 'http://localhost:4181/';
const WAIT_SECONDS = 50;   // DuckDB-WASM loads the 38.5 MB Parquet file and runs every query in the browser
const q = (o) => '?' + Object.entries(o).map(([k, v]) => `%24${k}=${encodeURIComponent(v)}`).join('&');
const shots = [
  ['1-overview-all-complaints.png', 'overview.html', ''],
  ['2-companies-mohela-2020-2026.png', 'companies.html', q({ COMPANY: 'MOHELA', YEAR_RANGE: '[2020 to 2026]' })],
  ['3-geography-wa-banking-debt-2020-2026.png', 'geography.html',
    q({ STATE: 'WA', PRODUCT_GROUPS: 'Banking & Cards, Debt Collection', YEAR_RANGE: '[2020 to 2026]' })],
];

const port = 9333;
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`,
  `--user-data-dir=${path.join(os.tmpdir(), 'edge-shots-' + Date.now())}`, '--window-size=1400,1000', 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { await sleep(200); }
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
// Every call times out after 30 s instead of hanging forever.
const send = (method, params = {}) => new Promise((r) => {
  const my = ++id; pending.set(my, r); ws.send(JSON.stringify({ id: my, method, params }));
  setTimeout(() => { if (pending.has(my)) { pending.delete(my); r({}); } }, 30000);
});
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.value;

fs.mkdirSync('screenshots', { recursive: true });
for (const [name, page, query] of shots) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + page + query });
  await sleep(WAIT_SECONDS * 1000);
  // Full page: make the window as tall as the page, then capture.
  const h = Math.min(6000, (await evaluate('document.documentElement.scrollHeight')) || 2600);
  await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: h, deviceScaleFactor: 1, mobile: false });
  await sleep(3000);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  if (data) { fs.writeFileSync(path.join('screenshots', name), Buffer.from(data, 'base64')); console.log('saved screenshots/' + name); }
  else console.log('FAILED ' + name);
}
// Browser.close shuts down Edge and all its helper processes (edge.kill() alone leaves them running).
await send('Browser.close'); ws.close(); edge.kill();

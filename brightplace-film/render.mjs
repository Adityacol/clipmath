// node render.mjs W H fromFrame toFrame  -> frames_WxH/fNNNNN.jpg
import fs from 'fs'; import path from 'path'; import http from 'http'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
let pw; for (const m of [process.env.PW_PATH, 'playwright', 'playwright-core'].filter(Boolean)) { try { pw = require(m); break; } catch (e) {} }
if (!pw) { console.error('Playwright not found: npm i playwright-core, or set PW_PATH to its folder'); process.exit(1); }
const [W, H, A, Z] = process.argv.slice(2).map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.otf': 'font/otf' };
const srv = http.createServer((q, r) => { const p = path.join(HERE, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const opts = process.env.CHROME ? { executablePath: process.env.CHROME } : {};
const b = await pw.chromium.launch(opts);
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?w=${W}&h=${H}`);
await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
const out = path.join(HERE, `frames_${W}x${H}`); fs.mkdirSync(out, { recursive: true }); const t0 = Date.now();
for (let f = A; f < Z; f++) { await p.evaluate(f => window.renderFrame(f), f); await p.screenshot({ path: path.join(out, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 94 });
  if (f % 60 === 0) console.log(`${W}x${H} frame ${f} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
await b.close(); srv.close();

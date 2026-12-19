// brightplace v2 film: full build (Windows or Linux).
// usage: node build.mjs <path-to-brightplace_caps> [step]   steps: fetch, footage, ui, render, mix, encode, all (default)
// needs: ffmpeg + ffprobe in PATH, python with numpy, Playwright (playwright or playwright-core + a Chromium; set CHROME=path to chrome/headless-shell exe if needed)
import fs from 'fs'; import path from 'path'; import { spawnSync, spawn } from 'child_process'; import https from 'https';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const CAPS = process.argv[2]; const STEP = process.argv[3] || 'all';
const C = p => path.join(HERE, p);
const run = (cmd, args) => { const r = spawnSync(cmd, args, { stdio: 'inherit' }); if (r.status !== 0) throw new Error(cmd + ' failed: ' + args.join(' ')); };
const get = (url, out) => new Promise((res, rej) => { if (fs.existsSync(out) && fs.statSync(out).size > 1000) return res();
  const go = u => https.get(u, { headers: { 'User-Agent': 'curl/8' } }, r => { if (r.statusCode >= 300 && r.statusCode < 400) return go(r.headers.location); if (r.statusCode !== 200) return rej(new Error(u + ' ' + r.statusCode));
    const f = fs.createWriteStream(out); r.pipe(f); f.on('finish', () => f.close(res)); }).on('error', rej); go(url); });
const SFX = [1120, 1125, 1143, 1177, 1474, 1490, 1491, 1492, 1530, 172, 175, 1993, 2003, 2299, 2300, 2350, 2358, 2364, 2380, 2568, 2577, 2900, 3109, 3115, 3208, 369, 498, 677, 759, 772, 786, 788, 790];
const FOOT = { 4533: 1080, 4517: 1080, 4526: 1080, 30544: 720, 3112: 1080, 4029: 1080, 254: 1080, 22255: 720, 11712: 720, 41375: 1080, 4087: 1080, 25945: 720, 12877: 720 };
const FMTS = [[1920, 1080], [1080, 1920]];
const GRADE = 'eq=contrast=1.07:saturation=1.08,colorbalance=rs=-0.05:bs=0.05:rh=0.07:gh=0.015:bh=-0.07';

async function fetchAll() {
  fs.mkdirSync(C('cache/sfx'), { recursive: true }); fs.mkdirSync(C('cache/foot'), { recursive: true });
  await get('https://assets.mixkit.co/music/726/726.mp3', C('cache/music_726.mp3'));
  for (const i of SFX) await get(`https://assets.mixkit.co/active_storage/sfx/${i}/${i}-preview.mp3`, C(`cache/sfx/${i}.mp3`));
  for (const [i, r] of Object.entries(FOOT)) { console.log('footage', i); await get(`https://assets.mixkit.co/videos/${i}/${i}-${r}.mp4`, C(`cache/foot/${i}.mp4`)); }
}
function footage() {
  const segs = fs.readFileSync(C('segs.txt'), 'utf8').trim().split(/\r?\n/).map(l => l.trim().split(/\s+/));
  for (const [n, s, i, d] of segs) for (const [w, h] of FMTS) { const o = C(`ft/${n}_${w}x${h}`); fs.rmSync(o, { recursive: true, force: true }); fs.mkdirSync(o, { recursive: true });
    run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', i, '-t', d, '-i', C(`cache/foot/${s}.mp4`), '-vf', `fps=30,scale=w=${w}:h=${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},${GRADE}`, '-q:v', '3', path.join(o, '%04d.jpg')]); }
  // frame counts -> footn.js
  const cnt = {}; for (const [n] of segs) cnt[n] = fs.readdirSync(C(`ft/${n}_1920x1080`)).length;
  fs.writeFileSync(C('footn.js'), `window.FOOTN_OVERRIDE=${JSON.stringify(cnt)};`);
}
function ui() {
  const cfg = JSON.parse(fs.readFileSync(C('uiclips.json'), 'utf8')); const out = [];
  fs.mkdirSync(C('ui'), { recursive: true });
  for (const k of ['logo_crop.png', 'logo.png']) { const p = path.join(CAPS, k); if (fs.existsSync(p)) { fs.copyFileSync(p, C('ui/logo.png')); break; } }
  for (const c of cfg) { const o = C(`ui/${c.n}`); fs.rmSync(o, { recursive: true, force: true }); fs.mkdirSync(o, { recursive: true });
    const src = path.join(CAPS, c.video); const sp = c.speed || 1;
    const vf = [c.crop ? `crop=${c.crop[2]}:${c.crop[3]}:${c.crop[0]}:${c.crop[1]}` : null, sp !== 1 ? `setpts=PTS/${sp}` : null, 'fps=30', 'scale=1080:-2:flags=lanczos'].filter(Boolean).join(',');
    run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', String(c.in), '-t', String(c.dur * sp), '-i', src, '-vf', vf, '-q:v', '2', path.join(o, '%04d.jpg')]);
    const frames = fs.readdirSync(o).length; const pr = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path.join(o, '0001.jpg')], { encoding: 'utf8' });
    const [w, h] = pr.stdout.trim().split(',').map(Number); out.push({ ...c, frames, w, h, speed: 1 }); console.log('ui', c.n, frames, w, h); }
  fs.writeFileSync(C('uiclips.js'), `window.UICLIPS=${JSON.stringify(out)};`);
}
function renderPart(w, h, a, z) { return new Promise((res, rej) => { const p = spawn(process.execPath, [C('render.mjs'), w, h, a, z], { stdio: 'inherit' }); p.on('exit', c => c ? rej(new Error('render ' + c)) : res()); }); }
async function render() { const N = 1080; const P = +(process.env.PARTS || 2); const jobs = [];
  for (const [w, h] of FMTS) for (let k = 0; k < P; k++) jobs.push(renderPart(w, h, Math.floor(N * k / P), Math.floor(N * (k + 1) / P)));
  await Promise.all(jobs); }
function mix() { run(process.env.PYTHON || 'python', [C('mix.py')]); }
function encode() { fs.mkdirSync(C('out'), { recursive: true });
  for (const [w, h] of FMTS) run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-framerate', '30', '-i', C(`frames_${w}x${h}/f%05d.jpg`), '-i', C('mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', C(`out/brightplace v2 ${w > h ? '16x9' : '9x16'}.mp4`)]);
  // storyboard: 3 frames
  run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', C('frames_1920x1080/f00140.jpg'), '-i', C('frames_1920x1080/f00228.jpg'), '-i', C('frames_1920x1080/f00380.jpg'), '-filter_complex', '[0][1][2]hstack=3,scale=2880:-2', C('out/brightplace v2 storyboard.png')]);
}
(async () => {
  if (['fetch', 'all'].includes(STEP)) await fetchAll();
  if (['footage', 'all'].includes(STEP)) footage();
  if (['ui', 'all'].includes(STEP)) ui();
  if (['render', 'all'].includes(STEP)) await render();
  if (['mix', 'all'].includes(STEP)) mix();
  if (['encode', 'all'].includes(STEP)) encode();
  console.log('done', STEP);
})().catch(e => { console.error(e); process.exit(1); });

// brightplace hero film v2. Deterministic: await window.renderFrame(f) draws frame f at 30fps.
const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1920, H = +Q.get('h') || 1080, V = H > W;
const U = Math.min(W, H) / 1080;
const FPS = 30, BEAT = 0.6733, B = k => 7.0 + k * BEAT, T_END = 36.0;
window.FRAMES = Math.round(T_END * FPS);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eOutExpo = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
const eInExpo = x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10);
const eInOutExpo = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
const eOut4 = x => 1 - Math.pow(1 - x, 4);
const eInOut3 = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eIn3 = x => x * x * x;
const eBack = (x, s = 1.4) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
const minJerk = x => x * x * x * (10 - 15 * x + 6 * x * x);
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mix = (c1, c2, t) => c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const css = (el, o) => Object.assign(el.style, o);

const stage = document.getElementById('stage'); css(stage, { width: W + 'px', height: H + 'px' });
const bg = document.getElementById('bg'), fx = document.getElementById('fx'), post = document.getElementById('post');
for (const c of [bg, fx, post]) { c.width = W; c.height = H; }
const fctx = fx.getContext('2d'), pctx = post.getContext('2d');
const world = document.getElementById('world'), cap = document.getElementById('cap');
world.style.perspective = (1700 * U) + 'px';
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><filter id="mbx" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur id="mbxv" stdDeviation="0 0"/></filter></svg>`);
const mbxv = document.getElementById('mbxv');

// ---------- footage plates
const FOOTN = Object.assign({ a: 72, b: 72, c: 75, d: 88, e1: 130, e2: 129, e3: 130, e4: 129, h: 150, k: 90, m1: 24, m2: 25, m3: 24, m4: 24 }, window.FOOTN_OVERRIDE || {});
const foot = document.createElement('div'); css(foot, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: H + 'px', overflow: 'hidden' });
stage.insertBefore(foot, world);
const plA = document.createElement('img'), plB = document.createElement('img');
for (const p of [plA, plB]) { css(p, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: H + 'px', transformOrigin: '50% 50%' }); foot.appendChild(p); }
const tint = document.createElement('div'); css(tint, { position: 'absolute', inset: 0, mixBlendMode: 'multiply', pointerEvents: 'none' }); foot.appendChild(tint);
const shade = document.createElement('div'); css(shade, { position: 'absolute', inset: 0, pointerEvents: 'none' }); foot.appendChild(shade);
// segment table: [name, t0, t1, push0, push1, blur, bright, dx]
const SEGS = [
  ['a', 0, 2.4, 1.0, 1.10, 5, 0.70, -1], ['b', 2.4, 4.8, 1.06, 1.14, 6, 0.66, 1], ['c', 4.8, 7.0, 1.04, 1.16, 7, 0.62, -1],
  ['d', 7.0, B(4), 1.30, 1.04, 0, 0.78, 0],
  ['e1', B(4), B(10), 1.08, 1.0, 18, 0.50, 1], ['e2', B(10), B(16), 1.0, 1.08, 18, 0.48, -1], ['e3', B(16), B(22), 1.08, 1.0, 18, 0.50, 1], ['e4', B(22), B(28), 1.0, 1.08, 18, 0.46, -1],
  ['m1', B(28), B(28.9), 1.0, 1.08, 0, 0.62, 1], ['m2', B(28.9), B(29.8), 1.08, 1.0, 0, 0.62, -1], ['m3', B(29.8), B(30.7), 1.0, 1.08, 0, 0.62, 1], ['m4', B(30.7), B(31.6), 1.0, 1.1, 0, 0.62, -1],
  ['h', B(31.6), B(39), 1.0, 1.10, 3, 0.62, 1], ['k', B(39), T_END + 0.1, 1.0, 1.08, 0, 0.62, 0]];
function plateSrc(n, lt) { const N = FOOTN[n]; const i = clamp(Math.floor(lt * FPS) + 1, 1, N); return `ft/${n}_${W}x${H}/${String(i).padStart(4, '0')}.jpg`; }
async function setPlate(img, src) { if (img._s !== src) { img.src = src; img._s = src; await img.decode().catch(() => {}); } }

// ---------- per-character kinetic text
const kts = {};
function kText(id, parts, y, size, t, tIn, tOut, o = {}) {
  let el = kts[id];
  if (!el) {
    el = document.createElement('div'); css(el, { position: 'absolute', left: 0, width: '100%', textAlign: 'center', whiteSpace: 'pre', lineHeight: 1.05 });
    let n = 0; el.innerHTML = parts.map(([txt, cls]) => `<span class="${cls || ''}">` + [...txt].map(ch => `<span class="ch" data-i="${n++}" style="display:inline-block;will-change:transform">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('') + '</span>').join('');
    el._chs = [...el.querySelectorAll('.ch')]; cap.appendChild(el); kts[id] = el;
  }
  const vis = t >= tIn - 0.01 && t < tOut + 0.6; el.style.display = vis ? 'block' : 'none'; if (!vis) return;
  css(el, { top: y + 'px', fontSize: size + 'px', fontFamily: o.font || 'IB', color: o.color || '#fff8ee', letterSpacing: o.ls || '-0.025em',
    textShadow: o.shadow || `0 ${6 * U}px ${40 * U}px rgba(0,0,0,.55), 0 0 ${30 * U}px rgba(255,190,120,.18)` });
  const st = o.stagger || 0.022, n = el._chs.length;
  el._chs.forEach((c, i) => {
    const k = eOutExpo(seg(t, tIn + i * st, tIn + i * st + 0.65)); const x = eInExpo(seg(t, tOut + i * 0.01, tOut + i * 0.01 + 0.32));
    c.style.opacity = k * (1 - x);
    c.style.transform = `perspective(${700 * U}px) translateY(${(1 - k) * 0.55 * size - x * 0.35 * size}px) rotateX(${(1 - k) * -80 + x * 40}deg) scale(${lerp(1.12, 1, k)})`;
    c.style.filter = `blur(${((1 - k) * 14 + x * 12) * U}px)`;
    if (c.parentNode.className === 'acc') { const sh = 0.5 + 0.5 * Math.sin(t * 3.2 - i * 0.35); c.style.color = rgba(mix([255, 181, 71], [255, 240, 210], sh * 0.6)); }
    if (c.parentNode.className === 'red') { c.style.color = '#ff5a43'; }
  });
}
function hideTexts() { for (const k in kts) kts[k].style.display = 'none'; }

// ---------- glass + DOM helpers
function mk(html, parent = world) { const d = document.createElement('div'); d.className = 'abs'; d.innerHTML = html; parent.appendChild(d); d.style.display = 'none'; return d; }
const R_ = 30 * U;
const glass = (extra = '') => `position:relative;overflow:hidden;border-radius:${R_}px;background:linear-gradient(135deg,rgba(255,255,255,.20),rgba(255,255,255,.06));backdrop-filter:blur(${26 * U}px) saturate(170%);-webkit-backdrop-filter:blur(${26 * U}px) saturate(170%);border:1px solid rgba(255,255,255,.34);box-shadow:0 ${50 * U}px ${100 * U}px rgba(0,0,0,.5),0 ${10 * U}px ${24 * U}px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.65),inset 0 -1px 0 rgba(255,255,255,.12);color:#fff8ee;font-family:IM;${extra}`;
const spec = `<div class="spec" style="position:absolute;inset:-40%;pointer-events:none;mix-blend-mode:screen"></div>`;
function setSpec(el, p) { const s = el.querySelector('.spec'); if (s) s.style.background = `linear-gradient(115deg, rgba(255,255,255,0) ${p * 100 - 12}%, rgba(255,236,210,.30) ${p * 100}%, rgba(255,255,255,0) ${p * 100 + 10}%)`; }
function place(el, cx, cy, z, ry, rx, sc, op, rz = 0) { el.style.display = 'block'; const w = el.offsetWidth, h = el.offsetHeight;
  el.style.transform = `translate3d(${cx - w / 2}px,${cy - h / 2}px,${z}px) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${sc})`; el.style.opacity = op; return { x: cx, y: cy, w: w * sc, h: h * sc }; }

// ---------- cursor (realistic: min-jerk moves, curved path, overshoot + settle, tremor, press)
const CUR = mk(`<svg width="${60 * U}" height="${60 * U}" viewBox="0 0 28 28" style="filter:drop-shadow(0 ${4 * U}px ${6 * U}px rgba(0,0,0,.45))"><path d="M6 3.5v18.2l4.6-4.4 2.9 6.6 3.1-1.4-2.9-6.5h6.4z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>`, stage);
CUR.style.zIndex = 5; CUR.style.transformOrigin = '0 0';
const RIP = mk(`<div style="width:${80 * U}px;height:${80 * U}px;border-radius:50%;border:${3 * U}px solid rgba(255,255,255,.9);box-shadow:0 0 ${20 * U}px rgba(255,200,140,.8)"></div>`, stage); RIP.style.zIndex = 4;
// path: [[t, x, y, click?], ...]
function cursorAt(t, path) {
  if (t < path[0][0]) return { x: path[0][1], y: path[0][2] };
  let i = 0; while (i < path.length - 1 && t > path[i + 1][0]) i++;
  const p0 = path[i], p1 = path[Math.min(i + 1, path.length - 1)];
  let x, y;
  if (p1 === p0 || t >= p1[0]) { x = p1[1]; y = p1[2]; }
  else { const dur = p1[0] - p0[0]; const u = minJerk(seg(t, p0[0], p1[0] - dur * 0.12)); const dx = p1[1] - p0[1], dy = p1[2] - p0[2]; const L = Math.hypot(dx, dy) || 1;
    const arc = Math.sin(Math.PI * u) * L * 0.12 * (i % 2 ? 1 : -1); x = p0[1] + dx * u - dy / L * arc; y = p0[2] + dy * u + dx / L * arc;
    // overshoot then settle near the end
    const ov = seg(t, p1[0] - dur * 0.12, p1[0]); if (ov > 0) { const a = Math.sin(ov * Math.PI) * Math.min(18 * U, L * 0.04); x += dx / L * a; y += dy / L * a; } }
  // settle oscillation after arrival
  const arr = path.find((p, j) => j > 0 && t >= p[0] && t < p[0] + 0.35); if (arr) { const k = t - arr[0]; const a = Math.exp(-k * 14) * Math.sin(k * 40) * 3 * U; x += a; y += a * 0.6; }
  x += (Math.sin(t * 7.3) + Math.sin(t * 11.1)) * 0.6 * U; y += (Math.cos(t * 6.1) + Math.sin(t * 9.7)) * 0.6 * U;
  return { x, y };
}
function drawCursor(t, path, op = 1) {
  const p = cursorAt(t, path); const clicks = path.filter(q => q[3]).map(q => q[0] + 0.04);
  let sc = 1; let rip = null; for (const c of clicks) { const k = t - c; if (k > -0.02 && k < 0.16) sc = 0.84; if (k >= 0 && k < 0.55) rip = k; }
  css(CUR, { display: op > 0 ? 'block' : 'none', opacity: op, transform: `translate(${p.x - 6 * U}px,${p.y - 4 * U}px) scale(${sc})` });
  if (rip !== null && op > 0) { const k = rip / 0.55; css(RIP, { display: 'block', opacity: (1 - k) * op, transform: `translate(${p.x - 40 * U}px,${p.y - 40 * U}px) scale(${lerp(0.2, 1.6, eOut4(k))})` }); } else RIP.style.display = 'none';
  return p;
}
function hideCursor() { CUR.style.display = 'none'; RIP.style.display = 'none'; }

// ---------- price tag
const TW = Math.round(1000 * U), TH = Math.round(470 * U); const TAGSC = V ? 0.80 : 0.80;
const tag = document.createElement('canvas'); tag.width = TW * 2; tag.height = TH * 2; tag.style.width = TW + 'px'; tag.style.height = TH + 'px'; tag.className = 'abs'; world.appendChild(tag);
const tctx = tag.getContext('2d');
const FEES = [['$95', 'amenity fee'], ['$60', 'pet rent'], ['$250', 'parking'], ['$45', 'trash & valet'], ['$35', 'package locker'], ['$85', 'utilities'], ['$40', 'tech package'], ['$18', 'insurance']];
const FEE_T = [1.95, 2.5, 2.98, 3.4, 3.78, 4.12, 4.42, 4.68];
const BASE = 2400;
function tagPath(c, w, h, r) {
  const n = h * 0.5; // notch depth on left
  c.beginPath();
  c.moveTo(n, 0); c.lineTo(w - r, 0); c.quadraticCurveTo(w, 0, w, r); c.lineTo(w, h - r); c.quadraticCurveTo(w, h, w - r, h);
  c.lineTo(n, h); c.lineTo(0, h / 2); c.closePath();
}
// crack polylines from impact point
const cracks = (() => { const R = rng(7), out = []; const cx = 0.6, cy = 0.45;
  for (let i = 0; i < 9; i++) { let a = i / 9 * Math.PI * 2 + R() * 0.5, x = cx, y = cy; const pts = [[x, y]];
    for (let k = 0; k < 6; k++) { a += (R() - .5) * 0.8; const l = 0.05 + R() * 0.08; x += Math.cos(a) * l; y += Math.sin(a) * l * 1.6; pts.push([x, y]); }
    out.push(pts); } return out; })();

function drawTag(t, mode) {
  // mode: 'hook' | 'honest'
  const c = tctx, w = tag.width, h = tag.height, s = w / 1000;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  let feesIn = 0; for (const ft of FEE_T) feesIn += clamp((t - ft - 0.2) / 0.35);
  const heat = mode === 'hook' ? clamp(feesIn / FEES.length) : 0;
  // paper body
  tagPath(c, w, h, 28 * s);
  const g = c.createLinearGradient(0, 0, w * 0.3, h);
  const p1 = mode === 'honest' ? [255, 250, 241] : mix([255, 244, 224], [255, 226, 214], heat), p2 = mode === 'honest' ? [244, 233, 216] : mix([236, 214, 182], [236, 190, 175], heat);
  g.addColorStop(0, rgba(p1)); g.addColorStop(1, rgba(p2)); c.fillStyle = g; c.fill();
  // rim light (top-left warm) + inner shade
  c.save(); c.clip();
  const rg = c.createRadialGradient(w * 0.1, -h * 0.2, 0, w * 0.1, -h * 0.2, w * 0.9); rg.addColorStop(0, 'rgba(255,214,150,0.55)'); rg.addColorStop(1, 'rgba(255,214,150,0)');
  c.fillStyle = rg; c.fillRect(0, 0, w, h);
  // paper fibre
  const R = rng(3); c.globalAlpha = 0.05; c.fillStyle = '#5a3a1a'; for (let i = 0; i < 900; i++) c.fillRect(R() * w, R() * h, 1 + R() * 3 * s, 1); c.globalAlpha = 1;
  // sheen sweep
  const sw = (t * 0.25) % 1.6 - 0.3; const sg = c.createLinearGradient(w * sw - w * .2, 0, w * sw + w * .2, h);
  sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,0.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, h);
  c.restore();
  c.lineWidth = 3 * s; c.strokeStyle = 'rgba(120,80,40,0.25)'; tagPath(c, w, h, 28 * s); c.stroke();
  // hole + grommet
  c.beginPath(); c.arc(h * 0.42, h / 2, 26 * s, 0, 7); c.fillStyle = '#1a0e08'; c.fill(); c.lineWidth = 10 * s; c.strokeStyle = '#c99a52'; c.stroke();
  // text
  const x0 = 262 * s;
  c.textBaseline = 'alphabetic';
  if (mode === 'hook') {
    c.fillStyle = rgba(mix([120, 84, 52], [170, 40, 30], heat)); c.font = `${30 * s}px MONO`; c.fillText(heat > 0.05 ? 'WHAT YOU ACTUALLY PAY' : 'LISTED RENT', x0, 120 * s);
    // rolling total
    let val = BASE; FEE_T.forEach((ft, i) => { const k = eOutExpo(clamp((t - ft - 0.18) / 0.45)); val += k * +FEES[i][0].slice(1); });
    const str = '$' + Math.round(val).toLocaleString('en-US');
    c.font = `${156 * s}px IB`; c.fillStyle = rgba(mix([40, 22, 10], [205, 38, 26], heat)); c.fillText(str, x0 - 6 * s, 310 * s);
    const tw = c.measureText(str).width; c.font = `${74 * s}px SER`; c.fillStyle = rgba(mix([110, 70, 40], [190, 60, 40], heat)); c.fillText('/mo', x0 + tw + 8 * s, 310 * s);
    if (heat > 0.02) { c.font = `${34 * s}px IBo`; c.fillStyle = 'rgba(205,38,26,' + clamp(heat * 3) + ')'; c.fillText('+ $' + Math.round((val - BASE)) + ' in fees', x0, 392 * s); }
    else { c.font = `${34 * s}px IM`; c.fillStyle = 'rgba(110,70,40,.8)'; c.fillText('1 bed · great light', x0, 392 * s); }
    // cracks
    const ck = seg(t, 5.95, 6.75);
    if (ck > 0) { c.save(); tagPath(c, w, h, 28 * s); c.clip(); c.lineCap = 'round'; c.lineJoin = 'round';
      for (let i = 0; i < cracks.length; i++) { const pts = cracks[i]; const n = Math.max(1, Math.floor(eOut4(clamp(ck * 1.4 - i * 0.04)) * (pts.length - 1)));
        c.beginPath(); c.moveTo(pts[0][0] * w, pts[0][1] * h); for (let k = 1; k <= n; k++) c.lineTo(pts[k][0] * w, pts[k][1] * h);
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5 * s; c.stroke(); c.strokeStyle = 'rgba(40,10,5,0.85)'; c.lineWidth = 2.2 * s; c.stroke(); }
      c.restore(); }
  } else {
    c.fillStyle = '#7a5a36'; c.font = `${30 * s}px MONO`; c.fillText('TRUE MONTHLY COST', x0, 120 * s);
    const k = eOutExpo(seg(t, B(32) + 0.25, B(32) + 1.3)); const val = Math.round(lerp(2400, 3028, k));
    const str = '$' + val.toLocaleString('en-US');
    c.font = `${156 * s}px IB`; c.fillStyle = '#21140b'; c.fillText(str, x0 - 6 * s, 310 * s);
    const tw = c.measureText(str).width; c.font = `${74 * s}px SER`; c.fillStyle = '#7a5a36'; c.fillText('/mo', x0 + tw + 8 * s, 310 * s);
    const k2 = eOutExpo(seg(t, B(33) + 0.2, B(33) + 0.9));
    if (k2 > 0) { c.globalAlpha = k2; c.fillStyle = '#12a877'; c.beginPath(); c.roundRect(x0, 350 * s, 440 * s, 60 * s, 30 * s); c.fill();
      c.fillStyle = '#fff'; c.font = `${30 * s}px IBo`; c.fillText('✓  seen before the tour', x0 + 22 * s, 391 * s); c.globalAlpha = 1; }
  }
}

const SHARDS = (() => { const R = rng(9), cx = 0.6, cy = 0.45, out = []; const ring = [];
  const N = 22; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + R() * 0.2; ring.push(a); }
  for (let i = 0; i < N; i++) { const a1 = ring[i], a2 = ring[(i + 1) % N] + (i === N - 1 ? Math.PI * 2 : 0); const r1 = 0.18 + R() * 0.12;
    const P = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.7];
    out.push([[cx, cy], P(a1, r1), P(a2, r1)]); out.push([P(a1, r1), P(a1, 1.6), P(a2, 1.6), P(a2, r1)]); }
  return out.map(p => { const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length; return { p, mx, my, vr: (R() - .5) * 8, vz: 0.6 + R() * 1.4, sp: 0.8 + R() * 0.9 }; }); })();

function paintShards(t, rect) {
  const k = t - 7.0; if (k < 0 || k > 1.6) return; const c = fctx;
  for (const sh of SHARDS) {
    for (let gI = 3; gI >= 0; gI--) {    // motion-blur ghosts
      const kk = Math.max(0, k - gI * 0.012); const e = 1 - Math.pow(1 - clamp(kk / 1.5), 2.2);
      const dx = (sh.mx - 0.6), dy = (sh.my - 0.45); const len = Math.hypot(dx, dy) + 0.05;
      const dist = e * sh.sp * 1.9; const sc = 1 + e * sh.vz * 1.6;
      const ox = rect.x + (sh.mx * rect.w) + dx / len * dist * rect.w * 0.9, oy = rect.y + sh.my * rect.h + dy / len * dist * rect.h * 1.2 + e * e * 120 * U;
      c.save(); c.globalAlpha = (gI ? 0.18 : 1) * (1 - eIn3(clamp(kk / 1.5))); c.translate(ox, oy); c.rotate(e * sh.vr); c.scale(sc, sc);
      c.beginPath(); sh.p.forEach((q, i) => { const x = (q[0] - sh.mx) * rect.w, y = (q[1] - sh.my) * rect.h; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath();
      c.save(); c.clip(); c.drawImage(tag, -sh.mx * rect.w, -sh.my * rect.h, rect.w, rect.h); c.restore();
      if (!gI && sh.p.length === 3) { c.strokeStyle = 'rgba(255,240,220,0.7)'; c.lineWidth = 2 * U; c.stroke(); }
      c.restore();
    }
  }
}


// ---------- fee chips: frosted red glass
const chips = FEES.map((f, i) => {
  const els = []; for (let g = 0; g < 4; g++) { const d = document.createElement('div'); d.className = 'abs';
    d.innerHTML = `<div style="white-space:nowrap;font:${34 * U}px IBo;color:#fff;padding:${15 * U}px ${28 * U}px;border-radius:999px;background:linear-gradient(180deg,rgba(255,96,70,.82),rgba(205,32,20,.78));backdrop-filter:blur(${12 * U}px);border:1px solid rgba(255,220,210,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 ${20 * U}px ${40 * U}px rgba(0,0,0,.45),0 0 ${40 * U}px rgba(255,70,40,.45)"><b style="font-family:IB">+${f[0]}</b> ${f[1]}</div>`;
    world.appendChild(d); els.push(d); }
  const R = rng(100 + i);
  const slots = V ? [[-0.42, -1.05], [0.45, -1.3], [0.45, 1.22], [-0.48, 1.3], [0.42, 1.55], [-0.4, -1.55], [0.1, -1.8], [-0.2, 1.8]] : [[-0.62, -0.95], [0.6, -0.98], [1.22, 0.30], [-0.96, 0.55], [0.55, 1.0], [-1.02, -0.25], [0.02, -1.2], [-0.2, 1.08]];
  const from = [[-1.6, -1.4], [1.7, -1.2], [1.8, 0.3], [-1.8, 1.3], [1.2, 1.7], [-1.9, -0.4], [0.3, -1.9], [-0.3, 1.9]];
  return { els, t0: FEE_T[i], to: slots[i], from: from[i], rot: (R() - .5) * 18, z: 40 + R() * 80 };
});

// ---------- UI clips (real brightplace screen recordings, from window.UICLIPS)
const UIC = window.UICLIPS || [];
function mkPhone() { return mk(`<div class="ph" style="position:relative;border-radius:${64 * U}px;padding:${14 * U}px;background:linear-gradient(145deg,#3a3a3e,#0c0c0e 40%,#2a2a2e);box-shadow:0 ${70 * U}px ${130 * U}px rgba(0,0,0,.6),0 0 0 ${2 * U}px rgba(255,255,255,.12),inset 0 0 ${3 * U}px rgba(255,255,255,.35)">
  <div class="scr" style="position:relative;overflow:hidden;border-radius:${52 * U}px;background:#111"><img style="display:block;width:100%"><div style="position:absolute;top:${14 * U}px;left:50%;transform:translateX(-50%);width:${120 * U}px;height:${34 * U}px;border-radius:${20 * U}px;background:#000"></div>${spec}</div></div>`); }
function mkWin() { return mk(`<div style="${glass(`padding:${12 * U}px;`)}"><div style="display:flex;gap:${8 * U}px;padding:${4 * U}px ${8 * U}px ${12 * U}px"><span style="width:${12 * U}px;height:${12 * U}px;border-radius:50%;background:#ff5f57"></span><span style="width:${12 * U}px;height:${12 * U}px;border-radius:50%;background:#febc2e"></span><span style="width:${12 * U}px;height:${12 * U}px;border-radius:50%;background:#28c840"></span><span style="margin-left:${10 * U}px;font:${15 * U}px IM;color:rgba(255,255,255,.75)">brightplace.ai</span></div><div class="scr" style="position:relative;overflow:hidden;border-radius:${18 * U}px;background:#111"><img style="display:block;width:100%">${spec}</div></div>`); }
const phone = mkPhone(), win = mkWin();
const LOGO = mk(`<div style="background:rgba(255,250,242,.94);border-radius:${36 * U}px;padding:${26 * U}px ${44 * U}px;box-shadow:0 ${30 * U}px ${80 * U}px rgba(0,0,0,.5),0 0 ${60 * U}px rgba(255,190,120,.35),inset 0 1px 0 #fff"><img src="ui/logo.png" style="display:block"></div>`, cap); LOGO.style.zIndex = 3;
let logoOK = false;

// ---------- montage words
const MW = mk('', cap); css(MW, { font: `${(V ? 220 : 240) * U}px IB`, color: '#fff8ee', letterSpacing: '-0.045em', whiteSpace: 'nowrap', textShadow: `0 ${10 * U}px ${60 * U}px rgba(0,0,0,.6)` });

// ---------- light FX
const DUST = (() => { const R = rng(11); return Array.from({ length: 150 }, () => ({ x: R(), y: R(), z: R(), s: R(), p: R() * 6.28 })); })();
const GRAIN = [0, 1, 2, 3].map(i => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const id = x.createImageData(256, 256); const R = rng(50 + i);
  for (let k = 0; k < id.data.length; k += 4) { const v = R() * 255; id.data[k] = id.data[k + 1] = id.data[k + 2] = v; id.data[k + 3] = 255; } x.putImageData(id, 0, 0); return c; });
function flare(c, x, y, a, col = [255, 190, 120]) { if (a <= 0.01) return; c.save(); c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(x, y, 0, x, y, 260 * U); g.addColorStop(0, rgba([255, 250, 240], 0.9 * a)); g.addColorStop(0.15, rgba(col, 0.45 * a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - 300 * U, y - 300 * U, 600 * U, 600 * U);
  // anamorphic streak
  c.save(); c.translate(x, y); c.scale(1, 0.018); g = c.createRadialGradient(0, 0, 0, 0, 0, W * 0.9); g.addColorStop(0, rgba([200, 225, 255], 0.75 * a)); g.addColorStop(0.4, rgba([120, 170, 255], 0.22 * a)); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, W * 0.9, 0, 7); c.fill(); c.restore();
  // ghosts toward centre
  const cx = W / 2, cy = H / 2; [[0.5, 40, [255, 140, 80]], [1.3, 70, [120, 200, 255]], [1.7, 26, [255, 210, 120]], [2.2, 110, [180, 120, 255]]].forEach(([k, r, cc]) => { const gx = lerp(x, cx, k), gy = lerp(y, cy, k);
    const gg = c.createRadialGradient(gx, gy, r * U * 0.6, gx, gy, r * U); gg.addColorStop(0, rgba(cc, 0.05 * a)); gg.addColorStop(0.85, rgba(cc, 0.12 * a)); gg.addColorStop(1, rgba(cc, 0)); c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, r * U, 0, 7); c.fill(); });
  c.restore(); }
function sweep(c, p, a, col = [255, 200, 140]) { if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; const x = lerp(-W * 0.3, W * 1.3, p);
  const g = c.createLinearGradient(x - W * 0.18, 0, x + W * 0.18, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, rgba(col, 0.28 * a)); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.setTransform(1, 0, -0.35, 1, 0, 0); c.fillRect(-W, 0, W * 3, H); c.restore(); }
function paintDust(t, lc = [255, 200, 140], amt = 1) { const c = fctx; c.save(); c.globalCompositeOperation = 'lighter';
  for (const d of DUST) { const x = ((d.x + t * 0.008 * (0.5 + d.z) + Math.sin(t * 0.4 + d.p) * 0.01) % 1) * W, y = ((d.y - t * 0.012 * d.z + 1) % 1) * H; const r = (1 + d.s * 3) * U * (0.6 + d.z);
    const a = amt * (0.12 + 0.35 * d.s) * (0.6 + 0.4 * Math.sin(t * 2 + d.p)); const g = c.createRadialGradient(x, y, 0, x, y, r * 2.5); g.addColorStop(0, rgba(lc, a)); g.addColorStop(1, rgba(lc, 0)); c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); }
  c.restore(); }

function shardsRect() { const S = 1.12 * TAGSC; return { x: W / 2 - TW * S / 2, y: H * 0.53 - TH * S / 2, w: TW * S, h: TH * S }; }

// ---------- main render
window.renderFrame = async function (f) {
  const t = f / FPS;
  fctx.setTransform(1, 0, 0, 1, 0, 0); fctx.clearRect(0, 0, W, H); pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, W, H);
  hideTexts(); hideCursor(); MW.style.display = 'none'; LOGO.style.display = 'none'; phone.style.display = 'none'; win.style.display = 'none';
  let shx = 0, shy = 0; for (const ft of FEE_T) { const k = t - (ft + 0.2); if (k > 0 && k < 0.35) { const a = (1 - k / 0.35) * 10 * U; shx += Math.sin(k * 90) * a; shy += Math.cos(k * 70) * a * 0.7; } }
  if (t > 6.0 && t < 6.95) { const a = seg(t, 6.0, 6.95) * 5 * U; shx += Math.sin(t * 140) * a; shy += Math.cos(t * 120) * a; }
  { const k = t - 7.0; if (k > 0 && k < 0.5) { const a = (1 - k / 0.5) * 22 * U; shx += Math.sin(k * 80) * a; shy += Math.cos(k * 66) * a; } }

  // ===== footage
  const S = SEGS.find(s => t >= s[1] && t < s[2]) || SEGS[SEGS.length - 1];
  const [n, t0, t1, p0, p1, blur, bri, dx] = S; const lp = seg(t, t0, t1);
  let pblur = blur, pbri = bri, psc = lerp(p0, p1, n === 'd' ? eOutExpo(lp) : eInOut3(lp));
  if (n === 'k') pblur = lerp(0, 9, eInOut3(seg(t, B(39) + 0.2, B(39) + 1.2)));
  if (n === 'h') pblur = lerp(2, 6, eInOut3(seg(t, B(31.6), B(33))));
  await setPlate(plA, plateSrc(n, t - t0));
  css(plA, { transform: `translate(${dx * lp * 30 * U + shx}px,${shy}px) scale(${psc})`, filter: `blur(${pblur * U}px) brightness(${pbri}) saturate(1.1)` });
  plB.style.display = 'none';
  // heat tint in the hook
  let feesIn = 0; for (const ft of FEE_T) feesIn += clamp((t - ft - 0.2) / 0.35); const heat = t < 7 ? clamp(feesIn / FEES.length) : 0;
  const flick = t > 5.9 && t < 7 ? 0.8 + 0.2 * Math.sin(t * 60) * Math.sin(t * 23) : 1;
  tint.style.background = t < 7 ? rgba(mix([255, 226, 196], [255, 120, 100], heat), 1) : '#fff'; tint.style.opacity = t < 7 ? 0.9 * flick : 0;
  shade.style.background = `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 30%, rgba(0,0,0,${t < 7 ? 0.45 : 0.35}) 100%)`;

  // ===== HOOK tag + chips
  const hook = t < 7.0, honest = t >= B(31.6) && t < B(39);
  tag.style.display = (hook || honest) ? 'block' : 'none';
  if (hook || honest) {
    drawTag(t, hook ? 'hook' : 'honest');
    let ry, rx, rz, y0, sc, op;
    if (hook) { const push = eInOut3(seg(t, 0, 6.6)); const swing = Math.sin(t * 1.6) * 4 * (1 - seg(t, 5.6, 6.6)) + Math.exp(-t * 2) * Math.sin(t * 9) * 10; const snap = eInOutExpo(seg(t, 6.55, 6.95));
      ry = lerp(-20 + swing, 0, snap); rx = lerp(10, 0, snap); rz = lerp(-4 + swing * 0.3, 0, snap); sc = lerp(0.92, 1.12, push) * TAGSC; y0 = H * 0.53;
      const intro = eOutExpo(seg(t, 0.1, 0.9)); sc *= lerp(0.7, 1, intro); op = intro; y0 += (1 - intro) * 200 * U; }
    else { const k = eOutExpo(seg(t, B(31.6), B(32.6))); const out = eInExpo(seg(t, B(38.6), B(39))); ry = lerp(25, -6, k) + Math.sin(t) * 2; rx = lerp(-10, 4, k); rz = 0; sc = lerp(0.7, 0.9, k) * TAGSC * (1 - out * 0.2); y0 = V ? H * 0.58 : H * 0.6; op = k * (1 - out); }
    css(tag, { opacity: op, transform: `translate3d(${W / 2 - TW / 2 + shx * 0.3}px,${y0 - TH / 2 + shy * 0.3}px,0) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${sc})`,
      filter: `drop-shadow(0 ${40 * U}px ${50 * U}px rgba(0,0,0,.65)) drop-shadow(0 0 ${30 * U}px rgba(255,190,120,.25))` });
    if (hook && t > 6.98) tag.style.display = 'none';
  }
  chips.forEach(ch => { const k = t - ch.t0; const show = hook && k > -0.05 && t < 6.98; ch.els.forEach(e => e.style.display = show ? 'block' : 'none'); if (!show) return;
    const scl = TAGSC * lerp(0.92, 1.12, eInOut3(seg(t, 0, 6.6))); const cx = W / 2 + shx * 0.4, cy = H * 0.53 + shy * 0.4; const out = eInExpo(seg(t, 6.6, 6.98));
    ch.els.forEach((e, g) => { const kk = k - g * 0.009; const fl = clamp(kk / 0.24); const e1 = eOut4(fl); const settle = kk > 0.24 ? eBack(clamp((kk - 0.24) / 0.25), 2.2) : 0;
      let x = lerp(ch.from[0] * W * 0.5, ch.to[0] * TW * 0.5 * scl, e1), y = lerp(ch.from[1] * H * 0.5, ch.to[1] * TH * 0.5 * scl, e1); const sq = kk > 0.24 && kk < 0.49 ? 1 + (1 - settle) * 0.12 : 1;
      x *= 1 + out * 1.8; y *= 1 + out * 1.8; const w = e.offsetWidth, h = e.offsetHeight;
      e.style.transform = `translate3d(${cx + x - w / 2}px,${cy + y - h / 2}px,${ch.z * U * (1 - e1) * 4 + ch.z * U}px) rotate(${ch.rot * (1 - e1 * 0.6)}deg) scale(${sq * lerp(1.4, 1, e1)},${(2 - sq) * lerp(1.4, 1, e1)})`;
      e.style.opacity = (g ? (fl < 1 ? 0.12 : 0) : clamp(kk / 0.06)) * (1 - out); }); });
  if (t >= 7.0 && t < 8.7) { drawTag(6.97, 'hook'); paintShards(t, shardsRect()); }

  // ===== text
  const CS = V ? 86 * U : 84 * U, TOP = V ? H * 0.12 : H * 0.07;
  kText('h0', [['The listing said '], ['$2,400.', 'acc']], TOP, CS, t, 0.3, 2.15);
  kText('h1', [['Then came the '], ['fees.', 'red']], TOP, CS, t, 2.45, 4.75);
  kText('h2', [['Real rent: '], ['$3,028.', 'red']], V ? H * 0.8 : H * 0.83, CS, t, 4.95, 6.55);
  // reveal
  if (t >= 7.0 && t < B(4.2)) {
    if (logoOK) { LOGO.style.display = 'block'; const k = eOutExpo(seg(t, 7.1, 8.0)), o = eInExpo(seg(t, B(3.6), B(4))); const lw = (V ? 760 : 760) * U; LOGO.querySelector('img').style.width = lw + 'px';
      css(LOGO, { display: 'block', opacity: k * (1 - o), filter: `blur(${(1 - k) * 24 * U}px) drop-shadow(0 0 ${40 * U}px rgba(255,190,120,.45)) brightness(${lerp(2, 1, k)})`, transform: `translate(${W / 2 - LOGO.offsetWidth / 2}px,${H * (V ? 0.38 : 0.36) - LOGO.offsetHeight / 2}px) scale(${lerp(1.25, 1, k)})` }); }
    else kText('r0', [['brightplace']], H * (V ? 0.36 : 0.32), (V ? 190 : 210) * U, t, 7.05, B(3.6), { ls: '-0.05em', stagger: 0.03 });
    kText('r1', [['See the '], ['real', 'acc'], [' monthly cost.']], H * (V ? 0.52 : 0.58), (V ? 72 : 70) * U, t, B(1.6), B(3.6));
  }
  // ===== UI beats
  const beats = [[B(4), B(10)], [B(10), B(16)], [B(16), B(22)], [B(22), B(28)]];
  for (let i = 0; i < 4; i++) { const [s0, s1] = beats[i]; if (t < s0 || t >= s1) continue; const C = UIC[i]; const lp2 = seg(t, s0, s1);
    const [ki, ko] = [eOutExpo(seg(t, s0, s0 + 0.8)), eInExpo(seg(t, s1 - 0.35, s1))]; const side = i % 2 ? -1 : 1;
    const el = C && C.kind === 'window' ? win : phone; const img = el.querySelector('img');
    if (C) await setPlate(img, `ui/${C.n}/${String(clamp(Math.floor((t - s0) * FPS * (C.speed || 1)) + 1, 1, C.frames)).padStart(4, '0')}.jpg`);
    let w; if (el === phone) { w = (V ? 600 : 520) * U; img.style.width = w + 'px'; img.style.height = (w * (C ? C.h / C.w : 16 / 9)) + 'px'; img.style.objectFit = 'cover'; }
    else { const ar = C ? C.h / C.w : 1.15; w = Math.min((V ? 940 : 900) * U, (V ? 0.62 : 0.66) * H / ar / (V ? 0.9 : 0.82)); img.style.width = w + 'px'; img.style.height = (w * (C ? C.h / C.w : 1.15)) + 'px'; img.style.objectFit = 'cover'; img.style.objectPosition = '50% 0%'; }
    if (!C) img.style.background = '#333';
    const cx = W / 2 + (V ? 0 : side * 120 * U) + (1 - ki) * side * W * 0.7 - ko * side * W * 0.7, cy = H * (V ? 0.58 : 0.55);
    const r = place(el, cx, cy, lerp(-600, 0, ki) * U + lp2 * 120 * U, side * lerp(-28, -10, eOut4(lp2)) + Math.sin(t * 0.9) * 1.5, lerp(10, 4, eOut4(lp2)), V ? 0.9 : (el === phone ? 0.95 : 0.82), 1, side * lerp(-3, 0, ki));
    setSpec(el, lerp(-0.2, 1.2, (lp2 * 1.3) % 1));
    const bx = ((1 - ki) + ko) * 120 * U; el.style.filter = bx > 2 ? 'url(#mbx)' : 'none'; if (bx > 2) mbxv.setAttribute('stdDeviation', `${bx} 0`);
    const capY = TOP, capS = (V ? 80 : 78) * U; const capX = 0;
    if (C) kText('u' + i, C.cap, capY, capS, t, s0 + 0.15, s1 - 0.4);
    // caption side panel (16:9): big feature word beside the device
    // cursor: taps in screen-relative coords (0..1) of the device screen
    if (C && C.taps) { const scr = el.querySelector('.scr').getBoundingClientRect();
      const path = [[s0 + 0.5, W * (side > 0 ? 0.08 : 0.92), H * 0.95]]; C.taps.forEach(([tt, u, v]) => { path.push([s0 + tt, scr.left + u * scr.width, scr.top + v * scr.height, 1]); path.push([s0 + tt + 0.25, scr.left + u * scr.width, scr.top + v * scr.height]); });
      path.push([s1, W * (side > 0 ? 0.95 : 0.05), H * 1.05]); drawCursor(t, path, ki * (1 - ko)); }
  }
  // ===== montage words over footage
  if (t >= B(28) && t < B(31.6)) { const words = [['Fees.', '#fff8ee'], ['Budget.', '#fff8ee'], ['Maps.', '#fff8ee'], ['Tours.', '#ffb547']]; const kb = Math.min(3, Math.floor((t - B(28)) / (BEAT * 0.9))); const s0 = B(28) + kb * BEAT * 0.9, s1 = kb === 3 ? B(31.6) : s0 + BEAT * 0.9;
    MW.textContent = words[kb][0]; MW.style.color = words[kb][1]; MW.style.display = 'block'; const ki = eOutExpo(seg(t, s0, s0 + 0.28)), ko = eInExpo(seg(t, s1 - 0.12, s1)); const sd = kb % 2 ? -1 : 1;
    const w = MW.offsetWidth, h = MW.offsetHeight; MW.style.transform = `translate(${W / 2 - w / 2 + (1 - ki) * sd * W * 0.6 - ko * sd * W * 0.6}px,${H / 2 - h / 2}px) scale(${lerp(1.18, 1, eOut4(seg(t, s0, s1)))})`;
    const bx = (1 - ki + ko) * 150 * U; MW.style.filter = bx > 1 ? 'url(#mbx)' : 'none'; if (bx > 1) mbxv.setAttribute('stdDeviation', `${bx} 0`); }
  // ===== honest + end
  if (honest) kText('o0', [['No surprises on '], ['move-in', 'acc'], [' day.']], TOP, CS * 0.95, t, B(32.2), B(38.6));
  if (t >= B(39)) {
    if (logoOK) { LOGO.style.display = 'block'; const k = eOutExpo(seg(t, B(39), B(39) + 0.9)); const lw = (V ? 680 : 680) * U; LOGO.querySelector('img').style.width = lw + 'px';
      css(LOGO, { display: 'block', opacity: k, filter: `blur(${(1 - k) * 20 * U}px) drop-shadow(0 0 ${30 * U}px rgba(255,190,120,.35))`, transform: `translate(${W / 2 - LOGO.offsetWidth / 2}px,${H * (V ? 0.38 : 0.33) - LOGO.offsetHeight / 2}px) scale(${lerp(1.15, 1, k)})` }); }
    else kText('e0', [['brightplace']], H * (V ? 0.35 : 0.27), (V ? 170 : 190) * U, t, B(39), 99, { ls: '-0.05em', stagger: 0.03 });
    kText('e1', [['Know the '], ['real', 'acc'], [' rent.']], H * (V ? 0.47 : 0.52), (V ? 84 : 80) * U, t, B(39) + 0.3, 99);
    kText('e2', [['brightplace.ai']], H * (V ? 0.56 : 0.64), (V ? 40 : 36) * U, t, B(39) + 0.6, 99, { font: 'IM', ls: '0.12em', color: '#f0d2ae' });
  }
  // ===== light
  const c = fctx;
  if (hook) { flare(c, W * 0.14 + shx, H * 0.1, 0.55 * eOutExpo(seg(t, 0, 0.8)) * flick, mix([255, 190, 120], [255, 90, 60], heat)); paintDust(t, mix([255, 200, 140], [255, 110, 80], heat), 1); }
  { const k = t - 7.0; if (k >= 0 && k < 1.4) flare(c, W * 0.5, H * 0.5, Math.exp(-k * 3) * 1.4, [255, 200, 150]); }
  if (t >= 7.0 && t < B(4)) { sweep(c, seg(t, 7.6, 8.8), 1); flare(c, W * lerp(0.75, 0.62, seg(t, 7, B(4))), H * 0.32, 0.45); }
  if (t >= B(4) && t < B(28)) paintDust(t, [255, 210, 160], 0.6);
  if (honest) { flare(c, W * 0.52, H * 0.34, 0.5 + 0.1 * Math.sin(t * 2)); paintDust(t, [255, 210, 160], 0.8); }
  if (t >= B(39)) { sweep(c, seg(t, B(39) + 0.3, B(39) + 1.6), 0.9); flare(c, W * lerp(0.3, 0.7, seg(t, B(39), T_END)), H * (V ? 0.38 : 0.33), 0.35); }
  // ===== post
  const pc = pctx;
  const fl = t >= 6.98 ? Math.exp(-(t - 6.98) * 7) : 0; if (fl > 0.01) { pc.fillStyle = `rgba(255,238,214,${fl * 0.9})`; pc.fillRect(0, 0, W, H); }
  const cuts = [2.4, 4.8, B(4), B(10), B(16), B(22), B(28), B(28.9), B(29.8), B(30.7), B(31.6), B(39)];
  for (const lt of cuts) { const k = t - lt; if (k > -0.05 && k < 0.5) { const a = Math.exp(-Math.abs(k) * 7) * 0.5; const x = W * (0.15 + 0.7 * clamp((k + 0.05) / 0.55));
      const g = pc.createRadialGradient(x, H * 0.4, 0, x, H * 0.4, W * 0.6); g.addColorStop(0, `rgba(255,170,90,${a})`); g.addColorStop(1, 'rgba(255,120,60,0)'); pc.globalCompositeOperation = 'lighter'; pc.fillStyle = g; pc.fillRect(0, 0, W, H); pc.globalCompositeOperation = 'source-over'; } }
  const dip = t > 6.8 && t < 7.0 ? seg(t, 6.8, 6.95) * 0.75 : 0; if (dip) { pc.fillStyle = `rgba(0,0,0,${dip})`; pc.fillRect(0, 0, W, H); }
  const vg = pc.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); pc.fillStyle = vg; pc.fillRect(0, 0, W, H);
  pc.save(); pc.globalAlpha = 0.06; pc.globalCompositeOperation = 'overlay'; const pat = pc.createPattern(GRAIN[f % 4], 'repeat'); pc.translate((f * 37) % 256, (f * 91) % 256); pc.fillStyle = pat; pc.fillRect(-256, -256, W + 512, H + 512); pc.restore();
  const fin = 1 - eOutExpo(seg(t, 0, 0.3)), fout = seg(t, T_END - 0.35, T_END); const blk = Math.max(fin, fout); if (blk > 0) { pc.fillStyle = `rgba(0,0,0,${blk})`; pc.fillRect(0, 0, W, H); }
};

(async () => {
  for (const fnt of ['IB', 'IBo', 'IM', 'SER', 'MONO']) await document.fonts.load(`100px ${fnt}`);
  await document.fonts.ready;
  const li = LOGO.querySelector('img'); logoOK = await li.decode().then(() => li.naturalWidth > 0).catch(() => false);
  window.__ready = true;
})();

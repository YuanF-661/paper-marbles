// 剪纸画法：平涂色块 + 一层错开的影子 + 蜡笔线
import { BAND, FLOOR, rng } from './engine.js';

export const MOODS = {
  sunny: { name: '晴天', sky: '#ffce3d', sun: '#ff7a52', far: '#ff9fb0', mid: '#1f9e93', near: '#146b6b', ink: '#33203a', c: ['#e23d28', '#2553c4', '#fff6e3', '#ff86a6', '#16847b'] },
  dusk: { name: '黄昏', sky: '#ff8a66', sun: '#ffd95e', far: '#d8486c', mid: '#8d2d6b', near: '#521c52', ink: '#3b1238', c: ['#a3154b', '#ffe07a', '#fff1e2', '#4a2a8c', '#137f86'] },
  night: { name: '夜晚', sky: '#2746a8', sun: '#fff0b8', far: '#1f3587', mid: '#182766', near: '#101a48', ink: '#141a45', c: ['#ff6a55', '#ffcf4a', '#f4f0ff', '#ff9cc4', '#3fd0bd'] },
};
const SHADE = 'rgba(38,10,34,.26)';

// 手剪的边：多边形顶点带一点固定的抖动
const cuts = new Map();
function cut(seed, n, amp) {
  const key = seed + '/' + n;
  if (!cuts.has(key)) { const r = rng(seed * 7919 + n); cuts.set(key, Array.from({ length: n }, () => (r() - .5) * 2)); }
  return cuts.get(key).map(v => v * amp);
}
function poly(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; }
const disc = (seed, r, x = 0, y = 0, n = 15, from = 0, to = Math.PI * 2) => {
  const j = cut(seed, n, r * .045), full = to - from > 6.2;
  return poly(j.map((v, i) => { const a = from + (to - from) * i / (full ? n : n - 1); return [x + Math.cos(a) * (r + v), y + Math.sin(a) * (r + v)]; }));
};
function paper(g, path, color, lift = 1, rot = 0) {
  // 影子永远落在右下方，所以要抵消物体自己的旋转
  const dx = 2.5 * lift, dy = 4 * lift, c = Math.cos(-rot), s = Math.sin(-rot);
  g.save(); g.translate(dx * c - dy * s, dx * s + dy * c); g.fillStyle = SHADE; g.fill(path); g.restore();
  g.fillStyle = color; g.fill(path);
  g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 1; g.stroke(path);
}
function crayon(g, color, w, pts, seed = 1) {
  const j = cut(seed, pts.length * 4, w * .5);
  g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    g.globalAlpha = k ? .55 : .8; g.lineWidth = w * (k ? .55 : .8); g.beginPath();
    pts.forEach(([x, y], i) => { const q = [x + j[i * 4 + k * 2], y + j[i * 4 + k * 2 + 1]]; i ? g.lineTo(...q) : g.moveTo(...q); });
    g.stroke();
  }
  g.globalAlpha = 1;
}
function face(g, ink, x, y, gap, blink) {
  g.fillStyle = ink;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * gap, y, 2.1, blink ? .6 : 2.8, 0, 0, 7); g.fill(); }
  g.strokeStyle = ink; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath();
  blink ? g.ellipse(x, y + 5, 2, 2.6, 0, 0, 7) : g.arc(x, y + 2.5, 3.4, .35, Math.PI - .35); g.stroke();
}

const drip = new Path2D('M0-7C2-3 4.2-1 4.2 2A4.2 4.2 0 1 1-4.2 2C-4.2-1-2-3 0-7Z');
export function drawRain(g, x, y, c, mood) { g.save(); g.translate(x, y); g.fillStyle = SHADE; g.save(); g.translate(1.5, 2.5); g.fill(drip); g.restore(); g.fillStyle = MOODS[mood].c[c]; g.fill(drip); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .9; g.stroke(drip); g.restore(); }
function drawBee(g, dir, since, flap) {
  g.rotate(dir); if (Math.cos(dir) < 0) g.scale(1, -1);
  for (const s of [-1, 1]) { g.save(); g.translate(-1 + s * 2, -8); g.rotate(s * .35 + flap * .35); paper(g, disc(6 + s, 6.5, 0, -4, 9), '#eefcff', .5); g.restore(); }
  paper(g, disc(5, 9.5, 0, 0, 12), '#ffc928', .7);
  g.strokeStyle = '#33203a'; g.lineWidth = 3; g.lineCap = 'butt'; for (const x of [-4.5, 1]) { g.beginPath(); g.moveTo(x, -7.5); g.lineTo(x, 7.5); g.stroke(); }
  g.fillStyle = '#33203a'; g.beginPath(); g.arc(6, -1.5, 1.5, 0, 7); g.fill();
}
// 正在扩散的风和水波，age 是放出后过了几秒
export function drawWave(g, w, age, mood) {
  const front = age * w.v, fade = Math.max(0, 1 - Math.max(0, front / w.s - .55) / .75); if (age < 0 || !fade) return;
  g.save(); g.translate(w.x, w.y); g.lineCap = 'round';
  if (w.k === 'ripple') for (let i = 0; i < 3; i++) {
    const r = Math.min(front, w.s) - i * 15; if (r < 20) continue;
    g.globalAlpha = fade * [.95, .5, .25][i]; g.strokeStyle = i % 2 ? '#fffaf0' : MOODS[mood].c[w.c]; g.lineWidth = 5 - i; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  } else {
    g.rotate(w.a); g.strokeStyle = '#fffaf0'; g.lineWidth = 3.4;
    for (let i = 0; i < 5; i++) {
      const y = (i - 2) * BAND * .42, tip = Math.min(front, w.s) - Math.abs(i - 2) * 9, tail = Math.max(30, tip - 70 - i % 2 * 24); if (tip < tail) continue;
      g.globalAlpha = fade * (i % 2 ? .65 : .95); g.beginPath();
      for (let x = tail; x <= tip; x += 7) { const q = y + Math.sin(x / 17 + i) * 4; x === tail ? g.moveTo(x, q) : g.lineTo(x, q); }
      if (i % 2 === 0) g.arc(tip, y - 7 + Math.sin(tip / 17 + i) * 4, 7, Math.PI / 2, -Math.PI * .9, true);
      g.stroke();
    }
  }
  g.restore();
}
// 被不同的东西碰到，动作也不同。since 是过了几秒，hit 是那一下的来源、力度和方向
function react(g, since, { by, v = .6, nx = 0, ny = -1 } = {}) {
  if (since > 3) return;
  const go = (rate, freq) => Math.exp(-since * rate) * Math.sin(since * freq);
  if (by === 'ball') { const q = go(9, 34) * v * 15; g.translate(-nx * q, -ny * q); } // 顺着撞击方向弹开
  else if (by === 'rain') g.translate(0, go(16, 48) * 4);
  else if (by === 'wind') { g.translate(go(1.7, 8) * v * nx * 13, 0); g.rotate(go(1.5, 8) * v * (nx < 0 ? -1 : 1) * .42); } // 晃很久才停
  else if (by === 'ripple') { const q = Math.exp(-since * 2.6) * Math.sin(since * 11) * v; g.translate(nx * q * 5, -Math.abs(q) * 13); g.scale(1 + q * .1, 1 + q * .1); } // 像浮在水上
  else if (by === 'bee') g.translate(go(6, 88) * 4.5, go(6, 71) * 2);
}
// 碎纸屑：数量和飞的方向跟着力度走。rand 传 Math.random 或固定的随机数
export function sparks(h, rand = Math.random) {
  const n = { ball: Math.round(2 + 9 * h.v ** 1.4), rain: 3, wind: 3, ripple: 0, bee: 4 }[h.by] ?? 4;
  return Array.from({ length: n }, (_, i) => {
    const b = { x: h.x, y: h.y, c: (h.c + i % 2 * 2) % 5, r: rand() * 6, t: 0, z: 1, pull: 300, life: .8, vx: (rand() - .5) * 170, vy: -40 - rand() * 130 };
    if (h.by === 'ball') { const f = 90 + 210 * h.v; b.vx = h.nx * f + (rand() - .5) * f * 1.3; b.vy = h.ny * f + (rand() - .5) * f - 40; b.z = .7 + h.v * .7; }
    if (h.by === 'rain') Object.assign(b, { vx: (rand() - .5) * 120, vy: -50 - rand() * 50, z: .55, life: .4 });
    if (h.by === 'wind') Object.assign(b, { vx: h.nx * (110 + rand() * 130), vy: h.ny * 90 - rand() * 50, pull: 25, life: 1.3 });
    if (h.by === 'bee') Object.assign(b, { vx: (rand() - .5) * 60, vy: -rand() * 40, pull: 90, z: .6 });
    return b;
  });
}
export function drawSpark(g, b, dt, mood) {
  b.t += dt; b.vy += b.pull * dt; b.x += b.vx * dt; b.y += b.vy * dt;
  g.save(); g.translate(b.x, b.y); g.rotate(b.r + b.t * 7); g.scale(b.z, b.z); g.globalAlpha = Math.max(0, Math.min(1, (1 - b.t / b.life) * 2)); g.fillStyle = MOODS[mood].c[b.c]; g.fillRect(-3.5, -2.2, 7, 4.4); g.restore();
  return b.t < b.life;
}

export function drawPiece(g, p, mood, { angle = 0, since = 9, flap = 0, hit } = {}) {
  const M = MOODS[mood], col = M.c[p.c], alt = M.c[(p.c + 2) % 5], hot = Math.exp(-since * 7) * (hit?.by ? { ball: .35 + .9 * hit.v, rain: .25, wind: .3, ripple: .5, bee: .4 }[hit.by] : 1), wob = hot * Math.cos(since * 38), s = p.s, id = p.id || 1, blink = since < .22;
  g.save(); g.translate(p.x, p.y);
  if (hit?.by === 'ripple' && since < .7) { g.save(); g.globalAlpha = (1 - since / .7) * .7 * hit.v; g.strokeStyle = '#fffaf0'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, Math.min(s, 40) + 8 + since * 42, 0, 7); g.stroke(); g.restore(); }
  react(g, since, hit);
  if (p.k === 'bar') {
    g.rotate(p.a + wob * .05); g.translate(0, wob * 3);
    const j = cut(id, 8, 1.6);
    paper(g, poly([[-s - 6 + j[0], -7 + j[1]], [s + 6 + j[2], -7 + j[3]], [s + 6 + j[4], 7 + j[5]], [-s - 6 + j[6], 7 + j[7]]]), col, 1, p.a);
    const n = Math.max(3, Math.round(s / 9));
    for (let i = 0; i < n; i++) { const x = -s + 9 + (2 * s - 18) * i / (n - 1); crayon(g, alt, 2.4, [[x - 2, -4], [x + 2, 4]], id + i); }
  } else if (p.k === 'bell') {
    g.rotate(wob * .22); g.scale(1 + hot * .08, 1 + hot * .08);
    paper(g, disc(id, s), col);
    crayon(g, alt, 3, [[-s * .82, -1], [0, 1], [s * .82, -1]], id);
    g.fillStyle = M.ink; g.beginPath(); g.arc(0, s * .42, s * .15, 0, 7); g.fill();
    crayon(g, M.ink, 2.4, [[0, s * .45], [0, s * .85]], id + 1);
    crayon(g, '#ffffff', 2, [[-s * .5, -s * .5], [-s * .2, -s * .68]], id + 2);
  } else if (p.k === 'shroom') {
    g.translate(0, s); g.scale(1 + wob * .12, 1 - wob * .16); g.translate(0, -s);
    paper(g, poly([[-s * .3, -2], [s * .3, 0], [s * .38, s], [-s * .4, s]]), '#fff6e3');
    paper(g, disc(id, s, 0, s * .1, 13, Math.PI * .97, Math.PI * 2.03), col, .7);
    g.fillStyle = alt; [[-.5, -.32, .15], [.05, -.62, .18], [.55, -.28, .13]].forEach(([x, y, r]) => g.fill(disc(id + 3, s * r, x * s, y * s, 8)));
    face(g, M.ink, 0, s * .42, s * .15, blink);
  } else if (p.k === 'drum') {
    g.scale(1 + wob * .1, 1 + wob * .1);
    paper(g, disc(id, s), col);
    for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; crayon(g, alt, 2.6, [[Math.cos(a) * s * .78, Math.sin(a) * s * .78], [Math.cos(a + .2) * s * .93, Math.sin(a + .2) * s * .93]], id + i); }
    paper(g, disc(id + 5, s * .68), '#fff6e3', .4);
    face(g, M.ink, 0, -1, s * .22, blink);
  } else if (p.k === 'wheel') {
    crayon(g, M.ink, 3, [[0, 0], [1, s + 16]], id);
    g.rotate(angle);
    for (let i = 0; i < 4; i++) {
      const rot = angle + i * Math.PI / 2;
      paper(g, poly([[0, -3], [s + 3, -3], [s * .72, s * .4], [s * .1, 5]]), i % 2 ? alt : col, .8, rot);
      g.fillStyle = 'rgba(38,10,34,.14)'; g.fill(poly([[0, 0], [s * .72, s * .4], [s * .1, 5]]));
      g.rotate(Math.PI / 2);
    }
    g.fillStyle = M.ink; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill();
  } else if (p.k === 'star') {
    g.rotate(-.12 + hot * 1.2); g.scale(1 + hot * .3, 1 + hot * .3);
    const j = cut(id, 10, .06);
    paper(g, poly(j.map((v, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = (s + 5) * ((i % 2 ? .5 : 1.12) + v); return [Math.cos(a) * r, Math.sin(a) * r]; })), col);
    crayon(g, alt, 2, [[-s * .25, -s * .1], [0, s * .2], [s * .3, -s * .25]], id);
  } else if (p.k === 'shower') {
    // 雨云：困困的，宽度跟着下雨的范围
    const z = .8 + p.s / 190;
    g.scale(z * (1 + hot * .05), 1 - hot * .07);
    const p2 = new Path2D();
    [[-24, 4, 12], [-11, -5, 16], [8, -6, 17], [24, 3, 13], [0, 5, 14]].forEach(([x, y, r], i) => p2.addPath(disc(id + i, r, x, y, 13)));
    paper(g, p2, '#b7c6f2', 1); g.fillStyle = '#b7c6f2'; g.fill(p2); // 再填一层，盖住几个圆相交处的剪边
    g.scale(1 / z, 1);
    g.fillStyle = col; for (const x of [-14, 0, 14]) { g.save(); g.translate(x, 23 + (x ? 0 : 5)); g.fill(drip); g.restore(); }
    g.strokeStyle = M.ink; g.lineWidth = 1.8; g.lineCap = 'round';
    for (const x of [-8, 8]) { g.beginPath(); g.arc(x, 0, 3, .3, Math.PI - .3); g.stroke(); }
    g.beginPath(); g.arc(0, 8, 2.2, 0, 7); g.stroke();
  } else if (p.k === 'wind') {
    // 鼓着腮帮子吹气的风
    const left = Math.cos(p.a) < 0;
    g.save(); g.rotate(p.a);
    for (const [y, l] of [[-9, 13], [0, 20], [9, 13]]) crayon(g, col, 3, [[27, y], [27 + l * .6 + hot * 8, y - 2], [27 + l + hot * 14, y + 1]], id + y + 20);
    g.restore();
    g.rotate(left ? p.a - Math.PI : p.a); if (left) g.scale(-1, 1);
    g.scale(1 + hot * .1, 1 - hot * .08);
    paper(g, disc(id + 2, 12, -18, -13, 11), '#bfeae6', .8); paper(g, disc(id + 1, 13, -17, 9, 11), '#bfeae6', .8);
    paper(g, disc(id, 21, 0, 0, 15), '#e4fbf6', .8);
    g.fillStyle = col; g.beginPath(); g.ellipse(8, 7, 5, 4, 0, 0, 7); g.fill();
    g.strokeStyle = M.ink; g.lineWidth = 1.9; g.lineCap = 'round';
    for (const x of [-3, 9]) { g.beginPath(); g.arc(x, -4, 3, Math.PI + .3, -.3); g.stroke(); }
    g.fillStyle = M.ink; g.beginPath(); g.ellipse(18.5, 3, 2.4, 3.2 + hot * 1.5, 0, 0, 7); g.fill();
  } else if (p.k === 'ripple') {
    g.scale(1 + hot * .16, 1 + hot * .16);
    paper(g, disc(id, 22), col); paper(g, disc(id + 1, 16), '#fffaf0', .4); paper(g, disc(id + 2, 11.5), alt, .4);
    g.fillStyle = '#fffaf0'; g.fill(disc(id + 3, 9, 0, 0, 10)); face(g, M.ink, 0, -2, 3.4, blink);
  } else if (p.k === 'bee') {
    // 中间一朵小花，蜜蜂绕着它飞
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; paper(g, disc(id + i, 6.5, Math.cos(a) * 9, Math.sin(a) * 9, 9), col, .5); }
    g.fillStyle = alt; g.fill(disc(id + 8, 6, 0, 0, 9));
    g.save(); g.setLineDash([2, 8]); g.lineCap = 'round'; g.lineWidth = 2.4; g.globalAlpha = .45; g.strokeStyle = mood === 'night' ? '#fff8ea' : M.ink; g.beginPath(); g.arc(0, 0, s, 0, 7); g.stroke(); g.restore();
    const a = angle || p.a; g.translate(Math.cos(a) * s, Math.sin(a) * s); drawBee(g, a + Math.PI / 2, since, flap);
  } else {
    g.translate(0, wob * 3); g.scale(1 + hot * .06, 1 - hot * .08);
    const p2 = new Path2D();
    [[-20, 3, 13], [-7, -6, 17], [11, -4, 15], [22, 5, 11], [0, 6, 14]].forEach(([x, y, r], i) => p2.addPath(disc(id + i, r, x, y, 13)));
    g.save(); g.translate(2.5, 4); g.fillStyle = SHADE; g.fill(p2); g.restore();
    g.fillStyle = '#fffaf0'; g.fill(p2);
    g.fillStyle = col; for (const x of [-11, 15]) { g.beginPath(); g.ellipse(x, 6, 3.6, 2.4, 0, 0, 7); g.fill(); }
    face(g, M.ink, 2, 1, 7, blink);
  }
  g.restore();
}

export function drawBall(g, x, y, c, mood, size = 1) {
  g.save(); g.translate(x, y); g.scale(size, size);
  paper(g, disc(3, 7.4, 0, 0, 10), MOODS[mood].c[c], .7);
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-2.4, -2.6, 1.7, 0, 7); g.fill();
  g.restore();
}

// 花随落下的球越长越高
export function drawFlower(g, x, grow, c, mood, sway) {
  const M = MOODS[mood], h = 12 + grow * 74, r = 4 + grow * 13, id = Math.round(Math.abs(x)) + 1, tip = sway * h * .06, top = FLOOR + 8 - h;
  crayon(g, '#2f9e62', 2 + grow * 2, [[x, FLOOR + 14], [x + tip * .3, FLOOR + 8 - h * .5], [x + tip, top]], id);
  if (grow > .25) { g.save(); g.translate(x + tip * .3, FLOOR + 8 - h * .45); paper(g, poly([[0, 0], [9 + grow * 8, -9], [14 + grow * 10, -2], [7, 4]]), '#2f9e62', .5); g.restore(); }
  g.save(); g.translate(x + tip, top);
  const n = 5 + id % 3;
  for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + sway * .1; paper(g, disc(id + i, r * .56, Math.cos(a) * r * .72, Math.sin(a) * r * .72, 9), M.c[c], .4); }
  g.fillStyle = M.c[(c + 2) % 5]; g.fill(disc(id + 9, r * .45, 0, 0, 9));
  g.restore();
}

export function drawScene(g, w, h, view, mood) {
  const M = MOODS[mood], floor = view.oy + FLOOR * view.k, u = view.k, r = rng(11);
  g.fillStyle = M.sky; g.fillRect(0, 0, w, h);
  const cx = view.cx + Math.min(w * .27, 230 * u), cy = Math.max(floor - 400 * u, 120 * u), sr = 74 * u;
  // 太阳和蜡笔光芒；夜晚是月亮和星点
  if (mood === 'night') for (let i = 0; i < 46; i++) { g.fillStyle = i % 4 ? '#8fa6f2' : '#fff0b8'; g.fill(disc(i + 1, (1.2 + r() * 2) * u, r() * w, r() * floor * .8, 5)); }
  else for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; crayon(g, M.sun, 5 * u, [[cx + Math.cos(a) * sr * 1.22, cy + Math.sin(a) * sr * 1.22], [cx + Math.cos(a) * sr * (i % 2 ? 1.45 : 1.65), cy + Math.sin(a) * sr * (i % 2 ? 1.45 : 1.65)]], i + 1); }
  paper(g, disc(4, sr, cx, cy, 24), M.sun, 1.4 * u);
  if (mood === 'night') { g.fillStyle = 'rgba(38,10,34,.1)'; [[-.3, -.2, .2], [.25, .3, .14], [.3, -.35, .1]].forEach(([x, y, q], i) => g.fill(disc(i + 5, sr * q, cx + x * sr, cy + y * sr, 11))); }
  const hill = (base, amp, len, ph, color) => {
    const pts = [[-20, h + 20]];
    for (let x = -20; x <= w + 40; x += 22 * u) pts.push([x, base - amp * (Math.sin(x / (len * u) + ph) + .45 * Math.sin(x / (len * u * .43) + ph * 2)) + (r() - .5) * 3 * u]);
    pts.push([w + 40, h + 20]);
    g.save(); g.translate(0, -5 * u); g.fillStyle = SHADE; g.fill(poly(pts)); g.restore();
    g.fillStyle = color; g.fill(poly(pts));
  };
  hill(floor - 118 * u, 34 * u, 88, 1.2, M.far);
  hill(floor - 52 * u, 22 * u, 64, 3.9, M.mid);
  hill(floor + 2 * u, 5 * u, 46, .4, M.near);
  // 纸的颗粒
  const t = document.createElement('canvas'); t.width = t.height = 160;
  const q = t.getContext('2d'), im = q.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) { const v = r() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 20; }
  q.putImageData(im, 0, 0); g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, w, h);
}

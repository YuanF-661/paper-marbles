// 小球机关的物理和乐理。纯计算、完全确定：同样的摆法永远得到同样的音乐。
// 坐标：x 以画面正中为 0，y 向下；长度单位约等于手机上的 1 像素。
export const H = 640, FLOOR = 606, RATE = 240, BALL = 7, MAX_BALLS = 40;

export const KINDS = {
  bar: { min: 26, max: 84, s: 46, snd: 'marimba' },
  bell: { min: 13, max: 34, s: 20, snd: 'musicbox' },
  shroom: { min: 20, max: 42, s: 28, snd: 'boing' },
  drum: { min: 18, max: 40, s: 27, snd: 'tom' },
  wheel: { min: 30, max: 62, s: 44, snd: 'kalimba' },
  star: { min: 14, max: 28, s: 19, snd: 'glass', how: 'arp' },
  // 下面是触发物：自己不响，让别的纸片响。body 是可以拿住的部分，s 是影响范围
  cloud: { min: 30, max: 30, s: 30, body: 30, mover: true },
  shower: { min: 40, max: 120, s: 70, body: 30, mover: true },
  wind: { min: 100, max: 260, s: 170, body: 25, mover: true },
  ripple: { min: 80, max: 240, s: 150, body: 20, mover: true },
  bee: { min: 36, max: 120, s: 64, body: 16, mover: true },
};
export const isMover = p => !!KINDS[p.k].mover;
export const body = p => KINDS[p.k].body ?? p.s;
export const GUST = 280, RING = 210, BAND = 44; // 风和水波前进的速度，风的半宽
// 点到纸片表面的距离
export function gap(p, x, y) {
  if (p.k === 'bar') { const c = Math.cos(p.a), s = Math.sin(p.a), u = Math.max(-p.s, Math.min(p.s, (x - p.x) * c + (y - p.y) * s)); return Math.hypot(x - p.x - c * u, y - p.y - s * u) - 7; }
  return Math.hypot(x - p.x, y - p.y) - (p.k === 'wheel' ? p.s * .7 : body(p));
}
export const beeAt = (p, n, bpm) => { const a = p.a + n / (beatSteps(bpm) * p.every) * Math.PI * 2; return [p.x + Math.cos(a) * p.s, p.y + Math.sin(a) * p.s, a]; };
const SPOTS = [.1, .72, .38, .94, .22, .6, .84, .48]; // 一轮八滴雨各落在哪里
// 旧存档里音色由颜色决定，打开时补上明确的音色
const OLD = ['marimba', 'kalimba', 'musicbox', 'handpan', 'harp'];
export function upgrade(p) {
  if (isMover(p) || p.snd) return p;
  const shift = { bar: 0, bell: 2, wheel: 4 }[p.k];
  p.snd = shift === undefined ? KINDS[p.k].snd : OLD[(p.c + shift) % 5];
  p.how = KINDS[p.k].how ?? 'note';
  return p;
}
// 搭配好的音色组：[主旋律, 点缀, 打击]
const BANDS = [['marimba', 'musicbox', 'tom'], ['kalimba', 'glass', 'wood'], ['handpan', 'flute', 'shaker'], ['harp', 'bubble', 'tom'],
  ['guzheng', 'handpan', 'wood'], ['musicbox', 'choir', 'shaker'], ['chip', 'bubble', 'clap'], ['marimba', 'cat', 'wood'], ['kalimba', 'choir', 'kick']];

// 每种心情一套音阶，任意两个音放在一起都不刺耳
export const SCALES = {
  sunny: { root: 60, steps: [0, 2, 4, 7, 9] },
  dusk: { root: 57, steps: [0, 3, 5, 7, 10] },
  night: { root: 58, steps: [0, 2, 4, 7, 11] },
};
export const degree = p => { const k = KINDS[p.k]; return k.max === k.min ? 5 : Math.round((1 - (p.s - k.min) / (k.max - k.min)) * 10); };
export const midi = (mood, d) => { const { root, steps } = SCALES[mood], n = steps.length; return root + 12 * Math.floor(d / n) + steps[((d % n) + n) % n]; };

export const beatSteps = bpm => Math.round(RATE * 60 / bpm);
export const wheelAngle = (p, n, bpm) => p.a + n / (beatSteps(bpm) * 4) * Math.PI * 2;
// 把时刻对齐到最近的十六分音符
export const snapTo = (n, bpm) => { const g = beatSteps(bpm) / 4; return Math.round(Math.round(n / g) * g); };

export class World {
  constructor({ pieces = [], bpm = 92, half = 200, room = half, top = 0, keep = 0 } = {}) {
    // half 是墙的位置，room 是画面边缘。别人分享来的机关，墙可能比画面窄
    Object.assign(this, { pieces, bpm, half, room, top, keep, n: 0, balls: [], waves: [], near: new Map(), onHit() {}, onLand() {}, onEmit() {}, serial: 0 });
  }
  drop(x, y, c = 0, vx = 0, vy = 0, gen = 0) {
    if (this.balls.filter(b => !b.wet).length >= MAX_BALLS) return null;
    const b = { id: ++this.serial, x, y, vx, vy, c, gen, out: Math.abs(x) > this.half, born: this.n, slow: 0, last: 0, lastN: -999, hist: [] };
    this.balls.push(b);
    return b;
  }
  step() {
    const n = this.n, dt = 1 / RATE, beat = beatSteps(this.bpm);
    for (const p of this.pieces) if (isMover(p)) this.move(p, n, beat);
    for (const w of this.waves) this.sweep(w, n);
    this.waves = this.waves.filter(w => (n - w.born) / RATE < w.s / w.v + .7);
    for (const b of [...this.balls]) {
      if (b.wet && b.dead === undefined) {
        b.y += 330 * dt;
        const p = this.pieces.find(p => !isMover(p) && gap(p, b.x, b.y) < 3);
        if (p) { b.dead = n; this.strike(p, .3, b.x, b.y, 'rain', 0, -1, b.id); }
        else if (b.y > FLOOR) { b.dead = n; this.onLand(b, n); }
      } else if (b.dead === undefined) {
        b.vy += 520 * dt;
        const v = Math.hypot(b.vx, b.vy);
        if (v > 700) { b.vx *= 700 / v; b.vy *= 700 / v; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        const wall = (b.out ? this.room : this.half) - BALL; // 在墙外放的球，只受画面边缘限制
        if (Math.abs(b.x) > wall) { b.x = Math.sign(b.x) * wall; if (b.vx * b.x > 0) b.vx *= -.7; }
        for (const p of this.pieces) if (!isMover(p)) this.touch(b, p);
        b.slow = v < 26 ? b.slow + 1 : 0;
        if (b.y > FLOOR) { b.dead = n; this.onLand(b, n); }
        else if (b.slow > RATE * .8 || n - b.born > RATE * 16) b.dead = n;
      }
      if (this.keep) { b.hist.push([b.x, b.y]); if (b.hist.length > this.keep + 1) b.hist.shift(); }
    }
    this.balls = this.balls.filter(b => b.dead === undefined || n - b.dead < this.keep);
    this.n++;
  }
  // 触发物：到点就放出小球、雨点、风或水波；蜜蜂一直在飞
  move(p, n, beat) {
    if (p.k === 'bee') {
      const [x, y] = beeAt(p, n, this.bpm), was = this.near.get(p.id) ?? new Set(), now = new Set();
      for (const q of this.pieces) if (!isMover(q) && gap(q, x, y) < 9) { now.add(q.id); if (!was.has(q.id) && !p.held) { const a = beeAt(p, n, this.bpm)[2]; this.strike(q, .5, x, y, 'bee', -Math.sin(a), Math.cos(a), n); } }
      this.near.set(p.id, now);
      return;
    }
    if (p.held) return;
    const every = beat * p.every;
    if (p.k === 'shower') {
      const each = every / 8;
      if (n % each < 1) {
        const i = Math.floor(n / each) % 8;
        this.balls.push({ id: ++this.serial, wet: true, x: p.x + (SPOTS[i] * 2 - 1) * p.s, y: p.y + 16, vx: 0, vy: 0, c: p.c, born: n, hist: [] });
        if (i === 0) this.onEmit(p, n);
      }
      return;
    }
    if (n % every !== Math.round((p.phase ?? 0) * every)) return;
    if (p.k === 'cloud') this.drop(p.x, p.y + 16, p.c);
    else this.waves.push({ k: p.k, x: p.x, y: p.y, a: p.a, s: p.s, c: p.c, v: p.k === 'wind' ? GUST : RING, born: n, done: new Set() });
    this.onEmit(p, n);
  }
  sweep(w, n) {
    const front = (n - w.born) / RATE * w.v, ux = Math.cos(w.a), uy = Math.sin(w.a);
    if (front <= w.s) for (const p of this.pieces) {
      if (isMover(p) || w.done.has(p.id)) continue;
      const dx = p.x - w.x, dy = p.y - w.y, along = w.k === 'wind' ? dx * ux + dy * uy : Math.hypot(dx, dy);
      if (along > front || along < front - 12 || along < 0) continue;
      if (w.k === 'wind' && Math.abs(dy * ux - dx * uy) > BAND + Math.min(p.s, 30) * .5) continue;
      w.done.add(p.id);
      // 离得近力气大，越远越弱
      this.strike(p, .9 - .6 * front / w.s, p.x, p.y, w.k, w.k === 'wind' ? ux : dx / (along || 1), w.k === 'wind' ? uy : dy / (along || 1), n);
    }
    if (w.k === 'wind') for (const b of this.balls) {
      const dx = b.x - w.x, dy = b.y - w.y, along = dx * ux + dy * uy;
      if (b.dead !== undefined || along < 0 || along > Math.min(front, w.s) || along < front - 130 || Math.abs(dy * ux - dx * uy) > BAND) continue;
      if (b.wet) b.x += ux * 150 / RATE; else { b.vx += ux * 800 / RATE; b.vy += uy * 800 / RATE; }
    }
  }
  // by 是谁触发的，v 是力度，nx ny 是受力方向，i 用来给雨点之类排花样
  strike(p, v, x, y, by, nx, ny, i) { this.onHit({ n: this.n, p, id: p.id, k: p.k, c: p.c, snd: p.snd, how: p.how, d: degree(p), v, x, y, by, nx, ny, i }); }
  touch(b, p) {
    if (p.k === 'wheel') {
      if (Math.hypot(b.x - p.x, b.y - p.y) > p.s + 14) return;
      const a = wheelAngle(p, this.n, this.bpm), w = Math.PI * 2 / (4 * 60 / this.bpm);
      for (let i = 0; i < 4; i++) this.segment(b, p, p.x, p.y, p.x + Math.cos(a + i * Math.PI / 2) * p.s, p.y + Math.sin(a + i * Math.PI / 2) * p.s, 4, .55, w);
    } else if (p.k === 'bar') {
      const c = Math.cos(p.a) * p.s, s = Math.sin(p.a) * p.s;
      this.segment(b, p, p.x - c, p.y - s, p.x + c, p.y + s, 7, .74, 0);
    } else {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1e-6;
      if (d >= p.s + BALL) return;
      if (p.k === 'star') {
        if (b.last === p.id && this.n - b.lastN < RATE * .5) return;
        this.hit(b, p, Math.max(120, Math.hypot(b.vx, b.vy)), 0, -1);
        if (b.gen < 2) {
          const { vx, vy } = b, turn = r => [vx * Math.cos(r) - vy * Math.sin(r), vx * Math.sin(r) + vy * Math.cos(r)];
          const twin = this.drop(b.x, b.y, p.c, ...turn(-.5), b.gen + 1);
          if (twin) { twin.last = p.id; twin.lastN = this.n; }
          [b.vx, b.vy] = turn(.5); b.gen++;
        }
        return;
      }
      this.bounce(b, p, dx / d, dy / d, p.s + BALL - d, p.k === 'shroom' ? 1 : p.k === 'drum' ? .85 : .7, 0, 0);
    }
  }
  segment(b, p, x1, y1, x2, y2, r, e, w) {
    const ex = x2 - x1, ey = y2 - y1, u = Math.max(0, Math.min(1, ((b.x - x1) * ex + (b.y - y1) * ey) / (ex * ex + ey * ey)));
    const cx = x1 + ex * u, cy = y1 + ey * u, dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy) || 1e-6;
    if (d < r + BALL) this.bounce(b, p, dx / d, dy / d, r + BALL - d, e, -(cy - p.y) * w, (cx - p.x) * w);
  }
  bounce(b, p, nx, ny, deep, e, sx, sy) {
    b.x += nx * deep; b.y += ny * deep;
    const vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
    if (vn >= 0) return;
    let out = vn < -30 ? -vn * e : 0;
    if (p.k === 'shroom') out = Math.max(out, 400);
    b.vx += (out - vn) * nx; b.vy += (out - vn) * ny;
    if (vn < -45) this.hit(b, p, -vn, nx, ny);
  }
  hit(b, p, speed, nx, ny) {
    if (b.last === p.id && this.n - b.lastN < RATE * .1) return;
    b.last = p.id; b.lastN = this.n;
    // 小球的力度就是真实的撞击速度：轻轻滚过和重重砸下差很多
    this.strike(p, Math.max(.14, Math.min(1, (speed - 30) / 470) ** .8), b.x, b.y, 'ball', nx, ny, b.id);
  }
}

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// “灵感”：先放一颗球，看它会经过哪里，就在路上摆下一件，如此反复，所以每件都一定会响
// want 是大约几件：少则简单安静，多则热闹
export function invent(seed, { half = 200, bpm = 92, want = 8 } = {}) {
  const r = rng(seed), pick = l => l[Math.floor(r() * l.length)], between = (a, b) => a + r() * (b - a);
  const span = Math.min(half, 260), pieces = [], simple = want <= 5, band = pick(BANDS);
  let id = 0;
  const clouds = !simple && r() < .55 ? 2 : 1, side = r() < .5 ? -1 : 1;
  for (let c = 0; c < clouds; c++) {
    const cloud = { id: ++id, k: 'cloud', x: Math.round(clouds === 1 ? between(-.4, .4) * span : side * (c ? 1 : -1) * between(.35, .65) * span), y: 34, a: 0, s: 30, c: Math.floor(r() * 5), every: clouds === 1 && !simple ? pick([2, 2, 4]) : 4, phase: c * .5 };
    pieces.push(cloud);
    const count = clouds === 1 ? want - 1 : Math.ceil(want / 2);
    let after = 40;
    for (let i = 0; i < count; i++) {
      const w = new World({ pieces: pieces.filter(p => !isMover(p)), bpm, half }), b = w.drop(cloud.x, cloud.y + 16);
      w.n = Math.round((cloud.phase ?? 0) * cloud.every * beatSteps(bpm));
      let since = 0, hits = 0, target = Math.round(between(70, 130)), spot = null;
      w.onHit = () => { hits++; since = 0; };
      for (let s = 0; s < RATE * 14 && b.dead === undefined; s++) {
        w.step(); since++;
        if (hits >= i && since >= target && s > after && b.vy > 60 && b.y > 110 && b.y < 520 && Math.abs(b.x) < span - 40
          && pieces.every(p => Math.hypot(p.x - b.x, p.y - b.y) > (p.k === 'cloud' ? 80 : 66 + p.s * .35))) { spot = { x: b.x, y: b.y, vx: b.vx }; break; }
      }
      if (!spot) break;
      const k = pick(simple ? ['bar', 'bar', 'bell', 'bell', 'shroom'] : ['bar', 'bar', 'bar', 'bell', 'bell', 'shroom', 'drum', 'wheel', 'star']), K = KINDS[k];
      if ((k === 'wheel' || k === 'star') && pieces.some(p => p.k === k)) { i--; if (r() < .1) break; continue; }
      const toMid = spot.x < 0 ? 1 : -1, s = Math.round(between(K.min + (K.max - K.min) * .1, K.min + (K.max - K.min) * .75));
      const off = k === 'bar' ? 0 : k === 'star' ? 0 : -toMid * s * between(.25, .6);
      pieces.push({ id: ++id, k, x: Math.round(spot.x + off), y: Math.round(spot.y + (k === 'bar' ? 15 : k === 'star' ? 6 : k === 'wheel' ? 34 : s + 5)), a: k === 'bar' ? toMid * between(.14, .5) : 0, s, c: Math.floor(r() * 5),
        snd: k === 'bar' ? band[0] : k === 'drum' ? band[2] : k === 'shroom' ? pick(['boing', band[0]]) : band[1],
        how: k === 'star' ? 'arp' : !simple && r() < .22 ? pick(['chord', 'echo', 'arp']) : 'note' });
      const p = pieces.at(-1), edge = half - s - 12;
      p.x = Math.max(-edge, Math.min(edge, p.x)); // 不伸出画面
    }
  }
  if (want >= 6 && r() < .65) join(pieces, pick(['shower', 'wind', 'ripple', 'bee']), r, span, half);
  return pieces;
}
// 给机关加一个触发物，放在能碰到最多纸片的位置
function join(pieces, k, r, span, half) {
  let best = null, top = 1;
  const targets = pieces.filter(p => !isMover(p)), K = KINDS[k];
  for (let i = 0; i < 60; i++) {
    const side = r() < .5 ? -1 : 1, s = Math.round(K.min + (K.max - K.min) * (.25 + r() * .5));
    const p = { id: Math.max(...pieces.map(p => p.id)) + 1, k, s, c: Math.floor(r() * 5), every: k === 'bee' || r() < .5 ? 8 : 4, phase: 0, a: k === 'wind' ? (side < 0 ? 0 : Math.PI) + (r() - .5) * .5 : 0,
      x: Math.round(k === 'wind' ? side * (half - 34) : (r() * 2 - 1) * (span - 50)), y: k === 'shower' ? 38 : Math.round(120 + r() * 380) };
    if (pieces.some(q => Math.hypot(q.x - p.x, q.y - p.y) < body(p) + (isMover(q) ? body(q) + 14 : Math.min(q.s, 40) + 10))) continue;
    if (k === 'bee' && Math.abs(p.x) + s > half) continue;
    const w = new World({ pieces: [...targets, p], bpm: 92, half }), hit = new Set();
    w.onHit = h => hit.add(h.p.id);
    if (k === 'bee') for (let j = 0; j < 64; j++) { const [x, y] = beeAt(p, j / 64 * beatSteps(92) * p.every, 92); targets.forEach(q => { if (gap(q, x, y) < 9) hit.add(q.id); }); }
    else if (k === 'shower') targets.forEach(q => { if (Math.abs(q.x - p.x) < s) hit.add(q.id); });
    else for (let j = 0; j < RATE; j++) w.step();
    if (hit.size > top) { top = hit.size; best = p; }
  }
  if (best) pieces.push(best);
}

// 试几台，留下件数多、上下铺得开的那台
export function inventBest(seed, opts) {
  let best, top = -1;
  for (let i = 0; i < 12; i++) {
    const m = invent(seed + i * 977, opts), low = Math.max(...m.map(p => p.y)), score = m.length + new Set(m.map(p => p.k)).size * .5 + low / 90;
    if (score > top) { top = score; best = m; }
  }
  return best;
}

// 在后台跑一遍，得到可以离线渲染的音符表
export function perform({ pieces, bpm, snap, half }, secs) {
  const w = new World({ pieces: pieces.map(p => ({ ...p, held: false })), bpm, half }), out = [];
  w.onEmit = (p, n) => { if (p.k === 'wind') out.push({ t: n / RATE, gust: true, x: p.x }); };
  w.onHit = h => { const { p, ...e } = h; out.push({ ...e, t: (snap ? snapTo(h.n, bpm) : h.n) / RATE }); };
  while (w.n < secs * RATE) w.step();
  return out.sort((a, b) => a.t - b.t);
}

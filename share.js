// 把一台机关装进链接，不需要服务器：内容写在网址的 # 后面，打开时再拆出来。
// 链接会长期留在别人手里，所以下面几张表只能在末尾加，不能改顺序。
import { World, KINDS, BALL, FLOOR, RATE } from './engine.js';

export const WIRE = {
  k: ['bar', 'bell', 'shroom', 'drum', 'wheel', 'star', 'cloud', 'shower', 'wind', 'ripple', 'bee'],
  snd: ['marimba', 'kalimba', 'musicbox', 'handpan', 'harp', 'guzheng', 'glass', 'flute', 'choir', 'bubble', 'chip', 'cat', 'boing', 'tom', 'kick', 'wood', 'clap', 'shaker'],
  how: ['note', 'chord', 'arp', 'echo'],
  every: [1, 2, 4, 8],
  mood: ['sunny', 'dusk', 'night'],
  bed: ['off', 'pad', 'rain', 'waves'],
};
const VERSION = 1, HEAD = 9, EACH = 26, MAX = 40, FAR = 2000, TURN = Math.PI * 2;
// 小球弹几次就会把细小的误差放大，实测少于 40 位时音乐会走样，所以每个数存 48 位
const put = (v, at, n, range) => { const q = clamp(Math.round((n / range + .5) * 2 ** 48), 0, 2 ** 48 - 1); v.setUint16(at, Math.floor(q / 2 ** 32)); v.setUint32(at + 2, q % 2 ** 32); };
const get = (v, at, range) => ((v.getUint16(at) * 2 ** 32 + v.getUint32(at + 2)) / 2 ** 48 - .5) * range;
const SPAN = 4096, SIZE = 1024; // 位置和大小各自的取值范围
const index = (list, v) => Math.max(0, list.indexOf(v));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = bytes => bytes.reduce((a, b) => (a * 31 + b) % 251, 7);

// 这台机关需要多宽的舞台。小球碰过两边，就要连墙的位置一起带上，否则换块屏幕音乐会变
export function stageOf({ pieces, bpm }, half) {
  const w = new World({ pieces: pieces.map(p => ({ ...p, held: false })), bpm, half });
  let far = Math.max(0, ...pieces.map(p => Math.abs(p.x) + 16)), wall = false;
  for (let i = 0; i < RATE * 24; i++) {
    w.step();
    for (const b of w.balls) { const x = Math.abs(b.x) + BALL; if (x >= half - .01) wall = true; else if (x + 1 > far) far = x + 1; }
  }
  return { half: wall ? half : Math.ceil(far), wall };
}

export function pack(doc, half) {
  const pieces = doc.pieces.slice(0, MAX), stage = stageOf({ ...doc, pieces }, half);
  const bytes = new Uint8Array(HEAD + pieces.length * EACH + 1), v = new DataView(bytes.buffer);
  bytes[0] = VERSION;
  bytes[1] = index(WIRE.mood, doc.mood) | index(WIRE.bed, doc.bed) << 2 | (doc.snap ? 16 : 0) | (stage.wall ? 32 : 0);
  bytes[2] = doc.bpm;
  put(v, 3, stage.half, SPAN);
  pieces.forEach((p, i) => {
    const at = HEAD + i * EACH;
    bytes[at] = index(WIRE.k, p.k) | (p.c % 5) << 4;
    bytes[at + 1] = KINDS[p.k].mover ? index(WIRE.every, p.every) | (p.phase ? 4 : 0) : index(WIRE.snd, p.snd) | index(WIRE.how, p.how) << 5;
    [[p.x, SPAN], [p.y, SPAN], [p.a - Math.round(p.a / TURN) * TURN, TURN * 2], [p.s, SIZE]].forEach(([n, range], j) => put(v, at + 2 + j * 6, n, range));
  });
  bytes[bytes.length - 1] = sum(bytes.subarray(0, -1));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// 链接谁都能改，所以每个值都收进允许的范围；认不出来就返回 null
export function unpack(code) {
  let bytes;
  try { bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); } catch { return null; }
  const count = (bytes.length - HEAD - 1) / EACH, v = new DataView(bytes.buffer);
  if (bytes[0] !== VERSION || !Number.isInteger(count) || count < 1 || count > MAX || bytes.at(-1) !== sum(bytes.subarray(0, -1))) return null;
  const pieces = [];
  for (let i = 0; i < count; i++) {
    const at = HEAD + i * EACH, num = (j, range) => get(v, at + 2 + j * 6, range), k = WIRE.k[bytes[at] & 15], b = bytes[at + 1], K = KINDS[k];
    if (!K) return null;
    pieces.push({ id: i + 1, k, x: clamp(num(0, SPAN), -FAR, FAR), y: clamp(num(1, SPAN), -FAR, FLOOR - 14), a: num(2, TURN * 2), s: clamp(num(3, SIZE), K.min, K.max), c: (bytes[at] >> 4) % 5,
      ...(K.mover ? { every: WIRE.every[b & 3], phase: b & 4 ? .5 : 0 } : { snd: WIRE.snd[b & 31] ?? K.snd, how: WIRE.how[b >> 5 & 3] }) });
  }
  const half = clamp(get(v, 3, SPAN), Math.max(...pieces.map(p => Math.abs(p.x) + 16)), FAR + 16);
  return { mood: WIRE.mood[bytes[1] & 3] ?? 'sunny', bed: WIRE.bed[bytes[1] >> 2 & 3], snap: !!(bytes[1] & 16), bpm: clamp(bytes[2], 60, 132), pieces,
    stage: { half, wall: !!(bytes[1] & 32), top: Math.min(20, ...pieces.map(p => p.y - 18)) } };
}

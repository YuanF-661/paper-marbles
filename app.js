import { World, KINDS, BAND, isMover, body, gap, beeAt, H, FLOOR, RATE, beatSteps, snapTo, wheelAngle, degree, inventBest, perform, upgrade } from './engine.js';
import { MOODS, drawPiece, sparks, drawSpark, drawBall, drawRain, drawWave, drawFlower, drawScene } from './draw.js';
import { wake, sleep, awake, ring, setCount, setBed, tee, renderWav, VOICES, STYLES, BEDS } from './audio.js';
import { canRecord, startRecording } from './recorder.js';
import { t, LANGS, getLang, setLang } from './i18n.js';
import { pack, unpack } from './share.js';

const $ = id => document.getElementById(id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('marbles.' + k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem('marbles.' + k, JSON.stringify(v)); return true; } catch { return false; } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const framed = window.self !== window.top; // 嵌在别的页面里时，不能直接下载，也没有离线缓存
let saver = null; // 嵌在 claude.ai 里时由它代为保存文件
if (framed) window.claude?.use?.('downloads').then(d => { saver = d; }).catch(() => {});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

setLang(load('lang', 'en'));
const returning = load('now', null);
let doc = returning ?? { mood: 'sunny', bpm: 92, snap: true, bed: 'off', pieces: [] };
const ready = d => { d.bed ??= 'off'; d.pieces.forEach(upgrade); return d; };
ready(doc);
let tour = null, film = null, edits = 0, guest = null; // guest：正在看别人发来的机关
let works = load('works', []), past = [], picked = null, paused = false, view, scene, world, queue = [], bits = [], hitAt = new Map(), flowers = new Map(), carrying = 0;
const cv = $('view'), g = cv.getContext('2d');

/* ---------- 舞台 ---------- */
// 画面比声音计算晚一小步，这样对拍时可以往前或往后取最近的一拍
const lag = () => Math.ceil(beatSteps(doc.bpm) / 8) + 10;
// 分享来的机关带着原来的舞台尺寸，墙照原位放，音乐才一样；有纸片挪到墙外就不再需要这道墙
const wallAt = () => doc.stage?.wall && doc.pieces.every(p => Math.abs(p.x) < doc.stage.half) ? doc.stage.half : view.half;
function reset() {
  world = new World({ pieces: doc.pieces, bpm: doc.bpm, half: wallAt(), room: view.half, top: view.top, keep: lag() });
  let fresh = [];
  world.onHit = h => fresh.push(h);
  world.onLand = (b, n) => queue.push({ q: n, land: true, x: b.x, c: b.c, wet: b.wet });
  world.onEmit = (p, n) => { queue.push({ q: n, emit: true, p }); if (p.k === 'wind') ring({ gust: true, x: p.x }, doc.mood, doc.bpm, lag() / RATE); };
  world.flush = () => {
    setCount(doc.pieces.length);
    const seen = world.n - lag();
    for (const h of fresh) {
      h.q = doc.snap ? snapTo(h.n, doc.bpm) : h.n;
      if (!queue.some(o => o.q === h.q && o.k === h.k && o.d === h.d && o.snd === h.snd)) ring(h, doc.mood, doc.bpm, (h.q - seen) / RATE);
      queue.push(h);
    }
    fresh = [];
  };
  queue = []; hitAt.clear();
}
function layout() {
  const w = innerWidth, h = innerHeight, r = devicePixelRatio > 2 ? 2 : devicePixelRatio || 1, tray = $('tray').getBoundingClientRect(), side = tray.height > tray.width;
  const left = side ? tray.width : 0, foot = side ? 0 : tray.height, head = $('pause').getBoundingClientRect().bottom + 4;
  document.documentElement.style.setProperty('--foot', foot + 'px');
  const room = h - foot - head, k = Math.min((w - left) / Math.max(400, 2 * (doc.stage?.half ?? 0)), room / (H - (doc.stage?.top ?? 20)));
  view = { k, cx: left + (w - left) / 2, oy: h - foot - H * k, half: (w - left) / 2 / k, w, h, r, left, foot, head };
  view.top = (head - view.oy) / k;
  cv.width = w * r; cv.height = h * r;
  scene = document.createElement('canvas'); scene.width = cv.width; scene.height = cv.height;
  const s = scene.getContext('2d'); s.scale(r, r); drawScene(s, w, h, view, doc.mood);
  doc.pieces.forEach(fit);
  if (world) { world.half = wallAt(); world.room = view.half; world.top = view.top; }
  placeTools();
}
// 不受分享舞台影响时，这块屏幕本来的半宽
const ownHalf = () => (view.w - view.left) / 2 / Math.min((view.w - view.left) / 400, (view.h - view.foot - view.head) / (H - 20));
function fit(p) { p.x = clamp(p.x, 16 - view.half, view.half - 16); p.y = clamp(p.y, view.top + 18, FLOOR - 14); }
const toWorld = e => ({ x: (e.clientX - view.cx) / view.k, y: (e.clientY - view.oy) / view.k });

/* ---------- 改动与撤销 ---------- */
const snapState = () => JSON.stringify(doc, (k, v) => k === 'held' ? undefined : v);
const keepNow = () => { if (world) world.half = wallAt(); store('now', JSON.parse(snapState())); };
function mark(before = snapState()) { if (past.at(-1) !== before) past.push(before); if (past.length > 60) past.shift(); $('undo').disabled = false; edits++; }
function open(state) {
  const mood = doc.mood;
  doc = ready(JSON.parse(state)); pick(null); setBed(paused ? 'off' : doc.bed, doc.mood); flowers.clear(); bits = [];
  if (mood !== doc.mood) dress();
  layout(); reset(); keepNow();
}
function dress() {
  document.body.className = doc.mood;
  document.querySelector('meta[name=theme-color]').content = MOODS[doc.mood].sky;
  drawTray();
}
const nextId = () => 1 + Math.max(0, ...doc.pieces.map(p => p.id));
function make(k, x, y) {
  const clouds = doc.pieces.filter(p => p.k === 'cloud').length, mover = !!KINDS[k].mover;
  return { id: nextId(), k, x, y, a: k === 'bar' ? (x < 0 ? .25 : -.25) : k === 'wind' && x > 0 ? Math.PI : 0, s: KINDS[k].s, c: Math.floor(Math.random() * 5), ...(!mover && { snd: KINDS[k].snd, how: KINDS[k].how ?? 'note' }), ...(mover && { every: 4, phase: k === 'cloud' && clouds % 2 ? .5 : 0 }) };
}
const kick = (id, at, h) => hitAt.set(id, { at, h });
const audition = p => { kick(p.id, performance.now()); if (!isMover(p)) ring({ k: p.k, snd: p.snd, how: p.how, d: degree(p), v: .7, x: p.x }, doc.mood, doc.bpm); };
function toss(p) { mark(); doc.pieces.splice(doc.pieces.indexOf(p), 1); pick(null); keepNow(); }

/* ---------- 选中 ---------- */
function pick(p) {
  picked = p; const mover = !!p && isMover(p);
  $('pace').hidden = !mover; $('sound').hidden = mover;
  if (!p || mover) $('voices').hidden = true; else if (!$('voices').hidden) drawVoices();
  placeTools();
}
function placeTools() {
  const show = picked && !carrying && $('voices').hidden; $('tools').hidden = !show;
  if (!show) return;
  const b = $('tools').getBoundingClientRect(), x = view.cx + picked.x * view.k, y = view.oy + picked.y * view.k, tall = (picked.k === 'bar' ? Math.abs(Math.sin(picked.a)) * picked.s + 12 : body(picked) + 10) * view.k + (picked.k === 'cloud' ? 14 : 34);
  const up = y - tall - b.height > (view.top * view.k + view.oy);
  $('tools').style.transform = `translate(${clamp(x - b.width / 2, view.left + 8, view.w - b.width - 8)}px,${up ? y - tall - b.height : y + tall}px)`;
}
function handles(p) {
  if (p.k === 'cloud') return [];
  const r = armOf(p.k, p.s);
  if (p.k === 'bar') return [1, -1].map(d => ({ x: p.x + Math.cos(p.a) * r * d, y: p.y + Math.sin(p.a) * r * d, d }));
  const a = p.k === 'wind' ? p.a : p.k === 'shower' ? 0 : Math.PI / 4;
  return [{ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a), d: 1 }];
}
// 圆点离中心多远 ↔ 大小。风和水波的范围很大，圆点只走四成，免得跑出画面
const armOf = (k, s) => k === 'bar' ? s + 24 : k === 'wind' || k === 'ripple' ? 34 + s * .4 : k === 'bee' ? s : k === 'shower' ? s + 14 : s + 20;
const sizeOf = (k, r) => clamp(k === 'bar' ? r - 24 : k === 'wind' || k === 'ripple' ? (r - 34) / .4 : k === 'bee' ? r : k === 'shower' ? r - 14 : r - 20, KINDS[k].min, KINDS[k].max);
function find(x, y) {
  let best = null, d = 15 / view.k;
  for (const p of doc.pieces) { const q = p.k === 'wheel' ? gap(p, x, y) - p.s * .3 : gap(p, x, y); if (q < d) { d = Math.max(q, -1); best = p; } }
  return best;
}
// 快速拖动后浏览器可能吞掉紧接着的 click，所以抬手就执行
function onTap(id, fn) {
  let done = -1e4;
  $(id).addEventListener('pointerup', e => { if (e.button || !$(id).contains(document.elementFromPoint(e.clientX, e.clientY))) return; done = performance.now(); fn(); });
  $(id).addEventListener('click', () => { if (performance.now() - done > 600) fn(); });
}
/* 选音色：18 种声音 × 4 种演奏方式，任何纸片都能用任何声音 */
function drawVoices() {
  $('styles').innerHTML = STYLES.map(k => `<button role="radio" id="how-${k}" data-how="${k}" aria-checked="${picked.how === k}">${t(k)}</button>`).join('');
  if (!$('voiceList').children.length || $('voiceList').lang !== getLang()) { $('voiceList').lang = getLang(); $('voiceList').innerHTML = VOICES.map(k => `<button role="radio" id="snd-${k}" data-snd="${k}">${t('v_' + k)}</button>`).join(''); }
  for (const b of $('voiceList').children) b.setAttribute('aria-checked', b.dataset.snd === picked.snd);
}
onTap('sound', () => { drawVoices(); $('voices').hidden = false; placeTools(); $('snd-' + picked.snd).scrollIntoView({ inline: 'center', block: 'nearest' }); });
$('voicesClose').onclick = () => { $('voices').hidden = true; placeTools(); };
$('voices').addEventListener('click', e => {
  const { snd, how } = e.target.dataset;
  if (!picked || !(snd || how)) return;
  mark(); if (snd) picked.snd = snd; if (how) picked.how = how;
  drawVoices(); audition(picked); keepNow(); step('voice');
  if (how) $('how-' + how).focus();
});
onTap('recolor', () => { mark(); picked.c = (picked.c + 1) % 5; audition(picked); keepNow(); });
onTap('pace', () => { mark(); picked.every = { 8: 4, 4: 2, 2: picked.k === 'shower' ? 8 : 1, 1: 8 }[picked.every]; toast(picked.every === 1 ? t('every1') : t('everyN', picked.every)); keepNow(); });
onTap('copy', () => {
  if (full()) return;
  mark(); const p = { ...picked, id: nextId(), x: picked.x + (picked.x > 0 ? -46 : 46), y: picked.y + 40 };
  fit(p); doc.pieces.push(p); pick(p); audition(p); keepNow();
});
onTap('remove', () => toss(picked));
const full = () => doc.pieces.length >= 40 && (toast(t('full')), true);

/* ---------- 手势 ---------- */
const hands = new Map();
const overTray = e => { const r = $('tray').getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
cv.addEventListener('pointerdown', e => {
  if (e.button) return;
  const { x, y } = toWorld(e), before = snapState();
  if (picked) {
    const h = handles(picked).find(h => Math.hypot(h.x - x, h.y - y) < 24 / view.k);
    if (h) { hands.set(e.pointerId, { mode: 'size', p: picked, d: h.d, before, deg: degree(picked) }); return; }
  }
  const p = find(x, y);
  if (p && ![...hands.values()].some(h => h.p === p)) { pick(p); hands.set(e.pointerId, { mode: 'move', p, dx: p.x - x, dy: p.y - y, sx: e.clientX, sy: e.clientY, before }); return; }
  if (picked) { pick(null); return; }
  sprinkle(x, y); hands.set(e.pointerId, { mode: 'rain', x, y });
});
let rainColor = 0;
function sprinkle(x, y) { if (y < FLOOR) world.drop(x, y, rainColor++ % 5); }
addEventListener('pointermove', e => {
  const h = hands.get(e.pointerId);
  if (!h) return;
  const { x, y } = toWorld(e);
  if (h.mode === 'rain') { if (Math.hypot(x - h.x, y - h.y) > 44) { sprinkle(x, y); h.x = x; h.y = y; } return; }
  if (h.mode === 'tray') {
    if (overTray(e) || full()) return;
    const p = make(h.k, x, y); doc.pieces.push(p); pick(p);
    Object.assign(h, { mode: 'move', p, dx: 0, dy: -18, moved: true }); p.held = true; carrying++; h.fresh = true;
  }
  const { p } = h;
  if (h.mode === 'size') {
    if (p.k === 'bar' || p.k === 'wind') p.a = Math.atan2((y - p.y) * h.d, (x - p.x) * h.d);
    p.s = sizeOf(p.k, Math.hypot(x - p.x, y - p.y));
    if (!h.moved) { h.moved = true; carrying++; }
    if (!isMover(p) && degree(p) !== h.deg) { h.deg = degree(p); audition(p); }
  } else {
    if (!h.moved && Math.hypot(e.clientX - h.sx, e.clientY - h.sy) < 6) return;
    if (!h.moved) { h.moved = true; p.held = true; carrying++; }
    p.x = x + h.dx; p.y = y + h.dy;
    if (h.fresh && p.k === 'wind') p.a = p.x > 0 ? Math.PI : 0; // 新放的风总是朝里吹
    $('tray').classList.toggle('bin', overTray(e));
  }
  placeTools();
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
  const h = hands.get(e.pointerId);
  if (!h) return;
  hands.delete(e.pointerId);
  if (!h.p) return;
  if (h.moved) carrying--;
  delete h.p.held; $('tray').classList.remove('bin');
  if (h.moved && h.mode === 'move' && overTray(e)) {
    doc.pieces.splice(doc.pieces.indexOf(h.p), 1); pick(null);
    if (!h.fresh) { mark(h.before); toast(t('binned'), t('undo'), undo); }
  } else { fit(h.p); if (h.moved) mark(h.before); if (h.moved && h.mode === 'size') step('tilt'); if (h.fresh) added(h.p); if (h.mode === 'move') audition(h.p); }
  placeTools(); keepNow();
});
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, () => { const first = !awake(); wake(); if (first) tip(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

// 纸片盒分两格：触发的和发声的
let shelf = 'singers';
function openShelf(name) {
  shelf = name;
  for (const b of $('tray').querySelectorAll('[data-k]')) b.hidden = (name === 'movers') !== !!KINDS[b.dataset.k].mover;
  for (const b of $('shelves').children) b.setAttribute('aria-selected', b.dataset.shelf === name);
}
const added = p => { if (isMover(p) && p.k !== 'cloud') step('mover'); };
function drawTray() {
  if (!$('tray').children.length) {
    $('tray').innerHTML = `<div id="shelves" role="tablist">${['movers', 'singers'].map(k => `<button role="tab" id="shelf-${k}" data-shelf="${k}"></button>`).join('')}</div>` + Object.keys(KINDS).map(k => `<button data-k="${k}"><canvas width="138" height="138"></canvas><span>${t(k)}</span></button>`).join('');
    $('shelves').addEventListener('click', e => { if (e.target.dataset.shelf) { openShelf(e.target.dataset.shelf); drawCoach(); } });
    openShelf(shelf);
    for (const b of $('tray').querySelectorAll('[data-k]')) {
      b.addEventListener('pointerdown', e => { if (e.button) return; if (e.pointerType !== 'mouse') b.releasePointerCapture?.(e.pointerId); hands.set(e.pointerId, { mode: 'tray', k: b.dataset.k, before: snapState() }); });
      b.addEventListener('click', () => {
        if (full()) return;
        let x, y, n = 0; const wide = Math.min(view.half - 50, 240), kind = b.dataset.k, high = kind === 'cloud' || kind === 'shower';
        do { x = kind === 'wind' ? (Math.random() < .5 ? -1 : 1) * (view.half - 36) : (Math.random() * 2 - 1) * wide; y = high ? 40 : 150 + Math.random() * 330; } while (n++ < 40 && doc.pieces.some(p => Math.hypot(p.x - x, p.y - y) < 86));
        mark(); const p = make(b.dataset.k, x, y); doc.pieces.push(p); pick(p); audition(p); keepNow(); added(p);
      });
    }
  }
  $('tray').dataset.bin = t('drop');
  for (const b of $('shelves').children) b.textContent = t(b.dataset.shelf);
  $('tray').querySelectorAll('[data-k]').forEach((b, i) => {
    b.lastElementChild.textContent = t(b.dataset.k);
    const c = b.firstElementChild.getContext('2d'), k = b.dataset.k; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 138, 138);
    const s = { bar: 24, bell: 17, shroom: 21, drum: 20, wheel: 23, star: 16, cloud: 30, shower: 40, wind: 100, ripple: 80, bee: 19 }[k], z = { cloud: 1.75, shower: 1.6, wind: 1.55, bee: 1.9 }[k] ?? 2.15;
    c.translate(k === 'wind' ? 58 : 69, k === 'shower' ? 56 : 66); c.scale(z, z);
    drawPiece(c, { id: i + 2, k, x: 0, y: k === 'shroom' ? -1 : 0, a: k === 'wind' ? 0 : -.35, s, c: [0, 1, 0, 3, 4, 1, 3, 1, 4, 1, 3][i] }, doc.mood, { angle: k === 'bee' ? -.7 : .3 });
  });
}

/* ---------- 键盘 ---------- */
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); return; }
  if (e.target !== cv && e.target !== document.body) return;
  if (e.key === ' ') { e.preventDefault(); $('pause').click(); }
  if (e.key === 'Escape') { if ($('voices').hidden) pick(null); else $('voicesClose').click(); }
  if (!picked) return;
  const go = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
  if (go) { e.preventDefault(); mark(); picked.x += go[0]; picked.y += go[1]; fit(picked); placeTools(); keepNow(); }
  if (e.key === '[' || e.key === ']') { mark(); picked.s = clamp(picked.s + (e.key === ']' ? 5 : -5), KINDS[picked.k].min, KINDS[picked.k].max); audition(picked); placeTools(); keepNow(); }
  if (e.key === 'Delete' || e.key === 'Backspace') toss(picked);
});

/* ---------- 按钮 ---------- */
function undo() { if (!past.length) return; open(past.pop()); $('undo').disabled = !past.length; }
$('undo').onclick = undo; $('undo').disabled = true;
$('pause').onclick = () => {
  paused = !paused; $('pause').setAttribute('aria-label', t(paused ? 'play' : 'pause')); setBed(paused ? 'off' : doc.bed, doc.mood);
  $('pauseIcon').setAttribute('d', paused ? 'M7 4l13 8-13 8z' : 'M7 5h4v14H7zM14 5h4v14h-4z');
};
let ideas = 0; // 前几次“灵感”件数少，之后越来越热闹
$('idea').onclick = () => {
  if (tour) endTour();
  const before = snapState();
  const pieces = inventBest(Math.random() * 2 ** 32, { half: ownHalf(), bpm: doc.bpm, want: Math.min(8, 4 + ideas++) });
  open(JSON.stringify({ ...doc, stage: undefined, pieces })); mark(before);
  doc.pieces.forEach((p, i) => setTimeout(() => kick(p.id, performance.now()), i * 70));
};
$('more').onclick = () => { drawSheet(); $('sheet').showModal(); };
$('sheet').onclick = e => { if (e.target === $('sheet') || e.target.closest('[data-close]')) $('sheet').close(); };
function drawSheet() {
  $('moods').innerHTML = Object.entries(MOODS).map(([k, m]) => `<button role="radio" id="mood-${k}" data-m="${k}" aria-checked="${doc.mood === k}" style="--b:${m.sky}">${t(k)}</button>`).join('');
  $('beds').innerHTML = BEDS.map(k => `<button role="radio" id="bed-${k}" data-bed="${k}" aria-checked="${doc.bed === k}">${t(k)}</button>`).join('');
  $('bpm').value = doc.bpm; $('bpmOut').textContent = t('bpm', doc.bpm); $('snap').checked = doc.snap; $('wav').hidden = framed; // claude.ai 不收 wav 文件
  $('works').replaceChildren(...works.map(w => {
    const li = document.createElement('li'), img = new Image(), name = document.createElement('span');
    img.src = w.pic; img.alt = ''; name.textContent = w.at ? new Date(w.at).toLocaleString(getLang(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : w.name; li.append(img, name);
    for (const [label, fn] of [[t('open'), () => { const b = snapState(); open(JSON.stringify(w.doc)); mark(b); $('sheet').close(); }], [t('delete'), () => {
      const old = works; works = works.filter(o => o !== w); store('works', works); $('sheet').close(); toast(t('deleted'), t('undo'), () => { works = old; store('works', works); });
    }]]) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; li.append(b); }
    return li;
  }));
  if (!works.length) $('works').innerHTML = `<li class="none">${t('none')}</li>`;
}
$('moods').onclick = e => { const m = e.target.dataset.m; if (!m) return; mark(); doc.mood = m; dress(); setBed(paused ? 'off' : doc.bed, m); layout(); drawSheet(); $('mood-' + m).focus(); keepNow(); };
$('beds').onclick = e => { const b = e.target.dataset.bed; if (!b) return; mark(); doc.bed = b; setBed(paused ? 'off' : b, doc.mood); drawSheet(); $('bed-' + b).focus(); keepNow(); };
$('bpm').oninput = e => { doc.bpm = +e.target.value; $('bpmOut').textContent = t('bpm', doc.bpm); reset(); keepNow(); };
$('snap').onchange = e => { doc.snap = e.target.checked; keepNow(); };
function saveWork() {
  const c = document.createElement('canvas'); c.width = 156; c.height = 216; const q = c.getContext('2d'), z = Math.min(156 / view.half / 2, 216 / H);
  const v = { k: z, cx: 78, oy: 216 - H * z - 6 }; drawScene(q, 156, 216, v, doc.mood);
  q.translate(v.cx, v.oy); q.scale(z, z); doc.pieces.forEach(p => drawPiece(q, p, doc.mood, { angle: p.a }));
  works = [{ at: Date.now(), pic: c.toDataURL('image/jpeg', .8), doc: JSON.parse(snapState()) }, ...works];
  if (store('works', works)) return true;
  works.shift(); $('sheet').close(); toast(t('nospace')); return false;
}
$('keep').onclick = () => { if (saveWork()) drawSheet(); };
$('clear').onclick = () => { const b = snapState(); open(JSON.stringify({ ...doc, stage: undefined, pieces: doc.pieces.filter(p => p.k === 'cloud').slice(0, 1) })); mark(b); $('sheet').close(); toast(t('cleared'), t('undo'), undo); };
/* ---------- 导出 ---------- */
// 手机走系统分享，电脑直接下载，嵌在 claude.ai 里由它保存。返回是否已交出文件
async function handOver(blob, name) {
  if (framed) {
    if (!saver) throw new Error('nosave');
    await saver.save({ filename: name, data: blob });
    return;
  }
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('wav').onclick = async () => {
  const b = $('wav'); b.disabled = true; b.textContent = t('making');
  try {
    const blob = await renderWav(perform({ ...doc, half: wallAt() }, 30), { ...doc, count: doc.pieces.length }, 30);
    await handOver(blob, 'paper-marbles.wav').catch(err => {
      if (err.name !== 'NotAllowedError') throw err;
      // 生成太久，系统要求再点一次才肯分享
      $('sheet').close(); toast(t('ready'), t('save'), () => handOver(blob, 'paper-marbles.wav').catch(() => {}), 0);
    });
  } catch (err) { if (err.name !== 'AbortError') { $('sheet').close(); toast(t('failed')); } }
  b.disabled = false; b.textContent = t('wav');
};

/* ---------- 发给朋友 ---------- */
const HOME = 'https://yuanf-661.github.io/paper-marbles/'; // 嵌在 claude.ai 里时，链接指向公开网页
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    // 有些应用内置的浏览器不给用剪贴板接口，退回老办法
    const a = document.createElement('textarea'); a.value = text; a.readOnly = true; a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text';
    document.body.append(a); a.select(); a.setSelectionRange(0, text.length);
    try { return document.execCommand('copy'); } catch { return false; } finally { a.remove(); }
  }
}
$('send').onclick = async () => {
  $('sheet').close();
  const url = (framed ? HOME : location.origin + location.pathname) + '#m=' + pack(doc, wallAt());
  if (!framed && matchMedia('(pointer: coarse)').matches && navigator.share) {
    try { await navigator.share({ text: t('sendText'), url }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  toast(t(await copyText(url) ? 'copied' : 'failed'));
};
// 从链接里取出朋友的机关。返回：true 已打开，false 链接坏了，null 没有链接或存不下原来的
function accept() {
  const code = location.hash.match(/^#m=(.*)$/)?.[1];
  if (code === undefined) return null;
  const got = unpack(code), clear = () => history.replaceState(null, '', location.pathname + location.search);
  if (!got) { clear(); return false; }
  // 自己搭过的先存进“我的机关”，存过一样的就不重复存
  const same = d => JSON.stringify(d.pieces) === JSON.stringify(JSON.parse(snapState()).pieces);
  const mine = !!load('now', null) && doc.pieces.length > 1 && !same(got) && !works.some(w => same(w.doc));
  if (mine && !saveWork()) return null;
  const before = snapState(), had = !!load('now', null);
  clear(); if (tour) endTour(); film?.stop();
  for (const d of document.querySelectorAll('dialog[open]:not(#hello)')) d.close();
  open(JSON.stringify(got)); if (had) mark(before);
  if (paused) $('pause').click();
  guest = { kept: mine }; edits = lastEdits = 0;
  return true;
}
addEventListener('hashchange', () => {
  const ok = accept();
  if (ok === false) toast(t('badLink'));
  if (ok) toast(t(guest.kept ? 'giftKept' : 'gift'), null, null, 6000);
});

/* ---------- 录视频 ---------- */
const LONGEST = 60;
let clip = null;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function showRec() {
  $('rec').classList.toggle('on', !!film); $('rec').setAttribute('aria-label', t(film ? 'recStop' : 'recStart'));
  $('rec').lastElementChild.hidden = !film; $('rec').lastElementChild.textContent = '0:00';
}
$('rec').onclick = () => film ? film.stop() : record();
async function record() {
  if (!canRecord()) return toast(t('norec'));
  if (tour) endTour();
  $('toast').classList.remove('on'); pick(null); if (paused) $('pause').click();
  try { film = startRecording(cv, [view.left * view.r, 0, (view.w - view.left) * view.r, (view.h - view.foot) * view.r].map(Math.round), tee()); }
  catch { film = null; return toast(t('norec')); }
  showRec(); store('filmed', true);
  try {
    clip = await film.done; film = null; showRec();
    URL.revokeObjectURL($('clipVideo').src); $('clipVideo').src = URL.createObjectURL(clip.blob);
    $('clipNote').textContent = ''; $('clip').showModal(); setBed('off', doc.mood); $('clipVideo').play().catch(() => {});
  } catch { film = null; showRec(); toast(t('failed')); }
}
$('clip').onclick = e => { if (e.target.closest('[data-close]')) $('clip').close(); };
$('clip').onclose = () => { $('clipVideo').pause(); setBed(paused ? 'off' : doc.bed, doc.mood); };
$('clipAgain').onclick = () => { $('clip').close(); record(); };
$('clipSave').onclick = async () => {
  $('clipNote').textContent = '';
  try { await handOver(clip.blob, 'paper-marbles.' + clip.ext); $('clipNote').textContent = t('saved'); }
  catch (err) {
    if (err.name === 'AbortError' || err.code === 'declined') return;
    $('clipNote').textContent = t(err.message === 'nosave' || /unavailable|not_granted|capability/.test(err.code) ? 'nosave' : 'failed');
  }
};
// 改过几次、又安静地听了一阵，多半是满意了，这时提议录下来（只提一次）
let calmSince = 0, lastEdits = 0;
function suggest(now) {
  if (edits !== lastEdits || hands.size || paused) { lastEdits = edits; calmSince = now; return; }
  if (tour || film || edits < 4 || now - calmSince < 15000 || load('filmed', false) || document.querySelector('dialog[open]') || !canRecord()) return;
  store('filmed', true); toast(t('nice'), t('recordIt'), record, 9000);
}

/* ---------- 新手教程：每一步都真的动手，做到了才往下走 ---------- */
const STEPS = ['heard', 'tilt', 'second', 'voice', 'mover', 'end'], LAST = STEPS.length - 1;
function startTour() {
  const kept = doc.pieces.length > 1 && (!!returning || !!guest || load('toured', false));
  if (kept && !saveWork()) return; // 存不下就不开始，免得弄丢原来的机关
  tour = { kept, at: 0, heard: new Set() };
  const before = snapState();
  open(JSON.stringify({ ...doc, stage: undefined, bpm: 92, snap: true, bed: 'off', pieces: [{ id: 1, k: 'cloud', x: -46, y: 40, a: 0, s: 30, c: 1, every: 2, phase: 0 }] }));
  mark(before); if (paused) $('pause').click();
  $('toast').classList.remove('on'); drawCoach();
}
function drawCoach() {
  $('coach').hidden = !tour;
  for (const e of document.querySelectorAll('.lure')) e.classList.remove('lure');
  if (!tour) return;
  $('coach').firstElementChild.textContent = t('t' + (tour.at + 1));
  $('dots').innerHTML = STEPS.map((_, i) => `<i class="${i <= tour.at ? 'on' : ''}"></i>`).join('');
  $('coachSkip').textContent = t(tour.at === LAST ? 'finish' : 'skip');
  if ((tour.at === 0 || tour.at === 2) && shelf !== 'singers') openShelf('singers');
  if (tour.at === 4) for (const e of shelf === 'movers' ? $('tray').querySelectorAll('[data-k=shower],[data-k=wind],[data-k=ripple],[data-k=bee]') : [$('shelf-movers')]) e.classList.add('lure');
  if (tour.at === 0) $('tray').querySelector('[data-k=bar]').classList.add('lure');
  if (tour.at === 2) $('tray').querySelector('[data-k=bell]').classList.add('lure');
  if (tour.at === LAST) for (const id of ['idea', 'rec']) $(id).classList.add('lure');
}
function step(what) {
  if (!tour || tour.wait || STEPS[tour.at] !== what) return;
  tour.wait = true; const mine = tour;
  setTimeout(() => { if (tour !== mine) return; tour.at++; tour.wait = false; tour.ghost = null; drawCoach(); }, 700);
}
function endTour() { if (!tour) return; const { kept } = tour; tour = null; drawCoach(); store('toured', true); if (kept) toast(t('kept'), null, null, 5000); }
$('coachSkip').onclick = endTour;
// 半透明的示范：从盒子飞到该放的位置
function drawGhost(now) {
  if (!tour || tour.wait || carrying || (tour.at !== 0 && tour.at !== 2)) return;
  if (!tour.ghost || now - tour.checked > 500) {
    tour.checked = now;
    if (tour.at === 0) { const c = doc.pieces.find(p => p.k === 'cloud'); tour.ghost = c && { k: 'bar', x: c.x + 6, y: 250, a: .28, s: 46, c: 0 }; }
    else {
      // 算出小球下一段会经过哪里
      const c = doc.pieces.find(p => p.k === 'cloud'), w = new World({ pieces: doc.pieces.filter(p => !isMover(p)), bpm: doc.bpm, half: view.half }), b = c && w.drop(c.x, c.y + 16);
      let hit = null; w.onHit = () => { hit = b.y; };
      tour.ghost = null;
      for (let i = 0; b && i < RATE * 8 && b.dead === undefined; i++) { w.step(); if (hit && b.vy > 0 && b.y > Math.min(hit + 130, 500)) { tour.ghost = { k: 'bell', x: b.x, y: b.y + 24, a: 0, s: 20, c: 3 }; break; } }
    }
  }
  const e = tour.ghost; if (!e) return;
  const n = calm.matches ? 1 : clamp((now % 2400) / 1300, 0, 1), q = n * n * (3 - 2 * n), from = { x: (e.k === 'bar' ? -.58 : -.3) * view.half, y: H - 10 };
  g.save(); g.setLineDash([6, 6]); g.lineWidth = 2.5; g.strokeStyle = doc.mood === 'night' ? '#fff8ea' : MOODS[doc.mood].ink; g.beginPath(); g.ellipse(e.x, e.y, e.s + 14, e.k === 'bar' ? 26 : e.s + 14, e.a, 0, 7); g.stroke(); g.restore();
  g.save(); g.globalAlpha = .6; drawPiece(g, { ...e, id: 3, x: from.x + (e.x - from.x) * q, y: from.y + (e.y - from.y) * q, a: e.a * q }, doc.mood); g.restore();
}

/* ---------- 语言 ---------- */
function speak(l = getLang()) {
  setLang(l); store('lang', l);
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : l; document.title = t('title');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-a]')) e.setAttribute('aria-label', t(e.dataset.a));
  $('pause').setAttribute('aria-label', t(paused ? 'play' : 'pause'));
  for (const id of ['helloLangs', 'sheetLangs']) $(id).innerHTML = Object.entries(LANGS).map(([k, n]) => `<button role="radio" id="${id}-${k}" lang="${k}" data-l="${k}" aria-checked="${k === l}">${n}</button>`).join('');
  drawTray(); drawSheet(); drawCoach(); if (picked && !isMover(picked)) drawVoices(); showRec();
}
for (const id of ['helloLangs', 'sheetLangs']) $(id).onclick = e => { const l = e.target.dataset.l; if (!l) return; speak(l); layout(); $(`${id}-${l}`).focus(); };
$('replay').onclick = () => { $('sheet').close(); startTour(); };

let toastTimer;
function toast(text, action, fn, ms = 3600) {
  $('toast').textContent = text;
  // 快速拖动后浏览器会吞掉 click，所以按钮也听抬手
  if (action) { const b = document.createElement('button'); b.textContent = action; let used = false; b.onclick = b.onpointerup = () => { if (used) return; used = true; $('toast').classList.remove('on'); fn(); }; $('toast').append(b); }
  $('toast').classList.add('on'); clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms);
}
let tipped = false;
function tip() { if (!tipped) { tipped = true; $('toast').classList.remove('on'); if (guest?.kept) toast(t('kept'), null, null, 6000); else if (returning && load('toured', false) && !load('movers', false)) toast(t('news'), null, null, 6000); store('movers', true); } }

/* ---------- 每一帧 ---------- */
let then = performance.now(), debt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - then) / 1000); then = now;
  if (!paused && (film || !document.querySelector('dialog[open]:not(#hello)'))) { debt += dt * RATE; while (debt >= 1) { world.step(); debt--; } world.flush(); }
  const seen = world.n - lag();
  queue = queue.filter(h => {
    if (h.q > seen) return true;
    if (h.emit) { kick(h.p.id, now); return false; }
    if (h.land) {
      const key = Math.round(h.x / 18), f = flowers.get(key) ?? { x: key * 18, grow: 0, c: h.c };
      f.goal = Math.min(1, (f.goal ?? 0) + (h.wet ? .05 : .14)); if (!h.wet) f.c = h.c; f.seen = now; flowers.set(key, f);
    } else {
      kick(h.p.id, now, h);
      if (tour) { tour.heard.add(h.p.id); step('heard'); if (tour.at === 2 && doc.pieces.filter(p => tour.heard.has(p.id)).length > 1) step('second'); }
      if (!calm.matches && bits.length < 120) bits.push(...sparks(h));
    }
    return false;
  });
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(scene, 0, 0);
  g.setTransform(view.r * view.k, 0, 0, view.r * view.k, view.cx * view.r, view.oy * view.r);
  for (const [key, f] of flowers) {
    if (now - f.seen > 14000) f.goal = 0;
    f.grow += (f.goal - f.grow) * dt * 2.5;
    if (f.goal === 0 && f.grow < .02) flowers.delete(key);
    else drawFlower(g, f.x, f.grow, f.c, doc.mood, calm.matches ? 0 : Math.sin(now / 900 + f.x));
  }
  for (const w of world.waves) drawWave(g, w, (seen - w.born) / RATE, doc.mood);
  for (const b of world.balls) if (!b.wet && b.hist.length > 8) {
    g.fillStyle = MOODS[doc.mood].c[b.c];
    const h = b.hist[0], end = (b.trail ??= []).at(-1);
    if (!end || Math.hypot(h[0] - end[0], h[1] - end[1]) > 15) { b.trail.push(h); if (b.trail.length > 9) b.trail.shift(); }
    b.trail.forEach(([x, y], i) => { g.globalAlpha = (i + 1) / 14; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }); g.globalAlpha = 1;
  }
  if (picked) { const p = picked; g.save(); g.strokeStyle = MOODS[doc.mood].ink; if (doc.mood === 'night') g.strokeStyle = '#fff8ea'; g.lineWidth = 2; g.setLineDash([5, 6]); g.beginPath(); if (p.k === 'bar') { const [a, b] = handles(p); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
    else if (p.k === 'shower') for (const s of [-1, 1]) { g.moveTo(p.x + s * p.s, p.y + 24); g.lineTo(p.x + s * p.s, FLOOR); }
    else if (p.k === 'wind') { g.translate(p.x, p.y); g.rotate(p.a); g.moveTo(24, -BAND); g.lineTo(p.s, -BAND); g.lineTo(p.s, BAND); g.lineTo(24, BAND); }
    else g.arc(p.x, p.y, p.k === 'ripple' || p.k === 'bee' ? p.s : p.s + (p.k === 'cloud' ? 12 : 20), 0, 7);
    g.stroke(); g.restore(); }
  for (const p of doc.pieces) {
    const last = hitAt.get(p.id);
    drawPiece(g, p, doc.mood, { angle: p.k === 'wheel' ? wheelAngle(p, seen, doc.bpm) : p.k === 'bee' ? beeAt(p, seen, doc.bpm)[2] : 0, flap: calm.matches ? 0 : Math.sin(now / 22), since: calm.matches || !last ? 9 : (now - last.at) / 1000, hit: last?.h });
  }
  if (picked) for (const h of handles(picked)) { g.fillStyle = 'rgba(38,10,34,.26)'; g.beginPath(); g.arc(h.x + 2, h.y + 3, 10, 0, 7); g.fill(); g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(h.x, h.y, 10, 0, 7); g.fill(); g.fillStyle = '#c92f1c'; g.beginPath(); g.arc(h.x, h.y, 5, 0, 7); g.fill(); }
  for (const b of world.balls) { const h = b.hist[0]; if (b.wet) { if (h && world.n - b.born > lag()) drawRain(g, h[0], h[1], b.c, doc.mood); continue; } if (world.n - b.born > lag()) drawBall(g, h[0], h[1], b.c, doc.mood, Math.min(1, (world.n - b.born - lag()) / 24)); }
  bits = bits.filter(b => drawSpark(g, b, dt, doc.mood));
  drawGhost(now); suggest(now);
  if (film) { film.draw(); const s = (now - film.since) / 1000; $('rec').lastElementChild.textContent = clock(s); if (s > LONGEST) film.stop(); }
}

/* ---------- 开始 ---------- */
dress(); speak(); layout();
// 第一次打开时只有四件，安静简单；按这块屏幕的宽度现搭，保证每件都会响
if (!returning) doc.pieces = inventBest(11, { want: 4, half: view.half, bpm: doc.bpm });
reset(); setBed(doc.bed, doc.mood);
const gift = accept();
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { film?.stop(); sleep(); } else if (tipped) wake();
  then = performance.now();
});
if (load('toured', false)) { if (!$('toast').classList.contains('on')) toast(t(gift ? 'giftTap' : gift === false ? 'badLink' : 'tapSound'), null, null, 0); }
else {
  const c = $('helloArt').getContext('2d');
  drawScene(c, 640, 300, { k: 1.25, cx: 250, oy: -480 }, 'sunny'); c.scale(1.6, 1.6);
  [{ k: 'cloud', x: 70, y: 40, c: 3 }, { k: 'bar', x: 105, y: 128, a: .3, s: 46, c: 0 }, { k: 'shroom', x: 205, y: 130, s: 27, c: 1 }, { k: 'star', x: 318, y: 48, s: 17, c: 1 }, { k: 'bell', x: 330, y: 135, s: 20, c: 3 }].forEach((p, i) => drawPiece(c, { a: 0, s: 30, id: i + 2, ...p }, 'sunny'));
  drawBall(c, 84, 84, 1, 'sunny', 1.3); drawBall(c, 160, 82, 0, 'sunny', 1.3);
  if (gift) { // 朋友发来的：先听，再决定要不要学
    $('hello').querySelector('p').dataset.t = 'gift'; $('skipTour').dataset.t = 'listen';
    $('startTour').before($('skipTour')); $('skipTour').className = 'main'; $('startTour').className = ''; speak();
  }
  $('hello').showModal();
  $('startTour').onclick = () => { $('hello').close('tour'); startTour(); };
  $('skipTour').onclick = () => $('hello').close();
  $('hello').onclose = () => { if ($('hello').returnValue !== 'tour') store('toured', true); };
}
requestAnimationFrame(frame);
if (!framed && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

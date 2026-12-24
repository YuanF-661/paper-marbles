// 全部声音实时合成，没有采样文件，离线可用。
import { midi } from './engine.js';
import { Mixer } from './mix.js';

// p 泛音：[频率倍数, 音量, 衰减秒数]；off 音阶上移几级；bend 起音滑音；type 波形；rise 起音秒数
// make 是另写的特殊声音
const TONES = {
  marimba: { p: [[1, 1.1, .26], [3.98, .3, .09], [9.9, .1, .03]], tap: .5, wet: .18 },
  kalimba: { p: [[1, 1, .5], [2.01, .12, .3], [5.42, .16, .07]], tap: .35, wet: .25 },
  musicbox: { p: [[2, .55, .7], [4.02, .22, .4], [6.8, .13, .2]], tap: .06, wet: .4 },
  handpan: { p: [[1, .85, .9], [2, .3, .7], [3, .1, .4], [.5, .16, .6]], tap: .1, wet: .45 },
  harp: { p: [[1, .8, .45], [2, .4, .3], [3, .2, .2], [4, .12, .12]], tap: .15, wet: .35 },
  guzheng: { p: [[1, .6, .5], [2, .45, .36], [3, .32, .26], [4, .2, .18], [5, .14, .13], [7, .07, .08]], tap: .3, wet: .3, bend: 1.025 },
  glass: { p: [[2, .4, 1], [5.52, .13, .5], [10.7, .05, .2]], wet: .55, rise: .012 },
  flute: { p: [[1, .75, .3], [2, .16, .24], [3, .05, .18]], wet: .45, rise: .06, air: .05 },
  bubble: { p: [[1, 1, .055], [2, .2, .03]], wet: .3, bend: 2.1, off: 3 },
  chip: { p: [[1, .28, .13]], type: 'square', wet: .15 },
  boing: { p: [[.5, 1, .22], [1, .3, .14]], wet: .2, bend: 1.7, off: -2 },
  tom: { p: [[.25, 1.7, .11], [.56, .4, .05]], tap: .9, wet: .12, bend: .55, off: -3 },
  kick: { p: [[.125, 2.2, .15], [.25, .5, .05]], tap: .5, wet: .08, bend: .3 },
  wood: { p: [[2, .9, .035], [3.1, .4, .02]], tap: .8, wet: .2 },
  choir: { make: choir, wet: .55 },
  cat: { make: cat, wet: .25 },
  clap: { make: clap, wet: .25 },
  shaker: { make: shaker, wet: .12 },
};
export const VOICES = Object.keys(TONES);
export const STYLES = ['note', 'chord', 'arp', 'echo'];
export const BEDS = ['off', 'pad', 'rain', 'waves'];
const hz = m => 440 * 2 ** ((m - 69) / 12);

function noise(ctx, secs, shape = () => 1, ch = 1) {
  const b = ctx.createBuffer(ch, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length); }
  return b;
}
function makeRig(ctx) {
  const dry = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver(), sum = ctx.createGain(), limit = ctx.createDynamicsCompressor(), under = ctx.createGain();
  const shelf = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor();
  const set = (n, o) => Object.entries(o).forEach(([k, v]) => { n[k].value = v; });
  room.buffer = noise(ctx, 2, x => (1 - x) ** 4, 2);
  shelf.type = 'highshelf'; set(shelf, { frequency: 3200, gain: 0 }); low.type = 'highpass'; set(low, { frequency: 45, Q: .5 });
  // 先温和地把整体粘在一起，最后一级只防爆音
  set(glue, { threshold: -20, knee: 14, ratio: 2.2, attack: .025, release: .28 });
  set(limit, { threshold: -5, knee: 3, ratio: 18, attack: .002, release: .12 });
  under.gain.value = .9; under.connect(limit); // 背景声不过前面那级压缩，不然会被自动抬响
  dry.connect(sum); wet.connect(room).connect(sum); sum.connect(low).connect(shelf).connect(glue).connect(limit); limit.connect(ctx.destination);
  return { ctx, dry, wet, limit, under, shelf, mix: new Mixer(), count: 0, live: 0, tap: noise(ctx, .03, x => (1 - x) ** 3), hiss: noise(ctx, 3) };
}
const filter = (ctx, type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

/* 特殊声音：往 out 里写，返回 [最后结束的声源, 结束时间] */
function choir({ ctx }, out, f, t) {
  const g = ctx.createGain(), end = t + 1.5; let o;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .1); g.gain.setTargetAtTime(0, t + .35, .28);
  for (const [q, v] of [[650, 1], [1080, .55], [2700, .12]]) { const b = filter(ctx, 'bandpass', q, 5), k = ctx.createGain(); k.gain.value = v; g.connect(b).connect(k).connect(out); }
  for (const cents of [-9, 0, 8]) { o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents; o.connect(g); o.start(t); o.stop(end); }
  return [o, end];
}
function cat({ ctx }, out, f, t) {
  while (f < 420) f *= 2; while (f > 900) f /= 2;
  const o = ctx.createOscillator(), g = ctx.createGain(), a = filter(ctx, 'bandpass', 900, 3), end = t + .55;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f, t + .12); o.frequency.setValueAtTime(f, t + .24); o.frequency.linearRampToValueAtTime(f * .72, t + .5);
  a.frequency.setValueAtTime(700, t); a.frequency.linearRampToValueAtTime(2100, t + .16); a.frequency.linearRampToValueAtTime(750, t + .48);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.75, t + .06); g.gain.setValueAtTime(.65, t + .24); g.gain.linearRampToValueAtTime(0, t + .52);
  o.connect(a).connect(g).connect(out); o.start(t); o.stop(end);
  return [o, end];
}
function burst({ ctx, hiss }, out, t, type, f, q, amp, decay) {
  const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = hiss;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + .002); g.gain.setTargetAtTime(0, t + .002, decay);
  n.connect(filter(ctx, type, f, q)).connect(g).connect(out); n.start(t, Math.random() * 2); n.stop(t + decay * 8);
  return [n, t + decay * 8];
}
function clap(rig, out, f, t) { burst(rig, out, t, 'bandpass', 1300, 1.2, 1.1, .008); burst(rig, out, t + .012, 'bandpass', 1300, 1.2, 1, .008); return burst(rig, out, t + .026, 'bandpass', 1300, 1.2, 1.3, .05); }
function shaker(rig, out, f, t) { burst(rig, out, t, 'highpass', 5200, .7, .35, .02); return burst(rig, out, t + .05, 'highpass', 6500, .7, .5, .035); }

// touch：cut 亮度（低通频率），rise 起音，len 余音长短，wet 混响多少，trem 颤动
function tone(rig, name, m, vel, when, pan, touch = {}) {
  if (rig.cap && rig.live > rig.cap) return; // 太热闹时少发几个音，免得手机卡顿
  const { ctx } = rig, v = TONES[name], t = Math.max(when, ctx.currentTime), f = hz(m), long = (72 / m) ** 1.6 * (touch.len ?? 1);
  const out = ctx.createGain(), send = ctx.createGain(), side = ctx.createStereoPanner?.(), soft = filter(ctx, 'lowpass', Math.min(18000, touch.cut ?? 18000), .4);
  out.gain.value = .3 * vel; send.gain.value = v.wet * (touch.wet ?? 1); out.connect(soft);
  if (side) { side.pan.value = pan; soft.connect(side).connect(rig.dry); } else soft.connect(rig.dry);
  soft.connect(send).connect(rig.wet);
  if (touch.trem) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = touch.trem; g.gain.value = .3 * vel * .45; o.connect(g).connect(out.gain); o.start(t); o.stop(t + 3); }
  let last, end = 0;
  if (v.make) [last, end] = v.make(rig, out, f, t);
  else for (const [ratio, amp, decay] of v.p) {
    const q = f * ratio;
    if (q > 15000) continue;
    const o = ctx.createOscillator(), g = ctx.createGain(), d = decay * long, rise = Math.max(v.rise ?? .003, touch.rise ?? 0), stop = t + rise + d * 7;
    if (v.type) o.type = v.type;
    o.frequency.setValueAtTime(v.bend ? q / v.bend : q, t);
    if (v.bend) o.frequency.exponentialRampToValueAtTime(q, t + (v.bend > 1 ? .13 : .05));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + rise); g.gain.setTargetAtTime(0, t + rise, d);
    o.connect(g).connect(out); o.start(t); o.stop(stop);
    if (stop > end) { end = stop; last = o; }
  }
  if (v.air) burst(rig, out, t, 'bandpass', f * 2, 2, v.air * 4, .1);
  if (v.tap && !(touch.rise > .01)) {
    const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = rig.tap; g.gain.value = v.tap;
    n.connect(filter(ctx, 'bandpass', 1500)).connect(g).connect(out); n.start(t);
  }
  rig.live++;
  if (last) last.onended = () => { rig.live--; out.disconnect(); soft.disconnect(); send.disconnect(); side?.disconnect(); };
}

function whoosh({ ctx, hiss, dry }, t, x) {
  t = Math.max(t, ctx.currentTime);
  const n = ctx.createBufferSource(), f = filter(ctx, 'bandpass', 380, .9), g = ctx.createGain(); n.buffer = hiss;
  f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(950, t + .35); f.frequency.linearRampToValueAtTime(420, t + .9);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075, t + .3); g.gain.linearRampToValueAtTime(0, t + .95);
  n.connect(f).connect(g).connect(dry); n.start(t, Math.random()); n.stop(t + 1); n.onended = () => g.disconnect();
}

// 一次碰撞 → 声音。snd 是音色，how 是演奏方式，sixteenth 是十六分音符的秒数
const REACH = { bell: 5, wheel: -2 };
function sound(rig, e, mood, when, sixteenth) {
  if (e.gust) return whoosh(rig, when, e.x);
  const { ctx, mix } = rig, now = Math.max(when, ctx.currentTime), q = mix.take(e, now, rig.count);
  // 越热闹，高频压得越低
  rig.shelf.gain.setTargetAtTime(-7 * q.crowd, now, .35);
  rig.under.gain.setTargetAtTime(.9 * (1 - .45 * q.crowd), now, .6); // 背景声也往后退
  const name = TONES[e.snd] ? e.snd : 'marimba', base = e.d + (REACH[e.k] ?? 0) + (TONES[name].off ?? 0);
  const pan = Math.max(-.65, Math.min(.65, (e.x ?? 0) / 240)), v = e.v * q.gain * (e.k === 'bar' || e.k === 'drum' ? 1 : .8);
  const go = (step, vel, at, touch) => {
    const { m, twin } = mix.settle(d => midi(mood, d), base + step, now + at);
    tone(rig, name, m, vel * twin, now + at, pan, { ...touch, cut: touch.cut * q.bright, len: (touch.len ?? 1) * q.len, wet: (touch.wet ?? 1) * q.wet });
  };
  const s = sixteenth, i = e.i ?? 0;
  // 每种触发有自己的手感
  if (e.by === 'rain') return go([5, 7, 5, 9][i % 4], v * 1.5, 0, { cut: 5200, len: .32, wet: 1.5 }); // 高八度，短，像水滴
  if (e.by === 'wind') { // 被吹得来回晃：几下越来越轻的摇响，起音软
    const list = q.thin ? [[0, .8, 0]] : [[0, .75, 0], [1, .42, s * .62], [0, .3, s * 1.45], [2, .16, s * 2.5]];
    return list.forEach(([step, k, at]) => go(step, v * k, at, { cut: 1900 + 4200 * e.v, rise: .022, len: .85, wet: 1.6 }));
  }
  if (e.by === 'ripple') { // 共鸣：慢慢浮上来，带颤动，低八度托着
    go(0, v * .95, 0, { cut: 1500 + 5000 * e.v, rise: .07, len: 1.7, wet: 1.8, trem: 5.2 });
    if (!q.thin) go(-5, v * .4, .02, { cut: 1100, rise: .11, len: 1.5, wet: 1.4 });
    return;
  }
  if (e.by === 'bee') { // 翅膀扑过：很快的三连颤音
    const list = q.thin ? [[0, .8, 0]] : [[0, .7, 0], [1, .42, s / 2], [0, .62, s]];
    return list.forEach(([step, k, at]) => go(step, v * k, at, { cut: 6500, len: .42, wet: .6 }));
  }
  // 小球：撞得越重越亮、余音越长；很重时带出一点高音
  const hard = { cut: 900 + 15000 * e.v ** 1.7, len: .6 + .55 * e.v };
  if (e.how === 'chord') (q.thin ? [0, 4] : [0, 2, 4]).forEach((k, j) => go(k, v * .6, j * .012, hard));
  else if (e.how === 'arp') (q.thin ? [0, 4] : [0, 2, 4, 5]).forEach((k, j) => go(k, v * (.75 - j * .08), j * s, hard));
  else if (e.how === 'echo') (q.thin ? [1, .4] : [1, .5, .27, .14]).forEach((k, j) => go(0, v * k, j * s * 3, hard));
  else go(0, v, 0, hard);
  if (e.v > .82 && !q.thin) go(5, v * .16, .004, { cut: 9000, len: .5 });
}

/* 背景声：一直响着的一层，返回停止函数 */
function layBed(rig, name, mood, t = rig.ctx.currentTime) {
  const { ctx } = rig, out = ctx.createGain(), src = [];
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + 1.5); out.connect(rig.under);
  const lfo = (param, f, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = depth; o.connect(g).connect(param); o.start(t); src.push(o); };
  if (name === 'pad') [-5, -2, 0, 2, 4].forEach((d, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = hz(midi(mood, d) - 12); o.detune.value = i * 3 - 6;
    g.gain.value = .022; lfo(g.gain, .05 + i * .021, .016); o.connect(g).connect(out); o.start(t); src.push(o);
  });
  else {
    const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = rig.hiss; n.loop = true;
    if (name === 'rain') { g.gain.value = .035; lfo(g.gain, .07, .008); n.connect(filter(ctx, 'highpass', 900, .5)).connect(filter(ctx, 'lowpass', 7000, .5)).connect(g); }
    else { const low = filter(ctx, 'lowpass', 520, .6); g.gain.value = .085; lfo(g.gain, .085, .07); lfo(low.frequency, .085, 300); n.connect(low).connect(g); }
    g.connect(out); n.start(t); src.push(n);
  }
  return (e = ctx.currentTime) => { out.gain.cancelScheduledValues(e); out.gain.setTargetAtTime(0, e, .3); src.forEach(s => s.stop(e + 2)); setTimeout(() => out.disconnect(), 2500); };
}

let rig, bed = { key: 'off' };
export const awake = () => rig?.ctx.state === 'running';
export const sleep = () => rig?.ctx.suspend().catch(() => {});
export function setBed(name, mood) {
  const key = name === 'pad' ? name + mood : name;
  bed.name = name; bed.mood = mood;
  if (!rig || bed.key === key) return;
  bed.stop?.(); bed.key = key; bed.stop = name === 'off' ? null : layBed(rig, name, mood);
}
// 必须在用户手势里调用；iOS 来电或切后台后也靠它恢复
export function wake() {
  if (!rig) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    rig = makeRig(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }));
    rig.cap = 48;
    if (bed.name) setBed(bed.name, bed.mood);
  }
  if (rig.ctx.state !== 'running') rig.ctx.resume().catch(() => {});
}
export const setCount = n => { if (rig) rig.count = n; };
export function ring(e, mood, bpm, delay = 0) { if (awake()) sound(rig, e, mood, rig.ctx.currentTime + Math.max(0, delay), 15 / bpm); }
// 录视频用：把总输出另接一路
export function tee() {
  wake();
  const d = rig.ctx.createMediaStreamDestination(); rig.limit.connect(d);
  return { tracks: d.stream.getAudioTracks(), close: () => rig.limit.disconnect(d) };
}

// beds：[{ t, mood }] 可以让背景声中途换心情；事件自带 mood 时以它为准
export async function renderWav(events, { mood, bpm, bed: under, beds, count = 0, gain }, secs) {
  const rate = 44100, off = new OfflineAudioContext(2, rate * (secs + 3), rate), r = makeRig(off);
  r.count = count;
  if (under && under !== 'off') (beds ?? [{ t: 0, mood }]).forEach((b, i, all) => { const stop = layBed(r, under, b.mood, b.t); if (all[i + 1]) stop(all[i + 1].t); });
  // 每次只排接下来一秒的音，响完的随时拆掉，长而热闹的曲子也能很快算完
  const list = [...events].sort((x, y) => x.t - y.t); let at = 0;
  const feed = until => { while (at < list.length && list[at].t < until) { const e = list[at++]; sound(r, e, e.mood ?? mood, e.t + .02, 15 / bpm); } };
  if (off.suspend) { feed(1.2); for (let k = 1; k < secs; k++) off.suspend(k).then(() => { feed(k + 1.2); off.resume(); }); } else feed(Infinity);
  const buf = await off.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1);
  let peak = .001;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const d = new DataView(new ArrayBuffer(44 + L.length * 4)), str = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); d.setUint32(4, 36 + L.length * 4, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true);
  d.setUint32(24, rate, true); d.setUint32(28, rate * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, L.length * 4, true);
  const k = (gain ?? .89 / peak) * 32767; // 不给 gain 就自动顶到合适的音量
  for (let i = 0; i < L.length; i++) { const cap = v => Math.max(-32767, Math.min(32767, v * k)); d.setInt16(44 + i * 4, cap(L[i]), true); d.setInt16(46 + i * 4, cap(R[i]), true); }
  return new Blob([d], { type: 'audio/wav' });
}

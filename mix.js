// 自动混音：听着场上有多热闹，越热闹就越收敛，让主旋律一直清楚、不吵。
// 纯计算，只看事件和时间，所以现场播放和离线导出的结果一样。
const WEIGHT = { ball: 1, ripple: .7, wind: .55, bee: .5, rain: .3 }; // 每种触发占多少“热闹”
const YIELD = { ball: .12, ripple: .42, wind: .5, bee: .52, rain: .62 }; // 热闹时各自让出多少音量，小球是主角，让得最少
export class Mixer {
  constructor() { this.t = 0; this.act = 0; this.crowd = 0; this.tired = new Map(); this.heard = []; }
  // 登记一次触发，返回这一下该怎么发声
  take(e, t, count = 0) {
    const by = WEIGHT[e.by] ? e.by : 'ball', gone = Math.max(0, t - this.t);
    this.t = Math.max(this.t, t);
    this.act = this.act * Math.exp(-gone / 1.8) + WEIGHT[by] * (.4 + .6 * e.v) * (e.how === 'chord' || e.how === 'arp' ? 1.6 : 1);
    // 声音密度是主要依据，纸片件数再提前垫一点
    const busy = 1 - Math.exp(-Math.max(0, this.act - 3) / 6), full = Math.max(0, Math.min(.35, (count - 10) / 50));
    this.crowd = Math.max(busy, full);
    // 同一片纸连着响会越来越轻，免得一直敲同一个音
    const was = this.tired.get(e.id) ?? { n: 0, t }, n = was.n * Math.exp(-Math.max(0, t - was.t) / 1.1);
    this.tired.set(e.id, { n: n + 1, t });
    const c = this.crowd;
    return { crowd: c, gain: (1 - .42 * c) * (1 - YIELD[by] * c) / (1 + .3 * n), wet: 1 - .55 * c, len: 1 - .5 * c, bright: 1 - .5 * c, thin: c > .5 };
  }
  // 避开打架的音：刚响过相差半音的音就挪一级；同一时刻的同一个音只留一份力气
  settle(pitch, d, t) {
    this.heard = this.heard.filter(h => t - h.t < .6);
    if (this.crowd > .3 && this.heard.some(h => [1, 11].includes(Math.abs(h.m - pitch(d)) % 12))) d -= 1;
    const m = pitch(d), twin = this.heard.some(h => h.m === m && Math.abs(h.t - t) < .03);
    this.heard.push({ m, t });
    return { m, twin: twin ? .35 : 1 };
  }
}

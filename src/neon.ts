// The arcade after dark, which in here is always: blacklight, neon, lasers, a light-up dance floor and a wolf on the decks.
// Nothing strobes. Lights swell on the beat, about twice a second, and hold still for anyone who has asked for less motion.
import type { World } from './scene';
import { ell, rect, sign, type Ctx } from './art';
import * as sfx from './sound';

type Img = Phaser.GameObjects.Image;
const still = matchMedia('(prefers-reduced-motion: reduce)'), HUES = [0xff3fa4, 0x35e8ff, 0xb6ff3c, 0xffd23c, 0xa66bff], CSS = ['#ff3fa4', '#35e8ff', '#b6ff3c', '#ffd23c', '#a66bff'];
const W = 640, H = 328;
export const FLOOR = { x: 180, y: 238, cols: 7, rows: 4, w: 16, h: 13 }, BALL = { x: 320, y: 64 };

/** A bent glass tube: a wide haze, a band of color and a hot white middle. */
const tube = (g: Ctx, c: string, ...pts: [number, number][]) => {
  const dots: [number, number][] = []; pts.slice(1).forEach(([x, y], i) => { const [a, b] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b))); for (let k = 0; k <= n; k++) dots.push([Math.round(a + (x - a) * k / n), Math.round(b + (y - b) * k / n)]); });
  for (const [r, alpha] of [[5, '08'], [3, '14']] as const) for (const [x, y] of dots) ell(g, c + alpha, x, y, r, r);
  for (const [x, y] of dots) rect(g, c, x - 1, y - 1, 3, 3); for (const [x, y] of dots) rect(g, '#ffffff', x, y, 1, 1);
};
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): [number, number][] => Array.from({ length: 25 }, (_, i) => { const a = from + (to - from) * i / 24; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
export const NEON_ART: Record<string, [number, number, (g: Ctx) => void]> = {
  neonwolf: [52, 48, g => { tube(g, CSS[1], [10, 24], [8, 6], [18, 13], [34, 13], [44, 6], [42, 24], [34, 35], [26, 41], [18, 35], [10, 24]); tube(g, CSS[0], [17, 22], [21, 24]); tube(g, CSS[0], [35, 22], [31, 24]); tube(g, CSS[3], [24, 34], [28, 34], [26, 36], [24, 34]); }],
  neonmoon: [44, 44, g => { tube(g, CSS[3], ...arc(22, 22, 15, 15, .9, 5.4)); tube(g, CSS[3], ...arc(29, 18, 11, 11, 1.4, 4.7)); for (const [x, y] of [[33, 14], [37, 27], [29, 22]]) { rect(g, '#fff', x, y - 2, 1, 5); rect(g, '#fff', x - 2, y, 5, 1); } }],
  neonbolt: [30, 46, g => tube(g, CSS[2], [18, 6], [8, 24], [15, 24], [11, 40], [23, 19], [15, 19], [18, 6])],
  neonpaw: [44, 44, g => { tube(g, CSS[0], ...arc(22, 28, 9, 7, 0, 6.28)); for (const [x, y] of [[9, 19], [17, 11], [27, 11], [35, 19]]) tube(g, CSS[4], ...arc(x, y, 3, 4, 0, 6.28)); }],
  neonsign: [107, 34, g => { const w = 107; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [1, -1], [-1, 1]]) sign(g, 'GAME ON', w / 2 + dx, 10 + dy, CSS[0] + '44', 3); sign(g, 'GAME ON', w / 2, 10, '#ffd6ec', 3); tube(g, CSS[1], [4, 4], [w - 5, 4], [w - 5, 29], [4, 29], [4, 4]); }],
  // What the carpet looks like to a blacklight
  uvcarpet: [W, H, g => { for (let i = 0; i < 70; i++) { const x = 20 + (i * 197) % 600, y = 66 + (i * 89) % 246, c = CSS[i % 5] + 'bb'; if (i % 5 === 0) { ell(g, c, x, y, 6, 6); ell(g, '#000000', x, y, 4, 4); g.clearRect(x - 3, y - 3, 6, 6); rect(g, c, x - 10, y, 20, 1); } else if (i % 5 === 1) for (let k = 0; k < 22; k++) rect(g, c, x + k, Math.round(y + Math.sin(k / 3) * 4), 2, 2); else if (i % 5 === 2) { rect(g, c, x, y - 3, 1, 7); rect(g, c, x - 3, y, 7, 1); } else if (i % 5 === 3) for (let k = 0; k < 7; k++) { rect(g, c, x - k, y + k, 1, 1); rect(g, c, x + k, y + k, 1, 1); rect(g, c, x - 6 + k * 2, y + 7, 2, 1); } else { rect(g, c, x, y, 3, 3); rect(g, c, x + 7, y + 4, 2, 2); rect(g, c, x - 4, y + 7, 2, 2); } } }],
  lightpool: [96, 52, g => { for (let i = 8; i > 0; i--) ell(g, 'rgba(255,255,255,.11)', 48, 26, i * 6, Math.round(i * 3.2)); }],
  fleck: [5, 4, g => { rect(g, '#ffffff88', 0, 1, 5, 2); rect(g, '#ffffff', 1, 0, 3, 4); }],
  discoball: [26, 38, g => { rect(g, '#2a1f2d', 12, 0, 2, 14); ell(g, '#2a1f2d', 13, 25, 13, 13); for (let y = -11; y < 11; y += 3) { const w = Math.round(Math.sqrt(144 - y * y)); for (let x = -w; x < w - 1; x += 3) rect(g, ['#e8f4ff', '#9fb4d0', '#c9a6ff', '#8fe0f2', '#f6b3da'][Math.abs(x * 7 + y * 5) % 5], 13 + x, 25 + y, 2, 2); } rect(g, '#fff', 8, 18, 3, 3); }],
  djbooth: [72, 44, g => { rect(g, '#1d1822', 0, 12, 72, 32); rect(g, '#3a2f5c', 1, 13, 70, 5); for (const x of [14, 58]) { ell(g, '#0c0a10', x, 12, 11, 6); ell(g, '#ff3fa4', x, 12, 3, 2); } rect(g, '#5a5668', 29, 8, 14, 8); for (let i = 0; i < 4; i++) rect(g, CSS[i], 30 + i * 3, 10 + i % 2 * 2, 2, 3); sign(g, 'DJ FENRIS', 36, 26, '#35e8ff', 1); for (let x = 3; x < 70; x += 5) { const h = 3 + (x * 7) % 8; rect(g, CSS[x % 5], x, 42 - h, 3, h); } }],
  speaker: [26, 50, g => { rect(g, '#0c0a10', 0, 0, 26, 50); rect(g, '#3a3346', 1, 1, 24, 48); ell(g, '#0c0a10', 13, 12, 8, 8); ell(g, '#6b6480', 13, 12, 5, 5); ell(g, '#0c0a10', 13, 34, 11, 11); ell(g, '#6b6480', 13, 34, 8, 8); ell(g, '#1d1822', 13, 34, 3, 3); }],
  airhockey: [72, 44, g => { rect(g, '#0c0a10', 0, 2, 72, 30); rect(g, '#35e8ff', 1, 3, 70, 28); rect(g, '#16204a', 4, 6, 64, 22); rect(g, '#ff3fa4', 35, 6, 2, 22); ell(g, '#ff3fa4', 36, 17, 6, 6); ell(g, '#16204a', 36, 17, 4, 4); ell(g, '#b6ff3c', 15, 14, 4, 3); ell(g, '#ffd23c', 57, 20, 4, 3); ell(g, '#ffffff', 45, 12, 2, 2); for (const x of [6, 60]) rect(g, '#0c0a10', x, 32, 6, 12); }],
  pinball: [26, 52, g => { rect(g, '#0c0a10', 0, 0, 26, 52); rect(g, '#a66bff', 1, 1, 24, 15); sign(g, 'HOWL', 13, 6, '#ffd23c'); rect(g, '#1f2a5c', 2, 18, 22, 24); for (const [x, y, c] of [[8, 23, 0], [17, 22, 1], [12, 29, 2]] as const) { ell(g, CSS[c], x, y, 3, 3); rect(g, '#fff', x, y, 1, 1); } rect(g, '#ffd23c', 6, 37, 6, 2); rect(g, '#ffd23c', 14, 37, 6, 2); rect(g, '#e0e6f0', 19, 32, 2, 2); rect(g, '#ff3fa4', 2, 42, 22, 4); }],
};

export class Neon {
  private objs: Phaser.GameObjects.GameObject[] = []; private tiles: Phaser.GameObjects.Rectangle[] = []; private tubes: Img[] = []; private pools: Img[] = []; private flecks: Img[] = []; private bulbs: Phaser.GameObjects.Rectangle[] = []; private beams?: Phaser.GameObjects.Graphics; private screens: Phaser.GameObjects.Rectangle[] = []; private carpet?: Img; private ball?: Img;
  constructor(private w: World) {}
  private keep<T extends Phaser.GameObjects.GameObject>(o: T) { this.objs.push(o); return o; }
  clear() { this.objs.forEach(o => o.destroy()); this.objs = []; this.tiles = []; this.tubes = []; this.pools = []; this.flecks = []; this.bulbs = []; this.screens = []; this.beams = undefined; }
  open() {
    this.clear(); const a = this.w.add, add = (key: string, x: number, y: number, depth = 9210) => this.keep(a.image(x, y, key).setDepth(depth).setBlendMode('ADD'));
    for (let y = 0; y < FLOOR.rows; y++) for (let x = 0; x < FLOOR.cols; x++) this.tiles.push(this.keep(a.rectangle(FLOOR.x + x * FLOOR.w + 1, FLOOR.y + y * FLOOR.h + 1, FLOOR.w - 2, FLOOR.h - 2, 0xffffff).setOrigin(0).setDepth(-9)));
    this.keep(a.image(0, 0, '__WHITE').setOrigin(0).setDisplaySize(W, H).setTint(0xb3a2f6).setBlendMode('MULTIPLY').setDepth(9200)); // the blacklight
    this.carpet = add('uvcarpet', W / 2, H / 2, -8.5); this.carpet.setAlpha(.8);
    this.tubes = [add('neonpaw', 146, 26), add('neonmoon', 206, 26), add('neonsign', 320, 22), add('neonwolf', 424, 25), add('neonbolt', 478, 26), add('neonmoon', 514, 26)];
    this.pools = HUES.map(c => add('lightpool', 0, 0, 9205).setTint(c)); this.flecks = Array.from({ length: 34 }, (_, i) => add('fleck', 0, 0, 9206).setTint(HUES[i % 5]));
    for (const [cx, cy] of [[180, 78], [290, 78], [410, 72]]) for (let i = 0; i < 9; i++) this.bulbs.push(this.keep(a.rectangle(cx - 20 + i * 5, cy - 8, 3, 3, 0xffffff).setDepth(9212)));
    for (const q of this.w.zone.props) if (/^(cab|pinball)/.test(q.key)) { const big = q.key.length > 4; this.screens.push(this.keep(a.rectangle(q.x, q.y - (q.key === 'pinball' ? 21 : big ? 25 : 24), big ? 24 : 16, big ? 18 : 11, HUES[this.screens.length % 5]).setDepth(9204).setBlendMode('ADD'))); }
    this.beams = this.keep(a.graphics().setDepth(9207).setBlendMode('ADD')); this.ball = this.keep(a.image(BALL.x, 46, 'discoball').setOrigin(.5, 0).setDepth(9213));
  }
  update(time: number) {
    if (!this.beams) return; const calm = still.matches, t = calm ? 0 : time / 1000, b = calm ? 0 : sfx.beat(time), n = Math.floor(b), swell = calm ? .6 : (1 - (b - n)) ** 1.6, p = this.w.p;
    this.tiles.forEach((q, i) => { const x = i % FLOOR.cols, y = i / FLOOR.cols | 0, mode = (n >> 3) % 3, k = mode === 0 ? x + y + n : mode === 1 ? Math.round(Math.hypot(x - 3, (y - 1.5) * 1.6)) - n + 50 : x * 3 + y * 5 + n * 2, on = Math.abs(p.x - FLOOR.x - x * 16 - 8) < 9 && Math.abs(p.y - 2 - FLOOR.y - y * 13 - 6) < 8; q.setFillStyle(on ? 0xffffff : HUES[k % 5]).setAlpha(on ? 1 : .72 + swell * .28); });
    this.carpet!.setAlpha(.65 + swell * .25); this.tubes.forEach((q, i) => q.setAlpha(calm ? 1 : .78 + .22 * Math.sin(t * 2 + i * 1.7)));
    this.pools.forEach((q, i) => q.setPosition(320 + Math.sin(t * (.5 + i * .07) + i * 2.1) * 250, 200 + Math.cos(t * (.42 + i * .05) + i * 1.3) * 90).setAlpha(.32 + swell * .3));
    this.flecks.forEach((q, i) => { const a = t * .35 + i * 2.399, r = .25 + (i * 37 % 34) / 34 * .8; q.setPosition(Math.round(BALL.x + Math.cos(a) * r * 300), Math.round(190 + Math.sin(a) * r * 118)).setAlpha(.5 + .4 * Math.sin(t * 3 + i)); if (q.y < 54) q.setAlpha(0); });
    this.bulbs.forEach((q, i) => q.setFillStyle((i + n) % 3 ? 0xffd23c : 0xffffff).setAlpha((i + n) % 3 ? .55 : 1));
    this.screens.forEach((q, i) => q.setAlpha(calm ? .22 : .2 + .12 * Math.sin(t * 2.3 + i * 1.9)));
    this.ball!.setFlipX(!calm && (time / 400 | 0) % 2 > 0);
    const g = this.beams.clear();
    [[14, 46, 1], [W - 14, 46, -1]].forEach(([x, y, dir], side) => { for (let i = 0; i < 4; i++) { // fans of laser light, sweeping
      const a = .35 + i * .22 + Math.sin(t * .8 + side * 1.6) * .28, len = Math.min((H - 12 - y) / Math.sin(a), (W - 28) / Math.cos(a)), ex = x + Math.cos(a) * len * dir, ey = y + Math.sin(a) * len, c = HUES[(i + side * 2 + (n >> 4)) % 5];
      g.lineStyle(5, c, .1 + swell * .05).lineBetween(x, y, ex, ey).lineStyle(1, c, .75).lineBetween(x, y, ex, ey).fillStyle(c, .5).fillEllipse(ex, ey, 10, 5);
    } });
  }
}

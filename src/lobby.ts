// The lodge lobby comes to life: the fire, the guests wandering through, and the Pup Club shows that start up without warning.
import type { World } from './scene';
import * as sfx from './sound';

type Img = Phaser.GameObjects.Image;
type Move = 'sing' | 'wiggle' | 'parade' | 'freeze';
interface Dancer { img: Img; x: number; y: number; from: { x: number; y: number }; delay: number; kid: boolean }
const RUG = { x: 368, y: 254 }, FIRE = { x: 590, y: 200 }, DOORS = [180, 300, 436, 568, 680], LONG = 34;
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const SHOWS: { name: string; move: Move; intro: string; lines: string[]; join: string }[] = [
  { name: 'THE HOWL-ALONG', move: 'sing', intro: 'Pup Club! It’s time for THE HOWL-ALONG!', lines: ['♪ Who’s that splashing down the slide? Me and my pack, side by side! ♪', '♪ Who’s got ears and who’s got paws? Give yourselves a round of… paws! ♪', '♪ Big wolves, little wolves, way down low… take a big breath… here we go! ♪', 'AWOOOOOOOO!'], join: 'You don’t know the words. Nobody else does, either. You all hit the howl together, and the chandelier hums.' },
  { name: 'THE WOLF WIGGLE', move: 'wiggle', intro: 'Pup Club! Everybody up for THE WOLF WIGGLE!', lines: ['♪ Wiggle to the left! Wiggle to the right! ♪', '♪ Shake your tail till it’s out of sight! ♪', '♪ Ears up! Ears down! Turn yourself around! ♪', '♪ Now freeze like a… no, that’s the other one! Keep going! ♪'], join: 'You wiggle. A four-year-old stops, studies your form, and gives you one small correction. It helps.' },
  { name: 'THE PUP PARADE', move: 'parade', intro: 'Pup Club! Line up for THE PUP PARADE!', lines: ['♪ Left paw, right paw, follow the pack! ♪', '♪ Once around the rug and all the way back! ♪', '♪ Wave to the grown-ups! Wave to the fire! ♪', '♪ Knees up, pups, a little bit higher! ♪'], join: 'You fall in at the back of the line. The kid in front of you reaches back and holds your hand, like it’s nothing.' },
  { name: 'FREEZE, WOLF!', move: 'freeze', intro: 'Pup Club! Who’s ready for FREEZE, WOLF?', lines: ['♪ Dance, dance, dance, dance… ♪', 'FREEZE! …Nobody move. I see you, Theodore.', '♪ And dance, dance, dance, dance… ♪', 'FREEZE! …Wow. Like little statues. Big statue’s good, too.'], join: 'You freeze on one leg. You hold it. You hold it. The whole room claps, and you finally fall over, with honor.' },
];

export class Lobby {
  show?: { n: number; t: number; line: number; pack: Dancer[] };
  /** Seconds left of joining in. */ dancing = 0;
  private rest = 5; private last = -1; private flames: Img[] = []; private glow?: Img; private embers: { img: Img; t: number; x: number }[] = []; private notes: { img: Img; t: number; x: number; y: number }[] = [];
  private guests: { img: Img; a: number; b: number; leg: number; x: number; y: number; wait: number }[] = [];
  constructor(private w: World) {}
  private add(key: string, x: number, y: number) { return this.w.add.image(x, y, key).setOrigin(.5, 1).setDepth(y); }
  clear() {
    this.stop(); for (const q of [...this.flames, ...(this.glow ? [this.glow] : []), ...this.embers.map(e => e.img), ...this.guests.map(e => e.img), ...this.notes.map(e => e.img)]) q.destroy();
    this.flames = []; this.glow = undefined; this.embers = []; this.guests = []; this.notes = []; this.dancing = 0;
  }
  private stop() { this.show?.pack.forEach(d => d.img.destroy()); this.show = undefined; this.w.spots = this.w.spots.filter(s => s.id !== 'gw-show'); }
  open() {
    this.clear(); this.rest = 4 + Math.random() * 5;
    this.flames = [0, 1, 2].map(i => this.add('flame' + i, FIRE.x, FIRE.y - 17).setDepth(FIRE.y + .1).setVisible(!i));
    this.glow = this.w.add.image(FIRE.x, FIRE.y + 12, 'fireglow').setDepth(9200).setBlendMode('ADD').setAlpha(.3);
    this.embers = Array.from({ length: 9 }, (_, i) => ({ img: this.w.add.image(0, 0, 'ember').setDepth(FIRE.y + .2).setVisible(false), t: i / 9, x: 0 }));
    this.guests = [0, 1, 2, 3].map(i => ({ img: this.add('gw-guest' + i, -50, 0), a: 0, b: 0, leg: 3, x: -50, y: 0, wait: i * 2.5 }));
  }
  start(n: number) {
    this.stop(); this.last = n; const pack: Dancer[] = [], put = (key: string, x: number, y: number, kid: boolean, i: number) => pack.push({ img: this.add(key, -50, 0).setScale(kid ? .75 : 1), x, y, from: { x: i % 2 ? 436 : 300, y: 66 }, delay: i * .16, kid });
    ['gw-crew0', 'gw-mascot', 'gw-crew1'].forEach((k, i) => put(k, RUG.x + (i - 1) * 34, RUG.y - 24, false, i));
    for (let i = 0; i < 9; i++) put('gw-pup' + i, RUG.x + (i < 4 ? -57 + i * 38 : -76 + (i - 4) * 38), RUG.y + (i < 4 ? 4 : 24), true, i + 3);
    this.show = { n, t: 0, line: -1, pack }; this.w.ui.toast(SHOWS[n].intro); sfx.jingle();
    this.w.spots.push({ id: 'gw-show', x: RUG.x, y: RUG.y + 14, r: 46, lift: 64 });
  }
  /** What the music should be doing right now. */
  get mood(): 'lounge' | 'party' | 'hush' { const q = this.show; return !q || q.t < 3.5 || q.t > LONG - 3 ? 'lounge' : this.frozen ? 'hush' : 'party'; }
  private get frozen() { const q = this.show; return !!q && SHOWS[q.n].move === 'freeze' && (q.line === 1 || q.line === 3) && q.t < LONG - 3; }
  update(dt: number, time: number) {
    const calm = still.matches, p = this.w.p, beat = time / 1000 * 2.2; this.dancing = Math.max(0, this.dancing - dt);
    this.flames.forEach((f, i) => f.setVisible(i === (calm ? 0 : (time / 130 | 0) % 3)));
    this.glow?.setAlpha(calm ? .3 : .27 + Math.sin(time / 170) * .04 + Math.sin(time / 71) * .03);
    if (!calm) for (const e of this.embers) { e.t += dt * .55; if (e.t > 1) { e.t = 0; e.x = FIRE.x - 22 + Math.random() * 44; } e.img.setVisible(e.x > 0).setPosition(Math.round(e.x + Math.sin(e.t * 9 + e.x) * 3), Math.round(FIRE.y - 26 - e.t * 30)).setAlpha(1 - e.t); }
    const near = Math.max(0, 1 - Math.hypot(p.x - FIRE.x, p.y - FIRE.y) / 190); if (Math.random() < dt * 7 * near) sfx.crackle(near);
    // People on their way to somewhere fun: out of one door, along the wall, in at another
    for (const g of this.guests) {
      if ((g.wait -= dt) > 0) continue;
      if (g.leg > 2) { g.a = DOORS[Math.random() * DOORS.length | 0]; do g.b = DOORS[Math.random() * DOORS.length | 0]; while (g.b === g.a); g.leg = 0; g.x = g.a; g.y = 54; }
      const [tx, ty] = [[g.a, 76], [g.b, 76], [g.b, 54]][g.leg], dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), v = 34 * dt;
      if (d <= v) { g.x = tx; g.y = ty; if (++g.leg > 2) { g.wait = 2 + Math.random() * 7; g.img.setPosition(-50, 0); continue; } } else { g.x += dx / d * v; g.y += dy / d * v; }
      g.img.setPosition(Math.round(g.x), Math.round(g.y)).setDepth(g.y).setFrame((g.leg === 1 ? 2 : g.leg ? 1 : 0) * 3 + [1, 0, 2, 0][(time / 130 | 0) % 4]).setFlipX(g.leg === 1 && dx < 0);
    }
    for (const n of this.notes) { n.t -= dt; n.img.setVisible(n.t > 0).setPosition(Math.round(n.x + Math.sin(n.t * 5) * 4), Math.round(n.y - (1.6 - n.t) * 22)).setAlpha(Math.min(1, n.t)); }
    const q = this.show; if (!q) { if (!this.w.ui.busy && (this.rest -= dt) < 0) { let n = Math.random() * SHOWS.length | 0; if (n === this.last) n = (n + 1) % SHOWS.length; this.start(n); } return; }
    q.t += dt; if (q.t > LONG) { this.stop(); this.rest = 18 + Math.random() * 20; return; }
    const S = SHOWS[q.n], on = q.t > 3.5 && q.t < LONG - 3, line = on ? Math.min(3, (q.t - 3.5) / ((LONG - 6.5) / 4) | 0) : q.line;
    if (line !== q.line) { q.line = line; if (!this.w.ui.busy && Math.hypot(p.x - RUG.x, p.y - RUG.y) < 190) this.w.ui.toast(S.lines[line], true); if (S.move === 'sing' && line === 3) sfx.howl(); }
    const end = q.t > LONG - 3 ? q.t - (LONG - 3) : 0;
    q.pack.forEach((d, i) => {
      const k = Math.min(1, Math.max(0, end ? 1 - (end - d.delay * .5) / 2 : (q.t - d.delay) / 1.6)), walk = k < 1; let { x, y } = d, dir = 0, frame = 0, flip = false, hop = 0;
      if (walk) { x = d.from.x + (d.x - d.from.x) * k; y = d.from.y + (d.y - d.from.y) * k; dir = end ? 1 : 0; frame = calm ? 0 : [1, 0, 2, 0][(time / 110 + i | 0) % 4]; }
      else if (on && !calm && !this.frozen) {
        const b = beat + (d.kid ? i * .07 : 0), up = Math.abs(Math.sin(b * Math.PI));
        if (S.move === 'sing') { x += Math.round(Math.sin(b * Math.PI / 2) * 3); hop = line === 3 ? up * 5 : up * 1.5; }
        else if (S.move === 'parade') { const a = (q.t - 3.5) * .62 - i * .5 - 1.57; x = RUG.x + Math.cos(a) * 80; y = RUG.y + 4 + Math.sin(a) * 33; const c = Math.sin(a); dir = Math.abs(c) > .45 ? 2 : Math.cos(a) > 0 ? 0 : 1; flip = c > 0; frame = [1, 0, 2, 0][(time / 110 + i | 0) % 4]; }
        else { const m = (b / 2 | 0) % 4; dir = m === 1 || m === 3 ? 2 : S.move === 'wiggle' && m === 2 && line === 2 ? 1 : 0; flip = m === 3; x += m === 1 ? 5 : m === 3 ? -5 : 0; frame = 1 + (b | 0) % 2; hop = up * 4; }
      } else if (this.frozen) { frame = 1 + i % 2; dir = i % 3 === 1 ? 2 : 0; flip = i % 2 > 0; }
      d.img.setPosition(Math.round(x), Math.round(y - hop)).setDepth(y).setFrame(dir * 3 + frame).setFlipX(flip);
    });
    if (on && !calm && !this.frozen && Math.random() < dt * 4) { const d = q.pack[Math.random() * q.pack.length | 0]; let n = this.notes.find(n => n.t <= 0); if (!n) this.notes.push(n = { img: this.w.add.image(0, 0, 'note').setDepth(9100), t: 0, x: 0, y: 0 }); n.t = 1.6; n.x = d.img.x; n.y = d.img.y - 22; }
  }
}

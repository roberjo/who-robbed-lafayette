// Mild dangers. Each one warns you first, costs one heart of dignity if it lands, then leaves.
import type Phaser from 'phaser';
import { DANGER } from './story';
import type { Zone } from './world';
import * as sfx from './sound';

type Kind = keyof typeof DANGER;
type Img = Phaser.GameObjects.Image;
interface Thing { kind: Kind; img: Img; extra?: Img; x: number; y: number; vx: number; vy: number; age: number; life: number; gone?: boolean; wait: number; leaving?: boolean }
export interface Host {
  p: { x: number; y: number }; zone: Zone; boat: boolean; night: boolean;
  sprite(key: string, x: number, y: number): Img;
  hurt(line: string, fromX: number, fromY: number): void;
  toast(line: string): void;
  viewWidth(): number;
  geeseAfraid(): boolean;
}
const CHASE = { goose: 60, raccoon: 66 } as const;

export class Hazards {
  on = true;
  list: Thing[] = [];
  private next = 14;
  private cone = 0;
  constructor(private h: Host) {}
  clear() { this.list.forEach(t => { t.img.destroy(); t.extra?.destroy(); }); this.list = []; this.next = Math.max(this.next, 8); }

  update(dt: number, storm: boolean) {
    const { h } = this;
    if (!this.on || h.zone.inside) return;
    if (storm && !h.boat && (this.cone -= dt) < 0) { this.cone = .7 + Math.random() * .9; this.drop(); }
    if ((this.next -= dt) < 0) { this.next = 22 + Math.random() * 22; this.spawn(); }
    for (const t of this.list) this.step(t, dt);
    this.list = this.list.filter(t => { if (t.gone) { t.img.destroy(); t.extra?.destroy(); } return !t.gone; });
  }
  spawn(kind?: Kind) {
    const { h } = this, p = h.p;
    kind ??= h.boat ? 'jetski' : h.zone.dangers[Math.random() * h.zone.dangers.length | 0];
    if (!kind) return;
    if (kind === 'goose' && h.night) kind = 'raccoon';
    if (kind === 'goose' && h.geeseAfraid()) return;
    const side = Math.random() > .5 ? 1 : -1, far = h.viewWidth() / 2 + 24;
    const add = (x: number, y: number, o: Partial<Thing> = {}) => { const t: Thing = { kind: kind!, img: h.sprite(kind!, x, y), x, y, vx: 0, vy: 0, age: 0, life: 10, wait: 0, ...o }; this.list.push(t); return t; };
    if (kind === 'goose' || kind === 'raccoon') add(p.x + side * Math.min(far, 190), p.y + (Math.random() - .5) * 80);
    else if (kind === 'ants') {
      let made = 0;
      for (let i = 0; i < 40 && made < 4; i++) {
        const a = Math.random() * 6.28, r = 34 + Math.random() * 60, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
        if (h.zone.grass(x, y) && !h.zone.blocked(x, y, false) && !this.list.some(t => Math.hypot(t.x - x, t.y - y) < 26)) { add(x, y, { life: 16 }); made++; }
      }
      if (!made) { this.next = 4; return; } // no grass nearby: try something else soon
    } else { // carts, robots and jet skis cross the screen at your height
      const speed = kind === 'jetski' ? 120 : 112, t = add(p.x + side * far, p.y + 2, { vx: -side * speed, wait: 1.1, life: 6 });
      t.img.setFlipX(side > 0); t.extra = h.sprite('alert', p.x + side * (h.viewWidth() / 2 - 14), p.y).setDepth(9700);
    }
    sfx.alarm(); h.toast(DANGER[kind].warn);
  }
  private drop() {
    const p = this.h.p, x = p.x + (Math.random() - .5) * 90, y = p.y + (Math.random() - .5) * 70;
    const t: Thing = { kind: 'storm', img: this.h.sprite('cone', x, y - 160).setDepth(8500), extra: this.h.sprite('shadow', x, y + 2).setDepth(-4), x, y, vx: 0, vy: 0, age: 0, life: 1.5, wait: 0 };
    this.list.push(t);
  }
  /** The action button, when nothing else is in reach. Returns true if it scared something. */
  shoo(): boolean {
    const t = this.list.find(t => (t.kind === 'goose' || t.kind === 'raccoon') && !t.leaving && Math.hypot(t.x - this.h.p.x, t.y - this.h.p.y) < 52);
    if (!t) return false;
    this.flee(t); this.h.toast((DANGER[t.kind] as { shoo: string }).shoo); sfx.select(); return true;
  }
  private flee(t: Thing) { const a = Math.atan2(t.y - this.h.p.y, t.x - this.h.p.x); t.leaving = true; t.vx = Math.cos(a) * 120; t.vy = Math.sin(a) * 90 - (t.kind === 'goose' ? 40 : 0); t.age = 0; t.life = 2.2; }

  private step(t: Thing, dt: number) {
    const p = this.h.p, d = Math.hypot(t.x - p.x, t.y - p.y);
    if (t.wait > 0) { t.wait -= dt; t.extra?.setVisible((t.wait * 8 | 0) % 2 === 0); if (t.wait <= 0) t.extra?.setVisible(false); return; }
    t.age += dt;
    if (t.kind === 'storm') {
      const k = Math.min(1, t.age / .9);
      t.extra?.setScale(.3 + k * .7);
      t.img.setPosition(t.x, t.y - (1 - k * k) * 160).setAngle(k * 300);
      if (k === 1 && t.vx === 0) { t.vx = 1; if (d < 10) this.h.hurt(DANGER.storm.hit, t.x, t.y); }
      if (t.age > t.life) t.gone = true;
      return;
    }
    if (t.kind === 'goose' || t.kind === 'raccoon') {
      if (!t.leaving) {
        const v = CHASE[t.kind], a = Math.atan2(p.y - t.y, p.x - t.x); t.vx = Math.cos(a) * v; t.vy = Math.sin(a) * v;
        if (this.h.boat || t.age > t.life) this.flee(t);
        else if (d < 11) { this.h.hurt(DANGER[t.kind].hit, t.x, t.y); this.flee(t); }
      } else if (t.age > t.life) t.gone = true;
      t.x += t.vx * dt; t.y += t.vy * dt;
      const wings = t.kind === 'goose' && t.leaving;
      t.img.setFrame(wings ? (t.age * 12 | 0) % 2 * 2 : (t.age * 7 | 0) % 2 ? 2 : 0).setFlipX(t.vx < 0).setDepth(wings ? 8400 : t.y);
      if (t.kind === 'goose' && !t.leaving) t.img.setFrame((t.age * 5 | 0) % 2);
    } else if (t.kind === 'ants') {
      if (t.age > t.life) t.gone = true;
      else if (d < 11 && !this.h.boat) { this.h.hurt(DANGER.ants.hit, t.x, t.y); t.gone = true; }
    } else {
      t.x += t.vx * dt; t.img.setDepth(t.y);
      if (Math.abs(t.x - p.x) < 17 && Math.abs(t.y - 4 - p.y) < 11) this.h.hurt(DANGER[t.kind].hit, t.x, t.y);
      const boat = t.kind === 'jetski';
      if (t.age > t.life || this.h.zone.blocked(t.x + Math.sign(t.vx) * 8, t.y - 4, boat) && t.age > .6) t.gone = true;
    }
    t.img.setPosition(Math.round(t.x), Math.round(t.y));
  }
}

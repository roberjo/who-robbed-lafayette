// The horde: who shows up, how they shuffle, and what happens when you swing at them.
import type Phaser from 'phaser';
import type { Zone } from './world';
import { BITE } from './outbreak';
import * as sfx from './sound';

type Img = Phaser.GameObjects.Image;
/** Shamblers are most of them. Joggers were training for a 5K. Linemen take some convincing. */
const KINDS = { shambler: { hp: 2, v: 34, looks: 4, at: 0 }, jogger: { hp: 1, v: 56, looks: 1, at: 4 }, lineman: { hp: 5, v: 21, looks: 1, at: 5 } } as const;
interface Zed { kind: keyof typeof KINDS; img: Img; shade: Img; x: number; y: number; vx: number; vy: number; hp: number; stun: number; age: number; down: number; aim: number; saw: boolean }
export interface HordeHost {
  p: { x: number; y: number }; zone: Zone; boat: boolean; night: boolean;
  sprite(key: string, x: number, y: number): Img;
  view(): { x: number; y: number; w: number; h: number };
  hurt(line: string, x: number, y: number): void;
  bonked(x: number, y: number): void;
}

export class Horde {
  list: Zed[] = [];
  private next = 1.5;
  constructor(private h: HordeHost) {}
  clear() { this.list.forEach(z => { z.img.destroy(); z.shade.destroy(); }); this.list = []; this.next = 2; }
  private ok(x: number, y: number) { const z = this.h.zone; return !z.blocked(x - 4, y, false) && !z.blocked(x + 4, y, false) && !z.blocked(x, y - 4, false); }

  spawn(kind?: Zed['kind'], at?: { x: number; y: number }) {
    const { h } = this, v = h.view(), r = Math.random();
    kind ??= r < .68 ? 'shambler' : r < .88 ? 'jogger' : 'lineman';
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * 6.283, d = 100 + Math.random() * 150, x = at?.x ?? h.p.x + Math.cos(a) * d, y = at?.y ?? h.p.y + Math.sin(a) * d;
      const seen = x > v.x - 8 && x < v.x + v.w + 8 && y > v.y && y < v.y + v.h + 24;
      if (!at && (seen || !this.ok(x, y) || h.zone.water(x, y))) continue;
      const K = KINDS[kind], look = 'zombie' + (K.at + (Math.random() * K.looks | 0));
      this.list.push({ kind, img: h.sprite(look, x, y), shade: h.sprite('shadow', x, y).setOrigin(.5).setDepth(-5), x, y, vx: 0, vy: 0, hp: K.hp, stun: 0, age: Math.random() * 9, down: 0, aim: Math.random() * 6.28, saw: false });
      return;
    }
  }
  update(dt: number, rush: boolean) {
    const { h } = this, p = h.p, most = rush ? 20 : h.night ? 14 : 10;
    if (!h.boat && (this.next -= dt) < 0) { this.next = rush ? .5 : .7 + Math.random() * 1.2; if (this.list.filter(z => !z.down).length < most) this.spawn(); }
    for (const z of this.list) {
      z.age += dt;
      if (z.down) { z.down += dt; z.img.setAlpha(Math.max(0, 1.6 - z.down)); continue; }
      const d = Math.hypot(p.x - z.x, p.y - z.y), K = KINDS[z.kind];
      if (z.stun > 0) { z.stun -= dt; this.slide(z, z.vx * dt, z.vy * dt); z.vx *= 1 - dt * 6; z.vy *= 1 - dt * 6; }
      else {
        const hunt = !h.boat && (rush || d < 280);
        if (hunt && !z.saw) { z.saw = true; if (Math.random() < .5) sfx.groan(); }
        if (hunt) z.aim = Math.atan2(p.y - z.y, p.x - z.x) + Math.sin(z.age * 2.1) * .35; else if (Math.random() < dt * .5) z.aim = Math.random() * 6.28;
        const v = K.v * (hunt ? 1 : .4) * (h.zone.water(z.x, z.y) ? .6 : 1);
        z.vx = Math.cos(z.aim) * v; z.vy = Math.sin(z.aim) * v;
        if (!this.slide(z, z.vx * dt, z.vy * dt)) z.aim += (hunt ? 1.2 : 2.4) * (z.age % 2 > 1 ? 1 : -1); // feel along the wall
        if (d < 10 && !h.boat) { h.hurt(BITE[Math.random() * BITE.length | 0], z.x, z.y); z.stun = .9; z.vx = -Math.cos(z.aim) * 50; z.vy = -Math.sin(z.aim) * 50; }
        const side = Math.abs(z.vx) > Math.abs(z.vy);
        z.img.setFrame((side ? 2 : z.vy < 0 ? 1 : 0) * 3 + [1, 0, 2, 0][(z.age * (K.v / 8) | 0) % 4]).setFlipX(side && z.vx < 0);
      }
      const x = Math.round(z.x), y = Math.round(z.y);
      z.img.setPosition(x, y).setDepth(z.y).setAngle(z.stun > 0 ? Math.sin(z.age * 30) * 8 : Math.sin(z.age * 3) * 4); z.shade.setPosition(x, y - 1);
    }
    this.list = this.list.filter(z => { const far = Math.hypot(z.x - p.x, z.y - p.y) > 420; if (z.down > 1.6 || far) { z.img.destroy(); z.shade.destroy(); return false; } return true; });
  }
  private slide(z: Zed, dx: number, dy: number) { let go = false; if (this.ok(z.x + dx, z.y)) { z.x += dx; go = Math.abs(dx) > .01; } if (this.ok(z.x, z.y + dy)) { z.y += dy; go ||= Math.abs(dy) > .01; } return go; }
  private knock(z: Zed, power: number, ax: number, ay: number) {
    z.hp -= power; z.stun = .45; const k = z.kind === 'lineman' ? 70 : 150; z.vx = ax * k; z.vy = ay * k;
    if (z.hp <= 0) { z.down = .01; z.img.setAngle(ax < 0 ? -90 : 90).setDepth(z.y - 6); z.shade.setVisible(false); this.h.bonked(z.x, z.y); }
  }
  /** Swing one way. Returns how many it caught. */
  swing(ax: number, ay: number, reach: number, power: number) {
    const p = this.h.p; let hits = 0;
    for (const z of this.list) {
      if (z.down) continue;
      const dx = z.x - p.x, dy = z.y - p.y, ahead = dx * ax + dy * ay, wide = Math.abs(dx * ay - dy * ax);
      if (ahead < -6 || ahead > reach || wide > 15) continue;
      this.knock(z, power, ax, ay); hits++;
    }
    return hits;
  }
  /** Dale, who isn't stopping. */
  ram(x: number, y: number) { for (const z of this.list) if (!z.down && Math.abs(z.x - x) < 20 && Math.abs(z.y - y + 4) < 14) this.knock(z, 9, Math.sign(z.x - x) || 1, 0); }
}

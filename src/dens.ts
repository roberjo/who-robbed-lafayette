// The secret rooms behind the hidden doors.
import { canvas, ell } from './art';
import { P, T, hit, painter, zone, type Light, type Person, type Prop, type Spot, type Zone } from './world';

interface Den { name: string; cols: number; rows: number; wall: string; floor: [string, string]; out: { to: string; x: number; y: number }; props: Prop[]; spots: Spot[]; folk?: Person[]; lights?: Light[]; gold?: true; tunnel?: true }
const torches = (...xs: number[]) => xs.map(x => P('torch', x, 46));
const glow = (...xs: number[]): Light[] => xs.map(x => ({ x, y: 34, r: 80, color: 'warm' }));
const spot = (id: string, x: number, y: number, r = 22): Spot => ({ id, x, y, r, lift: 28 });

// Built on demand: this file and world.ts use each other
const dens = (): Record<string, Den> => ({
  cellar: { name: 'The Boxwood Cellar', cols: 14, rows: 11, wall: '#4a3a2c', floor: ['#6b5540', '#63503c'], out: { to: 'hills', x: 200, y: 432 },
    props: [...torches(60, 164), P('topiary', 24, 80, [10, 6]), P('topiary', 200, 80, [10, 6]), P('urn', 40, 140, [12, 6]), P('urn', 184, 140, [12, 6]), P('flowers', 184, 112, [30, 10])], spots: [spot('roots', 40, 144)], lights: glow(60, 164) },
  study: { name: 'The Order’s Study', cols: 14, rows: 11, wall: '#3f5a4c', floor: ['#6d3f2c', '#653a28'], out: { to: 'in:estate', x: 110, y: 94 },
    props: [...torches(70, 154), P('shelf', 34, 80, [40, 12]), P('shelf', 190, 80, [40, 12]), P('clockcase', 186, 138, [18, 8]), P('desk', 44, 138, [36, 12]), P('plant', 206, 138, [10, 6])], spots: [spot('clock', 186, 142)], lights: glow(70, 154) },
  works: { name: 'Under the Fountain', cols: 14, rows: 11, wall: '#3a5560', floor: ['#5a7078', '#536870'], out: { to: 'square', x: 384, y: 368 },
    props: [...torches(86, 140), P('pipes', 42, 84, [60, 10]), P('pipes', 182, 84, [60, 10]), P('jars', 38, 140, [42, 8]), P('jars', 186, 140, [42, 8])], spots: [spot('wishes', 38, 144)], lights: [...glow(86, 140), { x: 112, y: 80, r: 90, color: 'cool' }] },
  trap: { name: 'Below the Stage', cols: 14, rows: 11, wall: '#2b2333', floor: ['#4a3d52', '#44384c'], out: { to: 'in:theater', x: 34, y: 88 },
    props: [...torches(70, 154), P('moose', 44, 138, [34, 8]), P('seats', 180, 82, [72, 8]), P('ghostlight', 190, 140, [10, 4]), P('shelf', 34, 80, [40, 12])], spots: [spot('moose', 44, 142)], lights: [...glow(70, 154), { x: 190, y: 116, r: 50, color: 'pink' }] },
  tunnel: { name: 'The Symphony Tunnel', cols: 31, rows: 8, wall: '#5a3f36', floor: ['#4d4a55', '#474450'], out: { to: 'campus', x: 776, y: 336 }, tunnel: true,
    props: [...torches(60, 160, 336, 436), P('pipes', 110, 60, [60, 8]), P('pipes', 200, 60, [60, 8]), P('pipes', 296, 60, [60, 8]), P('pipes', 386, 60, [60, 8])], spots: [], lights: glow(60, 160, 248, 336, 436) },
  vault: { name: 'The Callaway Vault', cols: 22, rows: 14, wall: '#5a2f3c', floor: ['#8a6a3c', '#826338'], out: { to: 'campus', x: 930, y: 706 }, gold: true,
    props: [...torches(60, 130, 222, 292), P('goldloom', 70, 108, [54, 10]), P('cushionstand', 282, 106, [20, 10]), P('desk', 70, 170, [36, 12]), P('clockcase', 322, 84, [18, 8]), P('urn', 120, 70, [12, 6]), P('urn', 232, 70, [12, 6]), P('chestopen', 262, 180, [26, 10]), P('chestopen', 300, 180, [26, 10])],
    spots: [spot('loom', 70, 112, 26), spot('cushion', 282, 112), spot('ledger', 70, 174)], folk: [{ id: 'x-earl', look: 'earl', x: 214, y: 150, dir: 0 }], lights: [...glow(60, 130, 222, 292), { x: 176, y: 110, r: 120, color: 'gold' }] },
});

export function den(id: string): Zone | undefined {
  const D = dens()[id.slice(4)]; if (!D) return;
  const w = D.cols * T, h = D.rows * T + 8, mid = w / 2, WALL = 52, back = { to: D.out.to, at: { x: D.out.x, y: D.out.y } };
  // The tunnel runs west to east; every other room has its door at the bottom
  return zone({
    id, name: D.name, w, h, inside: true, dark: true, start: D.tunnel ? { x: 34, y: 92 } : { x: mid, y: h - 24 }, props: D.props, spots: D.spots, folk: D.folk ?? [], lights: D.lights ?? [],
    extra: (x, y) => y < WALL || (D.tunnel ? y > h - 12 || hit([[0, 0, 10, 64], [0, 110, 10, 60], [w - 10, 0, 10, 64], [w - 10, 110, 10, 60]], x, y) : x < 8 || x > w - 8 || y > h - 10 && Math.abs(x - mid) > 13),
    exits: D.tunnel ? [{ box: [w - 16, 64, 16, 46], ...back }, { box: [0, 64, 16, 46], to: 'college', at: { x: 552, y: 136 } }] : [{ box: [mid - 14, h - 8, 28, 20], ...back }],
    ground: () => {
      const [c, g] = canvas(w, h), r = painter(g);
      for (let y = 0; y <= D.rows; y++) for (let x = 0; x < D.cols; x++) { r(D.floor[(x + y) % 2], x * T, y * T, T, T); r('#00000022', x * T, y * T + 15, T, 1); }
      r(D.wall, 0, 0, w, WALL - 8); for (let y = 2; y < 40; y += 8) for (let x = y % 16 ? 0 : 10; x < w; x += 20) { r('#00000022', x, y, 1, 7); r('#ffffff10', x + 1, y, 18, 1); }
      r('#2a1f2d', 0, WALL - 9, w, 2); r('#00000040', 0, WALL - 7, w, 6);
      if (D.gold) for (let i = 0; i < 260; i++) { const a = i % 2 ? 1 : 0, x = a ? w - 12 - Math.abs(Math.sin(i * 7.7)) * 70 : 12 + Math.abs(Math.sin(i * 5.3)) * 60, y = h - 12 - Math.abs(Math.sin(i * 3.1)) * 26; ell(g, '#8a6420', x | 0, (y | 0) + 1, 3, 2); ell(g, i % 3 ? '#f2c53d' : '#f7e08a', x | 0, y | 0, 3, 2); }
      if (!D.tunnel) { for (const x of [0, w - 8]) r('#2a1f2d', x, 0, 8, h); r('#2a1f2d', 0, h - 10, mid - 14, 10); r('#2a1f2d', mid + 14, h - 10, mid, 10); r('#7a5a3c', mid - 12, h - 20, 24, 20); for (let y = h - 18; y < h; y += 5) r('#4a3424', mid - 12, y, 24, 2); }
      else { r('#2a1f2d', 0, h - 12, w, 12); for (const x of [0, w - 10]) { r('#2a1f2d', x, 0, 10, 64); r('#2a1f2d', x, 110, 10, 60); } }
      return c;
    },
  });
}

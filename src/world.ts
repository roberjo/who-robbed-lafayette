// The map: what is in each area, and what you can bump into.
import { dress } from './exhibits';
import { GRASS, canvas, ell, rnd, sign, type Building, type Ctx } from './art';
import { seasonOf, today } from './season';
import { PLACES, type Kind } from './places';
import { THEATER, type DANGER, type Page } from './story';
import { den } from './dens';
import { RIDES, curve, lodge, lodgeRoom } from './lodge';

export const T = 16;
export const F = { x: 384, y: 320 };              // fountain centre
export const SPAWN = { x: 384, y: 452 };

type Box = [number, number, number, number];       // x, y, w, h
type XY = { x: number; y: number };
export interface Prop { key: string; x: number; y: number; solid?: [number, number] } // x,y = bottom centre; solid = footprint w,h
export interface Person { id: string; x: number; y: number; dir: 0 | 1 | 2; flip?: boolean; look?: string; when?: 'night'; mute?: true }
export interface Spot extends XY { id: string; r: number; lift: number; when?: 'night'; hours?: [number, number]; hidden?: boolean }
export interface Lock { quest: string; step: number; say: Page[] }
export interface Exit { box: Box; to: string; at: XY; lock?: Lock }
export interface Light extends XY { r: number; color: 'warm' | 'cool' | 'pink' | 'gold' | 'flood' }
export interface Ramp { id: string; spot: XY; land: XY; water: XY }
export interface Zone {
  id: string; name: string; w: number; h: number; start: XY; inside?: true; dark?: true;
  ground: () => HTMLCanvasElement;
  buildings: Building[]; props: Prop[]; folk: Person[]; spots: Spot[]; exits: Exit[]; lights: Light[]; birds: (XY & { key: string })[]; ramps: Ramp[];
  dangers: (keyof typeof DANGER)[];
  rallies: { key: string; a: XY; b: XY; h: number; s: number }[];  // balls in play
  blocked: (x: number, y: number, boat: boolean) => boolean;
  water: (x: number, y: number) => boolean;        // wading depth
  grass: (x: number, y: number) => boolean;
  over?: () => HTMLCanvasElement;                    // drawn above everybody, from the top left
  flow?: (x: number, y: number) => [number, number]; // a current that carries you
}
export const doorOf = (b: Building): XY => ({ x: (b.col + b.w / 2) * T, y: (b.row + b.h) * T });

// ---------- Ground painting ----------
type Tile = 'road' | 'grass' | 'walk' | 'lot';
export const painter = (c: CanvasRenderingContext2D) => (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function tiles(cols: number, rows: number, at: (c: number, r: number) => Tile): [HTMLCanvasElement, Ctx] {
  const [c, g] = canvas(cols * T, rows * T), r = painter(g), season = seasonOf(today()), [g0, g1, g2] = GRASS[season];
  const petals = { spring: '#fff0f6', summer: '#f2c53d', fall: '#d97b35', winter: '#a39462' }[season];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x = col * T, y = row * T, k = at(col, row);
    if (k === 'road') {
      r('#69677a', x, y, T, T);
      for (let i = 0; i < 4; i++) r(rnd() > .5 ? '#74728a' : '#5f5d70', x + rnd() * 14 | 0, y + rnd() * 14 | 0, 2, 1);
    } else if (k === 'grass') {
      r(g0, x, y, T, T);
      for (let i = 0; i < 3; i++) { const a = x + rnd() * 13 | 0, b = y + rnd() * 12 | 0; r(g1, a, b, 1, 3); r(g2, a + 1, b + 1, 1, 2); }
      if (rnd() > (season === 'fall' ? .55 : .88)) r(rnd() > .5 ? petals : g2, x + 6, y + 6, 2, 2);
    } else if (k === 'lot') {
      r('#c2a477', x, y, T, T);
      for (let i = 0; i < 4; i++) r('#b09365', x + rnd() * 14 | 0, y + rnd() * 14 | 0, 2, 1);
    } else { r('#d9cdb4', x, y, T, T); r('#c4b699', x, y + 15, T, 1); r('#c4b699', x + 15, y, 1, T); if (rnd() > .7) r('#cfc2a6', x + 3, y + 4, 7, 5); }
  }
  const road = (a: number, b: number) => a >= 0 && b >= 0 && a < cols && b < rows && at(a, b) === 'road';
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) if (!road(col, row)) { // kerbs
    const x = col * T, y = row * T;
    if (road(col, row + 1)) r('#a89b82', x, y + 13, T, 3);
    if (road(col, row - 1)) r('#f0e7d2', x, y, T, 2);
    if (road(col + 1, row)) r('#a89b82', x + 14, y, 2, T);
    if (road(col - 1, row)) r('#f0e7d2', x, y, 2, T);
  }
  return [c, g];
}
const dash = (g: Ctx, x0: number, y0: number, x1: number, y1: number) => { g.fillStyle = '#f2c53d'; if (y0 === y1) for (let x = x0; x < x1; x += 20) g.fillRect(x, y0, 10, 2); else for (let y = y0; y < y1; y += 20) g.fillRect(x0, y, 2, 10); };

// ---------- Assembling an area ----------
export const hit = (list: Box[], x: number, y: number) => list.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h);
export const P = (key: string, x: number, y: number, solid?: [number, number]): Prop => ({ key, x, y, solid });
type Draft = Pick<Zone, 'id' | 'name' | 'w' | 'h' | 'start' | 'ground'> & Partial<Zone> & { extra?: (x: number, y: number, boat: boolean) => boolean | undefined };
export function zone(d: Draft): Zone {
  const buildings = d.buildings ?? [], props = d.props ?? [];
  const solids: Box[] = [
    ...buildings.map(b => [b.col * T, b.row * T + 12, b.w * T, b.h * T - 12] as Box),
    ...props.filter(p => p.solid).map(p => [p.x - p.solid![0] / 2, p.y - p.solid![1], p.solid![0], p.solid![1]] as Box)];
  const lights: Light[] = [...d.lights ?? [],
    ...props.filter(p => p.key === 'lamp').map(p => ({ x: p.x, y: p.y - 30, r: 74, color: 'warm' as const })),
    ...buildings.flatMap(b => { const { x, y } = doorOf(b), off = b.w * 4; return [{ x: x - off, y: y - 12, r: 46, color: 'gold' as const }, { x: x + off, y: y - 12, r: 46, color: 'gold' as const }]; })];
  return {
    folk: [], exits: [], birds: [], ramps: [], dangers: [], rallies: [], water: () => false, grass: () => false, ...d, buildings, props, lights,
    spots: [...d.spots ?? [], ...buildings.map(b => ({ id: b.id, x: doorOf(b).x, y: doorOf(b).y + 4, r: 18, lift: 30 }))],
    blocked: (x, y, boat) => x < 2 || y < 2 || x > d.w - 2 || y > d.h - 2 || (d.extra?.(x, y, boat) ?? false) || hit(solids, x, y),
  };
}

// ================= The square =================
const inEll = (x: number, y: number, rx: number, ry: number) => ((x - F.x) / rx) ** 2 + ((y - F.y) / ry) ** 2 < 1;
export const CLUE_SPOTS = { ticket: { x: F.x - 42, y: F.y + 8 }, cap: { x: F.x + 36, y: F.y + 20 }, bulletin: { x: F.x + 25, y: F.y - 28 } } as const;
function square(): Zone {
  const W = 48 * T, H = 46 * T, props: Prop[] = [];
  const add = (...a: Parameters<typeof P>) => props.push(P(...a));
  // Trees mirror around the fountain, leaving the paths clear
  for (const [dx, dy, k] of [[170, -100, 0], [128, -104, 1], [84, -106, 0], [174, -56, 1], [132, -62, 0], [174, 62, 0], [134, 76, 1], [170, 116, 0], [84, 114, 1], [126, 118, 0]] as const)
    for (const m of [-1, 1]) add('tree' + (m > 0 ? k : 1 - k), F.x + dx * m, F.y + dy + 8, [9, 6]);
  for (const m of [-1, 1]) {
    add('bench', F.x + m * 124, F.y - 20, [28, 8]);
    add('flowers', F.x + m * 40, F.y - 88, [30, 10]); add('flowers', F.x + m * 66, F.y + 96, [30, 10]);
    for (const y of [-76, 78]) add('lamp', F.x + m * 98, F.y + y, [6, 4]);
    for (const y of [108, 548, 680]) add('lamp', F.x + m * (y === 680 ? 180 : 100), y, [6, 4]);
    for (const y of [250, 400]) add('lamp', F.x + m * 290, y, [6, 4]);
  }
  add('bin', 262, 340, [10, 6]); add('signpost', 356, 396, [8, 4]);
  for (const [x, k] of [[230, 0], [290, 1], [332, 2], [442, 3], [490, 0], [548, 1]] as const) add('car' + k, x, 131, [34, 12]);
  for (const [x, k] of [[220, 2], [262, 3], [330, 0], [450, 1], [500, 2], [544, 0]] as const) add('car' + k, x, 527, [34, 12]);
  add('truck', 396, 708, [88, 16]);
  add('table', 224, 690, [26, 8]); add('table', 270, 702, [26, 8]); add('table', 500, 696, [26, 8]);
  const road = (c: number, r: number) => ((r >= 7 && r <= 10) || (r >= 29 && r <= 32)) && c >= 7 && c <= 40 || ((c >= 7 && c <= 10) || (c >= 37 && c <= 40)) && r >= 7 || c >= 22 && c <= 25 && r < 7 || c < 7 && r >= 12 && r <= 14;
  const park = (c: number, r: number) => c >= 12 && c <= 35 && r >= 12 && r <= 27;
  const brick = (px: number, py: number) => Math.abs(px - F.x) < 17 || Math.abs(py - F.y) < 17 || inEll(px, py, 104, 88);
  return zone({
    id: 'square', name: 'Lafayette Square', w: W, h: H, start: SPAWN, props, dangers: ['goose', 'cart', 'ants'],
    grass: (x, y) => park(x / T | 0, y / T | 0) && !brick(x, y),
    water: (x, y) => inEll(x, y, 59, 47),
    extra: (x, y) => (inEll(x, y, 69, 57) && !inEll(x, y, 57, 45) && !(y > F.y && Math.abs(x - F.x) < 13)) || inEll(x, y, 18, 13), // rim (open at the steps), pedestal
    buildings: [
      { id: 'bank', col: 0, row: 0, w: 7, h: 5, wall: '#b9a58a', trim: '#efe4cc', text: 'LOAN SOME DOVE BANK' },
      { id: 'antiques', col: 7, row: 0, w: 7, h: 5, wall: '#a5523d', trim: '#e3c9a0', text: 'ANTIQUES & REGRETS', awning: '#3f7d5a' },
      { id: 'shoes', col: 14, row: 0, w: 6, h: 5, wall: '#6f88a0', trim: '#e9e2d0', text: 'SHOES', awning: '#d8372f' },
      { id: 'annex', col: 34, row: 0, w: 8, h: 5, wall: '#cfc3ab', trim: '#f4ecd8', text: 'CITY HALL ANNEX ANNEX' },
      { id: 'yarn', col: 28, row: 0, w: 6, h: 5, wall: '#b86f86', trim: '#f4dfe0', text: 'Y KNOT YARN', awning: '#b565b8' },
      { id: 'coffee', col: 42, row: 0, w: 6, h: 5, wall: '#7c6a58', trim: '#e6d3b0', text: 'CAFÉ FRULEÉ', awning: '#8a5a3c' },
      { id: 'records', col: 0, row: 7, w: 6, h: 5, wall: '#4f7c7a', trim: '#e9d8b0', text: 'VINYL DESTINATION', sub: 'RECORDS', awning: '#ee7b30' },
{ id: 'law', col: 0, row: 15, w: 6, h: 5, wall: '#8f4436', trim: '#d9c3a0', text: 'LAW. ALSO EGGS.' },
      { id: 'barber', col: 0, row: 23, w: 6, h: 5, wall: '#c7b69a', trim: '#f4ecd8', text: 'BARBER', awning: '#d8372f' },
      { id: 'hardware', col: 0, row: 31, w: 6, h: 5, wall: '#9b5a3c', trim: '#dcc59a', text: 'HARDWARE' },
      { id: 'gentrys', col: 0, row: 39, w: 6, h: 5, wall: '#7a3f2c', trim: '#e0b060', text: "GENTRY'S BBQ", awning: '#b84a32' },
      { id: 'hotdogs', col: 42, row: 38, w: 6, h: 5, wall: '#f4ead0', trim: '#d8372f', text: "BARLEY YOSEF'S", sub: 'WORLDS BEST HOTDOGS' },
      { id: 'books', col: 42, row: 7, w: 6, h: 5, wall: '#59708c', trim: '#e6dcc4', text: 'SO GOOD BOOKS', awning: '#3f7d5a' },
      { id: 'church', col: 42, row: 17, w: 6, h: 5, wall: '#a84f3f', trim: '#f7f2e6', text: 'FIRST SECOND BAPTIST', kind: 'church' },
      { id: 'methodist', col: 42, row: 29, w: 6, h: 5, wall: '#c9bfae', trim: '#fffaf0', text: 'SECOND FIRST METHODIST', kind: 'church' },
      { id: 'brewery', col: 12, row: 35, w: 9, h: 5, wall: '#8c4a36', trim: '#e0b060', text: 'BOLD HOP BREWING', awning: '#e0a030' },
      { id: 'theater', col: 21, row: 35, w: 7, h: 5, wall: '#34303f', trim: '#5a5368', text: THEATER.toUpperCase(), kind: 'theater' },
      { id: 'boutique', col: 28, row: 35, w: 8, h: 5, wall: '#86a08c', trim: '#f6eede', text: 'BLESSED BOUTIQUE', awning: '#f26d85' },
    ],
    folk: [
      { id: 'darlene', x: 412, y: 402, dir: 1 }, { id: 'earl', x: 260, y: 314, dir: 0 }, { id: 'kip', x: 438, y: 660, dir: 0 },
      { id: 'hank', x: 292, y: 658, dir: 0 }, { id: 'opal', x: 690, y: 374, dir: 0 }, { id: 'renee', x: 462, y: 704, dir: 0 },
      { id: 'ghost', x: 300, y: 374, dir: 0, when: 'night' },
    ],
    spots: [
      { id: 'statue', x: F.x, y: F.y + 14, r: 18, lift: 74 }, { id: 'fountainSign', x: 356, y: 396, r: 20, lift: 20 },
      { id: 'truck', x: 388, y: 712, r: 26, lift: 48 }, { id: 'dale', x: 0, y: 0, r: 36, lift: 26 }, { id: 'bench', x: F.x + 124, y: F.y - 16, r: 20, lift: 18 },
    ],
    exits: [{ box: [112, H - 12, 64, 12], to: 'events', at: { x: 144, y: 26 } }, { box: [592, H - 12, 64, 12], to: 'events', at: { x: 624, y: 26 } }, { box: [W - 12, 366, 12, 52], to: 'lots', at: { x: 26, y: 206 } }, { box: [352, 0, 64, 12], to: 'boyd', at: { x: 384, y: 392 } }, { box: [0, 194, 12, 56], to: 'college', at: { x: 932, y: 352 } }],
    lights: [{ x: 388, y: 690, r: 70, color: 'warm' }, { x: F.x, y: F.y - 8, r: 92, color: 'cool' }, { x: 230, y: 676, r: 60, color: 'pink' }, { x: 290, y: 690, r: 60, color: 'gold' }],
    birds: Array.from({ length: 9 }, (_, i) => ({ key: 'pigeon', x: F.x + Math.cos(i * 2.4) * (88 + i % 3 * 12), y: F.y + Math.abs(Math.sin(i * 2.4)) * 78 + 4 })),
    ground: () => {
      const [c, g] = tiles(48, 46, (col, row) => road(col, row) ? 'road' : park(col, row) ? 'grass' : row >= 41 && col >= 11 && col <= 36 ? 'lot' : 'walk');
      const r = painter(g);
      for (const y of [143, 495]) { dash(g, 184, y, 344, y); dash(g, 424, y, 584, y); }
      for (const x of [143, 623]) { dash(g, x, 184, x, 290); dash(g, x, 350, x, 450); dash(g, x, 536, x, H); }
      for (let i = 0; i < 5; i++) {
        for (const y of [114, 466]) r('#f4ead0', F.x - 22 + i * 10, y, 5, 60);
        for (const x of [114, 594]) r('#f4ead0', x, F.y - 22 + i * 10, 60, 5);
      }
      for (let y = 192; y < 448; y += 4) for (let x = 192; x < 576; x += 4) if (brick(x + 2, y + 2)) {
        const odd = (y / 4) % 2, edge = !brick(x + 6, y + 2) || !brick(x - 2, y + 2) || !brick(x + 2, y + 6) || !brick(x + 2, y - 2);
        r(edge ? '#8c4a3a' : ['#c47c5e', '#bb7257', '#cd886a'][rnd() * 3 | 0], x, y, 4, 4);
        if (!edge) { r('#a5624b', x, y + 3, 4, 1); if ((x / 4 + odd) % 2) r('#a5624b', x + 3, y, 1, 4); }
      }
      // Fountain basin. The front rim is a separate sprite so waders stand behind it.
      ell(g, '#00000030', F.x, F.y + 8, 73, 60);
      ell(g, '#2a1f2d', F.x, F.y, 70, 58); ell(g, '#e8e2d4', F.x, F.y, 69, 57); ell(g, '#b9b2a4', F.x, F.y, 61, 49);
      ell(g, '#2a1f2d', F.x, F.y + 1, 60, 48); ell(g, '#3f93b5', F.x, F.y + 3, 59, 46); ell(g, '#57b0cc', F.x, F.y + 6, 53, 40); ell(g, '#6cc3da', F.x, F.y + 8, 40, 29);
      for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, d = .35 + rnd() * .5; r(i % 3 ? '#e0a860' : '#f7e08a', F.x + Math.cos(a) * 55 * d | 0, F.y + 4 + Math.sin(a) * 42 * d | 0, 2, 1); }
      return c;
    },
  });
}
/** South half of the rim (140x68, top at fountain centre) with steps cut into the middle. */
export function rim(): HTMLCanvasElement {
  const [c, g] = canvas(140, 68);
  ell(g, '#2a1f2d', 70, 8, 70, 58, 'bottom'); ell(g, '#a8a091', 70, 7, 69, 57, 'bottom'); g.clearRect(0, 0, 140, 8);
  ell(g, '#2a1f2d', 70, 1, 70, 58, 'bottom'); ell(g, '#e8e2d4', 70, 0, 69, 57, 'bottom');
  g.globalCompositeOperation = 'destination-out'; ell(g, '#000', 70, 0, 60, 48, 'bottom');
  g.fillStyle = '#000'; g.fillRect(0, 0, 140, 1); g.fillRect(57, 40, 26, 28);
  return c;
}
/** Steps, drawn flat on the ground so the player walks over them. */
export function steps(): HTMLCanvasElement {
  const [c, g] = canvas(28, 22);
  g.fillStyle = '#2a1f2d'; g.fillRect(0, 0, 28, 22);
  ['#b9b2a4', '#d0c9ba', '#dfd8c9', '#f0eadc'].forEach((s, i) => { g.fillStyle = s; g.fillRect(1, i * 5 + 1, 26, 4); });
  return c;
}

// ================= South Main Street =================
function events(): Zone {
  const W = 52 * T, H = 28 * T;
  const road = (c: number, r: number) => r >= 18 && r <= 21 || (c >= 7 && c <= 10 || c >= 37 && c <= 40) && r < 18, grass = (_c: number, r: number) => r >= 23;
  const props = [
    ...[[80, 420, 0], [200, 430, 1], [320, 420, 0], [460, 430, 1], [600, 420, 0], [720, 430, 1]].map(([x, y, k]) => P('tree' + k, x, y, [9, 6])),
    ...[[40, 270], [210, 270], [400, 270], [570, 270], [700, 270], [260, 400], [540, 400]].map(([x, y]) => P('lamp', x, y, [6, 4])),
    ...[356, 440, 552].map(x => P('flowers', x, 210, [30, 10])), P('bench', 384, 396, [28, 8]), P('picnic', 150, 408, [42, 10]), P('picnic', 660, 408, [42, 10]),
    P('signpost', 786, 282, [8, 4]),
  ];
  return zone({
    id: 'events', name: 'South Main Street', w: W, h: H, start: { x: 384, y: 290 }, props, dangers: ['cart', 'goose'],
    grass: (x, y) => grass(x / T | 0, y / T | 0),
    buildings: [
      { id: 'tux', col: 0, row: 6, w: 6, h: 5, wall: '#3f4a5c', trim: '#e9e2d0', text: 'TUX RENTAL', awning: '#57407c' },
      { id: 'pizza', col: 13, row: 6, w: 7, h: 5, wall: '#c4a880', trim: '#f4e6c8', text: 'PIZZA ZILLA', awning: '#d8372f' },
      { id: 'delavant', col: 23, row: 4, w: 12, h: 7, wall: '#59405f', trim: '#e8c982', text: "DEL'AVANT EVENT CENTER", kind: 'grand' },
      { id: 'barn', col: 42, row: 6, w: 9, h: 5, wall: '#a8342f', trim: '#fffaf0', text: 'THE WEDDING BARN', kind: 'barn' },
    ],
    spots: [{ id: 'closedEast', x: 786, y: 286, r: 24, lift: 20 }, { id: 'bench', x: 384, y: 400, r: 20, lift: 18 }],
    exits: [{ box: [112, 0, 64, 12], to: 'square', at: { x: 144, y: 716 } }, { box: [592, 0, 64, 12], to: 'square', at: { x: 624, y: 716 } }, { box: [0, 288, 12, 64], to: 'campus', at: { x: 996, y: 448 } }, { box: [W - 12, 288, 12, 64], to: 'lodge', at: { x: 26, y: 320 } }],
    ground: () => {
      const [c, g] = tiles(52, 28, (col, row) => road(col, row) ? 'road' : grass(col, row) ? 'grass' : 'walk');
      dash(g, 8, 319, W, 319); dash(g, 143, 0, 143, 280); dash(g, 623, 0, 623, 280);
      const r = painter(g); for (let i = 0; i < 5; i++) r('#f4ead0', 362 + i * 10, 290, 5, 60);
      return c;
    },
  });
}

// ================= Boyd Park, north of the square =================
function boyd(): Zone {
  const W = 48 * T, H = 26 * T, road = (c: number, r: number) => c >= 22 && c <= 25 && r >= 21, path = (x: number, y: number) => Math.abs(x - 384) < 17 && y > 80;
  const props = [
    P('bandshell', 384, 170, [164, 44]),
    ...[222, 254, 286].flatMap(y => [272, 308, 344, 424, 460, 496].map(x => P('bench', x, y, [28, 8]))),
    ...[[80, 120, 0], [120, 220, 1], [60, 320, 0], [170, 360, 1], [190, 110, 1], [600, 130, 0], [650, 230, 1], [720, 130, 0], [700, 340, 1], [590, 350, 0], [250, 60, 0], [520, 60, 1]].map(([x, y, k]) => P('tree' + k, x, y, [9, 6])),
    ...[[240, 190], [530, 190], [240, 320], [530, 320], [330, 380], [438, 380]].map(([x, y]) => P('lamp', x, y, [6, 4])),
  ];
  return zone({
    id: 'boyd', name: 'Sweetland Amphitheatre, Boyd Park', w: W, h: H, start: { x: 384, y: 360 }, props, dangers: ['goose', 'ants'],
    grass: (x, y) => !road(x / T | 0, y / T | 0) && !path(x, y),
    folk: [
      { id: 'sound', x: 296, y: 192, dir: 2 }, { id: 'fan', x: 420, y: 204, dir: 1, when: 'night' },
      ...[[330, 204], [356, 212], [446, 212], [400, 240], [366, 242], [470, 204]].map(([x, y], i) => ({ id: 'crowd' + i, x, y, dir: 1 as const, when: 'night' as const, mute: true as const })),
    ],
    spots: [{ id: 'stage', x: 384, y: 176, r: 20, lift: 30 }, { id: 'bench', x: 272, y: 290, r: 18, lift: 18 }],
    exits: [{ box: [352, H - 12, 64, 12], to: 'square', at: { x: 384, y: 24 } }],
    lights: [{ x: 350, y: 152, r: 80, color: 'pink' }, { x: 420, y: 152, r: 80, color: 'cool' }, { x: 384, y: 182, r: 96, color: 'gold' }],
    ground: () => { const [c, g] = tiles(48, 26, (col, row) => road(col, row) ? 'road' : 'grass'); paveBrick(g, 368, 80, 32, H - 160); return c; },
  });
}
const paveBrick = (g: Ctx, x0: number, y0: number, w: number, h: number) => { const r = painter(g); for (let y = y0; y < y0 + h; y += 4) for (let x = x0; x < x0 + w; x += 4) r(['#c47c5e', '#bb7257', '#cd886a'][rnd() * 3 | 0], x, y, 4, 3); };

// ================= LaGrange College =================
function college(): Zone {
  const W = 60 * T, H = 44 * T;
  const road = (c: number, r: number) => r >= 20 && r <= 23 || c >= 18 && c <= 21 && r > 23;
  const paths: Box[] = [[392, 160, 32, 160], [96, 196, 720, 24], [112, 160, 24, 40], [632, 160, 24, 40], [776, 160, 24, 40], [880, 384, 24, 168], [744, 528, 160, 24], [604, 384, 20, 168], [484, 536, 140, 16]];
  const props = [
    ...[[60, 280, 0], [210, 290, 1], [130, 300, 0], [370, 304, 1], [490, 300, 0], [560, 300, 1], [640, 300, 0], [760, 300, 1], [860, 290, 0], [920, 120, 1], [920, 260, 0], [30, 120, 1], [374, 470, 0], [470, 590, 1], [656, 480, 0], [620, 560, 1], [420, 600, 0], [540, 640, 1], [60, 450, 0], [250, 450, 1], [50, 640, 0], [240, 650, 1], [700, 640, 0], [930, 640, 1]].map(([x, y, k]) => P('tree' + k, x, y, [9, 6])),
    ...[[380, 236], [438, 236], [180, 236], [590, 236], [740, 236], [280, 396], [520, 396], [740, 396], [100, 396], [840, 396]].map(([x, y]) => P('lamp', x, y, [6, 4])),
    P('signpost', 444, 312, [8, 4]), P('bench', 330, 246, [28, 8]), P('bench', 500, 246, [28, 8]), P('flowers', 360, 180, [30, 10]), P('flowers', 456, 180, [30, 10]),
  ];
  return zone({
    id: 'college', name: 'LaGrange College', w: W, h: H, start: { x: 640, y: 350 }, props, dangers: ['goose', 'cart', 'ants'],
    grass: (x, y) => !road(x / T | 0, y / T | 0) && !hit(paths, x, y),
    buildings: [
      { id: 'chapel', col: 4, row: 5, w: 7, h: 5, wall: '#a84f3f', trim: '#fffaf0', text: 'CHAPEL', kind: 'church' },
      { id: 'smith', col: 18, row: 2, w: 15, h: 8, wall: '#a5523d', trim: '#fffaf0', text: 'SMITH HALL', kind: 'grand' },
      { id: 'dodd', col: 36, row: 5, w: 8, h: 5, wall: '#c9c2b4', trim: '#8a94a0', text: 'LAMAR DODD ART CENTER' },
      { id: 'lewis', col: 45, row: 4, w: 9, h: 6, wall: '#a5523d', trim: '#e9e2d0', text: 'LEWIS LIBRARY' },
      { id: 'library', col: 43, row: 27, w: 11, h: 6, wall: '#b9a58a', trim: '#f4ecd8', text: 'LAGRANGE MEMORIAL LIBRARY' },
      { id: 'clinic', col: 25, row: 27, w: 12, h: 6, wall: '#e4ecee', trim: '#3f8fa8', text: 'EUPHONY CLINIC', sub: 'WALK INS WELCOME' },
      { id: 'marvelas', col: 6, row: 27, w: 8, h: 5, wall: '#5f7f5a', trim: '#f4e6c8', text: 'MARVELAS', sub: 'PIZZA' },
    ],
    folk: [{ id: 'professor', look: 'professor', x: 462, y: 226, dir: 0 }, { id: 'frisbee', look: 'frisbee', x: 260, y: 300, dir: 2 }],
    spots: [{ id: 'collegeSign', x: 444, y: 312, r: 20, lift: 20 }, { id: 'bench', x: 330, y: 250, r: 20, lift: 18 }],
    exits: [{ box: [W - 12, 320, 12, 64], to: 'square', at: { x: 26, y: 226 } }, { box: [0, 320, 12, 64], to: 'hills', at: { x: 868, y: 560 } }, { box: [288, H - 12, 64, 12], to: 'campus', at: { x: 480, y: 26 } }],
    rallies: [{ key: 'ball', a: { x: 270, y: 290 }, b: { x: 340, y: 284 }, h: 18, s: 1500 }],
    ground: () => {
      const [c, g] = tiles(60, 44, (col, row) => road(col, row) ? 'road' : 'grass'); dash(g, 8, 351, W, 351); dash(g, 319, 392, 319, H);
      for (const [x, y, w, h] of paths) paveBrick(g, x, y, w, h);
      return c;
    },
  });
}

// ================= Hills & Dales =================
const MAZE = [
  '#####################',
  '#.....#.......#.....#',
  '#.###.#.#####.#.###.#',
  '#.#...#.#...#...#...#',
  '#.#.###.#.#.#####.###',
  '#.#.....#.#.........#',
  '#.#######.#########.#',
  '#.........#...#.....#',
  '#########.#.#.#.#####',
  '#.........#.#.#.....#',
  '#.#########.#.#####.#',
  '#...........#.......#',
  '##########.##########'];
function hills(): Zone {
  const W = 56 * T, H = 46 * T, mx = 3 * T, my = 23 * T, cell = 16;
  const road = (c: number, r: number) => r >= 33 && r <= 36 && c >= 24 || c >= 24 && c <= 27 && r >= 33 || r >= 41 && r <= 44 && c <= 27;
  const wide = (i: number, j: number) => MAZE[j]?.[i] === '#';
  const inMaze = (x: number, y: number) => { const i = Math.floor((x - mx) / cell), j = Math.floor((y - my) / cell); return i >= 0 && j >= 0 && j < MAZE.length && i < 21 && wide(i, j); };
  const paths: Box[] = [[416, 208, 32, 320], [160, 224, 640, 24], [728, 160, 24, 80], [208, 560, 24, 60], [208, 600, 190, 24]];
  // Clipped boxwood lettering, after the mottos in the real garden
  const letters = canvas(150, 12); sign(letters[1], 'GOD IS LOVE', 75, 1, '#000', 2);
  const hedges: Prop[] = []; for (let j = 0; j < MAZE.length; j++) for (let i = 0; i < 21; i++) if (wide(i, j)) hedges.push(P('hedge', mx + i * cell + 8, my + j * cell + 16));
  const props = [...hedges, P('sundial', mx + 11.5 * cell, my + 3.5 * cell + 1), P('mazebench', mx + 10.4 * cell, my + 3.5 * cell + 5), P('pool', 600, 330, [66, 26]), P('frog', 612, 331),
    ...[[402, 250], [476, 250], [402, 330], [476, 330], [402, 410], [476, 410], [402, 490], [476, 490]].map(([x, y]) => P('topiary', x, y, [10, 6])),
    ...[[300, 222], [560, 222], [530, 340], [670, 340]].map(([x, y]) => P('urn', x, y, [12, 6])), ...[540, 600, 660, 720].flatMap(x => [P('flowers', x, 400, [30, 10]), P('flowers', x, 470, [30, 10])]),
    ...[[40, 120, 0], [90, 200, 1], [150, 100, 0], [40, 280, 1], [840, 250, 0], [860, 130, 1], [800, 420, 0], [850, 480, 1], [500, 680, 0], [600, 650, 1], [700, 690, 0], [820, 660, 1], [60, 640, 0]].map(([x, y, k]) => P('tree' + k, x, y, [9, 6])),
    ...[[370, 220], [494, 220], [516, 440], [494, 520], [640, 524], [780, 524], [230, 660], [660, 250]].map(([x, y]) => P('lamp', x, y, [6, 4])), P('bench', 660, 290, [28, 8]),
  ];
  return zone({
    id: 'hills', name: 'Hills & Dales Estate and Gardens', w: W, h: H, start: { x: 560, y: 560 }, props, dangers: ['goose', 'ants'],
    extra: (x, y) => inMaze(x, y), grass: (x, y) => !road(x / T | 0, y / T | 0) && !hit(paths, x, y) && !(x > mx && x < mx + 336 && y > my && y < my + 208),
    buildings: [{ id: 'estate', col: 18, row: 3, w: 18, h: 9, wall: '#f4ead0', trim: '#fffaf0', text: 'HILLS & DALES', kind: 'grand' }, { id: 'greenhouse', col: 42, row: 5, w: 8, h: 5, wall: '#8fc0b8', trim: '#fffaf0', text: 'GREENHOUSE' }],
    folk: [{ id: 'gardener', look: 'gardener', x: 400, y: 366, dir: 0 }],
    spots: [{ id: 'maze', x: mx + 11.5 * cell, y: my + 3.5 * cell + 4, r: 14, lift: 14 }, { id: 'lily', x: 600, y: 336, r: 30, lift: 34 }, { id: 'bench', x: 660, y: 294, r: 20, lift: 18 }],
    exits: [{ box: [W - 12, 528, 12, 64], to: 'college', at: { x: 26, y: 352 } }, { box: [0, 656, 12, 64], to: 'lake', at: { x: 936, y: 320 } }],
    lights: [{ x: mx + 184, y: my + 60, r: 50, color: 'gold' }, { x: 600, y: 320, r: 56, color: 'cool' }],
    ground: () => {
      const [c, g] = tiles(56, 46, (col, row) => road(col, row) ? 'road' : 'grass'), r = painter(g); dash(g, 450, 559, W, 559); dash(g, 8, 687, 400, 687);
      for (const [x, y, w, h] of paths) paveBrick(g, x, y, w, h);
      for (let j = 0; j < MAZE.length; j++) for (let i = 0; i < 21; i++) { r(wide(i, j) ? '#2f5c34' : '#dccfae', mx + i * cell, my + j * cell, cell, cell); if (!wide(i, j)) for (let k = 0; k < 3; k++) r('#c9ba94', mx + i * cell + rnd() * 14 | 0, my + j * cell + rnd() * 14 | 0, 2, 1); }
      r('#dccfae', 530, 424, 204, 28); const d = letters[1].getImageData(0, 0, 150, 12).data;
      for (let y = 0; y < 12; y++) for (let x = 0; x < 150; x++) if (d[(y * 150 + x) * 4 + 3]) { r('#24533a', 482 + x * 2, 427 + y * 2, 2, 2); if (y % 2 === 0) r('#4b9350', 482 + x * 2, 427 + y * 2, 2, 1); }
      r('#8a8272', mx + 11.5 * cell - 5, my + 3.5 * cell - 3, 10, 7); r('#f2c53d', mx + 11.5 * cell, my + 3.5 * cell - 2, 1, 5);
      return c;
    },
  });
}

// ================= Callaway Campus and Dallis Street =================
function campus(): Zone {
  const W = 64 * T, H = 58 * T;
  const road = (c: number, r: number) => r >= 26 && r <= 29 || c >= 28 && c <= 31 && r < 26;
  const turf: Box[] = [[40, 208, 380, 180], [120, 576, 560, 224]], courts: Box[] = [[40, 40, 72, 120], [128, 40, 72, 120], [216, 40, 72, 120], [304, 40, 72, 120]], sand: Box[] = [[560, 32, 116, 130], [700, 32, 116, 130]];
  const props = [
    ...courts.map(([x, y, w]) => P('tennisnet', x + w / 2, y + 64, [60, 4])), ...sand.map(([x, y, w]) => P('volleynet', x + w / 2, y + 74, [68, 4])),
    P('soccergoal', 52, 320, [18, 30]), P('soccergoal', 408, 320, [18, 30]), P('goalpost', 140, 700, [6, 4]), P('goalpost', 660, 700, [6, 4]),
    P('bleachers', 300, 552, [176, 30]), P('bleachers', 500, 552, [176, 30]), P('scoreboard', 780, 700, [60, 8]), P('calltower', 930, 692, [54, 26]), P('topiary', 886, 694, [10, 6]), P('topiary', 974, 694, [10, 6]),
    ...[[90, 560], [710, 560], [90, 840], [710, 840]].map(([x, y]) => P('floodlight', x, y, [8, 6])),
    ...[[444, 180], [524, 180], [444, 396], [524, 396], [200, 500], [420, 500], [640, 500], [860, 500], [870, 396], [690, 396], [540, 24], [830, 180]].map(([x, y]) => P('lamp', x, y, [6, 4])),
    ...[[880, 80, 0], [960, 140, 1], [920, 200, 0], [860, 600, 0], [1000, 640, 1], [910, 830, 0], [980, 820, 1], [40, 640, 1], [30, 860, 0], [720, 890, 1], [400, 190, 0]].map(([x, y, k]) => P('tree' + k, x, y, [9, 6])),
    P('signpost', 540, 404, [8, 4]), P('bench', 630, 176, [28, 8]), P('bench', 750, 176, [28, 8]), ...[560, 690].map(x => P('flowers', x, 372, [30, 10])),
  ];
  const court = hit;
  return zone({
    id: 'campus', name: 'Callaway Campus, Dallis Street', w: W, h: H, start: { x: 560, y: 450 }, props, dangers: ['cart', 'goose', 'ants'],
    grass: (x, y) => !road(x / T | 0, y / T | 0) && !court([...courts, ...sand, ...turf], x, y) && y < 480,
    buildings: [
      { id: 'auditorium', col: 34, row: 14, w: 13, h: 8, wall: '#a5523d', trim: '#f4ecd8', text: 'CALLAWAY AUDITORIUM', kind: 'grand' },
      { id: 'palace', col: 50, row: 15, w: 12, h: 7, wall: '#e6d6b8', trim: '#fffaf0', text: 'THE PALACE ON DALLIS', kind: 'grand' },
      { id: 'whosepie', col: 47, row: 47, w: 7, h: 5, wall: '#8f4a5c', trim: '#f6e3b4', text: 'WHOSE PIE', awning: '#f2c53d' },
    ],
    folk: [
      { id: 'volley', look: 'volley', x: 588, y: 146, dir: 1 }, { id: 'v1', look: 'crowd1', x: 646, y: 66, dir: 0, mute: true }, { id: 'v2', look: 'crowd2', x: 728, y: 146, dir: 1, mute: true }, { id: 'v3', look: 'crowd3', x: 786, y: 66, dir: 0, mute: true },
      { id: 'tennis', look: 'tennis', x: 76, y: 150, dir: 1 }, { id: 't1', look: 'crowd4', x: 76, y: 62, dir: 0, mute: true }, { id: 't2', look: 'crowd5', x: 252, y: 150, dir: 1, mute: true }, { id: 't3', look: 'crowd0', x: 252, y: 62, dir: 0, mute: true },
      { id: 'soccer', look: 'soccer', x: 300, y: 310, dir: 2 }, { id: 's1', look: 'crowd2', x: 180, y: 270, dir: 2, mute: true }, { id: 's2', look: 'crowd4', x: 230, y: 350, dir: 2, mute: true },
      { id: 'coach', look: 'coach', x: 400, y: 590, dir: 0 }, { id: 'fans', look: 'fan', x: 560, y: 572, dir: 0, when: 'night' },
      ...[[260, 690, 2], [290, 660, 2], [290, 720, 2], [330, 690, 2], [420, 690, 2], [460, 660, 2], [460, 720, 2], [500, 690, 2]].map(([x, y, d], i) => ({ id: 'f' + i, look: 'crowd' + i % 6, x, y, dir: d as 2, flip: i > 3, when: 'night' as const, mute: true as const })),
      ...Array.from({ length: 12 }, (_, i) => ({ id: 'b' + i, look: 'crowd' + (i * 5) % 6, x: 226 + i * 30 + (i > 5 ? 14 : 0), y: 530 + i % 3 * 8, dir: 0 as const, when: 'night' as const, mute: true as const })),
    ],
    spots: [{ id: 'campusSign', x: 540, y: 404, r: 20, lift: 20 }, { id: 'bench', x: 630, y: 180, r: 20, lift: 18 }],
    exits: [{ box: [W - 12, 416, 12, 64], to: 'events', at: { x: 26, y: 320 } }, { box: [0, 416, 12, 64], to: 'kia', at: { x: 806, y: 320 } }, { box: [448, 0, 64, 12], to: 'college', at: { x: 320, y: 678 } }],
    lights: [...[180, 320, 480, 620].flatMap(x => [[x, 560], [x, 690], [x, 800]]).map(([x, y]) => ({ x, y, r: 130, color: 'flood' as const })), // Friday night lights
      { x: 930, y: 540, r: 62, color: 'gold' as const }, { x: 930, y: 690, r: 60, color: 'warm' as const },
      ...[[90, 494], [710, 494], [90, 774], [710, 774]].map(([x, y]) => ({ x, y, r: 60, color: 'cool' as const })),
      ...[[76, 100], [164, 100], [252, 100], [340, 100], [130, 300], [230, 300], [330, 300], [618, 98], [758, 98]].map(([x, y]) => ({ x, y, r: 96, color: 'flood' as const }))],
    rallies: [{ key: 'ball', a: { x: 594, y: 134 }, b: { x: 646, y: 58 }, h: 46, s: 1500 }, { key: 'ball', a: { x: 728, y: 138 }, b: { x: 786, y: 58 }, h: 46, s: 1700 }, { key: 'tennisball', a: { x: 76, y: 142 }, b: { x: 76, y: 56 }, h: 14, s: 900 }, { key: 'tennisball', a: { x: 252, y: 142 }, b: { x: 252, y: 56 }, h: 14, s: 1000 }, { key: 'ball', a: { x: 184, y: 270 }, b: { x: 234, y: 348 }, h: 3, s: 1300 }],
    ground: () => {
      const [c, g] = tiles(64, 58, (col, row) => road(col, row) ? 'road' : row >= 22 && row <= 25 && col >= 32 ? 'walk' : 'grass'), r = painter(g); dash(g, 8, 447, W, 447); dash(g, 479, 0, 479, 400);
      const line = (x: number, y: number, w: number, h: number) => { r('#fffaf0', x, y, w, 2); r('#fffaf0', x, y + h - 2, w, 2); r('#fffaf0', x, y, 2, h); r('#fffaf0', x + w - 2, y, 2, h); };
      for (const [x, y, w, h] of courts) { r('#2f6b52', x - 4, y - 4, w + 8, h + 8); r('#3f6fa8', x, y, w, h); line(x, y, w, h); line(x + 9, y, w - 18, h); r('#fffaf0', x + 9, y + 32, w - 18, 2); r('#fffaf0', x + 9, y + 88, w - 18, 2); r('#fffaf0', x + w / 2 - 1, y + 32, 2, 58); }
      for (const [x, y, w, h] of sand) { r('#e3cd98', x, y, w, h); for (let i = 0; i < 90; i++) r(i % 2 ? '#d2b97f' : '#f2e0b4', x + rnd() * (w - 3) | 0, y + rnd() * (h - 2) | 0, 3, 1); r('#3b6fc0', x + 14, y + 10, w - 28, 2); r('#3b6fc0', x + 14, y + h - 12, w - 28, 2); r('#3b6fc0', x + 14, y + 10, 2, h - 20); r('#3b6fc0', x + w - 16, y + 10, 2, h - 20); }
      turf.forEach(([x, y, w, h], k) => {
        for (let i = 0; i * 28 < w; i++) r(i % 2 ? '#4f9a45' : '#5aa84e', x + i * 28, y, Math.min(28, w - i * 28), h);
        line(x + 8, y + 8, w - 16, h - 16);
        if (!k) { r('#fffaf0', x + w / 2 - 1, y + 8, 2, h - 16); ell(g, '#fffaf0', x + w / 2, y + h / 2, 28, 28); ell(g, '#55a149', x + w / 2, y + h / 2, 26, 26); r('#fffaf0', x + w / 2 - 1, y + h / 2 - 28, 2, 56); line(x + 8, y + 50, 44, h - 100); line(x + w - 52, y + 50, 44, h - 100); }
        else { r('#b02a28', x + 10, y + 10, 46, h - 20); r('#b02a28', x + w - 56, y + 10, 46, h - 20); for (let i = 0; i <= 10; i++) { r('#fffaf0', x + 56 + i * 44.8 | 0, y + 8, 2, h - 16); for (let j = 1; j < 5 && i < 10; j++) for (const yy of [70, h - 74]) r('#fffaf0', x + 56 + i * 44.8 + j * 9 | 0, y + yy, 1, 5); } g.save(); g.translate(x + 33, y + h / 2); g.rotate(-Math.PI / 2); sign(g, 'PANTHERS', 0, -6, '#fffaf0', 3); g.restore(); g.save(); g.translate(x + w - 33, y + h / 2); g.rotate(Math.PI / 2); sign(g, 'PANTHERS', 0, -6, '#fffaf0', 3); g.restore(); }
      });
      return c;
    },
  });
}

// ================= West Point Lake =================
const shoreX = (y: number) => 560 + 26 * Math.sin(y / 70) + 12 * Math.sin(y / 31);
const shoreY = (x: number) => 150 + 14 * Math.sin(x / 60) + 8 * Math.sin(x / 23);
const isle = (x: number, y: number, grow = 0) => ((x - 250) / (70 + grow)) ** 2 + ((y - 430) / (46 + grow)) ** 2 < 1;
const lakeAt = (x: number, y: number, m = 0) => x < shoreX(y) - m && y > shoreY(x) + m && !isle(x, y, m);
function lake(): Zone {
  const W = 60 * T, H = 44 * T, a = shoreX(330), b = shoreY(230), d = shoreX(590);
  const rampBoxes: Box[] = [[a - 46, 314, 80, 32], [214, b - 28, 32, 74], [294, 414, 74, 32], [d - 46, 574, 80, 32]];
  const ramps: Ramp[] = [
    { id: 'ramp0', spot: { x: a - 26, y: 330 }, land: { x: a + 22, y: 332 }, water: { x: a - 72, y: 330 } },
    { id: 'ramp1', spot: { x: 230, y: b + 26 }, land: { x: 230, y: b - 18 }, water: { x: 230, y: b + 70 } },
    { id: 'ramp2', spot: { x: 344, y: 430 }, land: { x: 300, y: 432 }, water: { x: 390, y: 430 } },
    { id: 'ramp3', spot: { x: d - 26, y: 590 }, land: { x: d + 22, y: 592 }, water: { x: d - 72, y: 590 } },
  ];
  const dx = shoreX(390), docks: Box[] = [[dx - 96, 382, 110, 18], [dx - 96, 366, 18, 34]];
  const road = (c: number, r: number) => r >= 18 && r <= 21 && c >= 48 || c >= 52 && c <= 55 && r >= 18;
  const lot = (c: number, r: number) => c >= 40 && c <= 47 && r >= 13 && r <= 26;
  const props = [
    P('trailer', a + 60, 322, [50, 10]), P('car1', a + 108, 324, [34, 12]),
    ...[[700, 268], [748, 268], [700, 400], [748, 400]].map(([x, y], i) => P('car' + i, x, y, [34, 12])),
    P('smoker', 846, 206, [40, 10]), P('picnic', 930, 204, [42, 10]), P('lamp', 800, 190, [6, 4]),
    ...[[60, 80, 0], [130, 110, 1], [300, 90, 0], [380, 120, 1], [450, 70, 0], [520, 110, 0], [600, 80, 1], [840, 230, 0], [920, 250, 0], [650, 480, 0], [720, 520, 1], [780, 460, 0], [660, 660, 1], [760, 640, 0], [920, 420, 1], [930, 560, 0], [920, 660, 1], [222, 408, 0], [200, 446, 1]].map(([x, y, k]) => P('tree' + k, x, y, [9, 6])),
    ...[[a + 42, 298], [d + 42, 560], [260, 130], [628, 372], [790, 280], [790, 440], [816, 560], [272, 400]].map(([x, y]) => P('lamp', x, y, [6, 4])),
    ...[[460, 640], [520, 480], [100, 170], [400, 176], [180, 470]].map(([x, y]) => P('reeds', x, y)),
    P('signpost', a + 44, 360, [8, 4]), P('bench', 640, 440, [28, 8]), P('cooler', 262, 432, [14, 6]), P('bin', 690, 190, [10, 6]),
  ];
  return zone({
    id: 'lake', name: 'West Point Lake', w: W, h: H, start: { x: 700, y: 330 }, props, ramps, dangers: ['goose', 'ants'],
    grass: (x, y) => !lakeAt(x, y, -16) && !road(x / T | 0, y / T | 0) && !lot(x / T | 0, y / T | 0),
    water: (x, y) => lakeAt(x, y) && !hit(docks, x, y),
    extra: (x, y, boat) => boat ? !lakeAt(x, y, 6) || hit(docks, x, y) : lakeAt(x, y) && !hit(rampBoxes, x, y) && !hit(docks, x, y),
    buildings: [{ id: 'bait', col: 41, row: 5, w: 8, h: 5, wall: '#4f7c7a', trim: '#f4ead0', text: 'BAIT & SUSHI', awning: '#ee7b30' },
      { id: 'mogers', col: 51, row: 5, w: 8, h: 5, wall: '#6d4a34', trim: '#d9b25a', text: "MOGER'S PITCOOKED", awning: '#a8342f' }],
    folk: [{ id: 'randy', x: a + 96, y: 352, dir: 1, look: 'randy' }, { id: 'captain', x: 244, y: 436, dir: 0, look: 'captain' }, { id: 'stargazer', x: dx - 60, y: 396, dir: 1, when: 'night', look: 'stargazer' }],
    spots: [{ id: 'rampSign', x: a + 44, y: 360, r: 20, lift: 20 }, { id: 'bench', x: 640, y: 444, r: 20, lift: 18 }, ...ramps.map(r => ({ id: r.id, ...r.spot, r: 24, lift: 18 }))],
    exits: [{ box: [W - 12, 288, 12, 64], to: 'hills', at: { x: 26, y: 688 } }, { box: [832, H - 12, 64, 12], to: 'kia', at: { x: 96, y: 26 } }],
    lights: [{ x: dx - 86, y: 374, r: 50, color: 'warm' }],
    birds: [[600, 250], [640, 560], [690, 600], [330, 60], [470, 130], [590, 470]].map(([x, y]) => ({ key: 'goose', x, y })),
    ground: () => {
      const [c, g] = tiles(60, 44, (col, row) => road(col, row) ? 'road' : lot(col, row) ? 'lot' : 'grass');
      const r = painter(g);
      dash(g, 776, 319, 952, 319); dash(g, 863, 356, 863, H);
      for (let y = 100; y < H; y += 2) for (let x = 0; x < 620; x += 2) {
        if (!lakeAt(x, y, -14)) continue;
        const ripple = Math.sin(x / 13 + Math.sin(y / 9) * 2) + Math.sin(y / 5) > 1.75;
        r(!lakeAt(x, y) ? '#e3cd98' : !lakeAt(x, y, 3) ? '#d8f3f5' : !lakeAt(x, y, 16) ? '#6cc3da' : ripple ? '#5fb4cf' : !lakeAt(x, y, 44) ? '#4ba3c3' : '#3a8bb0', x, y, 2, 2);
      }
      for (const [x, y, w, h] of rampBoxes) { // grooved concrete, fading under the water
        for (let i = 0; i < w; i += 2) for (let j = 0; j < h; j += 2) { const wet = lakeAt(x + i, y + j), line = (w > h ? i : j) % 8 === 0; r(wet ? line ? '#7fb3bd' : '#93c5cd' : line ? '#a8a091' : '#c9c2b4', x + i, y + j, 2, 2); }
      }
      for (const [x, y, w, h] of docks) { r('#2a1f2d', x - 1, y - 1, w + 2, h + 5); r('#6d4426', x, y + h, w, 3); for (let i = 0; i < w; i += 6) r(i % 12 ? '#b57c4a' : '#c98a52', x + i, y, 5, h); }
      return c;
    },
  });
}

// ================= The Kia plant =================
function kia(): Zone {
  const W = 52 * T, H = 36 * T;
  const road = (c: number, r: number) => c >= 4 && c <= 7 || r >= 18 && r <= 21 && c >= 4;
  const grass = (c: number, r: number) => c < 4 || r < 4 || c >= 46 && r < 17;
  const props: Prop[] = [];
  for (const [j, y] of [410, 470, 530].entries()) for (let i = 0; i < 11; i++) if ((i * 3 + j * 5) % 7) props.push(P('car' + (i + j) % 4, 190 + i * 54, y, [34, 12]));
  for (const x of [180, 340, 500, 660, 800]) props.push(P('lamp', x, 374, [6, 4]), P('lamp', x, 560, [6, 4]));
  for (const x of [170, 410, 640]) props.push(P('lamp', x, 276, [6, 4]));
  for (const [x, y, k] of [[30, 100, 0], [34, 240, 1], [28, 400, 0], [34, 520, 1], [770, 120, 0], [800, 200, 1], [180, 56, 0], [420, 50, 1], [640, 54, 0]]) props.push(P('tree' + k, x, y, [9, 6]));
  return zone({
    id: 'kia', name: 'The Kia Plant, West Point', w: W, h: H, start: { x: 300, y: 270 }, props, dangers: ['robot'],
    grass: (x, y) => grass(x / T | 0, y / T | 0),
    buildings: [{ id: 'kia', col: 11, row: 4, w: 34, h: 11, wall: '#e4e9ed', trim: '#b9c4cc', text: 'KIA PLANT', kind: 'factory' }],
    folk: [{ id: 'guard', x: 160, y: 284, dir: 0, look: 'guard' }],
    spots: [],
    exits: [{ box: [64, 0, 64, 12], to: 'lake', at: { x: 864, y: 684 } }, { box: [W - 12, 288, 12, 64], to: 'campus', at: { x: 26, y: 448 } }],
    lights: [200, 320, 560, 680].map(x => ({ x, y: 220, r: 70, color: 'cool' as const })),
    ground: () => {
      const [c, g] = tiles(52, 36, (col, row) => road(col, row) ? 'road' : grass(col, row) ? 'grass' : 'walk');
      dash(g, 95, 0, 95, 280); dash(g, 95, 356, 95, H); dash(g, 136, 319, W, 319);
      const r = painter(g);
      r('#7a788c', 140, 366, W - 140, H - 366);
      for (const y of [388, 448, 508]) for (let x = 163; x < 800; x += 54) r('#f4ead0', x, y, 2, 26);
      return c;
    },
  });
}

// ================= Indoors =================
interface Room { cols: number; rows: number; wall: string; floor: [string, string]; keeper: XY; things: [XY, XY]; props: (w: number, h: number) => Prop[]; dark?: true; extras?: Person[] }
const plants = (w: number) => [P('plant', 22, 66, [10, 6]), P('plant', w - 22, 66, [10, 6])];
const ROOMS: Record<Kind, Room> = {
  shop: { cols: 16, rows: 12, wall: '#c9a27c', floor: ['#b57c4a', '#a56e3f'], keeper: { x: 190, y: 74 }, things: [{ x: 60, y: 84 }, { x: 60, y: 138 }],
    props: w => [P('counter', 190, 94, [64, 12]), P('shelf', 60, 80, [40, 12]), P('shelf', 110, 80, [40, 12]), P('shelf', 60, 134, [40, 12]), P('shelf', 196, 146, [40, 12]), P('plant', w - 18, 66, [10, 6])] },
  cafe: { cols: 16, rows: 12, wall: '#a8634a', floor: ['#e4d8c0', '#d4c5a8'], keeper: { x: 70, y: 74 }, things: [{ x: 176, y: 96 }, { x: 60, y: 146 }],
    props: w => [P('counter', 70, 94, [64, 12]), P('cafetable', 176, 92, [22, 10]), P('cafetable', 60, 142, [22, 10]), P('cafetable', 206, 142, [22, 10]), P('plant', w - 18, 66, [10, 6])] },
  office: { cols: 16, rows: 11, wall: '#9fb0b4', floor: ['#7c8a92', '#74828a'], keeper: { x: 128, y: 76 }, things: [{ x: 46, y: 84 }, { x: 210, y: 128 }],
    props: w => [P('desk', 128, 96, [36, 12]), P('shelf', 46, 80, [40, 12]), P('desk', 210, 124, [36, 12]), P('desk', 46, 142, [36, 12]), P('plant', w - 22, 66, [10, 6])] },
  church: { cols: 18, rows: 15, wall: '#efe6d2', floor: ['#8c2f3a', '#822a35'], keeper: { x: 144, y: 72 }, things: [{ x: 196, y: 92 }, { x: 72, y: 132 }],
    props: w => [P('pulpit', 144, 92, [24, 10]), P('desk', 196, 88, [36, 12]), ...[128, 160, 192].flatMap(y => [P('pew', 78, y, [72, 8]), P('pew', 210, y, [72, 8])]), ...plants(w)] },
  theater: { cols: 18, rows: 15, wall: '#1d1822', floor: ['#34303f', '#2f2b39'], dark: true, keeper: { x: 252, y: 122 }, things: [{ x: 40, y: 124 }, { x: 144, y: 104 }],
    props: () => [P('curtain', 144, 92, [176, 40]), P('ghostlight', 144, 100, [10, 4]), P('desk', 40, 120, [36, 12]), ...[158, 186, 210].flatMap(y => [P('seats', 80, y, [72, 8]), P('seats', 208, y, [72, 8])])] },
  brewery: { cols: 18, rows: 12, wall: '#8c4a36', floor: ['#9aa0a4', '#8e9498'], keeper: { x: 100, y: 76 }, things: [{ x: 214, y: 98 }, { x: 250, y: 148 }],
    props: () => [P('taps', 100, 98, [96, 14]), ...[184, 218, 252].map(x => P('tank', x, 92, [28, 12])), P('cafetable', 60, 146, [22, 10]), P('cafetable', 190, 152, [22, 10]), P('desk', 250, 144, [36, 12])] },
  diner: { cols: 17, rows: 12, wall: '#d8372f', floor: ['#fffaf0', '#c8342c'], keeper: { x: 130, y: 72 }, things: [{ x: 40, y: 150 }, { x: 244, y: 84 }],
    props: () => [P('lunchcounter', 110, 98, [176, 18]), P('colacooler', 244, 80, [24, 10]), P('jukebox', 40, 146, [22, 10]), P('cafetable', 130, 152, [22, 10]), P('cafetable', 214, 152, [22, 10])] },
  bbq: { cols: 17, rows: 12, wall: '#8a5a3c', floor: ['#9a6a42', '#8f613b'], keeper: { x: 78, y: 74 }, things: [{ x: 206, y: 100 }, { x: 60, y: 152 }],
    props: w => [P('counter', 78, 94, [64, 12]), P('picnic', 206, 96, [42, 10]), P('picnic', 60, 148, [42, 10]), P('picnic', 206, 152, [42, 10]), P('plant', w - 18, 66, [10, 6])] },
  library: { cols: 19, rows: 13, wall: '#b9a58a', floor: ['#7f4a3a', '#774435'], keeper: { x: 152, y: 78 }, things: [{ x: 44, y: 164 }, { x: 262, y: 160 }],
    props: w => [P('counter', 152, 98, [64, 12]), ...[44, 90, 214, 260].flatMap(x => [P('shelf', x, 84, [40, 12]), P('shelf', x, 122, [40, 12])]), P('desk', 44, 160, [36, 12]), P('cafetable', 100, 166, [22, 10]), P('cafetable', 204, 166, [22, 10]), P('desk', w - 42, 156, [36, 12])] },
  gallery: { cols: 18, rows: 12, wall: '#f4f1ea', floor: ['#c9c2b4', '#c1baab'], keeper: { x: 250, y: 120 }, things: [{ x: 70, y: 92 }, { x: 144, y: 138 }],
    props: () => [...[70, 120, 170, 220].map((x, i) => P('easel' + i, x, 88, [22, 8])), P('easel4', 70, 154, [22, 8]), P('urn', 144, 134, [12, 6])] },
  concert: { cols: 22, rows: 16, wall: '#6d2430', floor: ['#4a2a34', '#45262f'], keeper: { x: 176, y: 134 }, things: [{ x: 96, y: 124 }, { x: 290, y: 100 }],
    props: () => [P('piano', 70, 92, [48, 14]), P('cello', 96, 120, [10, 6]), P('cello', 124, 120, [10, 6]), ...[150, 202, 232, 262].map(x => P('musicstand', x, 108, [10, 4])), P('roundtable', 290, 96, [38, 12]), ...[176, 202, 228].flatMap(y => [P('seats', 84, y, [72, 8]), P('seats', 268, y, [72, 8])])],
    extras: [[108, 118], [136, 118], [150, 92], [202, 92], [232, 92], [262, 92]].map(([x, y], i) => ({ id: 'm' + i, look: 'crowd' + i, x, y, dir: 0 as const, mute: true as const })) },
  mansion: { cols: 22, rows: 14, wall: '#8fa89a', floor: ['#8a5a3c', '#835538'], keeper: { x: 176, y: 90 }, things: [{ x: 80, y: 136 }, { x: 290, y: 86 }],
    props: w => [P('piano', 270, 170, [48, 14]), P('roundtable', 60, 130, [38, 16]), P('roundtable', 100, 130, [38, 16]), P('desk', 290, 82, [36, 12]), P('shelf', 60, 80, [40, 12]), P('shelf', 110, 80, [40, 12]), P('urn', 150, 66, [12, 6]), P('urn', 202, 66, [12, 6]), P('plant', w - 18, 66, [10, 6]), P('cafetable', 110, 190, [22, 10])] },
  greenhouse: { cols: 16, rows: 12, wall: '#bfe3da', floor: ['#b7a98a', '#ad9f80'], keeper: { x: 128, y: 92 }, things: [{ x: 60, y: 108 }, { x: 200, y: 150 }],
    props: () => [...[30, 56, 82, 170, 196, 222].flatMap(x => [P('plant', x, 76, [10, 6]), P(x % 4 ? 'topiary' : 'urn', x, 104, [10, 6])]), ...[40, 80, 180, 220].map(x => P('flowers', x, 146, [30, 10]))] },
  clinic: { cols: 20, rows: 12, wall: '#d5e4e6', floor: ['#eef4f2', '#d6e6e4'], keeper: { x: 84, y: 76 }, things: [{ x: 60, y: 152 }, { x: 264, y: 86 }],
    props: () => [P('counter', 84, 96, [64, 12]), P('labshelf', 264, 80, [44, 12]), P('bed', 200, 84, [38, 14]), P('bed', 264, 150, [38, 14]), P('cafetable', 60, 148, [22, 10]), P('plant', 22, 66, [10, 6]), P('plant', 150, 66, [10, 6])] },
  barber: { cols: 14, rows: 11, wall: '#d8c6ac', floor: ['#f4ead0', '#4a5568'], keeper: { x: 112, y: 88 }, things: [{ x: 50, y: 84 }, { x: 186, y: 130 }],
    props: w => [P('barberchair', 90, 104, [20, 8]), P('desk', 50, 80, [36, 12]), P('cafetable', 186, 126, [22, 10]), P('plant', w - 20, 66, [10, 6])] },
  hall: { cols: 22, rows: 15, wall: '#e6d6b8', floor: ['#c98a52', '#bf8049'], keeper: { x: 176, y: 100 }, things: [{ x: 70, y: 120 }, { x: 282, y: 84 }],
    props: w => [...[[70, 114], [70, 178], [130, 150], [222, 150], [282, 178], [282, 124]].map(([x, y]) => P('roundtable', x, y, [38, 16])), P('desk', 282, 80, [36, 12]), ...plants(w), P('flowers', 130, 68, [30, 10]), P('flowers', 222, 68, [30, 10])] },
  factory: { cols: 26, rows: 15, wall: '#c9d2d8', floor: ['#aab2b8', '#a2aab0'], keeper: { x: 320, y: 178 }, things: [{ x: 110, y: 136 }, { x: 380, y: 84 }],
    props: () => [P('belt', 150, 100, [208, 20]), P('belt', 150, 190, [208, 20]), P('arm', 110, 132, [18, 8]), P('arm', 190, 132, [18, 8]), P('arm', 280, 100, [18, 8]), P('desk', 380, 80, [36, 12]), P('desk', 350, 182, [36, 12])] },
};
const CANDLES = [[176, 92], [60, 142], [206, 142]];
const KEEPER_REACH = 34;
function room(id: string, back: Exit): Zone {
  const p = PLACES[id], R = ROOMS[p.kind], w = R.cols * T, h = R.rows * T + 8, mid = w / 2, WALL = 52;
  return zone({
    id: 'in:' + id, name: '', w, h, inside: true, dark: R.dark, start: { x: mid, y: h - 22 }, props: [...dress(id, R.props(w, h).filter(q => id !== 'barn' || q.key !== 'flowers'), R.things), ...id === 'barn' ? [P('masonjars', mid, 70, [180, 8])] : [], ...id === 'whosepie' ? [P('heldpie', 130, 121)] : [], ...id === 'pizza' ? CANDLES.slice(2).map(([x, y]) => P('candle', x, y + 1)) : []],
    extra: (x, y) => y < WALL || x < 8 || x > w - 8 || y > h - 10 && Math.abs(x - mid) > 13,
    folk: [{ id: 'keeper', look: id, ...R.keeper, dir: 0 }, ...R.extras ?? [], ...id === 'whosepie' ? [{ id: 'pieguy', look: 'pieguy', x: 130, y: 120, dir: 0 as const }] : []],
    spots: [{ id: 'keeper', ...R.keeper, r: KEEPER_REACH, lift: 26 }, { id: 'thing0', ...R.things[0], r: 22, lift: 26 }, { id: 'thing1', ...R.things[1], r: 22, lift: 26 }, ...id === 'library' ? [{ id: 'papers', x: 214, y: 127, r: 18, lift: 30 }] : []],
    exits: [back], lights: [{ x: mid, y: 90, r: 110, color: 'gold' }, { x: mid, y: 60, r: 70, color: 'pink' }, ...id === 'pizza' ? CANDLES.map(([x, y]) => ({ x, y: y - 28, r: 40, color: 'gold' as const })) : []],
    ground: () => {
      const [c, g] = canvas(w, h), r = painter(g);
      for (let y = 0; y < R.rows + 1; y++) for (let x = 0; x < R.cols; x++) {
        const odd = (x + y) % 2;
        r(R.floor[p.kind === 'barber' || p.kind === 'clinic' || p.kind === 'cafe' || p.kind === 'diner' ? odd : y % 2], x * T, y * T, T, T);
        if (p.kind === 'shop' || p.kind === 'hall') { r('#00000018', x * T, y * T + 15, T, 1); r('#00000018', x * T + (y % 2 ? 4 : 12), y * T, 1, T); }
      }
      r(R.wall, 0, 0, w, WALL - 8); r('#00000022', 0, WALL - 18, w, 10); r('#2a1f2d', 0, WALL - 9, w, 2); r('#00000030', 0, WALL - 7, w, 5);
      if (p.kind === 'church') for (let x = 30; x < w - 20; x += 38) { r('#2a1f2d', x, 6, 14, 28); r('#5aa0c8', x + 1, 7, 12, 12); r('#f2c53d', x + 1, 19, 12, 6); r('#d86a5a', x + 1, 25, 12, 8); }
      else if (p.kind === 'hall') for (let x = 20; x < w - 20; x += 40) { r('#2a1f2d', x, 4, 22, 30); r('#ffe7a3', x + 1, 5, 20, 28); r('#b8485a', x + 1, 5, 5, 28); r('#b8485a', x + 16, 5, 5, 28); }
      else if (p.kind === 'diner') { // red walls, a white ribbon and round soda signs
        for (let x = 0; x < w; x++) r('#fffaf0', x, 33 + Math.round(Math.sin(x / 16) * 3), 1, 4);
        for (let x = 34; x < w - 20; x += 50) { ell(g, '#2a1f2d', x, 15, 12, 12); ell(g, '#fffaf0', x, 15, 11, 11); ell(g, '#e0281e', x, 15, 10, 10); for (let i = -9; i < 9; i++) r('#fffaf0', x + i, 14 + Math.round(Math.sin(i / 3) * 2), 1, 3); }
      } else if (p.kind === 'factory') for (let x = 0; x < w; x += 12) { r(x % 24 ? '#2a1f2d' : '#f2c53d', x, 30, 12, 5); }
      else if (p.kind !== 'theater' && p.kind !== 'concert') for (let x = 24; x < w - 30; x += 54) { r('#2a1f2d', x, 8, 26, 20); r(['#7fb0a0', '#e0a860', '#b8788a'][x % 3], x + 2, 10, 22, 16); r('#ffffff55', x + 4, 12, 8, 3); }
      for (const x of [0, w - 8]) r('#2a1f2d', x, 0, 8, h);
      r('#2a1f2d', 0, h - 10, mid - 14, 10); r('#2a1f2d', mid + 14, h - 10, mid, 10);
      r('#8c2f2a', mid - 13, h - 22, 26, 12); r('#c9764a', mid - 11, h - 20, 22, 8);
      return c;
    },
  });
}

// ================= The church parking lots =================
function lots(): Zone {
  const W = 44 * T, H = 30 * T, asphalt = (c: number, r: number) => r >= 4 && r <= 12 && c >= 2 && c <= 41 || r >= 17 && r <= 25 && c >= 2 && c <= 41 || c <= 3 && r >= 4 && r <= 25;
  const props = [
    ...[[110, 0], [164, 2], [540, 1], [594, 3]].flatMap(([x, k]) => [P('car' + k, x, 100, [34, 12]), P('car' + (k + 1) % 4, x, 390, [34, 12])]),
    ...[60, 230, 400, 570, 680].flatMap((x, i) => [P('tree' + i % 2, x, 52, [9, 6]), P('tree' + (i + 1) % 2, x + 20, 460, [9, 6])]),
    ...[120, 200, 280, 360, 440, 520, 600].map(x => P('flowers', x, 246, [30, 10])),
    ...[80, 250, 450, 640].flatMap(x => [P('lamp', x, 222, [6, 4]), P('lamp', x, 268, [6, 4])]),
    P('signpost', 60, 150, [8, 4]), P('table', 330, 180, [26, 8]), P('table', 366, 180, [26, 8]), P('picnic', 340, 330, [42, 10]),
  ];
  return zone({
    id: 'lots', name: 'The Church Parking Lots', w: W, h: H, start: { x: 60, y: 200 }, props, dangers: ['goose', 'cart'],
    grass: (x, y) => !asphalt(x / T | 0, y / T | 0),
    folk: [{ id: 'potluck', look: 'fan', x: 348, y: 166, dir: 0 }],
    spots: [{ id: 'lotSign', x: 60, y: 150, r: 20, lift: 20 }],
    exits: [{ box: [0, 180, 12, 56], to: 'square', at: { x: 742, y: 394 } }],
    ground: () => {
      const [c, g] = tiles(44, 30, (col, row) => asphalt(col, row) ? 'road' : 'grass'), r = painter(g);
      for (const y of [78, 368]) for (let x = 83; x < 660; x += 54) r('#f4ead0', x, y, 2, 26);
      return c;
    },
  });
}

// ================= Great Wolf Lodge =================
export const POOL = { x: 720, y: 480 };
function resort(): Zone {
  const W = 60 * T, H = 40 * T, pool = (x: number, y: number, grow = 0) => Math.hypot(Math.max(0, Math.abs(x - POOL.x) - 74), Math.max(0, Math.abs(y - POOL.y) - 8)) < 56 + grow;
  const road = (_c: number, r: number) => r >= 18 && r <= 21, lot = (c: number, r: number) => c >= 2 && c <= 25 && r >= 23 && r <= 37;
  const walk = (c: number, r: number) => c >= 15 && c <= 46 && r >= 14 && r < 18 || c >= 27 && c <= 30 && r >= 22 && r <= 30 || c >= 31 && c <= 57 && r >= 23 && r <= 37;
  const props = [
    ...[[90, 420, 0], [144, 420, 2], [252, 420, 1], [306, 420, 3], [90, 520, 3], [198, 520, 0], [252, 520, 2], [360, 520, 1]].map(([x, y, k]) => P('car' + k, x, y, [34, 12])),
    ...[[40, 120], [80, 70], [180, 80], [220, 250], [780, 70], [920, 80], [900, 250], [780, 240], [470, 600], [40, 620], [430, 400], [930, 620]].map(([x, y]) => P('logpine', x, y, [10, 6])),
    ...[[400, 250], [592, 250], [300, 280], [690, 280], [446, 480], [520, 380], [920, 380], [520, 590], [920, 590]].map(([x, y]) => P('lamp', x, y, [6, 4])),
    ...[[560, 412], [600, 412], [840, 412], [880, 412], [560, 584], [840, 584], [880, 584]].map(([x, y]) => P('lounger', x, y, [16, 8])), P('umbrella', 580, 420, [4, 4]), P('umbrella', 860, 420, [4, 4]), P('umbrella', 860, 592, [4, 4]), P('towelpile', 530, 480, [22, 8]),
    P('ziptower', 850, 190, [48, 12]), P('zipend', 84, 206, [8, 5]), P('flowers', 450, 244, [30, 10]), P('flowers', 544, 244, [30, 10]), P('luggage', 424, 262, [26, 10]),
  ];
  return zone({
    id: 'lodge', name: 'Great Wolf Lodge', w: W, h: H, start: { x: 496, y: 250 }, props, dangers: ['goose', 'cart'],
    grass: (x, y) => { const c = x / T | 0, r = y / T | 0; return !road(c, r) && !lot(c, r) && !walk(c, r); },
    water: (x, y) => pool(x, y),
    buildings: [{ id: 'lodge', col: 16, row: 3, w: 30, h: 11, wall: '#a9764a', trim: '#c98a52', text: 'GREAT WOLF LODGE', kind: 'lodge' }],
    folk: [{ id: 'gw-valet', look: 'gw-valet', x: 450, y: 264, dir: 0 }, { id: 'gw-poolguard', look: 'gw-poolguard', x: 570, y: 486, dir: 2 }],
    spots: [{ id: 'gw-zip', x: 850, y: 196, r: 26, lift: 70 }],
    exits: [{ box: [0, 288, 12, 64], to: 'events', at: { x: 806, y: 320 } }],
    lights: [{ x: POOL.x, y: POOL.y, r: 130, color: 'cool' }, { x: 496, y: 130, r: 120, color: 'gold' }],
    ground: () => {
      const [c, g] = tiles(60, 40, (col, row) => road(col, row) ? 'road' : lot(col, row) ? 'lot' : walk(col, row) ? 'walk' : 'grass'), r = painter(g);
      dash(g, 8, 319, W, 319); for (const y of [398, 498]) for (let x = 63; x < 410; x += 54) r('#f4ead0', x, y, 2, 26);
      for (let y = 400; y < 560; y += 2) for (let x = 570; x < 870; x += 2) if (pool(x, y, 6)) r(!pool(x, y) ? '#fffaf0' : !pool(x, y, -4) ? '#d8f5fb' : Math.sin(x / 12 + Math.sin(y / 8) * 2) + Math.sin(y / 5) > 1.7 ? '#a5e6f4' : '#54bfe0', x, y, 2, 2);
      for (let x = 850; x > 108; x -= 2) r('#2a1f2d22', x, 214, 2, 1); // the cable's shadow
      return c;
    },
    over: () => { const [c, g] = canvas(W, 220), p = curve(RIDES.zip.path, 60); for (const a of p) if (a.x > 92) { g.fillStyle = '#2a1f2d'; g.fillRect(Math.round(a.x), Math.round(a.y) - 36, 2, 2); } return c; },
  });
}

const OUTDOORS: Record<string, Zone> = Object.fromEntries([square(), boyd(), events(), college(), hills(), campus(), lake(), kia(), lots(), resort()].map(z => [z.id, z]));
/** Look up an area by id. Indoor areas are 'in:' plus the building's id. */
export function getZone(id: string): Zone | undefined {
  if (id.startsWith('den:')) return den(id);
  if (id.startsWith('lodge:') || id === 'in:lodge') return lodge(id);
  if (!id.startsWith('in:')) return OUTDOORS[id];
  const b = id.slice(3);
  for (const z of Object.values(OUTDOORS)) {
    const found = z.buildings.find(q => q.id === b);
    if (found && PLACES[b]) { const d = doorOf(found), R = ROOMS[PLACES[b].kind]; return room(b, { box: [R.cols * 8 - 14, R.rows * T, 28, 20], to: z.id, at: { x: d.x, y: d.y + 10 } }); }
  }
}

/** Where each area sits on the county map, in percent. Placed by real compass bearings from the square, distances squeezed. */
export const COUNTY: { id: string; name: string; x: number; y: number }[] = [
  { id: 'boyd', name: 'Boyd Park', x: 70, y: 12 }, { id: 'square', name: 'The Square', x: 70, y: 36 }, { id: 'lots', name: 'Church Lots', x: 90, y: 36 }, { id: 'events', name: 'South Main', x: 70, y: 62 }, { id: 'lodge', name: 'Great Wolf Lodge', x: 89, y: 72 },
  { id: 'college', name: 'College', x: 49, y: 38 }, { id: 'hills', name: 'Hills & Dales', x: 29, y: 36 }, { id: 'campus', name: 'Callaway Campus', x: 47, y: 64 }, { id: 'lake', name: 'West Point Lake', x: 11, y: 28 }, { id: 'kia', name: 'Kia Plant', x: 14, y: 86 },
];
/** Sights that aren't buildings, for the map's legend. */
export const SIGHTS: Record<string, [string, number, number][]> = {
  square: [['Lafayette Fountain', 384, 320], ['The Curry Man', 396, 690]], boyd: [['Sweetland Amphitheatre', 384, 150]],
  college: [['The quad', 408, 280]], hills: [['Hedge maze', 216, 470], ['Lily pond', 600, 320], ['Boxwood garden', 632, 438]],
  campus: [['Tennis courts', 208, 100], ['Beach volleyball', 688, 96], ['Soccer field', 230, 298], ['Callaway Stadium', 400, 690], ['Callaway Tower', 930, 620]],
  kia: [['Employee parking', 460, 470]], lots: [['Upper church lot', 360, 120], ['Lower church lot', 360, 350]],
  lodge: [['Outdoor pool', POOL.x, POOL.y], ['Zipline', 850, 150], ['Guest parking', 220, 480]],
};
/** Where in the county to find someone: a spot's id, 'in:<building>' or 'thing1@<building>'. */
export function whereIs(key: string): { zone: string; x: number; y: number } | undefined {
  if (key === 'cushion') return { zone: 'campus', x: 930, y: 692 };
  const b = lodgeRoom(key) ? 'lodge' : key.startsWith('in:') ? key.slice(3) : key.split('@')[1];
  for (const z of Object.values(OUTDOORS)) {
    const found = b ? z.buildings.find(q => q.id === b) : undefined; if (found) return { zone: z.id, ...doorOf(found) };
    const s = b ? undefined : [...z.folk, ...z.spots].find(q => q.id === key); if (s) return { zone: z.id, x: s.x || F.x, y: s.y || 150 };
  }
}
export const ROADS: [string, string][] = [['events', 'lodge'], ['boyd', 'square'], ['square', 'lots'], ['square', 'events'], ['square', 'college'], ['college', 'hills'], ['hills', 'lake'], ['lake', 'kia'], ['college', 'campus'], ['events', 'campus'], ['campus', 'kia']];

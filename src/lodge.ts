// Inside Great Wolf Lodge: every room, what's in it, the rides and what everybody says.
// The resort is real. The people, slides, games and jokes in here are invented for the game.
import { canvas, ell, sign, signWidth, type Ctx } from './art';
import { P, T, hit, painter, zone, type Exit, type Light, type Lock, type Person, type Prop, type Spot, type Zone } from './world';
import type { Page } from './story';

type XY = { x: number; y: number };
type Box = [number, number, number, number];
interface Door { to: string; x: number; label: string; lock?: Lock; at?: XY }
interface Room {
  name: string; cols: number; rows: number; wall: string; floor: [string, string]; door: number; doors?: Door[];
  props: Prop[]; folk?: Person[]; spots?: Spot[]; solid?: Box[]; lights?: Light[]; cozy?: true;
  water?: (x: number, y: number) => boolean; flow?: (x: number, y: number) => [number, number];
  paint?: (g: Ctx, r: ReturnType<typeof painter>, w: number, h: number) => void;
}
const n = (text: string, more: Partial<Page> = {}): Page => ({ text, ...more });
const s = (who: string) => (text: string, more: Partial<Page> = {}): Page => ({ who, text, ...more });
const spot = (id: string, x: number, y: number, r = 22, lift = 28): Spot => ({ id, x, y, r, lift });
const who = (id: string, x: number, y: number, dir: 0 | 1 | 2 = 0, more: Partial<Person> = {}): Person => ({ id, look: id, x, y, dir, ...more });
/** Somebody behind a counter, reachable from in front of it. */
const clerk = (id: string, x: number, y: number) => ({ folk: who(id, x, y - 20), spot: spot(id, x, y - 20, 36, 26), prop: { key: 'counter', x, y, solid: [64, 12] } as Prop });

const paige = s('Paige, Front Desk');
const BAND: Lock = { quest: 'lodge', step: 1, say: [n('A friendly beep and a red light. This door wants a wristband.'), n('The front desk gives them out to anybody who checks in.')] };
const BADGE: Lock = { quest: 'lodge', step: 4, say: [n('STAFF AREA. Through the little window you can see a mountain of towels with legs.'), n('You’d need a badge, and a good reason.')] };

// ---------- The slides and the zipline ----------
export interface Ride { zone: string; name: string; up?: XY[]; path: XY[]; speed: number; raft: string; color?: string; shout: string; done: string }
const xy = (...p: [number, number][]): XY[] => p.map(([x, y]) => ({ x, y }));
/** A smooth line through a few points. */
export function curve(p: XY[], per = 14): XY[] {
  const out: XY[] = [], at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < per; k++) {
    const t = k / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (q: 'x' | 'y') => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
    out.push({ x: f('x'), y: f('y') });
  }
  return [...out, p[p.length - 1]];
}
export const RIDES: Record<string, Ride> = {
  kudzu: { zone: 'lodge:park', name: 'The Kudzu Drop', up: xy([50, 290], [50, 92]), path: xy([50, 92], [112, 78], [190, 104], [244, 168], [262, 240], [270, 324]), speed: 185, raft: 'raft', color: '#58b04e', shout: 'The floor is gone. The floor was never there. WHEEEEE!', done: 'Straight down, like a dropped biscuit. You’re grinning so hard it hurts.' },
  gentle: { zone: 'lodge:park', name: 'Grandma’s Shortcut', up: xy([110, 290], [110, 122]), path: xy([110, 122], [152, 160], [134, 212], [190, 246], [262, 226], [318, 262], [330, 324]), speed: 95, raft: 'raft', color: '#f08ab0', shout: 'A gentle one. You have time to wave. A toddler passes you.', done: 'Lovely. You could do that every morning instead of coffee.' },
  long: { zone: 'lodge:park', name: 'The Long Way to Hogansville', up: xy([170, 290], [170, 92]), path: xy([170, 92], [262, 72], [366, 80], [394, 128], [338, 164], [250, 150], [214, 190], [300, 214], [382, 206], [398, 262], [388, 324]), speed: 150, raft: 'raft', color: '#4a90d9', shout: 'Left! Right! Left! Is that the ceiling? RIGHT!', done: 'You have now been through every part of this building, including one you think was a kitchen.' },
  zip: { zone: 'lodge', name: 'The zipline', up: xy([850, 196], [850, 112]), path: xy([850, 112], [700, 122], [480, 132], [260, 138], [112, 146], [108, 206]), speed: 165, raft: 'harness', shout: 'You’re FLYING! You can see the whole roof! Somebody left a frisbee up here!', done: 'You land running, then walking, then bowing. Two strangers clap.' },
};

// ---------- Water ----------
const inside = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const RIVER = { x: 640, y: 480 }, river = (x: number, y: number) => inside(x, y, RIVER.x, RIVER.y, 250, 122) && !inside(x, y, RIVER.x, RIVER.y, 190, 74);
const waves = (x: number, y: number) => x > 516 && x < 896 && y > 70 && y < 290, landing = (x: number, y: number) => x > 234 && x < 418 && y > 292 && y < 368, tub = (x: number, y: number) => inside(x, y, 110, 440, 54, 32);
const parkWater = (x: number, y: number) => waves(x, y) || landing(x, y) || tub(x, y) || river(x, y);

// ---------- The rooms ----------
const gifts = clerk('gw-gifts', 110, 130), swim = clerk('gw-swim', 288, 130), candy = clerk('gw-candy', 466, 130), prizes = clerk('gw-prizes', 540, 214);
const snack = clerk('gw-snack', 180, 590), lanes = clerk('gw-lanes', 90, 214), starter = clerk('gw-starter', 90, 250);
const suite = (name: string, wall: string, floor: [string, string], bed: string, at: string, more: Prop[], spots: Spot[], paint: Room['paint']): Room => ({
  name, cols: 18, rows: 13, wall, floor, door: 144, cozy: true, props: [P(bed, 70, 108, [58, 16]), P('logbed', 222, 108, [40, 14]), ...more], spots: [spot('gw-bed', 70, 112, 30), spot(at, 222, 112, 26), ...spots], paint, lights: [{ x: 70, y: 80, r: 70, color: 'warm' }, { x: 222, y: 80, r: 60, color: 'gold' }] });

// Built on demand: this file and world.ts use each other
const rooms = (): Record<string, Room> => ({
  'in:lodge': { name: 'The Grand Lobby', cols: 46, rows: 22, wall: '#8a5a36', floor: ['#b98a58', '#ad7f4f'], door: 368, cozy: true,
    doors: [{ to: 'lodge:staff', x: 60, label: 'STAFF AREA', lock: BADGE }, { to: 'lodge:shops', x: 180, label: 'SHOPS' }, { to: 'lodge:arcade', x: 300, label: 'ARCADE' }, { to: 'lodge:park', x: 436, label: 'WATER PARK', lock: BAND }, { to: 'lodge:dining', x: 568, label: 'DINING' }, { to: 'lodge:hall', x: 680, label: 'GUEST ROOMS', lock: BAND }],
    props: [P('frontdesk', 150, 206, [108, 14]), P('fireplace', 590, 200, [128, 14]), P('rocker', 536, 254, [20, 8]), P('rocker', 644, 254, [20, 8]), P('cocoa', 590, 292, [22, 8]), P('wolfstatue', 368, 190, [104, 18]), P('couch', 536, 296, [44, 12]), P('couch', 646, 296, [44, 12]), P('logpine', 28, 120, [10, 6]), P('logpine', 706, 120, [10, 6]), P('logpine', 236, 330, [10, 6]), P('logpine', 494, 336, [10, 6]), P('luggage', 250, 206, [26, 10]), P('luggage', 60, 290, [26, 10])],
    folk: [{ id: 'keeper', look: 'gw-paige', x: 150, y: 186, dir: 0 }, who('gw-milo', 590, 250, 1), who('gw-dad', 100, 270, 2), who('gw-teen', 486, 200, 0), who('gw-couple', 668, 262, 2, { flip: true }), who('gw-twins', 240, 260, 2)],
    spots: [{ id: 'keeper', x: 150, y: 186, r: 36, lift: 26 }, spot('gw-fire', 590, 204, 24, 40), spot('gw-statue', 368, 196, 30, 96)],
    lights: [{ x: 590, y: 190, r: 120, color: 'warm' }, { x: 150, y: 170, r: 90, color: 'gold' }, { x: 368, y: 160, r: 110, color: 'gold' }],
    paint: (g, r) => { ell(g, '#5a3a22', 590, 250, 84, 40); ell(g, '#c98a52', 590, 250, 80, 37); ell(g, '#2f5a4a', 590, 250, 70, 31); ell(g, '#c98a52', 590, 250, 48, 20); ell(g, '#a8452f', 590, 250, 42, 17); ell(g, '#8c2f2a', 368, 250, 92, 44); ell(g, '#c9764a', 368, 250, 84, 38); ell(g, '#8c2f2a', 368, 250, 70, 30); paw(g, 368, 250, '#f2d9a8'); for (const x of [120, 240, 368, 502, 624]) { r('#5a3a22', x - 5, 0, 10, 44); r('#75502f', x - 3, 0, 3, 44); } } },

  'lodge:park': { name: 'The Indoor Water Park', cols: 58, rows: 42, wall: '#3f8f9c', floor: ['#cfe9ea', '#c0dfe2'], door: 464, doors: [{ to: 'lodge', x: 466, label: 'POOL', at: { x: 640, y: 420 } }],
    water: parkWater, flow: (x, y) => { if (!river(x, y)) return [0, 0]; const a = Math.atan2((y - RIVER.y) / 98, (x - RIVER.x) / 220); return [-Math.sin(a) * 34, Math.cos(a) * 20]; },
    solid: [[12, 52, 408, 232]],
    props: [P('fort', 640, 510, [84, 16]), snack.prop, P('lounger', 250, 420), P('lounger', 290, 420), P('lounger', 330, 420), P('lounger', 250, 480), P('lounger', 290, 480), P('umbrella', 350, 486, [4, 4]), P('towelpile', 440, 330, [22, 8]), P('logpine', 900, 340, [10, 6]), P('logpine', 30, 620, [10, 6]), P('logpine', 900, 640, [10, 6]), P('cafetable', 70, 620, [22, 10]), P('cafetable', 290, 620, [22, 10])],
    folk: [who('gw-guard', 486, 200, 2), who('gw-nana', 320, 440, 0), snack.folk], spots: [spot('gw-kudzu', 50, 296, 22, 34), spot('gw-gentle', 110, 296, 22, 34), spot('gw-long', 170, 296, 22, 34), spot('gw-bucket', 640, 514, 26, 70), spot('gw-tub', 110, 486, 24, 20), snack.spot],
    lights: [{ x: 640, y: 440, r: 140, color: 'cool' }],
    paint: (g, r, w) => {
      for (let x = 10; x < w; x += 46) { r('#2a1f2d', x, 4, 34, 32); r('#9fdcf0', x + 1, 5, 32, 30); r('#d8f5fb', x + 4, 7, 6, 26); }
      for (let y = 52; y < 640; y += 2) for (let x = 12; x < w - 12; x += 2) { // every pool, with ripples and a bright edge
        if (!parkWater(x, y)) continue;
        const edge = !parkWater(x, y - 4) || !parkWater(x - 4, y) || !parkWater(x + 4, y) || !parkWater(x, y + 4), swell = waves(x, y) ? Math.sin(y / 11 + Math.sin(x / 40)) > .72 : Math.sin(x / 11 + Math.sin(y / 7) * 2) + Math.sin(y / 5) > 1.7;
        r(edge ? '#eafcff' : swell ? '#8fe0f2' : tub(x, y) ? '#79d6d2' : waves(x, y) && y < 130 ? '#3fa6d0' : '#5cc3e2', x, y, 2, 2);
      }
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; ell(g, i % 2 ? '#f2c53d' : '#f08ab0', Math.round(RIVER.x + Math.cos(a) * 220), Math.round(RIVER.y + Math.sin(a) * 98), 5, 3); ell(g, '#5cc3e2', Math.round(RIVER.x + Math.cos(a) * 220), Math.round(RIVER.y + Math.sin(a) * 98), 2, 1); }
      // The mountain the slides come down
      r('#2a1f2d', 12, 52, 408, 234); r('#6f8a5c', 14, 54, 404, 228); for (let i = 0; i < 90; i++) { const x = 16 + (i * 97) % 390, y = 58 + (i * 53) % 216; r(i % 3 ? '#7f9b6a' : '#5f7a4e', x, y, 12, 4); }
      for (const x of [50, 110, 170]) { r('#2a1f2d', x - 10, x === 110 ? 112 : 82, 20, (x === 110 ? 172 : 202)); for (let y = x === 110 ? 114 : 84; y < 282; y += 5) { r('#c98a52', x - 9, y, 18, 4); r('#e0a870', x - 9, y, 18, 1); } }
      for (const k of ['long', 'kudzu', 'gentle']) { const q = RIDES[k], p = curve(q.path, 40).filter(a => a.y < 300); for (const [c, w] of [['#2a1f2d', 11], [q.color!, 9], ['#ffffff66', 4]] as const) for (const a of p) ell(g, c, Math.round(a.x) - (w === 4 ? 2 : 0), Math.round(a.y) - (w === 4 ? 2 : 0), w, Math.round(w * .8)); }
      sign(g, 'SLIDES', 206, 60, '#fff7e2', 2);
    } },

  'lodge:arcade': { name: 'The Arcade', cols: 40, rows: 20, wall: '#1a1236', floor: ['#1e163f', '#191236'], door: 320, doors: [{ to: 'lodge:golf', x: 70, label: 'MINI GOLF' }, { to: 'lodge:bowl', x: 570, label: 'BOWLING' }],
    props: [P('djbooth', 90, 288, [68, 14]), P('speaker', 36, 290, [24, 12]), P('speaker', 144, 290, [24, 12]), P('airhockey', 412, 284, [68, 16]), P('pinball', 490, 124, [24, 14]), P('pinball', 604, 136, [24, 14]), P('pinball', 40, 128, [24, 14]), P('cab1', 360, 206, [22, 12]), P('cab0', 390, 206, [22, 12]), P('cabhowl', 180, 120, [34, 14]), P('cabclaw', 290, 120, [34, 14]), P('cabskee', 410, 124, [40, 26]), P('cab0', 110, 200, [22, 12]), P('cab1', 140, 200, [22, 12]), P('cab2', 170, 200, [22, 12]), P('cab2', 300, 206, [22, 12]), P('cab0', 330, 206, [22, 12]), prizes.prop, P('plushwall', 540, 150, [72, 10])],
    folk: [prizes.folk, who('gw-kid', 154, 222, 1), who('gw-dj', 90, 268)], spots: [spot('gw-howl', 180, 126, 24, 44), spot('gw-claw', 290, 126, 24, 44), spot('gw-skee', 410, 130, 26, 44), spot('gw-cabs', 316, 212, 22, 36), prizes.spot, spot('gw-dj', 90, 272, 38, 30), spot('gw-hockey', 412, 290, 24, 40)],
    lights: [{ x: 180, y: 100, r: 70, color: 'pink' }, { x: 290, y: 100, r: 70, color: 'cool' }, { x: 410, y: 100, r: 70, color: 'gold' }, { x: 540, y: 170, r: 80, color: 'pink' }],
    paint: (_g, r, w, h) => { for (let i = 0; i < 130; i++) r(['#f08ab0', '#5cc3e2', '#f2c53d', '#8fe05a'][i % 4], 12 + (i * 131) % (w - 24), 58 + (i * 71) % (h - 74), i % 3 + 2, 2); } },

  'lodge:golf': { name: 'Mini Golf', cols: 30, rows: 19, wall: '#4f7c4a', floor: ['#a9764a', '#9c6c43'], door: 240,
    props: [P('windmill', 150, 130, [34, 12]), P('logpine', 30, 110, [10, 6]), P('logpine', 450, 110, [10, 6]), P('logpine', 450, 230, [10, 6]), P('bearstump', 380, 124, [26, 10]), starter.prop], folk: [starter.folk, who('gw-putter', 330, 178, 2)], spots: [starter.spot, spot('gw-windmill', 150, 136, 24, 50), spot('gw-bear', 380, 130, 22, 34)],
    paint: (g, r) => { for (const [x, y, w, h] of [[70, 84, 190, 26], [224, 84, 36, 90], [290, 150, 150, 34], [160, 200, 190, 30]]) { r('#2a1f2d', x - 3, y - 3, w + 6, h + 6); r('#e0d2b0', x - 2, y - 2, w + 4, h + 4); r('#4fae5a', x, y, w, h); for (let i = 0; i < w; i += 16) r('#58bb64', x + i, y, 8, h); } for (const [x, y] of [[242, 160], [424, 166], [336, 214]]) { ell(g, '#2a1f2d', x, y, 4, 3); r('#2a1f2d', x, y - 20, 1, 20); r('#e0483e', x + 1, y - 20, 8, 6); } } },

  'lodge:bowl': { name: 'Mini Bowling', cols: 30, rows: 17, wall: '#2f4a6b', floor: ['#7f5a3c', '#775336'], door: 240,
    props: [lanes.prop, P('ballrack', 250, 206, [40, 10]), P('couch', 400, 226, [44, 12]), P('cafetable', 150, 246, [22, 10])], folk: [lanes.folk, who('gw-bowler', 340, 206, 1)], spots: [lanes.spot, spot('gw-bowl', 250, 212, 24, 24)],
    solid: [[130, 52, 300, 112]], lights: [{ x: 280, y: 70, r: 110, color: 'pink' }, { x: 180, y: 70, r: 80, color: 'cool' }],
    paint: (g, r) => { for (let i = 0; i < 6; i++) { const x = 132 + i * 50; r('#2a1f2d', x, 52, 48, 114); r('#3a3346', x + 1, 52, 46, 112); r('#e0b070', x + 8, 52, 32, 112); for (let k = 0; k < 4; k++) r('#cf9d5c', x + 15 + k * 7, 52, 1, 112); r('#1d1822', x + 8, 52, 32, 12); for (const [a, b] of [[24, 64], [20, 60], [28, 60], [16, 57], [24, 57], [32, 57]]) { ell(g, '#fffaf0', x + a, b, 2, 4); r('#e0483e', x + a - 1, b - 2, 2, 1); } for (let k = 0; k < 3; k++) r('#a8452f', x + 18 + k * 5, 128 - (k === 1 ? 4 : 0), 2, 5); } } },

  'lodge:dining': { name: 'The Dining Hall', cols: 44, rows: 20, wall: '#9a5a3a', floor: ['#d9c7a4', '#cfbc98'], door: 352, cozy: true,
    props: [P('buffet', 130, 128, [118, 14]), P('grillline', 352, 128, [96, 14]), P('sweetcase', 574, 128, [96, 14]), ...[[100, 210], [210, 230], [480, 220], [600, 236], [300, 220], [150, 290], [540, 296], [56, 270], [250, 296], [400, 200], [436, 290], [640, 296], [660, 190]].map(([x, y]) => P('cafetable', x, y, [22, 10])), P('logpine', 24, 110, [10, 6]), P('logpine', 680, 110, [10, 6])],
    folk: [who('gw-buffet', 130, 106), who('gw-grill', 352, 106), who('gw-sweets', 574, 106), who('gw-family', 210, 250, 1)], spots: [spot('gw-buffet', 130, 108, 36, 26), spot('gw-grill', 352, 108, 36, 26), spot('gw-sweets', 574, 108, 36, 26)],
    paint: (g, r) => { for (const [t, x] of [['THE BIG BUFFET', 130], ['CAMPFIRE GRILL', 352], ['SWEET TOOTH', 574]] as const) plank(g, r, t, x, 8); } },

  'lodge:shops': { name: 'The Shops', cols: 36, rows: 17, wall: '#6b8a5a', floor: ['#c69a66', '#bb8f5d'], door: 288,
    props: [gifts.prop, swim.prop, candy.prop, P('rack', 60, 200, [36, 10]), P('rack', 160, 200, [36, 10]), P('plushwall', 110, 84, [72, 10]), P('swimrack', 288, 84, [60, 10]), P('candywall', 466, 84, [72, 10]), P('swimrack', 250, 206, [60, 10]), P('candybin', 430, 200, [30, 10]), P('candybin', 500, 200, [30, 10])],
    folk: [gifts.folk, swim.folk, candy.folk], spots: [gifts.spot, swim.spot, candy.spot, spot('gw-rack', 110, 206, 34, 20)],
    paint: (g, r) => { for (const [t, x] of [['GIFTS', 110], ['SWIM SHOP', 288], ['CANDY', 466]] as const) plank(g, r, t, x, 4); r('#00000022', 198, 52, 2, 180); r('#00000022', 376, 52, 2, 180); } },

  'lodge:hall': { name: 'Guest Rooms', cols: 34, rows: 11, wall: '#7a5236', floor: ['#8c3f3a', '#843934'], door: 272, cozy: true,
    doors: [{ to: 'lodge:den', x: 90, label: 'WOLF DEN' }, { to: 'lodge:camp', x: 272, label: 'CAMPOUT' }, { to: 'lodge:cabin', x: 454, label: 'LOG CABIN' }],
    props: [P('housecart', 180, 92, [34, 10]), P('logpine', 24, 80, [10, 6]), P('logpine', 520, 80, [10, 6]), P('luggage', 370, 84, [26, 10])], folk: [who('gw-house', 212, 94, 2)], spots: [],
    paint: (g, _r, w) => { for (let x = 40; x < w; x += 60) paw(g, x, 126, '#a85a50'); } },
  'lodge:den': suite('The Wolf Den Suite', '#5f6a7c', ['#6b7686', '#64707f'], 'dencave', 'gw-cubs', [P('wolfrug', 144, 170), P('lanternlamp', 144, 84, [8, 6])], [spot('gw-rug', 144, 168, 20, 16)], (g, r, w) => { r('#2f3a5c', 8, 0, w - 16, 43); ell(g, '#fff7d8', 220, 18, 11, 11); for (let i = 0; i < 26; i++) r('#fff', 14 + (i * 47) % 260, 4 + (i * 13) % 34, 1, 1); for (let x = 8; x < w - 8; x += 18) { const k = 8 + x * 7 % 14; for (let y = 0; y < k; y++) r('#1f2a44', x + 9 - y / 2, 43 - k + y, y + 1, 1); } for (const x of [110, 170]) paw(g, x, 130, '#7d8999'); }),
  'lodge:camp': suite('The Campout Suite', '#3f5f7c', ['#7fae5c', '#77a555'], 'tentbed', 'gw-smores', [P('campfire', 144, 160, [20, 8])], [spot('gw-campfire', 144, 164, 22, 24)], (_g, r, w) => { r('#26364f', 8, 0, w - 16, 43); for (let i = 0; i < 40; i++) r('#fff4c8', 12 + (i * 61) % 266, 3 + (i * 17) % 36, 1, 1); }),
  'lodge:cabin': suite('The Log Cabin Suite', '#9a6238', ['#b57c4a', '#a97244'], 'bigbed', 'gw-owl', [P('rocker', 144, 170, [20, 8]), P('lanternlamp', 144, 84, [8, 6])], [spot('gw-rocker', 144, 174, 20, 24)], (_g, r, w) => { for (let y = 0; y < 43; y += 8) { r('#b5774a', 8, y, w - 16, 7); r('#7a4a2a', 8, y + 7, w - 16, 1); } }),

  'lodge:staff': { name: 'Staff Area', cols: 52, rows: 25, wall: '#7f8a90', floor: ['#a9b0b2', '#a0a8aa'], door: 416,
    solid: [[244, 52, 12, 108], [532, 52, 12, 108], [232, 236, 10, 96], [536, 236, 10, 96]],
    props: [P('washer', 34, 108, [26, 12]), P('washer', 64, 108, [26, 12]), P('dryer', 94, 108, [26, 12]), P('dryer', 124, 108, [26, 12]), P('laundrycart', 172, 106, [28, 10]), P('laundrycart', 214, 124, [28, 10]), P('foldtable', 70, 194, [62, 10]), P('towelpile', 26, 150, [22, 8]), P('towelpile', 226, 196, [22, 8]),
      P('pumps', 330, 110, [90, 14]), P('pipes', 432, 84, [60, 10]), P('pegboard', 496, 56), P('drums', 290, 190, [40, 10]), P('tubestack', 506, 128, [28, 12]), P('tubestack', 500, 190, [28, 12]), P('wetfloor', 420, 168, [10, 6]),
      P('kitchenline', 640, 110, [124, 14]), P('fridge', 790, 108, [38, 14]), P('dishrack', 566, 106, [26, 12]), P('preptable', 700, 190, [58, 10]), P('boxes', 800, 200, [40, 14]),
      P('vending', 32, 282, [30, 12]), P('coffeebar', 96, 276, [44, 10]), P('lockers', 190, 280, [60, 10]), P('cafetable', 90, 336, [22, 10]), P('couch', 180, 344, [44, 12]), P('cafetable', 40, 372, [22, 10]),
      P('housecart', 286, 254, [34, 10]), P('housecart', 330, 254, [34, 10]), P('boxes', 284, 372, [40, 14]), P('mopbucket', 372, 250, [18, 8]), P('golfcart', 492, 270, [50, 14]), P('boxes', 506, 370, [40, 14]),
      P('lostshelf', 574, 292, [42, 12]), P('lostshelf', 622, 292, [42, 12]), P('boxes', 600, 376, [40, 14]), P('headshelf', 702, 284, [60, 10]), P('vanity', 786, 292, [42, 12]), P('costume', 676, 350, [24, 8]), P('costume', 706, 350, [24, 8]), P('costumetrunk', 794, 366, [36, 12])],
    folk: [who('gw-laundry', 158, 150, 2, { flip: true }), who('gw-folder', 70, 180), who('gw-pumps', 340, 142), who('gw-tech', 470, 140, 1), who('gw-chef', 640, 142), who('gw-break', 146, 346, 2), who('gw-wolfy', 752, 326)],
    spots: [spot('gw-dryers', 109, 112, 20, 34), spot('gw-dials', 376, 114, 22, 34), spot('gw-found', 598, 298, 28, 44), spot('gw-costume', 690, 354, 22, 40), spot('gw-board', 300, 60, 22, 10), spot('gw-vending', 32, 288, 20, 46), spot('gw-lockers', 190, 286, 24, 40), spot('gw-vanity', 786, 298, 22, 50), spot('gw-cart', 492, 276, 26, 40), spot('gw-waffles', 700, 196, 24, 30)],
    lights: [{ x: 330, y: 90, r: 90, color: 'cool' }, { x: 640, y: 90, r: 100, color: 'warm' }, { x: 786, y: 260, r: 60, color: 'gold' }],
    paint: (g, r) => {
      // Every department has its own floor, worn in its own way
      for (let y = 52; y < 208; y += 12) for (let x = 8; x < 244; x += 12) r((x / 12 + y / 12 | 0) % 2 ? '#bcd6de' : '#a9c8d2', x, y, 12, 12);
      for (let y = 52; y < 208; y += 8) for (let x = 256; x < 532; x += 8) { r('#6f7a80', x, y, 8, 8); r('#59636a', x + 2, y + 2, 4, 4); } for (const [x, w] of [[268, 128], [430, 60]]) { r('#4a90d966', x, 112, w, 12); r('#9fdcf088', x + 10, 115, w - 34, 1); }
      for (let y = 52; y < 208; y += 14) for (let x = 544; x < 824; x += 14) r((x / 14 + y / 14 | 0) % 2 ? '#f4efe2' : '#b8483c', x, y, 14, 14);
      for (let y = 238; y < 396; y += 10) for (let x = 8; x < 232; x += 20) { r('#b98a58', x, y, 20, 10); r('#a97a4a', x, y + 9, 20, 1); r('#a97a4a', x + (y % 20 ? 5 : 15), y, 1, 9); }
      r('#6b3f5c', 650, 238, 174, 158); for (let y = 244; y < 394; y += 12) for (let x = 656; x < 820; x += 12) r(y % 24 === 4 ? '#7c4c6c' : '#f2c53d55', x + y % 24 / 2, y, 2, 2);
      // Pipes, ducts and caged lights, because nobody out front ever has to see them
      r('#2a1f2d', 8, 10, 816, 13); r('#b9c4cc', 8, 11, 816, 11); r('#e6eef0', 8, 12, 816, 2); for (let x = 40; x < 820; x += 52) { r('#8d979c', x, 10, 4, 13); } r('#2a1f2d', 8, 27, 816, 6); r('#4a90d9', 8, 28, 816, 4); r('#2a1f2d', 8, 35, 816, 5); r('#e0483e', 8, 36, 816, 3);
      for (const x of [196, 494, 760]) { r('#2a1f2d', x, 22, 10, 22); r('#4a90d9', x + 1, 22, 8, 21); r('#f2c53d', x - 2, 28, 14, 4); }
      // Cinder-block dividers
      for (const [x, y, w, h] of [[244, 40, 12, 120], [532, 40, 12, 120], [232, 224, 10, 108], [536, 224, 10, 108]]) { r('#2a1f2d', x - 1, y, w + 2, h + 1); r('#c4cacc', x, y, w, h - 16); r('#8d979c', x, y + h - 16, w, 15); for (let k = y + 10; k < y + h - 16; k += 10) r('#a9b0b2', x, k, w, 1); }
      for (const [t, x] of [['LAUNDRY', 126], ['PUMP ROOM', 394], ['KITCHEN', 688]] as const) plank(g, r, t, x, 4);
      r('#2a1f2d', 282, 8, 34, 30); r('#c98a52', 283, 9, 32, 28); for (const [x, y, c] of [[286, 12, '#fff'], [298, 11, '#f2c53d'], [306, 20, '#f08ab0'], [288, 22, '#9fdcf0'], [297, 27, '#8fe05a']] as const) r(c, x, y, 8, 8);
      for (let x = 12; x < 820; x += 16) { r('#f2c53d', x, 212, 10, 3); r('#2a1f2d', x + 10, 212, 6, 3); r('#f2c53d', x, 224, 10, 3); r('#2a1f2d', x + 10, 224, 6, 3); } for (const x of [180, 420, 620]) { sign(g, 'CARTS KEEP RIGHT', x, 217, '#5a656a'); }
      for (const [t, x] of [['BREAK ROOM', 120], ['LOST AND FOUND', 598], ['COSTUMES', 740]] as const) { r('#2a1f2d', x - signWidth(t) / 2 - 4 | 0, 229, signWidth(t) + 8, 11); sign(g, t, x, 232, '#fff7e2'); }
      r('#00000022', 404, 236, 24, 150); for (let y = 250; y < 380; y += 26) { r('#f2c53d', 415, y, 3, 12); for (let k = 0; k < 4; k++) r('#f2c53d', 415 - k, y - 4 + k, 3 + k * 2, 1); }
    } },
});
const paw = (g: Ctx, x: number, y: number, c: string) => { ell(g, c, x, y + 4, 7, 5); for (const [a, b] of [[-8, -2], [-3, -6], [3, -6], [8, -2]]) ell(g, c, x + a, y + b, 2, 3); };
const plank = (g: Ctx, r: ReturnType<typeof painter>, text: string, x: number, y: number) => { const w = signWidth(text) * 2 + 14; r('#2a1f2d', x - w / 2, y, w, 18); r('#c98a52', x - w / 2 + 1, y + 1, w - 2, 16); r('#e0a870', x - w / 2 + 1, y + 1, w - 2, 2); sign(g, text, x, y + 4, '#2a1f2d', 2); };

const WALL = 52;
let built: Record<string, Room> | undefined;
export const LODGE_ROOMS = () => Object.keys(built ??= rooms());
/** Which room somebody or something is in. */
export const lodgeRoom = (key: string) => { built ??= rooms(); return key === 'in:lodge' ? key : Object.keys(built).find(k => [...built![k].folk ?? [], ...built![k].spots ?? []].some(q => q.id === key)); };
/** Which way to walk from one room to reach another: the room after this one. */
export function wayTo(from: string, to: string): string | undefined {
  built ??= rooms(); const next = (z: string) => (built![z]?.doors ?? []).map(d => d.to);
  const below = (z: string): boolean => z === to || next(z).some(below);
  return next(from).find(below) ?? Object.keys(built).find(k => next(k).includes(from));
}

export function lodge(id: string): Zone | undefined {
  built ??= rooms(); const R = built[id]; if (!R) return;
  const w = R.cols * T, h = R.rows * T + 8, mid = R.door, parent = Object.keys(built).find(k => built![k].doors?.some(d => d.to === id)), back: Exit = parent
    ? { box: [mid - 14, h - 8, 28, 20], to: parent, at: { x: built[parent].doors!.find(d => d.to === id)!.x, y: 72 } }
    : { box: [mid - 14, h - 8, 28, 20], to: 'lodge', at: { x: 496, y: 236 } };
  const doors = R.doors ?? [], foot = (z: string): XY => { const q = built![z]; return { x: q.door, y: q.rows * T + 8 - 24 }; };
  return zone({
    id, name: R.name, w, h, inside: true, start: { x: mid, y: h - 24 }, props: R.props, folk: R.folk ?? [], spots: R.spots ?? [], water: R.water ?? (() => false), flow: R.flow,
    lights: [{ x: w / 2, y: 100, r: 130, color: 'gold' }, ...R.lights ?? []],
    extra: (x, y) => y < WALL && !doors.some(d => Math.abs(x - d.x) < 11 && y > 40) || x < 8 || x > w - 8 || y > h - 10 && Math.abs(x - mid) > 13 || hit(R.solid ?? [], x, y),
    exits: [back, ...doors.map(d => ({ box: [d.x - 11, 40, 22, 16] as Box, to: d.to, at: d.at ?? foot(d.to), lock: d.lock }))],
    ground: () => {
      const [c, g] = canvas(w, h), r = painter(g);
      for (let y = 0; y <= R.rows; y++) for (let x = 0; x < R.cols; x++) { r(R.floor[R.cozy ? y % 2 : (x + y) % 2], x * T, y * T, T, T); if (R.cozy) { r('#00000016', x * T, y * T + 15, T, 1); r('#00000016', x * T + (y % 2 ? 4 : 12), y * T, 1, T); } }
      r(R.wall, 0, 0, w, WALL - 8); r('#00000022', 0, WALL - 18, w, 10);
      R.paint?.(g, r, w, h);
      r('#2a1f2d', 0, WALL - 9, w, 2); r('#00000030', 0, WALL - 7, w, 5);
      for (const d of doors) {
        r('#2a1f2d', d.x - 14, 14, 28, 39); r('#7a4a2a', d.x - 12, 16, 24, 36); r('#1d1822', d.x - 9, 20, 18, 32); r('#f2c53d66', d.x - 9, 44, 18, 8);
        const sw = signWidth(d.label) * 2 + 12, sx = Math.max(10, Math.min(w - 10 - sw, d.x - sw / 2 | 0)); r('#2a1f2d', sx, 0, sw, 17); r(d.lock ? '#a8452f' : '#f2c53d', sx + 1, 1, sw - 2, 15); sign(g, d.label, sx + sw / 2 | 0, 4, d.lock ? '#fff7e2' : '#2a1f2d', 2);
      }
      for (const x of [0, w - 8]) r('#2a1f2d', x, 0, 8, h);
      r('#2a1f2d', 0, h - 10, mid - 14, 10); r('#2a1f2d', mid + 14, h - 10, w - mid, 10); r('#4f7c4a', mid - 13, h - 22, 26, 12); r('#79b06a', mid - 11, h - 20, 22, 8);
      return c;
    },
  });
}

// ---------- What everybody says ----------
/** What a conversation in here can set off once it's over. */
export interface LodgeHost { tickets: number; band: boolean; ride(id: string): void; play(game: string): void; prize(id: 'plush' | 'shades' | 'candy' | 'bandage' | 'ring', cost: number): string; has(id: 'plush' | 'shades'): boolean; howl(): void }
const rideAsk = (h: LodgeHost, id: string, text: string): Page[] => [{ text, choices: [{ label: 'Ride it!', then: [n('You climb all the way up. Your wet feet go slap, slap, slap.', { run: () => { h.ride(id); return 'Deep breath. Sit down. Cross your arms. Go!'; } })] }, { label: 'Just looking', then: [n('You back down the stairs past eleven small children. They’re very kind about it.')] }] }];
const gameAsk = (h: LodgeHost, game: string, by: string | undefined, text: string): Page[] => [{ who: by, text, choices: [{ label: 'Play', then: [{ who: by, text: '', run: () => { h.play(game); return 'Here we go!'; } }] }, { label: 'Not now', then: [] }] }];
function counter(h: LodgeHost): Page {
  const page: Page = { who: 'Marcus, Prize Counter', text: '', choices: [] };
  page.run = () => {
    const buy = (id: Parameters<LodgeHost['prize']>[0], label: string, cost: number) => ({ label: `${label}, ${cost} tickets`, then: [{ who: 'Marcus, Prize Counter', text: '', run: () => h.prize(id, cost) }, counter(h)] as Page[] });
    page.choices = [{ label: 'All done', then: [] }, buy('ring', 'Spider ring', 5), buy('bandage', 'Wolf Band-Aid', 8), buy('candy', 'Bag of candy', 12), ...h.has('shades') ? [] : [buy('shades', 'Cool sunglasses', 30)], ...h.has('plush') ? [] : [buy('plush', 'Plush wolf', 60)]];
    return `You’ve got ${h.tickets} tickets. What’ll it be?`;
  };
  return page;
}
const TALKS: Record<string, (h: LodgeHost) => Page[]> = {
  // Outside
  'gw-valet': () => { const v = s('Otis, Bell Stand'); return [v('Welcome to the pack! Doors are right there. Follow the smell of chlorine and waffles.'), v('The pool’s around the side. The zipline’s the thing with the screaming.')]; },
  'gw-poolguard': () => { const v = s('Dani, Lifeguard'); return [v('Walk, please! Hi! Come on in, the water’s perfect.'), n('You wade in. The water IS perfect. You forget, for a minute, that anybody ever stole anything.')]; },
  'gw-zip': h => rideAsk(h, 'zip', 'THE ZIPLINE. From this tower, over the whole roof, to the far side of the lawn.'),
  // The lobby
  'gw-milo': () => [s('Milo, Age Six')('My wolf’s name is Biscuit. He can howl, but only at night, and only in my head.')],
  'gw-dad': () => { const v = s('A Dad With Nine Bags'); return [v('We’re here for one night.'), n('He sets down a cooler, a wagon and a second, smaller wagon.'), v('They’re so excited. I’m so excited. I haven’t been down a slide in thirty years.')]; },
  'gw-couple': () => [s('A Couple in Matching Robes')('We came for one night in October.'), n('It’s unclear which October.')],
  'gw-twins': () => [s('Twins, Age Seven')('Guess which one of us is older.'), n('You guess. You’re wrong. You guess the other one. Also wrong. They high-five.')],
  'gw-teen': () => { const v = s('A Teenager'); return [v('I’m too old for this place.'), n('They have on wolf ears, face paint and a cape.'), v('What.')]; },
  'gw-fire': () => [n('A stone fireplace two stories tall, with a pine garland, a row of candles and a carved wolf keeping watch. You hold out your hands. Every part of you that was cold, isn’t.')],
  'gw-statue': h => [n('A bronze mother wolf and her two pups, heads thrown back, mid-howl. The pups’ noses are worn to gold by ten thousand small hands. The plaque says “THE PACK.”'), { text: 'Every night the whole lobby howls together. You could start early.', choices: [{ label: 'Howl', then: [n('', { run: () => { h.howl(); return 'You howl. There’s a short silence. Then every child in the building howls back. Then every parent.'; } }), n('You’re in the pack now. That’s how it works. There’s no paperwork.')] }, { label: 'Pat a nose', then: [n('Ten thousand and one.')] }] }],
  // The water park
  'gw-kudzu': h => rideAsk(h, 'kudzu', 'THE KUDZU DROP. “Grows on you fast.” It goes down. That’s the whole idea.'),
  'gw-gentle': h => rideAsk(h, 'gentle', 'GRANDMA’S SHORTCUT. “Takes a little longer. You’ll be glad you came.”'),
  'gw-long': h => rideAsk(h, 'long', 'THE LONG WAY TO HOGANSVILLE. “Twists, turns, and nobody will tell you how far.”'),
  'gw-guard': () => { const v = s('Theo, Head Lifeguard'); return [v('Three slides, one wave pool, one lazy river. I’ve been down all of them today. Somebody has to check.'), v('The river does the work for you. Step in and let it take you around.')]; },
  'gw-nana': () => { const v = s('Nana June'); return [v('I have been around that lazy river thirty-one times.'), v('I raised four children. I’ve earned every lap.')]; },
  'gw-bucket': () => [n('A treehouse made of pipes and valves. At the very top there’s a bucket the size of a pickup. A bell starts to ring.'), n('Every kid in the park runs TOWARD it. You do, too. One thousand gallons of joy land on your head.')],
  'gw-tub': () => [n('The warm pool. Four parents sit in it up to their chins, not speaking, at total peace.'), n('You put one foot in. All four nod at once.')],
  'gw-snack': () => [s('Bo, Snack Shack')('Wet money’s fine! All our money’s wet.')],
  // The arcade
  'gw-howl': h => gameAsk(h, 'howl', undefined, 'HOWL AT THE MOON. A ring of lights spins around. Stop it on the moon for the big tickets.'),
  'gw-claw': h => gameAsk(h, 'claw', undefined, 'THE CLAW. It swings back and forth over a heap of prize capsules. This one, they swear, is honest.'),
  'gw-skee': h => gameAsk(h, 'skee', undefined, 'ROLL-A-BALL. Five balls, five rings. A softer roll than you’d think.'),
  'gw-dj': () => { const v = s('DJ Fenris'); return [v('WHAT?'), n('You say hello.'), v('WHAT?'), n('You say it louder.'), v('THANKS! I MADE IT MYSELF!'), n('You nod on the beat. DJ Fenris points at you with both paws. You’ve never been cooler than this.')]; },
  'gw-hockey': () => [n('Air hockey. Two brothers have been tied, six to six, since Thursday. Neither one will blink.')],
  'gw-cabs': () => [n('A racing game. The high score belongs to “NANA.” So do the next nine.')],
  'gw-kid': () => [s('A Very Focused Kid')('Can’t talk. Last life.'), n('You stand there quietly and respect it.')],
  'gw-prizes': h => [s('Marcus, Prize Counter')(h.tickets ? 'A customer! I love this part.' : 'No tickets yet? Win some on the games, the golf or the lanes. I’ll be right here.'), ...h.tickets ? [counter(h)] : []],
  // Golf and bowling
  'gw-starter': h => gameAsk(h, 'golf', 'Pearl, Mini Golf', 'Three holes, one putter. My advice? Hit it softer than you want to, and laugh either way. Ready?'),
  'gw-putter': () => [s('A Man on Hole Two')('I’m on stroke fourteen. Best vacation of my life.')],
  'gw-windmill': () => [n('The windmill. It’s slow, it’s gentle, and it has ruined better golfers than you.')],
  'gw-bear': () => [n('A carved bear holding a sign: “YOU’RE DOING GREAT.” You needed that more than you knew.')],
  'gw-lanes': h => gameAsk(h, 'bowl', 'Rosalind, Bowling', 'Shoes? No, hon, your feet are fine. Little lanes, little balls, great big cheering. Three frames?'),
  'gw-bowl': h => gameAsk(h, 'bowl', undefined, 'A rack of bowling balls the size of grapefruits. You pick one up and feel like a giant.'),
  'gw-bowler': () => [s('A Girl in a Cast')('I bowl left-handed now. I got better.')],
  // Food and shopping
  'gw-buffet': () => [s('Chef Lorraine, The Big Buffet')('Plates are on your left, waffles are on your right, and nobody’s counting.')],
  'gw-grill': () => [s('Javier, Campfire Grill')('Burgers, fries and a campfire you don’t have to build. What can I get going?')],
  'gw-sweets': () => [s('Winnie, Sweet Tooth')('The cookies come out on the hour. It’s always somehow on the hour.')],
  'gw-family': () => { const v = s('A Family of Five'); return [v('We’re having breakfast for dinner!'), n('The smallest one lifts a waffle over her head with both hands, like a championship belt.')]; },
  'gw-gifts': () => [s('Harriet, Gift Shop')('Everything in here has a wolf on it, including me.'), n('She turns around. There’s a wolf on the back of her vest. It’s wonderful.')],
  'gw-swim': () => [s('Kai, Swim Shop')('Forget your suit? Everybody forgets something. We lend them out free at the water park.')],
  'gw-candy': () => [s('Mr. Plum, Candy Shop')('Forty-one bins. One scoop. Follow your heart.')],
  'gw-rack': () => [n('Matching pajamas for the whole family, the dog and, in one case, a car seat.')],
  // Guest rooms
  'gw-house': () => { const v = s('Delphine, Housekeeping'); return [v('Go ahead and peek in all three. I prop them open while I work. They’re too pretty not to show people.'), v('Want a nap? Pick any bed you like. That’s what they’re for.')]; },
  'gw-bed': () => [{ text: 'The softest bed in Troup County. The pillow has a mint on it. The mint is shaped like a paw.', choices: [{ label: 'Sleep until morning', then: [n('You’re out before you finish the mint. You dream about a river that does all the walking for you.', { wait: 'day' }), n('Morning. Somewhere down the hall, waffles. DIGNITY RESTORED.', { heal: true })] }, { label: 'Just the mint', then: [n('It’s a very good mint.')] }] }],
  'gw-cubs': () => [n('The cubs’ bunk, inside a little cave with paintings on the walls: one tall wolf, one short wolf, and one wolf with a waffle.')],
  'gw-rug': () => [n('A rug shaped like a sleeping wolf. Not a real one. The tag says “100% yarn, 100% good boy.”')],
  'gw-smores': () => [n('A bunk bed dressed up as a camp cot, under a ceiling full of glow-in-the-dark stars. Somebody put in the right constellations.')],
  'gw-campfire': () => [n('A campfire made of orange cloth, a fan and one light bulb. You hold your hands out anyway. It helps.')],
  'gw-owl': () => [n('A bunk with a carved owl on each post. One of them is winking. You check the others. They’re pretending.')],
  'gw-rocker': () => [n('You sit down in the rocking chair for one second. It’s ten minutes later. No regrets.')],
  // Behind the scenes
  'gw-laundry': () => { const v = s('Big Ray, Laundry'); return [v('Four thousand towels a day. People think it’s boring. Put your face in a warm one and tell me that again.'), n('You put your face in a warm one. You’d like to work here.')]; },
  'gw-pumps': () => { const v = s('Ingrid, Pump Room'); return [v('Every drop out there comes through here. We clean it, warm it and send it back to play.'), v('See that dial? That’s the lazy river. I could make it less lazy. I’ve thought about it.')]; },
  'gw-chef': () => { const v = s('Sous Chef Tomás'); return [v('Nine hundred waffles before ten in the morning. I can do it by sound now.'), n('He closes his eyes, tilts his head, and flips one perfectly.')]; },
  'gw-break': () => { const v = s('Carly, On Break'); return [v('Best part of the job? First-timers. They come around the corner, see the slides and just stop walking.'), v('You did it, too. I saw you. Everybody does it.')]; },
  'gw-wolfy': () => { const v = s('The Person Inside the Wolf'); return [v('Four shows a day. It’s a hundred degrees in the suit.'), v('Yesterday a little girl told the wolf a secret. I’ll never tell. I’d do this for free.')]; },
  'gw-folder': () => { const v = s('Marisol, Laundry'); return [v('Thirds, then half, then half again. Eleven seconds.'), n('You try one. It takes a minute and looks like a burrito. Marisol puts it on the pile anyway.'), v('Somebody’s going to love that one.')]; },
  'gw-tech': () => { const v = s('Sal, Slide Technician'); return [v('Every morning, before we open, I have to ride every slide. For safety.'), n('They try to keep a straight face.'), v('For SAFETY.')]; },
  'gw-vending': () => [n('A vending machine. Somebody has taped a note to B4: “DON’T. It’s Ray’s.” Everything else is free for staff.')],
  'gw-lockers': () => [n('Staff lockers, covered in kids’ drawings. One is of the whole crew holding hands with a wolf. It’s signed, “THANK YOU FOR THE WATER.”')],
  'gw-vanity': () => [n('A mirror with light bulbs all the way around. On it, in lipstick: “YOU ARE SOMEBODY’S FAVORITE PART OF TODAY.”')],
  'gw-cart': () => [n('A golf cart with a siren taped to the roof. The sign says “EMERGENCY WAFFLES.”')],
  'gw-waffles': () => [n('A tower of waffles, still steaming. It’s gone by the time you look again. Another one is in its place.')],
  'gw-dryers': () => [n('Dryer six. Through the round window: towel, towel, towel, sock, towel.')],
  'gw-dials': () => [n('A wall of dials: WAVES, RIVER, BUCKET. The bucket one has a smiley face drawn on it.')],
  'gw-found': () => [n('LOST AND FOUND: forty-one goggles, one wedding ring, with a note that says “He’s on his way,” and a single roller skate.')],
  'gw-costume': () => [n('A spare wolf suit on a hanger. Up close, you can see where somebody has sewn the ear back on, with tiny, careful stitches.')],
  'gw-board': () => [n('The staff board. “EMPLOYEE OF THE MONTH: Biscuit.” It’s a photo of a stuffed wolf in a towel.')],
};
export const lodgeTalk = (id: string, h: LodgeHost): Page[] | undefined => TALKS[id]?.(h);

// ---------- The quest ----------
const milo = s('Milo, Age Six'), theo = s('Theo, Head Lifeguard'), ray = s('Big Ray, Laundry');
export const LODGE_QUEST = {
  id: 'lodge', name: 'The lost wolf', cash: 20, heal: true as const, after: 'Biscuit is home. Every wolf in the lobby howled, including the adults.',
  steps: [
    { at: 'in:lodge', hint: 'Check in at the front desk of Great Wolf Lodge, east of South Main', gives: 'ears' as const, say: () => [
      paige('Welcome to Great Wolf Lodge! Checking in?'), n('You explain that you’re only here to look around.'), paige('That’s what everybody says. Wrist, please.'),
      n('She snaps on a WRISTBAND. It opens the water park and the guest rooms. Then she holds out a pair of WOLF EARS.'),
      n('You put them on right away. Nobody made you.'),
      paige('One favor? There’s a little boy by the fireplace who could use a friend today.', { next: true })] },
    { at: 'gw-milo', hint: 'Cheer up the little boy by the lobby fireplace', say: () => [
      milo('Biscuit’s gone. He’s my wolf. He’s this big, and he’s very brave.'), n('He holds his hands about a biscuit apart.'),
      milo('We were going to do the long slide together. Then I blinked.'), n('You kneel down and promise to find him. You mean it more than you’ve meant anything all week.', { next: true })] },
    { at: 'gw-guard', hint: 'Ask the head lifeguard about Biscuit, in the water park', say: () => [
      theo('Little gray wolf? About so big? He came down the Long Way to Hogansville at ten this morning. All by himself.'), theo('Perfect form. Paws crossed and everything.'),
      n('You ask where he is now.'), theo('He was soaked, so we sent him back to the laundry. That’s staff only. Tell Paige I said you’re all right.', { next: true })] },
    { at: 'in:lodge', hint: 'Ask Paige at the front desk about getting into the staff area', say: () => [
      paige('Theo vouched for you? Theo doesn’t vouch for anybody. He made his own mother take the swim test.'),
      n('She slides you a STAFF BADGE. It says “HELLO, MY NAME IS” and then, in marker, “A FRIEND.”'), paige('First door on the left. Mind the towels.', { next: true })] },
    { at: 'gw-laundry', hint: 'Find the laundry, through the staff door in the lobby', say: () => [
      ray('A wolf? Oh, you mean the new guy. Dryer six.'), n('You look. Towel, towel, towel, WOLF, towel.'), ray('He’s been going around since ten. I checked on him twice. I think he likes it.'),
      n('Ding. Big Ray lifts him out with both hands and folds a washcloth around him like a cape.'), n('You have BISCUIT. He’s warm, he’s fluffy, and he smells like clean towels.', { next: true })] },
    { at: 'gw-milo', hint: 'Bring Biscuit home to Milo, by the lobby fireplace', say: () => [
      n('You hold out the washcloth. Two ears pop up.'), milo('BISCUIT!'), n('He hugs the wolf. Then he hugs your leg. Then he whispers something to the wolf, and listens.'),
      milo('He says he went down the slide to make sure it was safe. For me.'), n('Of course he did.'),
      n('Milo tips back his head and howls. The whole lobby howls with him. So does the front desk. So do you.', { next: true })] },
  ],
};

import Phaser from 'phaser';
import { building as buildingArt, boards, bunting, canvas, ell, makeArt, wearing, type Ctx, type Outfit } from './art';
import { CLUE_SPOTS, COUNTY, F, ROADS, SIGHTS, whereIs, SPAWN, doorOf, getZone, rim, steps, type Light, type Person, type Spot, type Zone } from './world';
import { CARDS, DALE_BARKS, PIE_BARKS, DAWN, DUSK, FAINT, INTRO, ITEMS, JAR, TALK, journal, objective, type Flag, type Flags, type Page } from './story';
import { PLACES } from './places';
import { HOLIDAYS, SKY, holidayTalk, holidaysOn, nextDate, roll, seasonOf, setPreview, sun, temperature, today, type Holiday, type Sky } from './season';
import { UI, controls, move } from './ui';
import { EATS, FEEDS, FOUND, GEAR_INFO, ITEM_INFO, NEEDS, STOCK, found, newPack, readPack, type Gear, type Item, type Offer } from './pack';
import { ALL, DEN_TALK, EARL_MAP, LOCKED, SECRETS, bobbins, opened, secretCount, secretJournal, within, type Secret } from './secrets';
import { ENDINGS, FINALE, QUESTS, SIDE, active, gossip, questJournal, questsDone, shift, stepOf, type Quest } from './quests';
import { AGAIN, AIR, BARRED, BREAK, CARD, CURED, LOST, MILESTONES, OUTBREAK, POUR, REVEAL, SIGNS, STAND, SURVIVORS, THANKS } from './outbreak';
import { Horde } from './zombies';
import { RIDES, curve, lodgeRoom, lodgeTalk, wayTo, type LodgeHost, type Ride } from './lodge';
import { Arcade } from './games';
import { Lobby, SHOWS } from './lobby';
import { Neon } from './neon';
import { carrying, STRAYS } from './carry';
import { TREES, drawTree, treeTalk } from './trees';
import { fillShare, type Brag } from './share';
import { Hazards } from './hazards';
import * as sfx from './sound';

type Img = Phaser.GameObjects.Image;
const SAVE = 'who-robbed-lafayette-v1';
const SPEED = 78, WADE = 46, PADDLE = 72, HEARTS = 3;
const MINUTES_PER_SECOND = 1.6;            // a full day takes about 15 real minutes
const JARFUL = 12;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
const $ = (id: string) => document.getElementById(id)!;

// The loop of street around the square that Dale and the parades follow.
const LOOP = [[144, 150], [624, 150], [624, 502], [144, 502]], LEGS = [480, 352, 480, 352], LAP = 1664;
function onLoop(s: number) { s = ((s % LAP) + LAP) % LAP; let leg = 0; while (s >= LEGS[leg]) s -= LEGS[leg++]; const [x, y] = LOOP[leg], [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][leg]; return { x: x + a * s, y: y + b * s, leg }; }
interface Unit { kind: 'dale' | 'float' | 'band'; s: number; img: Img; look: string; lane: number }

export class World extends Phaser.Scene {
  ui = new UI();
  flags: Flags = {};
  zone!: Zone;
  p = { ...SPAWN, dir: 1 as 0 | 1 | 2, flip: false };
  boat = false; dignity = HEARTS; bugs = 0; seen: string[] = [];
  clock = 15 * 60;                         // game minutes after midnight
  sky: Sky = 'clear'; private skyLeft = 120; private skyAmt = 0;
  spots: Spot[] = []; near: Spot | null = null; night = false;
  holidays: Holiday[] = [];
  hazards!: Hazards; horde!: Horde; arcade!: Arcade; lobby!: Lobby; neon!: Neon;
  private held!: Img; private lastQuest?: string; private lift = 0; private head = 0;
  /** Whooshing down a slide or along the zipline. Nothing else can happen meanwhile. */
  ride?: { ride: Ride; path: { x: number; y: number }[]; climb: number; i: number; raft: Img };
  private after?: () => void;              // what a conversation sets off once it's over
  stand = 0;                               // seconds left to hold the fountain
  private swungAt = 0; private fist!: Img;
  /** True from the moment something goes “tink” until the cure. */
  get outbreak() { const at = this.quests.outbreak ?? 0; return at >= BREAK && at < OUTBREAK.steps.length; }
  private get revealed() { return this.seen.includes('out:reveal'); }
  pack = newPack(); treated: string[] = [];
  get hearts() { return HEARTS + (this.pack.gear.crest ? 1 : 0); }
  quests: Record<string, number> = {};     // steps finished, by quest id
  private marks: { img: Img; key: string; x: number; y: number }[] = []; private note = '';
  private twinkles: { img: Img; s: Spot }[] = []; private chests: Record<string, Img> = {};
  private balls: (Zone['rallies'][number] & { img: Img })[] = [];
  private loot: { img: Img; what: Item | 'cash'; x: number; y: number }[] = []; private lootIn = 4;
  private told: Partial<Record<keyof typeof NEEDS, number>> = {}; private chill = 0; private tipsy = 0;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private hero!: Img; private shade!: Img; private ripple!: Img; private bubble!: Img; private paddle!: Img; private kayak!: Img;
  private folk: { img: Img; shadow: Img; f: Person }[] = [];
  private clues: Partial<Record<string, Img[]>> = {};
  private drops: Img[] = []; private weather: Img[] = []; private haze!: Img; private tintWater?: Img;
  private birds: { key: string; img: Img; hx: number; hy: number; x: number; y: number; vx: number; vy: number; away: number }[] = [];
  private flies: { img: Img; x: number; y: number; t: number }[] = [];
  private bursts: { img: Img; x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private units: Unit[] = []; private kids: { img: Img; x0: number; y: number; t: number }[] = [];
  private glows: Light[] = []; private lightCanvas!: HTMLCanvasElement; private lightCtx!: Ctx; private lightTex!: Phaser.Textures.CanvasTexture; private lightImg!: Img; private glow: Record<string, HTMLCanvasElement> = {};
  private walk = 0; private wet = false; private saveAt = 0; private safe = 0; private switching = false;
  private stuck = 0; private bark = 0; private pies = 0; private nextBoom = 0; private flash = 0; private nextFlash = 6; private hudAt = 0; private artKeys: string[] = [];
  private cx = SPAWN.x; private cy = SPAWN.y;

  constructor() { super('world'); }

  create() {
    this.cameras.main.setRoundPixels(true).setBackgroundColor('#2a1f2d');
    for (const [k, c] of Object.entries({ warm: '255,196,110', cool: '130,190,255', pink: '255,130,190', gold: '255,214,130', flood: '226,222,200' })) {
      const [cv, g] = canvas(64, 64); // stepped rings, so light stays pixel-art too
      for (let i = 0; i < 11; i++) ell(g, `rgba(${c},.1)`, 32, 32, 32 - i * 3 + (i > 9 ? 1 : 0), 32 - i * 3 + (i > 9 ? 1 : 0));
      this.glow[k] = cv;
    }
    this.dress();
    this.shade = this.add.image(0, 0, 'shadow').setDepth(-5);
    this.ripple = this.add.image(0, 0, 'ripple').setVisible(false);
    this.kayak = this.add.image(0, 0, 'kayak').setVisible(false); this.paddle = this.add.image(0, 0, 'paddle').setVisible(false);
    this.hero = this.add.image(0, 0, 'hero').setOrigin(.5, 1);
    this.bubble = this.add.image(0, 0, 'bubble').setOrigin(.5, 1).setDepth(9999).setVisible(false);
    for (let i = 0; i < 110; i++) this.weather.push(this.add.image(0, 0, 'rain').setDepth(9400).setVisible(false));
    const self = this;
    this.hazards = new Hazards({
      get p() { return self.p; }, get zone() { return self.zone; }, get boat() { return self.boat; }, get night() { return self.night; },
      sprite: (k, x, y) => this.add.image(x, y, k).setOrigin(.5, 1).setDepth(y),
      hurt: (l, x, y) => this.hurt(l, x, y), toast: l => this.ui.toast(l), viewWidth: () => this.cameras.main.width, geeseAfraid: () => !!this.pack.gear.whistle,
    });

    this.horde = new Horde({
      get p() { return self.p; }, get zone() { return self.zone; }, get boat() { return self.boat; }, get night() { return self.night; },
      sprite: (k, x, y) => this.add.image(x, y, k).setOrigin(.5, 1).setDepth(y), view: () => { const c = this.cameras.main; return { x: c.scrollX, y: c.scrollY, w: c.width, h: c.height }; },
      hurt: (l, x, y) => this.hurt(l, x, y),
      bonked: (x, y) => {
        const total = this.quests.bonks = (this.quests.bonks ?? 0) + 1; if (MILESTONES[total]) this.ui.toast(MILESTONES[total]);
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; this.bursts.push({ img: this.keep(this.add.image(x, y - 14, 'spark').setDepth(9650).setScale(.6)), x, y: y - 14, vx: Math.cos(a) * 40, vy: Math.sin(a) * 30 - 14, t: .7 }); }
        if (Math.random() < .3 && !this.zone.water(x, y)) { const what = found(this.night, false); this.loot.push({ what, x, y, img: this.put('item-' + what, x, y) }); }
      },
    });
    this.fist = this.add.image(0, 0, 'fist').setVisible(false);
    const share = (won: boolean) => { this.ui.close(); void fillShare(this.brag(won), t => this.ui.toast(t)); this.ui.open('share'); };
    $('end-share').onclick = () => share(this.ui.lastCard === CURED.title); $('pack-share').onclick = () => share(false);

    this.lobby = new Lobby(this); this.neon = new Neon(this); this.held = this.add.image(0, 0, 'held-biscuit').setOrigin(.5, 1).setVisible(false);
    this.arcade = new Arcade(n => { const all = this.quests.tickets = (this.quests.tickets ?? 0) + n; this.save(); return all; });
    const { ui } = this;
    ui.playerLow = () => (this.p.y - this.cameras.main.scrollY) / this.cameras.main.height > .62;
    ui.onFlag = f => { if (this.flags[f]) return; this.flags[f] = true; if (f !== 'met') sfx.jingle(); this.refresh(); this.save(); };
    $('quest').addEventListener('click', () => { if (!matchMedia('(pointer: coarse)').matches) this.toggleJournal(); });
    ui.onHeal = () => { this.dignity = this.hearts; sfx.jingle(); this.hud(true); };
    ui.onTune = () => sfx.tune();
    ui.onWait = w => { const s = sun(today()); this.clock = w === 'night' ? s.set + 75 : Math.max(s.rise + 25, 7 * 60); this.skyLeft = 0; this.treated = []; this.hud(true); };
    controls(ui, () => this.act(), () => this.toggleJournal(), () => this.mute(), () => this.toggleMap(), () => this.punch());
    this.almanac();

    const saved = this.restore();
    this.travel(saved ?? { zone: 'square', ...SPAWN });
    $('continue').hidden = !saved;
    ui.open('title');
    const start = (fresh: boolean) => {
      sfx.unlock();
      if (fresh) { this.flags = {}; this.seen = []; this.bugs = 0; this.quests = {}; this.pack = newPack(); this.treated = []; this.told = {}; this.dignity = this.hearts; this.clock = 15 * 60; this.p.dir = 1; this.travel({ zone: 'square', ...SPAWN }); }
      ui.close(); document.body.classList.add('playing');
      const hello = () => { if (this.outbreak && !this.revealed && !this.zone.inside) return this.reveal(); this.save(); ui.showGoal(); if (this.holidays[0]) ui.toast(`Happy season of ${this.holidays.map(h => h.name).join(' and ')}!`); };
      if (fresh) ui.say(INTRO, hello); else hello();
    };
    $('start').onclick = () => start(true); $('continue').onclick = () => start(false);
    this.look(1);
  }

  /** (Re)draw every texture for today's season and holidays. */
  private dress() {
    const before = new Set(this.textures.getTextureKeys());
    this.holidays = holidaysOn(today());
    this.sky = roll(today(), this.clock / 60); this.skyAmt = 1; this.skyLeft = 150;
    makeArt(this.textures, [...Object.keys(PLACES), ...'paige milo dad teen valet poolguard guard nana snack prizes kid starter putter lanes bowler buffet grill sweets family gifts swim candy house laundry pumps chef break wolfy couple twins crew0 crew1 mascot folder tech dj guest0 guest1 guest2 guest3 pup0 pup1 pup2 pup3 pup4 pup5 pup6 pup7 pup8'.split(' ').map(k => 'gw-' + k), 'pieguy', 'sound', 'fan', 'randy', 'captain', 'stargazer', 'guard', 'professor', 'frisbee', 'gardener', 'volley', 'tennis', 'soccer', 'coach', ...Array.from({ length: 6 }, (_, i) => 'crowd' + i), ...HOLIDAYS.map(h => 'h-' + h.id)], seasonOf(today()), this.holidays);
    const pig = this.textures.get('spark'); if (pig) pig.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.addCanvas('rim', rim()); this.textures.addCanvas('steps', steps());
    this.artKeys = this.textures.getTextureKeys().filter(k => !before.has(k));
  }
  private art(key: string, make: () => HTMLCanvasElement) { if (!this.textures.exists(key)) { this.textures.addCanvas(key, make()); this.artKeys.push(key); } return key; }
  /** The almanac lets you visit any holiday without waiting for it. */
  private almanac() {
    const sel = $('almanac') as HTMLSelectElement;
    sel.replaceChildren(new Option('Today, for real', ''), ...['Spring day:4-10', 'Summer day:8-12', 'Fall day:11-1', 'Winter day:1-9'].map(s => new Option(s.split(':')[0], 's' + s.split(':')[1])), ...HOLIDAYS.map(h => new Option(h.name.replace(/^the /, 'The '), h.id)));
    sel.onchange = () => {
      const v = sel.value, h = HOLIDAYS.find(q => q.id === v), [m, d] = v.slice(1).split('-').map(Number);
      setPreview(!v ? null : h ? nextDate(h) : new Date(new Date().getFullYear(), m - 1, d));
      this.changeDay(); sel.blur();
    };
  }
  changeDay() {
    const at = { zone: this.zone.id, x: this.p.x, y: this.p.y };
    this.unload(); this.artKeys.forEach(k => this.textures.remove(k)); this.dress();
    for (const [o, k] of [[this.hero, 'hero'], [this.shade, 'shadow'], [this.ripple, 'ripple'], [this.kayak, 'kayak'], [this.paddle, 'paddle'], [this.bubble, 'bubble'], [this.fist, 'fist']] as const) o.setTexture(k);
    this.weather.forEach(w => w.setTexture('rain'));
    this.travel(at); this.hud(true);
  }

  // ---------- Moving between areas ----------
  private keep<O extends Phaser.GameObjects.GameObject>(o: O) { this.objs.push(o); return o; }
  private put(key: string, x: number, y: number) { return this.keep(this.add.image(x, y, key).setOrigin(.5, 1).setDepth(y)); }
  private strays: { img: Phaser.GameObjects.Image; there: (state: Record<string, number>) => boolean }[] = [];
  private unload() {
    this.hazards.clear(); this.horde.clear(); if (this.stand) this.stopStand(); this.ride = undefined; this.lobby?.clear(); this.neon?.clear(); this.objs.forEach(o => o.destroy());
    this.objs = []; this.folk = []; this.drops = []; this.birds = []; this.flies = []; this.bursts = []; this.units = []; this.kids = []; this.clues = {}; this.glows = []; this.near = null; this.tintWater = undefined; this.loot = []; this.lootIn = 1.5; this.balls = []; this.twinkles = []; this.chests = {}; this.marks = []; this.strays = [];
  }
  travel(to: { zone: string; x: number; y: number }) {
    this.unload();
    const z = this.zone = getZone(to.zone) ?? getZone('square')!;
    this.p.x = to.x; this.p.y = to.y; this.boat = false; this.spots = z.spots.map(s => ({ ...s })); this.glows = [...z.lights];
    this.keep(this.add.image(0, 0, this.art('ground-' + z.id, z.ground)).setOrigin(0).setDepth(-10).setTint(this.outbreak && !z.inside ? 0xbcbd92 : 0xffffff));
    document.body.classList.toggle('indoors', !!z.inside); const sick = this.outbreak && !z.inside; document.body.classList.toggle('outbreak', this.outbreak && (sick || this.revealed));
    for (const b of z.buildings) { const d = doorOf(b), img = this.put(this.art('b-' + b.id, () => buildingArt(b)), d.x, d.y); if (sick) { img.setTint(0xb4b696); this.put(this.art('boards-' + b.id, () => boards(b, SIGNS[b.id])), d.x, d.y).setDepth(d.y + .05); } }
    for (const q of z.props) { const img = this.put(q.key, q.x, q.y); if (sick && q.key !== 'lamp') img.setTint(/^tree/.test(q.key) ? 0xa08c64 : /^(car|flowers)/.test(q.key) ? 0x8c8a74 : 0xc4c4a4); if (q.key === 'bleachers') img.setDepth(q.y - q.solid![1]); } // sort bleachers by their back edge, so fans sit on them
    for (const r of z.ramps) this.keep(this.add.image(r.water.x * .35 + r.spot.x * .65, r.water.y * .35 + r.spot.y * .65 + (r.water.x === r.spot.x ? 0 : 22), 'kayak').setDepth(-3));
    for (const f of z.folk) this.person(f);
    this.strays = STRAYS.filter(t => t.zone === z.id).map(t => ({ img: this.put(t.key, t.x, t.y), there: t.there }));
    if (z.id === 'in:lodge') this.lobby.open(); if (z.id === 'lodge:arcade') this.neon.open();
    if (z.over) this.keep(this.add.image(0, 0, this.art('over-' + z.id, z.over)).setOrigin(0).setDepth(9300));
    if (sick) this.wreck();
    this.balls = (sick ? [] : z.rallies).map(b => ({ ...b, img: this.put(b.key, b.a.x, b.a.y) }));
    if (!z.inside && !this.seen.includes('at:' + z.id)) this.seen.push('at:' + z.id);
    for (const b of z.birds) this.birds.push({ key: b.key, img: this.put(b.key, b.x, b.y), hx: b.x, hy: b.y, x: b.x, y: b.y, vx: 0, vy: 0, away: 0 });
    if (z.id === 'square') this.loadSquare();
    if (!z.inside) this.decorate();
    for (const q of ALL) if (q.zone === z.id && !(q.pickup && this.pack.gear.map)) {
      const spot: Spot = { id: 'x:' + q.id, x: q.x, y: q.y, r: q.r, lift: 24, hours: q.hours, hidden: !q.chest && !q.needs && !q.pickup && !opened(this.seen, q.id) };
      this.spots.push(spot);
      if (q.chest) this.chests[q.id] = this.put(opened(this.seen, q.id) ? 'chestopen' : 'chest', q.x, q.y - 4);
      if (q.pickup) this.chests[q.id] = this.put(q.pickup, q.x, q.y);
      if (spot.hidden || q.pickup) this.twinkles.push({ s: spot, img: this.keep(this.add.image(q.x, q.y - 6, 'spark').setDepth(9650)) });
    }
    this.markQuests();
    this.refresh();
    if (!this.free(this.p.x, this.p.y)) { this.p.x = z.start.x; this.p.y = z.start.y; }
    this.cx = this.p.x; this.cy = this.p.y; this.wet = z.water(this.p.x, this.p.y - 2); this.flipNight(true);
  }
  /** Fires, litter and green puddles, in the same places every time. */
  private wreck() {
    const z = this.zone, kinds = ['litter', 'goo', 'firebarrel', 'litter', 'tipped', 'goo']; let seed = [...z.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), made = 0;
    const roll = () => (seed = seed * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff, want = Math.min(34, z.w * z.h / 17000);
    for (let i = 0; i < 400 && made < want; i++) {
      const x = Math.round(30 + roll() * (z.w - 60)), y = Math.round(40 + roll() * (z.h - 70)), key = kinds[made % kinds.length];
      if (z.water(x, y) || [-16, 0, 16].some(d => z.blocked(x + d, y, false) || z.blocked(x + d, y - 10, false)) || z.spots.some(s => Math.hypot(s.x - x, s.y - y) < 34) || z.exits.some(e => Math.hypot(e.box[0] + e.box[2] / 2 - x, e.box[1] + e.box[3] / 2 - y) < 50)) continue;
      const img = this.put(key, x, y); if (key !== 'firebarrel' && key !== 'tipped') img.setDepth(-7); if (key === 'firebarrel') this.glows.push({ x, y: y - 20, r: 40, color: 'warm' }); made++;
    }
  }
  private person(f: Person) {
    if (this.outbreak && !this.zone.inside && !SURVIVORS[f.id]) return;
    const shadow = this.keep(this.add.image(f.x, f.y, 'shadow').setDepth(-5));
    this.folk.push({ img: this.put(f.look ?? f.id, f.x, f.y).setFrame(f.dir * 3).setFlipX(!!f.flip).setScale(/^gw-(milo|kid|twins|bowler)$/.test(f.id) ? .8 : 1), shadow, f });
    if (!f.mute && !this.spots.some(s => s.id === f.id)) this.spots.push({ id: f.id, x: f.x, y: f.y, r: 24, lift: 26, when: f.when });
  }
  private loadSquare() {
    this.keep(this.add.image(F.x, F.y + 42, 'steps').setOrigin(.5, 0).setDepth(-9));
    this.keep(this.add.image(F.x, F.y, 'rim').setOrigin(.5, 0).setDepth(F.y + 50));
    this.put('statue', F.x, F.y + 10);
    const dye = this.holidays.find(h => h.water)?.water;
    if (dye) this.tintWater = this.keep(this.add.image(F.x, F.y + 3, this.art('dye', () => { const [c, g] = canvas(118, 92); ell(g, dye, 59, 46, 59, 46); return c; })).setDepth(-8).setAlpha(.6));
    for (let i = 0; i < 18; i++) this.drops.push(this.keep(this.add.image(0, 0, 'drop')));
    const parade = !this.outbreak && this.holidays[0]?.parade, add = (kind: Unit['kind'], look: string, s: number, lane = 0) => this.units.push({ kind, look, s, lane, img: this.put(kind === 'float' ? 'float0' : kind === 'dale' ? 'dale0' : look, 0, 0) });
    let s = 520;
    if (parade) { add('float', 'float', s); for (let i = 0; i < 8; i++) add('band', 'band', s -= i ? i % 2 ? 0 : 20 : 44, i % 2 ? 7 : -7); add('float', 'float', s -= 48); for (let i = 0; i < 4; i++) add('band', 'crowd' + i, s -= i ? i % 2 ? 0 : 20 : 44, i % 2 ? 7 : -7); s -= 56; }
    add('dale', 'dale', s);
  }
  /** Bunting, lights, displays and visitors for whatever is being celebrated. */
  private decorate() {
    const hs = this.holidays, z = this.zone, main = hs[0];
    if (this.sky === 'snow' && z.id === 'square') this.put('snowman', 500, 290);
    if (!main) return;
    for (const b of z.buildings) {
      const { x, y } = doorOf(b), w = b.w * 16 - 4;
      this.keep(this.add.image(x, y - b.h * 16 + 25, this.art(`bunt-${b.w}`, () => bunting(w, main.colors, !!main.lights))).setOrigin(.5, 0).setDepth(y + .1));
      if (main.lights) for (let i = 0; i < b.w; i += 2) this.glows.push({ x: x - w / 2 + i * 16 + 16, y: y - b.h * 16 + 30, r: 24, color: (['pink', 'gold', 'cool'] as const)[i / 2 % 3] });
    }
    for (const q of z.props) if (q.key === 'lamp') {
      if (hs.some(h => h.flags)) this.keep(this.add.image(q.x + 9, q.y - 22, 'lampflag').setDepth(q.y + .1));
      else if (main.id === 'christmas') this.keep(this.add.image(q.x, q.y - 20, 'lampwreath').setDepth(q.y + .1));
    }
    const at = { square: [[216, 189], [276, 189], [330, 189], [438, 189], [492, 189], [552, 189], [216, 462], [276, 462], [330, 462], [438, 462], [492, 462], [552, 462], [185, 250], [185, 390], [584, 250], [584, 390]],
      events: [[220, 232], [304, 232], [498, 232], [590, 232], [320, 396], [450, 396]], boyd: [[200, 250], [570, 250], [340, 340], [430, 340]], college: [[300, 236], [540, 236], [700, 236], [620, 400], [460, 400], [880, 400]], hills: [[340, 222], [520, 222], [560, 516], [720, 516]], campus: [[590, 404], [740, 404], [790, 404], [840, 404], [910, 404]], lake: [[680, 176], [760, 176], [630, 300], [800, 260]], kia: [[300, 262], [360, 262], [540, 262], [600, 262]], lots: [[110, 236], [250, 236], [400, 236], [560, 236]] }[z.id] ?? [];
    const others = hs.filter(h => h.id !== 'christmas'), grove = z.id === 'square' && others.length < hs.length;
    if (grove) { // sixteen trees, sixteen committees; anything else being celebrated gets a place by the path
      at.forEach(([x, y], i) => { const t = TREES[i]; this.put(this.art('xtree-' + t.id, () => drawTree(t.id)), x, y); this.spots.push({ id: 'tree:' + i, x, y: y + 2, r: 18, lift: 54 }); this.glows.push({ x, y: y - 18, r: 38, color: (['gold', 'pink', 'cool'] as const)[i % 3] }); });
      others.slice(0, 2).forEach((h, i) => { this.put(h.display, 356 + i * 56, 204); if (h.lights) this.glows.push({ x: 356 + i * 56, y: 190, r: 34, color: 'gold' }); });
    } else at.forEach(([x, y], i) => { const h = hs[i % hs.length]; this.put(h.display, x, y); if (h.lights) this.glows.push({ x, y: y - 14, r: 34, color: (['gold', 'pink', 'cool'] as const)[i % 3] }); });
    if (z.id === 'lots' && !this.outbreak && hs.some(h => h.kids)) {
      [[236, 100], [290, 100], [344, 100], [236, 390], [290, 390], [344, 390]].forEach(([x, y], i) => { this.put('trunk', x, y); this.glows.push({ x, y: y - 14, r: 40, color: i % 2 ? 'pink' : 'gold' }); this.person({ id: 'trick-' + (i + 1), look: 'kid' + i % 4, x: x + 8, y: y + 24, dir: 0, when: 'night' }); });
    }
    if (z.id !== 'square') return;
    hs.slice(0, 3).forEach((h, i) => this.person({ id: 'h-' + h.id, look: h.id === 'christmas' ? 'santa' : h.id === 'easter' ? 'bunny' : h.id === 'halloween' ? 'kid3' : undefined, x: [484, 560, 330][i], y: [330, 318, 240][i], dir: 0 }));
    if (!this.outbreak && hs.some(h => h.kids)) {
      this.person({ id: 'trick', look: 'kid2', x: 470, y: 100, dir: 0, when: 'night' });
      for (let i = 0; i < 7; i++) this.kids.push({ img: this.put('kid' + i % 4, 0, 0).setScale(.8), x0: [150, 260, 560, 660, 230, 430, 520][i], y: [102, 106, 102, 106, 552, 556, 552][i], t: i * 1.7 });
    }
  }
  private refresh() {
    const f = this.flags; document.body.classList.toggle('has-map', !!this.pack.gear.map); $('slots').hidden = !!f.done;
    const last = stepOf(FINALE, this.quests);
    const bug = this.outbreak && stepOf(OUTBREAK, this.quests);
    this.ui.hud(bug ? this.revealed ? bug.hint : 'You’re healthy as a horse! Step outside and get some fresh air' : f.vault && last ? last.hint : objective(f), { ticket: !!f.ticket, cap: !!f.cap, bulletin: !!f.bulletin });
    this.ui.fillJournal([...questJournal(this.quests, f), ...journal(f, this.bugs), ...secretJournal(this.seen)]);
    if (this.zone?.id !== 'square') return;
    for (const [k, at] of Object.entries(CLUE_SPOTS)) {
      this.clues[k]?.forEach(i => i.destroy()); delete this.clues[k];
      this.spots = this.spots.filter(s => s.id !== k);
      if (f[k as Flag]) continue;
      this.clues[k] = [this.keep(this.add.image(at.x, at.y, k).setDepth(-4).setAlpha(.85)), this.keep(this.add.image(at.x, at.y - 4, 'spark').setDepth(9000))];
      this.spots.push({ id: k, ...at, r: 17, lift: 12 });
    }
  }
  private go(to: string, at: { x: number; y: number }, then?: () => void) {
    if (this.switching) return;
    this.switching = true; sfx.select();
    const cam = this.cameras.main, ms = still.matches ? 1 : 170;
    cam.fadeOut(ms);
    this.time.delayedCall(ms + 20, () => {
      this.travel({ zone: to, ...at }); cam.fadeIn(ms); this.switching = false; this.save();
      if (this.outbreak && !this.revealed && !this.zone.inside) return this.reveal();
      if (this.zone.name) this.ui.toast(this.zone.name);
      then?.();
    });
  }
  private enter(id: string) {
    const z = getZone('in:' + id); if (!z) return;
    this.p.dir = 1;
    this.go(z.id, z.start, () => { if (!this.seen.includes(id)) { this.seen.push(id); this.ui.say([{ text: PLACES[id].door }], () => this.save()); } });
  }

  // ---------- Saving ----------
  private save() {
    const { x, y } = this.boat ? this.zone.ramps[0].land : this.p;
    try { localStorage.setItem(SAVE, JSON.stringify({ v: 2, flags: this.flags, x, y, zone: this.zone.id, clock: this.clock, dignity: this.dignity, bugs: this.bugs, seen: this.seen, quests: this.quests, pack: this.pack })); } catch { /* private mode */ }
  }
  private restore() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null');
      if (!s || typeof s.flags !== 'object') return null;
      this.flags = s.flags ?? {}; this.seen = Array.isArray(s.seen) ? s.seen : []; this.bugs = +s.bugs || 0; this.quests = Object.fromEntries(Object.entries(s.quests ?? {}).filter(([, v]) => Number.isFinite(v))) as Record<string, number>; this.pack = readPack(s.pack);
      if (!s.v && this.seen.some(k => k.startsWith('at:') && k !== 'at:square')) this.pack.gear.map = true; // saves from before the map had to be found
      if (Number.isFinite(s.clock)) this.clock = s.clock; if (s.dignity >= 1) this.dignity = Math.min(this.hearts, s.dignity);
      return { zone: String(s.zone ?? 'square'), x: Number.isFinite(s.x) ? s.x : SPAWN.x, y: Number.isFinite(s.y) ? s.y : SPAWN.y };
    } catch { return null; }
  }

  // ---------- Quests ----------
  /** The quest waiting for you at this person or thing, if there is one. */
  private questAt(key: string): Quest | undefined {
    if (this.outbreak && !this.revealed) return;
    return QUESTS.find(q => { if (this.outbreak && q !== OUTBREAK) return false; const t = stepOf(q, this.quests); return t?.at === key && (!!this.quests[q.id] || (q.when?.(this.flags) ?? true)) && (!t.night || this.night); });
  }
  /** Started, unfinished, and not waiting for the zombies to clear out. */
  private live(q: Quest) { return active(q, this.quests, this.flags) && (!this.outbreak || q === OUTBREAK && this.revealed); }
  private keyFor(id: string) { return !this.zone.id.startsWith('in:') || id.startsWith('gw-') ? id : id === 'keeper' ? this.zone.id : `${id}@${this.zone.id.slice(3)}`; }
  /** Gold marks over whoever comes next, for quests you've already started. */
  private markQuests() {
    this.marks.forEach(m => m.img.destroy()); this.marks = []; this.spots = this.spots.filter(q => !q.id.startsWith('q:'));
    const z = this.zone, add = (key: string, x: number, y: number) => this.marks.push({ key, x, y, img: this.keep(this.add.image(x, y, 'mark').setOrigin(.5, 1).setDepth(9700)) });
    for (const q of QUESTS) {
      if (!this.live(q)) continue;
      const t = stepOf(q, this.quests)!, room = lodgeRoom(t.at), b = room ? 'lodge' : t.at.startsWith('in:') ? t.at.slice(3) : t.at.split('@')[1];
      if (room && room !== z.id && (z.id === 'in:lodge' || z.id.startsWith('lodge:'))) { const to = wayTo(z.id, room), e = z.exits.find(e => e.to === to); if (e) add(t.at, e.box[0] + e.box[2] / 2, Math.min(e.box[1] + 12, z.h - 26)); continue; }
      if (t.pickup) { if (t.pickup.zone !== z.id) continue; const { x, y, sprite } = t.pickup, img = this.put(sprite, x, y); if (sprite === 'goose') img.setFrame(0); this.spots.push({ id: t.at, x, y, r: 22, lift: 24 }); add(t.at, x, y - 26); this.questImg?.destroy(); this.questImg = img; continue; }
      const door = z.buildings.find(q => q.id === b); if (door) { const d = doorOf(door); add(t.at, d.x, d.y - 34); continue; }
      const spot = this.spots.find(s => this.keyFor(s.id) === t.at); if (spot) add(t.at, spot.x, spot.y - spot.lift - 6);
    }
    for (const t of this.strays) t.img.setVisible(t.there(this.quests));
    if (!QUESTS.some(q => this.live(q) && stepOf(q, this.quests)!.pickup?.zone === z.id)) { this.questImg?.destroy(); this.questImg = undefined; }
    if (z.id === 'square') { this.cockade?.destroy(); if (this.flags.home) this.cockade = this.keep(this.add.image(F.x + 11, F.y - 67, 'cockade').setDepth(F.y + 10.1)); }
  }
  private questImg?: Img; private cockade?: Img;
  private advance(q: Quest) {
    const k = this.pack, t = stepOf(q, this.quests); if (!t) return;
    if (t.need) k.items[t.need]--; if (t.gives) k.gear[t.gives] = true;
    const had = carrying(this.quests).map(h => h.name); this.lastQuest = q.id;
    const first = !this.quests[q.id], at = this.quests[q.id] = (this.quests[q.id] ?? 0) + 1;
    if (at >= q.steps.length) {
      k.cash += q.cash ?? 0; for (const [i, c] of Object.entries(q.items ?? {})) k.items[i as Item] += c!; if (q.gear) k.gear[q.gear] = true; if (q.heal) this.dignity = this.hearts;
      const loot = [q.cash && `$${q.cash}`, ...Object.entries(q.items ?? {}).map(([i, c]) => `${ITEM_INFO[i as Item].name} ×${c}`), q.gear && GEAR_INFO[q.gear].name].filter(Boolean).join(', ');
      this.note = q === FINALE ? '' : `Side quest done: ${q.name}! ${loot ? `You got ${loot}.` : ''}`; sfx.jingle();
    } else { this.note = q === FINALE ? '' : first ? `New side quest: ${q.name}` : `${q.name}: updated`; sfx.select(); }
    if (carrying(this.quests, q.id).some(h => !h.quiet && !had.includes(h.name))) { this.lift = 2.2; sfx.jingle(); }
    if (q === OUTBREAK && at === BREAK) this.infect();
    this.markQuests(); this.hud(true); this.refresh(); this.save();
  }
  // ---------- The outbreak ----------
  private infect() { this.note = ''; this.quests.outbreak = BREAK; this.quests.bonks = 0; this.seen = this.seen.filter(k => k !== 'out:reveal'); sfx.tink(); this.hazards.clear(); this.refresh(); this.save(); }
  private reveal() {
    this.ui.say(REVEAL, () => {
      this.seen.push('out:reveal'); sfx.groan(); const c = CARD(matchMedia('(pointer: coarse)').matches); this.ui.card(c.title, c.text);
      document.body.classList.add('outbreak'); this.markQuests(); this.refresh(); this.save();
    });
  }
  punch() {
    const { ui } = this; if (ui.busy || this.switching || this.boat || this.ride || this.time.now < this.swungAt) return;
    const bar = !!this.pack.gear.crowbar, p = this.p, [ax, ay] = [[0, 1], [0, -1], [p.flip ? -1 : 1, 0]][p.dir], far = bar ? 17 : 12;
    this.swungAt = this.time.now + (bar ? 420 : 300); sfx.whoosh();
    this.fist.setTexture(bar ? 'swingbar' : 'fist').setPosition(Math.round(p.x + ax * far), Math.round(p.y - 9 + ay * far)).setDepth(p.y + (p.dir === 1 ? -.2 : 30)).setAngle(bar ? [90, -90, ax < 0 ? 180 : 0][p.dir] : 0).setVisible(true);
    this.tweens.add({ targets: this.fist, x: this.fist.x + ax * 7, y: this.fist.y + ay * 7, duration: 110, onComplete: () => this.fist.setVisible(false) });
    const hits = this.horde.swing(ax, ay, bar ? 38 : 27, bar ? 2 : 1);
    if (hits) { sfx.bonk(); if (!still.matches) this.cameras.main.shake(70, .003); } else if (!this.outbreak && !this.hazards.shoo()) ui.toast(AIR[Math.random() * AIR.length | 0]);
    this.hud();
  }
  private startStand() { this.stand = STAND; this.note = 'Hold the fountain!'; for (let i = 0; i < 4; i++) this.horde.spawn(); }
  private stopStand() { this.stand = 0; this.ui.count(0); if (this.outbreak) this.ui.toast('You left the fountain. Go back and pour again.'); }
  private cure() {
    this.stand = 0; this.ui.count(0); this.horde.clear(); this.advance(OUTBREAK); this.note = ''; this.quests.bestBonks = Math.max(this.quests.bestBonks ?? 0, this.quests.bonks ?? 0);
    this.seen = this.seen.filter(k => k !== 'out:reveal'); const at = { zone: this.zone.id, x: this.p.x, y: this.p.y };
    this.travel(at); this.save(); sfx.jingle();
    this.ui.say(THANKS, () => this.ui.card(CURED.title, [...CURED.text, `Zombies bonked: ${this.quests.bonks ?? 0}. You also got $${OUTBREAK.cash}, in an envelope that says “For Nothing.”`], true));
  }
  /** For anyone who’d rather just look at the fountain. */
  private callOff() { this.quests.outbreak = BREAK - 1; this.stand = 0; this.ui.count(0); this.seen = this.seen.filter(k => k !== 'out:reveal'); this.ui.close(); this.travel({ zone: this.zone.id, x: this.p.x, y: this.p.y }); this.ui.toast('It was all a dream. The cooler is still in your hands.'); this.save(); }
  /** What goes on the picture you can share. */
  private brag(won: boolean): Brag {
    const f = this.flags, q = questsDone(this.quests), x = secretCount(this.seen), bonks = this.quests.bonks ?? 0, sick = this.outbreak, hit = sick || won;
    const done = !!(f.home || f.around), score = q + x + (done ? 4 : 0) + (f.vault ? 2 : 0), rank = hit ? bonks >= 50 ? 'Bonk Champion' : bonks >= 20 ? 'Certified Bonker' : 'Survivor' : score >= 24 ? 'Town Legend' : score >= 14 ? 'Certified Local' : done ? 'Solved It' : score >= 5 ? 'Waves at Cars' : 'New in Town';
    const img = (k: string, frame?: number) => { const t = this.textures.get(k), src = t.getSourceImage() as HTMLCanvasElement; if (frame === undefined) return src; const [c, g] = canvas(16, 24); g.drawImage(src, frame * 16, 0, 16, 24, 0, 0, 16, 24); return c; };
    return { rank, zombies: hit, headline: hit ? sick ? 'I may have started a zombie outbreak.' : 'I ended the zombie outbreak. Nobody can prove who started it.' : f.home ? 'I gave Lafayette his thing back.' : f.around ? 'I kept it going around.' : 'Somebody robbed Lafayette. I’m looking into it.',
      lines: hit ? [`Zombies bonked: ${bonks}`, sick ? 'Cure: in a blender' : 'Cure: casserole, coffee and the sixth sauce', 'Fault: undetermined'] : [`Side quests: ${q} of ${SIDE.length}`, `Secrets: ${x} of ${SECRETS.length}`, `Dignity: ${this.dignity} of ${this.hearts}`],
      art: hit ? [img('zombie0', 0), img(this.outfit(), 0), img('zombie4', 0)] : [img(this.outfit(), 0), img('statue'), img('earl', 0)] };
  }
  private work(): Page[] {
    const day = { night: this.night, sky: this.sky, temp: temperature(today(), this.clock, this.sky), sunday: today().getDay() === 0, party: this.holidays.length > 0 };
    return [{ who: 'Renée, Food Truck', text: 'You want to work a shift? I cook, you run the numbers, and you get a cut.', choices: [
      { label: 'Not now', then: [] },
      { label: 'Work a shift', then: shift(day, this.quests.truck ?? 0, cut => { this.pack.cash += cut; this.quests.truck = Math.max(this.quests.truck ?? 0, cut, 1); this.clock = (this.clock + 180) % 1440; sfx.jingle(); this.hud(true); this.save(); }) }] }];
  }

  // ---------- The lodge ----------
  private lodgeHost(): LodgeHost {
    const self = this, k = this.pack;
    return {
      get tickets() { return self.quests.tickets ?? 0; }, band: (this.quests.lodge ?? 0) > 0, has: id => !!k.gear[id], howl: () => sfx.howl(),
      ride: id => { this.after = () => this.startRide(id); }, play: game => { this.after = () => { this.ui.open('play'); this.arcade.start(game); }; },
      prize: (id, cost) => {
        if ((this.quests.tickets ?? 0) < cost) return `That one’s ${cost}. You’ve got ${this.quests.tickets ?? 0}. You’re closer than you think!`;
        this.quests.tickets -= cost; if (id === 'plush' || id === 'shades') k.gear[id] = true; else if (id === 'candy') k.items.candy += 6; else if (id === 'bandage') k.items.bandage++;
        sfx.jingle(); this.save();
        return { plush: 'The big one! Marcus rings a bell and hands him over. He climbs right up on your shoulder.', shades: 'You put them on indoors. Marcus gasps. “Who IS that?”', candy: 'Six pieces, in a bag with a wolf on it.', bandage: 'It has a wolf on it. It heals faster that way. That’s science.', ring: 'A plastic spider ring. You’re thirty-something years old and you’ve never owned anything finer.' }[id];
      },
    };
  }
  private startRide(id: string) {
    const ride = RIDES[id], climb = ride.up ?? [], path = [...curve(climb, 20), ...curve(ride.path, 30)];
    this.ride = { ride, path, climb: climb.length ? curve(climb, 20).length : 0, i: 0, raft: this.keep(this.add.image(0, 0, ride.raft).setOrigin(.5, 1).setDepth(9399).setVisible(false)) };
    if (still.matches) this.ride.i = path.length - 2; // straight to the splash
  }
  private glide(dt: number) {
    const q = this.ride!, p = this.p, was = q.i; let left = dt * (q.i < q.climb ? 90 : q.ride.speed);
    while (left > 0 && q.i < q.path.length - 1) {
      const to = q.path[q.i + 1], d = Math.hypot(to.x - p.x, to.y - p.y); if (d <= left) { p.x = to.x; p.y = to.y; q.i++; left -= d; }
      else { p.x += (to.x - p.x) / d * left; p.y += (to.y - p.y) / d * left; left = 0; }
    }
    const up = q.i < q.climb, next = q.path[Math.min(q.path.length - 1, q.i + 2)]; p.dir = up ? 1 : 2; if (!up && Math.abs(next.x - p.x) > 1) p.flip = next.x < p.x;
    if (was < q.climb && !up) { sfx.whoosh(); this.ui.toast(q.ride.shout); }
    q.raft.setVisible(!up).setPosition(Math.round(p.x), Math.round(p.y) + (q.ride.raft === 'raft' ? 6 : -10));
    this.walk = up ? this.walk + dt * 8 : 0;
    if (q.i < q.path.length - 1) return;
    q.raft.destroy(); this.ride = undefined; p.dir = 0; p.flip = false;
    if (this.zone.water(p.x, p.y - 2)) { sfx.splash(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; this.bursts.push({ img: this.keep(this.add.image(p.x, p.y, 'spark').setDepth(9650).setTint(0x9fe6f7)), x: p.x, y: p.y - 4, vx: Math.cos(a) * 60, vy: Math.sin(a) * 34 - 30, t: .9 }); } }
    else sfx.jingle();
    const key = 'ride:' + Object.keys(RIDES).find(k => RIDES[k] === q.ride); if (!this.seen.includes(key)) this.seen.push(key);
    this.ui.toast(q.ride.done); if (this.mend(1)) this.hud(true); this.save();
  }

  // ---------- Secrets ----------
  private secret(q: Secret) {
    const first = !opened(this.seen, q.id), go = () => { if (q.room) { this.p.dir = q.room.zone === 'den:tunnel' ? 2 : 1; this.p.flip = false; this.go(q.room.zone, q.room); } };
    if (first && q.needs && bobbins(this.seen) < q.needs) return this.ui.say(LOCKED(bobbins(this.seen)));
    if (!first) return this.ui.say([{ text: q.again }], go);
    this.ui.say(q.found, () => { this.claim(q); go(); });
    if (q.chest) this.chests[q.id]?.setTexture('chestopen');
  }
  private claim(q: Secret) {
    const k = this.pack, p = q.prize ?? {}; this.seen.push('s:' + q.id);
    k.cash += p.cash ?? 0; for (const [i, c] of Object.entries(p.items ?? {})) k.items[i as Item] += c!;
    if (p.gear) k.gear[p.gear] = true; if (p.heal) this.dignity = this.hearts;
    const spot = this.spots.find(t => t.id === 'x:' + q.id); if (spot) spot.hidden = false;
    if (q.pickup) { this.chests[q.id]?.destroy(); this.spots = this.spots.filter(t => t !== spot); }
    this.twinkles = this.twinkles.filter(t => t.s !== spot || (t.img.destroy(), false));
    sfx.jingle(); this.ui.toast(p.bobbin ? `Golden bobbin ${bobbins(this.seen)} of 4!` : q.chest || q.pickup ? `${GEAR_INFO[p.gear!].name}! ${GEAR_INFO[p.gear!].note}` : `Secret found! ${secretCount(this.seen)} of ${SECRETS.length}.`);
    this.hud(true); this.refresh(); this.save();
  }

  // ---------- The action button ----------
  private act() {
    const { ui } = this;
    if (ui.talking) return ui.advance();
    if (ui.modal) { if (ui.modal.id === 'play') this.arcade.press(); else if (ui.modal.id !== 'title') ui.close(); return; }
    if (ui.busy || this.switching || this.ride) return;
    if (!this.outbreak && this.hazards.shoo()) return;
    if (!this.near) return;
    const { id } = this.near, inside = this.zone.inside ? this.zone.id.slice(3) : '';
    const ramp = this.zone.ramps.find(r => r.id === id);
    if (ramp) { this.boat = !this.boat; const to = this.boat ? ramp.water : ramp.land; this.p.x = to.x; this.p.y = to.y; sfx.splash(); ui.toast(this.boat ? 'You borrow a kayak. Poke a ramp to land.' : 'Land! You missed it.'); return; }
    if (this.zone.buildings.some(b => b.id === id)) return this.enter(id);
    const hidden = id.startsWith('x:') && ALL.find(q => 'x:' + q.id === id); if (hidden) return this.secret(hidden);
    const key = this.keyFor(id), quest = this.questAt(key), step = quest && stepOf(quest, this.quests)!, short = !!step?.need && !this.pack.items[step.need];
    ui.onNext = () => { if (!quest || short) return; if (quest === OUTBREAK && this.quests.outbreak === POUR) { if (!this.stand) this.startStand(); } else this.advance(quest); };
    const sick = this.outbreak && this.revealed;
    let pages: Page[];
    if (step) pages = short ? step.lack! : step.say(this.night);
    else if (id === 'gw-show') { const q = this.lobby.show, S = SHOWS[q?.n ?? 0]; pages = [{ text: `${S.name}! Nine kids, two counselors and a six-foot wolf. One of the kids points at the empty spot beside them.`, choices: [{ label: 'Join in', then: [{ text: '', run: () => { this.lobby.dancing = 5; this.dignity = this.hearts; sfx.jingle(); this.hud(true); return S.join; } }] }, { label: 'Clap along', then: [{ text: 'You clap on one and three. A counselor gently moves you to two and four.' }] }] }]; }
    else if (id.startsWith('tree:')) pages = treeTalk(+id.slice(5), this.quests.ribbon ?? 0, () => { this.quests.ribbon = +id.slice(5) + 1; sfx.jingle(); this.save(); });
    else if (id.startsWith('gw-')) pages = sick && SURVIVORS[id] || lodgeTalk(id, this.lodgeHost())!;
    else if (id in ITEMS) pages = ITEMS[id as keyof typeof ITEMS](this.flags);
    else if (id === 'keeper') pages = PLACES[inside].talk(this.flags);
    else if (id.startsWith('thing')) pages = [{ text: PLACES[inside].things[+id[5]] }];
    else if (id.startsWith('h-')) pages = holidayTalk(HOLIDAYS.find(h => h.id === id.slice(2))!);
    else if (id.startsWith('trick')) pages = this.treat(id);
    else if (id in DEN_TALK) pages = DEN_TALK[id](this.seen);
    else pages = sick && SURVIVORS[id] || TALK[id](this.flags, this.night);
    if (sick && !step && id === 'keeper') pages = [{ text: BARRED[Math.random() * BARRED.length | 0] }, ...pages];
    if (key === 'in:clinic' && !this.outbreak && !step && (this.quests.outbreak ?? 0) >= OUTBREAK.steps.length) pages = [...pages, ...AGAIN(this.quests.bestBonks ?? 0, () => this.infect())];
    if (id === 'earl' && !step && !this.pack.gear.map) pages = [...pages, ...EARL_MAP];
    if (!step) {
      if (id === 'renee' && !sick) pages = [...pages, ...this.work()];
      const chatty = id === 'keeper' || id in TALK && this.folk.some(q => q.f.id === id), met = 't:' + key;
      if (chatty && this.seen.includes(met) && Math.random() < .7) pages = [...pages, gossip(this.quests, this.flags, !!this.pack.gear.map)]; else if (chatty && !this.seen.includes(met)) this.seen.push(met);
      pages = [...pages, ...this.shop(id === 'keeper' ? inside : id)];
    }
    const npc = this.folk.find(q => q.f.id === id);
    if (npc) { // turn to face whoever is bothering them
      const dx = this.p.x - npc.f.x, dy = this.p.y - npc.f.y, side = Math.abs(dx) > Math.abs(dy);
      npc.img.setFrame((side ? 2 : dy < 0 ? 1 : 0) * 3).setFlipX(side && dx < 0);
    }
    const before = { ...this.flags };
    ui.say(pages, () => {
      if (npc?.img.active) npc.img.setFrame(npc.f.dir * 3).setFlipX(!!npc.f.flip);
      const then = this.after; this.after = undefined; then?.();
      this.markQuests(); if (this.note) { ui.toast(this.note); this.note = ''; }
      for (const [k, card] of Object.entries(CARDS)) if (this.flags[k as Flag] && !before[k as Flag]) ui.card(card.title, card.text);
      for (const k of ['home', 'around'] as const) if (this.flags[k] && !before[k]) { const e = ENDINGS[k]!; ui.card(e.title, [...e.text, `Side quests: ${questsDone(this.quests)} of ${SIDE.length}. Secrets: ${secretCount(this.seen)} of ${SECRETS.length}. The town’s still open.`], true); }
    });
  }
  // ---------- Shopping, eating and candy ----------
  private buy(o: Offer): string {
    const k = this.pack;
    if (o.gear && k.gear[o.gear]) return 'You already have one. You’re tempted anyway.';
    if (k.cash < o.price) return `That’s $${o.price}. You have $${k.cash}. There’s loose change all over this town if you look down.`;
    k.cash -= o.price; sfx.select();
    if (o.item) k.items[o.item] += o.n ?? 1;
    if (o.gear) { k.gear[o.gear] = true; if (o.gear === 'flashlight') k.charge = Math.max(k.charge, 50); }
    if (o.meal) { k.belly = 100; if (this.mend(9)) this.note = 'Dignity restored.'; }
    if (o.drink) this.drink();
    this.hud(true); this.save(); return o.line;
  }
  private shop(id: string): Page[] {
    const k = this.pack, out: Page[] = [];
    if (FEEDS.includes(id)) out.push({ text: '', run: () => { k.belly = 100; if (this.mend(9)) this.note = 'Dignity restored.'; const pay = k.cash >= 3; if (pay) k.cash -= 3; this.hud(true); return pay ? 'You’re full. That was $3, and worth every bit of it.' : 'You’re full. You pat your empty pockets. “Pay me next time, hon.” On the house.'; } });
    if (id === 'bank') out.push({ text: '', run: () => { if (this.treated.includes('bank')) return 'One visit’s worth of suckers per day. They have a policy.'; this.treated.push('bank'); k.items.candy += 3; this.hud(true); return 'You leave with three suckers. CANDY +3.'; } });
    if (id === 'yarn' && !k.gear.coat && temperature(today(), this.clock, this.sky) < 55) out.push({ who: 'Bernadette', text: 'It’s cold enough now. Here. 42 long.' }, { text: 'WARM SWEATER acquired. It fits perfectly. You never told them your size.', run: () => { k.gear.coat = true; this.hud(true); } });
    const offers = STOCK[id];
    if (offers) {
      // Each purchase leads back to the menu, so you can buy several things in one visit
      const menu = (first: boolean): Page => {
        const page: Page = { text: '', choices: [] };
        page.run = () => {
          page.choices = [{ label: 'No, thanks', then: [] }, ...offers.filter(o => !(o.gear && k.gear[o.gear])).map(o => ({ label: `${o.label}, $${o.price}`, then: [{ text: '', run: () => this.buy(o) }, menu(false)] as Page[] }))];
          return `${first ? 'Need anything?' : 'Anything else?'} You have $${k.cash}.`;
        };
        return page;
      };
      out.push(menu(true));
    }
    return out;
  }
  private treat(id: string): Page[] {
    const k = this.pack, who = ['A Very Small Pumpkin', 'A Ghost (Sheet, Two Holes)', 'A Witch, Age Six', 'A Bat With a Juice Box', 'A Second, Angrier Pumpkin', 'A Vampire in Light-Up Shoes', 'A Ghost’s Little Brother'][+(id.split('-')[1] ?? 0)];
    if (this.treated.includes(id)) return [{ who, text: 'I already got yours. I’m not a criminal.' }];
    return [{ who, text: 'Trick or treat!', choices: [
      { label: `Give candy (you have ${k.items.candy})`, then: [{ text: '', run: () => {
        if (!k.items.candy) return 'You have no candy. You offer the spiritual casserole. It is declined. Try the bank, the antique shop or Café Fruleé.';
        k.items.candy--; this.treated.push(id); sfx.select();
        const lots = this.treated.filter(t => t.startsWith('trick-')).length;
        if (this.zone.id === 'lots' && lots === 6) { this.dignity = this.hearts; k.cash += 10; sfx.jingle(); this.hud(true); return 'That’s every kid in the lot! Both churches vote you Best Trunk. You don’t have a trunk. You win $10 and your DIGNITY BACK.'; }
        this.hud(true); return this.zone.id === 'lots' ? `“THANK YOU,” at full volume. ${lots} of 6 kids treated.` : '“THANK YOU,” at full volume. You feel taller.';
      } }] },
      { label: 'Trick, please', then: [{ text: 'You get kicked in the shin. A deal is a deal.' }] }] }];
  }
  private drink() { if (this.tipsy > 25) { this.ui.toast('That’s plenty. Somebody hands you a water.'); return; } this.dignity = Math.min(this.hearts, this.dignity + 1); this.tipsy += 22; }
  private use(k: Item) {
    const q = this.pack; if (!q.items[k]) return;
    if (k === 'bandage' && this.dignity >= this.hearts) return this.ui.toast('Nothing to patch. You’re intact.');
    if (k === 'beer' && this.tipsy > 25) return this.ui.toast('That’s plenty for now. Have some water.');
    q.items[k]--; if (k === 'snack') { q.belly = Math.min(100, q.belly + 60); if (this.mend(1)) this.ui.toast('You feel better. One heart mended.'); } if (k === 'bandage') this.mend(1); if (k === 'beer') this.drink();
    sfx.select(); this.hud(true); this.save(); this.fillPack();
  }
  private fillPack() {
    const k = this.pack, row = (name: string, note: string, use?: [string, () => void]) => {
      const d = document.createElement('div'), t = document.createElement('span'), s = document.createElement('small'); d.className = 'item'; t.textContent = name; s.textContent = note; t.append(s); d.append(t);
      if (use) { const b = document.createElement('button'); b.textContent = use[0]; b.onclick = use[1]; d.append(b); } return d;
    };
    const gear = (Object.keys(k.gear) as Gear[]).map(g => row(GEAR_INFO[g].name + (g === 'flashlight' ? `, ${Math.ceil(k.charge)}% charged` : ''), GEAR_INFO[g].note, g === 'map' ? ['Open', () => { this.ui.close(); this.openMap(); }] : undefined));
    const items = (Object.keys(k.items) as Item[]).filter(i => k.items[i]).map(i => row(`${ITEM_INFO[i].name} ×${k.items[i]}`, ITEM_INFO[i].note, ITEM_INFO[i].use ? [ITEM_INFO[i].use!, () => this.use(i)] : undefined));
    const bug = this.outbreak && this.revealed ? [row('The outbreak', `${this.quests.bonks ?? 0} bonked so far.`, ['Make it stop', () => this.callOff()])] : [];
    const me = $('portrait') as HTMLCanvasElement, pen = me.getContext('2d')!; pen.clearRect(0, 0, 16, 24); pen.drawImage(this.textures.get(this.outfit()).getSourceImage() as HTMLCanvasElement, 0, 0, 16, 24, 0, 0, 16, 24);
    const f = this.flags, clues = [f.ticket, f.cap, f.bulletin].filter(Boolean).length, temp = temperature(today(), this.clock, this.sky), wet = this.sky === 'rain' || this.sky === 'storm';
    $('how').replaceChildren(
      row(`Dignity: ${Math.max(0, this.dignity)} of ${this.hearts} hearts`, `Your health. Geese, runaway carts, bad weather and the odd zombie cost hearts. A meal or a coffee brings them all back. A boxed lunch, Band-Aid or beer mends one. Closest food: ${this.nearestFood()}.`),
      row(`Food: ${Math.round(k.belly)}%`, k.belly > 60 ? 'You’re well fed. This drops slowly, and at zero you slow down.' : k.belly > 25 ? 'You could eat. At zero you slow down.' : 'You’re hungry. Find a restaurant or eat a boxed lunch.'),
      row(`Outside: ${temp}°, ${SKY[this.sky].name.toLowerCase()}`, wet && !k.gear.raincoat ? 'You need a raincoat, or you’ll lose hearts. The shoe store and the bait shop sell them.' : temp < 42 && !k.gear.coat ? 'You need something warm, or you’ll lose hearts. Try Y Knot Yarn or the boutique.' : 'You’re dressed for it.'),
      row(`Clues: ${clues} of 3`, clues === 3 ? 'You found everything in the fountain.' : 'The three boxes under your goal. They fill in as you find what’s floating in the fountain.'));
    const quest = carrying(this.quests, this.lastQuest).reverse().map(h => row(h.name, h.note));
    $('pack').replaceChildren(...bug, ...quest, row(`$${k.cash}`, 'Spending money. Look down: the town drops change.'), ...gear, ...items);
  }
  private tell(k: keyof typeof NEEDS, time: number, every = 45) { if ((this.told[k] ?? -1e9) + every * 1000 > time) return false; this.told[k] = time; this.ui.toast(NEEDS[k]); return true; }
  /** Hunger, cold, rain, batteries, and whatever is lying on the ground. */
  private needs(dt: number, time: number) {
    const k = this.pack, out = !this.zone.inside, p = this.p;
    k.belly = Math.max(0, k.belly - dt * .13); this.tipsy = Math.max(0, this.tipsy - dt);
    if (k.belly <= 0) this.tell('starving', time, 60); else if (k.belly < 25) this.tell('hungry', time, 90);
    const wet = this.sky === 'rain' || this.sky === 'storm', cold = temperature(today(), this.clock, this.sky) < 42 && !k.gear.coat, soaked = wet && !k.gear.raincoat;
    if (out && (cold || soaked)) { this.tell(cold ? 'cold' : 'soaked', time, 50); if ((this.chill += dt) > 50) { this.chill = 0; if (this.dignity > 1) this.lose(cold ? 'You shiver away a heart of dignity.' : 'Soggy. You squelch away a heart of dignity.'); } } else this.chill = Math.max(0, this.chill - dt * 3);
    if (out && this.night) {
      if (k.gear.lantern) { /* never runs out */ }
      else if (!k.gear.flashlight) this.tell('dark', time, 100);
      else if ((k.charge = Math.max(0, k.charge - dt * .45)) <= 0) { if (k.items.battery) { k.items.battery--; k.charge = 100; this.tell('swap', time, 1); } else this.tell('dead', time, 80); }
    }
    if (!out) return;
    if ((this.lootIn -= dt) < 0) {
      this.lootIn = 7 + Math.random() * 9;
      if (this.loot.length < 5) for (let i = 0; i < 12; i++) {
        const x = 20 + Math.random() * (this.zone.w - 40), y = 20 + Math.random() * (this.zone.h - 40), d = Math.hypot(x - p.x, y - p.y);
        if (d < 70 || d > 420 || this.zone.water(x, y) || !this.free(x, y) || !this.free(x, y + 8)) continue;
        const what = found(this.night, today().getMonth() === 9); this.loot.push({ what, x, y, img: this.put('item-' + what, x, y) }); break;
      }
    }
    this.loot = this.loot.filter(l => {
      l.img.setY(l.y - (still.matches ? 0 : Math.round(Math.abs(Math.sin(time / 260 + l.x)) * 3)));
      if (this.boat || Math.hypot(l.x - p.x, l.y - p.y) > 13) return true;
      if (l.what === 'cash') k.cash += 2; else k.items[l.what] += l.what === 'candy' ? 3 : 1;
      sfx.select(); this.ui.toast(FOUND[l.what]); l.img.destroy(); this.hud(true); this.save(); return false;
    });
  }
  private toggleJournal() { if (this.ui.modal?.id === 'journal') this.ui.close(); else if (!this.ui.busy) { this.refresh(); this.fillPack(); this.ui.open('journal'); } }
  private toggleMap() {
    if (this.ui.modal?.id === 'map') return this.ui.close();
    if (this.ui.busy) return;
    if (!this.pack.gear.map) return this.ui.toast('You don’t have a map. Earl, on the bench, may know where one landed.');
    this.openMap();
  }
  /** Which outdoor area the player is in, and where. Indoors counts as the spot outside the door. */
  private whereabouts() { let zone = this.zone, at = { x: this.p.x, y: this.p.y }; while (zone.inside) { at = zone.exits[0].at; zone = getZone(zone.exits[0].to)!; } return { zone: zone.id, at }; }
  private openMap() { this.showCounty(); this.ui.open('map'); }
  /** Where your started quests want you next. */
  private leads() { return QUESTS.filter(q => this.live(q)).map(q => { const t = stepOf(q, this.quests)!; return t.pickup ?? whereIs(t.at); }).filter(w => !!w); }
  private showCounty() {
    const here = this.whereabouts().zone, at = (id: string) => COUNTY.find(c => c.id === id)!, ns = 'http://www.w3.org/2000/svg';
    $('map-title').textContent = this.outbreak && this.revealed ? 'Troup County, what’s left of it' : 'Troup County, more or less'; $('county').hidden = false; $('area').hidden = $('ride').hidden = $('unzoom').hidden = true;
    $('roads').replaceChildren(...ROADS.map(([a, b]) => { const l = document.createElementNS(ns, 'line'), p = at(a), q = at(b); for (const [k, v] of Object.entries({ x1: p.x, y1: p.y, x2: q.x, y2: q.y })) l.setAttribute(k, String(v)); return l; }));
    $('places').replaceChildren(...COUNTY.map(c => {
      const b = document.createElement('button'); b.style.left = c.x + '%'; b.style.top = c.y + '%'; b.dataset.zone = c.id;
      b.textContent = (c.id === here ? `${c.name} (you)` : c.name) + (this.leads().some(q => q.zone === c.id) ? ' !' : ''); b.className = c.id === here ? 'here' : this.seen.includes('at:' + c.id) ? 'been' : '';
      b.onclick = () => this.showArea(c.id); return b;
    }));
  }
  /** A small painting of one area, with numbered pins and a legend. */
  private showArea(id: string) {
    const z = getZone(id)!, me = this.whereabouts(), [c, g] = canvas(z.w, z.h), been = this.seen.includes('at:' + id);
    g.drawImage(this.textures.get(this.art('ground-' + id, z.ground)).getSourceImage() as HTMLCanvasElement, 0, 0);
    const things = [...z.props.map(p => ({ key: p.key, x: p.x, y: p.y })), ...z.buildings.map(b => ({ key: this.art('b-' + b.id, () => buildingArt(b)), ...doorOf(b) })), ...id === 'square' ? [{ key: 'statue', x: F.x, y: F.y + 10 }] : []].sort((a, b) => a.y - b.y);
    for (const t of things) { const i = this.textures.get(t.key).getSourceImage() as HTMLCanvasElement; g.drawImage(i, Math.round(t.x - i.width / 2), Math.round(t.y - i.height)); }
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Map of ' + z.name);
    const sights: [string, number, number][] = [...z.buildings.map(b => [b.text + (b.sub ? ' ' + b.sub : ''), (b.col + b.w / 2) * 16, (b.row + b.h / 2) * 16] as [string, number, number]), ...(SIGHTS[id] ?? []), ...z.ramps.map((r, i) => [`Boat ramp ${i + 1}${r.id === 'ramp2' ? ' (the island)' : ''}`, r.spot.x, r.spot.y] as [string, number, number])];
    const pin = (text: string, x: number, y: number, cls = '') => { const e = document.createElement('i'); e.textContent = text; e.className = cls; e.style.left = x / z.w * 100 + '%'; e.style.top = y / z.h * 100 + '%'; e.setAttribute('aria-hidden', 'true'); return e; };
    $('plan').replaceChildren(c, ...sights.map(([, x, y], i) => pin(String(i + 1), x, y)), ...this.leads().filter(q => q.zone === id).map(q => pin('!', q.x, q.y - 14, 'lead')), ...me.zone === id ? [pin('You', me.at.x, me.at.y, 'you')] : []);
    $('legend').replaceChildren(...sights.map(([t]) => { const li = document.createElement('li'); li.textContent = t; return li; }));
    const side = ({ box: [x, y, w, h] }: Zone['exits'][number]) => w > h ? y < z.h / 2 ? 'north' : 'south' : x < z.w / 2 ? 'west' : 'east';
    $('ways').textContent = 'Roads: ' + [...new Set(z.exits.map(e => `${side(e)} to ${COUNTY.find(q => q.id === e.to)!.name}`))].join(', ') + '.' + (been ? '' : ' Go there once on foot and you can ride back any time.');
    $('map-title').textContent = z.name; $('county').hidden = true; $('area').hidden = $('unzoom').hidden = false; $('unzoom').onclick = () => { this.showCounty(); $('places').querySelector<HTMLElement>(`[data-zone=${id}]`)?.focus(); };
    const ride = $('ride'); ride.hidden = !been || me.zone === id;
    ride.onclick = () => { if (this.boat) return this.ui.toast('You’re in a kayak. Land first.'); this.ui.close(); this.go(id, z.start); };
    $('map').scrollTop = 0; (ride.hidden ? $('unzoom') : ride).focus({ preventScroll: true });
  }
  private mute() { sfx.setMuted(!sfx.muted); for (const b of document.querySelectorAll('[data-do=mute]')) { b.textContent = sfx.muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', String(sfx.muted)); } }
  /** Takes a heart, and the first time (or when it's the last one) says how to get it back. */
  private lose(line: string) {
    this.dignity--; sfx.ouch(); this.ui.toast(line); this.hud(true);
    const first = !this.seen.includes('tip:hearts'), low = this.dignity === 1; if (this.dignity < 1 || !first && !low) return;
    if (first) this.seen.push('tip:hearts');
    this.time.delayedCall(1500 + line.length * 28, () => { if (this.dignity > 0 && this.dignity < this.hearts && !this.ui.busy) this.ui.toast(`${low ? 'One heart left!' : 'That cost you a heart.'} Eating brings hearts back. Closest food: ${this.nearestFood()}.`); });
  }
  private nearestFood() {
    let area = this.zone; for (let i = 0; i < 5 && area.inside; i++) area = getZone(area.exits[0].to)!;
    const far = new Map([[area.id, 0]]);
    for (const [z, d] of far) for (const [a, b] of ROADS) { const to = a === z ? b : b === z ? a : ''; if (to && !far.has(to)) far.set(to, d + 1); }
    const from = this.zone.inside ? whereIs(this.zone.id) ?? this.p : this.p;
    const best = Object.keys(EATS).filter(id => id !== 'renee' || !this.outbreak).map(id => ({ id, at: whereIs(id === 'renee' ? id : 'in:' + id)! })).filter(q => q.at).sort((a, b) => far.get(a.at.zone)! - far.get(b.at.zone)! || Math.hypot(a.at.x - from.x, a.at.y - from.y) - Math.hypot(b.at.x - from.x, b.at.y - from.y))[0];
    return this.zone.id === 'in:' + best.id ? 'right here' : `${EATS[best.id]}, ${best.at.zone === area.id ? 'close by' : `over at ${COUNTY.find(c => c.id === best.at.zone)!.name}`}`;
  }
  private mend(n: number) { const was = this.dignity; this.dignity = Math.min(this.hearts, was + n); return this.dignity > was; }
  /** Clothes and tools you own, as worn right now. */
  private outfit() {
    const g = this.pack.gear, wet = this.sky === 'rain' || this.sky === 'storm', out = !this.zone.inside, lit = this.night && out;
    const o: Outfit = { top: g.raincoat && (wet || !g.coat) ? 'raincoat' : g.coat ? 'coat' : undefined, hood: !!g.raincoat && wet && out, waders: !!g.waders, skates: !!g.skates, hat: !!g.hat, crest: !!g.crest, whistle: !!g.whistle, crowbar: !!g.crowbar, light: lit ? g.lantern ? 'lantern' : g.flashlight && this.pack.charge > 0 ? 'flashlight' : undefined : undefined };
    Object.assign(o, { ears: !!g.ears, plush: !!g.plush, shades: !!g.shades });
    if (this.zone.id === 'lodge:park' || this.zone.id === 'lodge' && this.wet) { for (const k of ['top', 'hood', 'waders', 'skates', 'crowbar', 'whistle', 'crest', 'plush'] as const) delete o[k]; o.swim = true; o.fins = !!g.fins; } // the water park lends you a suit
    const on = Object.entries(o).filter(([, v]) => v).map(([k, v]) => k + (v === true ? '' : v)); if (!on.length) return 'hero';
    const key = 'hero:' + on.join('+');
    if (!this.textures.exists(key)) { this.art(key, () => wearing(o)); for (let i = 0; i < 9; i++) this.textures.get(key).add(i, 0, i * 16, 0, 16, 24); }
    return key;
  }
  hurt(line: string, fx: number, fy: number) {
    if (this.safe > 0 || this.ui.busy || this.switching) return;
    this.safe = 1.8; this.lose(line);
    const a = Math.atan2(this.p.y - fy, this.p.x - fx);
    for (let i = 0; i < 12; i++) { const x = this.p.x + Math.cos(a), y = this.p.y + Math.sin(a); if (!this.free(x, y)) break; this.p.x = x; this.p.y = y; }
    if (!still.matches) this.cameras.main.shake(120, .006);
    if (this.dignity <= 0) { this.hazards.clear(); this.horde.clear(); this.stand = 0; this.ui.count(0); this.ui.say(this.outbreak ? LOST : FAINT, () => { this.dignity = this.hearts; this.safe = 3; this.go(this.zone.id, this.zone.start); }); }
  }

  // ---------- Collisions ----------
  private unitBox(u: Unit, at = onLoop(u.s)) { const v = at.leg % 2; return u.kind === 'band' ? [at.x - 5 + (v ? u.lane : 0), at.y - 6 + (v ? 0 : u.lane), 10, 7] : u.kind === 'float' ? v ? [at.x - 14, at.y - 26, 28, 26] : [at.x - 23, at.y - 14, 46, 15] : v ? [at.x - 12, at.y - 24, 24, 24] : [at.x - 18, at.y - 13, 36, 14]; }
  /** Would this car or float be on the player's toes at that point of its route? */
  private touching(u: Unit, s: number, pad = 0) { const [a, b, w, h] = this.unitBox(u, onLoop(s)), p = this.p; return p.x + 4 + pad > a && p.x - 5 - pad < a + w && p.y + pad > b && p.y - 5 - pad < b + h; }
  inCar(x: number, y: number) { return this.units.some(u => { if (!u.img.visible || u.kind === 'band' || this.touching(u, u.s, -1) && Math.abs(x - this.p.x) < 12 && Math.abs(y - this.p.y) < 12) return false; const [a, b, w, h] = this.unitBox(u); return x > a && x < a + w && y > b && y < b + h; }); }
  present(f: { when?: 'night'; hours?: [number, number] }) { return (!f.when || this.night) && (!f.hours || within(this.clock, f.hours)); }
  free(x: number, y: number) {
    const pad = this.boat ? 12 : 5;
    // Middles as well as corners, or the player can end up straddling a lamppost
    for (const dx of [-pad, 0, pad - 1]) for (const dy of [-5, -2.5, 0]) {
      if (this.zone.blocked(x + dx, y + dy, this.boat) || this.inCar(x + dx, y + dy)) return false;
      if (this.folk.some(({ f }) => this.present(f) && Math.abs(x + dx - f.x) < 6 && y + dy > f.y - 7 && y + dy < f.y)) return false;
    }
    return true;
  }

  // ---------- Every frame ----------
  update(time: number, ms: number) {
    const dt = Math.min(ms, 50) / 1000, p = this.p, z = this.zone;
    if (this.ride && !this.ui.busy) this.glide(dt);
    const paused = this.ui.busy || this.switching || !!this.ride;
    if (z.id === 'in:whosepie' && !paused && time > this.bark) {
      this.bark = time + 5000; const q = this.folk.find(q => q.f.id === 'pieguy'), dx = p.x - (q?.f.x ?? 0), dy = p.y - (q?.f.y ?? 0), side = Math.abs(dx) > Math.abs(dy);
      q?.img.setFrame((side ? 2 : dy < 0 ? 1 : 0) * 3).setFlipX(side && dx < 0); sfx.alarm(); this.ui.toast(PIE_BARKS[this.pies++ % PIE_BARKS.length]);
    }
    let mx = paused ? 0 : move.x, my = paused ? 0 : move.y;
    if (this.tipsy > 0 && (mx || my) && !still.matches) { const w = Math.sin(time / 420) * .45; [mx, my] = mx && my ? [mx, my] : mx ? [mx, w] : [w, my]; }
    const wet = !this.boat && !this.ride && z.water(p.x, p.y - 2);
    if (wet !== this.wet) { this.wet = wet; sfx.splash(); }
    if (mx || my) this.stepPlayer(mx, my, (this.boat ? PADDLE * (this.pack.gear.hat ? 1.5 : 1) : wet && !this.pack.gear.waders && !this.pack.gear.fins ? WADE : this.pack.belly <= 0 ? SPEED * .75 : this.pack.gear.skates ? SPEED * 1.35 : SPEED) * dt / Math.hypot(mx, my), dt);
    else if (!this.ride) this.walk = 0;
    if (wet && !paused && z.flow) { const [fx, fy] = z.flow(p.x, p.y); if (this.free(p.x + fx * dt, p.y)) p.x += fx * dt; if (this.free(p.x, p.y + fy * dt)) p.y += fy * dt; }
    if ((mx || my) && time > this.saveAt) { this.saveAt = time + 2000; this.save(); }
    this.safe = Math.max(0, this.safe - (paused ? 0 : dt));
    const step = this.walk ? [1, 0, 2, 0][(this.walk | 0) % 4] : 0, hx = Math.round(p.x), hy = Math.round(p.y);
    const look = this.outfit(); if (this.hero.texture.key !== look) this.hero.setTexture(look);
    this.hero.setPosition(hx, hy + (this.boat ? 2 : wet ? 5 : 0)).setDepth(p.y).setFrame(p.dir * 3 + (this.boat ? 0 : step)).setFlipX(p.flip).setAlpha(this.safe && !still.matches && (time / 90 | 0) % 2 ? .35 : 1);
    if (wet || this.boat) this.hero.setCrop(0, 0, 16, 18); else this.hero.setCrop();
    if (this.ride) this.hero.setDepth(9400);
    if (z.id === 'in:lodge') { this.lobby.update(dt, time); if (this.lobby.dancing && !this.walk && !still.matches) { const b = time / 1000 * 2.2, m = b % 4 | 0; this.hero.setPosition(hx + (m === 1 ? 3 : m === 3 ? -3 : 0), hy - Math.round(Math.abs(Math.sin(b * Math.PI)) * 4)).setFrame((m % 2 ? 2 : 0) * 3 + 1 + (b | 0) % 2).setFlipX(m === 3); } }
    const [people, music] = ({ 'in:lodge': [1, 1], 'lodge:park': [1, 0], 'lodge:arcade': [.7, .75], 'lodge:dining': [.9, .6], 'lodge:shops': [.4, .8], 'lodge:hall': [.1, .6], 'lodge:golf': [.4, .6], 'lodge:bowl': [.7, .4] } as Record<string, [number, number]>)[z.id] ?? [0, 0]; sfx.lodge(people, music, z.id === 'in:lodge' ? this.lobby.mood : z.id === 'lodge:arcade' ? 'house' : 'lounge'); if (z.id === 'lodge:arcade') this.neon.update(time);
    // Quest things: lifted overhead when you get one, then carried in both hands
    const load = carrying(this.quests, this.lastQuest).filter(h => !h.quiet).pop(), up = this.lift > 0; if (up && !this.ui.busy) this.lift -= dt;
    this.held.setVisible(!!load && !this.boat && !this.ride); if (load && this.held.visible) { if (this.held.texture.key !== 'held-' + load.key) this.held.setTexture('held-' + load.key); if (up) this.hero.setFrame(0); this.held.setPosition(hx + (up || p.dir < 2 ? 0 : p.flip ? -6 : 6), up ? hy - 24 : hy - (wet ? 1 : 4)).setDepth(p.y + (up || p.dir !== 1 ? .3 : -.3)); }
    this.shade.setPosition(hx, hy - 1).setVisible(!wet && !this.boat && !this.ride);
    this.ripple.setPosition(hx, hy - 1).setDepth(p.y + .1).setVisible(wet).setScale(1 + Math.sin(time / 180) * .12, 1);
    this.kayak.setPosition(hx, hy - 2).setDepth(p.y - .1).setVisible(this.boat);
    this.paddle.setPosition(hx, hy - 8).setDepth(p.y + .2).setVisible(this.boat).setAngle(this.walk ? Math.sin(this.walk * 1.2) * 24 : 8);

    if (!paused) {
      this.tick(dt);
      for (const e of z.exits) if (!this.boat && p.x > e.box[0] && p.x < e.box[0] + e.box[2] && p.y > e.box[1] && p.y < e.box[1] + e.box[3]) {
        if (e.lock && (this.quests[e.lock.quest] ?? 0) < e.lock.step) { p.y = e.box[1] + e.box[3] + 8; p.dir = 1; sfx.select(); return this.ui.say(e.lock.say); }
        if (!getZone(e.to)!.inside || z.exits[0] === e) return this.go(e.to, e.at, () => { if (z.inside) p.dir = 0; });
        return this.go(e.to, e.at);
      }
      if (my < 0) for (const b of z.buildings) { const d = doorOf(b); if (Math.abs(p.x - d.x) < 8 && p.y > d.y && p.y < d.y + 7) return this.enter(b.id); }
      if (!this.outbreak) this.hazards.update(dt, this.sky === 'storm');
      else if (!z.inside && this.hazards.on) {
        this.horde.update(dt, this.stand > 0); const car = this.units.find(u => u.kind === 'dale'); if (car) this.horde.ram(car.img.x, car.img.y);
        if (this.stand > 0 && this.dignity > 0) { this.stand -= dt; this.ui.count(this.stand); if (this.stand <= 0) this.cure(); }
      }
      this.needs(dt, time);
    }
    this.street(dt, time, paused); this.water(time); this.flock(dt, time); this.nightlife(dt, time, paused); this.sparkle(dt, time);

    // Closest thing worth pressing the button at
    this.near = null; let best = 1e9;
    for (const s of this.spots) {
      if (!this.present(s) || (this.boat && !s.id.startsWith('ramp'))) continue;
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < (this.boat ? s.r + 26 : s.r) && d < best) { best = d; this.near = s; }
    }
    for (const t of this.twinkles) { // brighter as you get warmer
      const d = Math.hypot(t.s.x - p.x, t.s.y - p.y), on = !this.boat && this.present(t.s) && d < 130;
      t.img.setVisible(on); if (on) t.img.setAlpha(Math.max(.25, 1 - d / 130) * (still.matches ? 1 : Math.max(0, Math.sin(time / 420 + t.s.x)))).setScale(d < t.s.r ? 1.5 : 1);
    }
    for (const m of this.marks) {
      const s = this.spots.find(q => this.keyFor(q.id) === m.key); if (m.key === 'dale' && s) { m.x = s.x; m.y = s.y - 30; }
      m.img.setVisible(!s || this.present(s)).setPosition(m.x, m.y + (still.matches ? 0 : Math.round(Math.sin(time / 260) * 2)));
    }
    const show = !!this.near && !this.near.hidden && !paused;
    this.bubble.setVisible(show);
    if (show) this.bubble.setTexture(this.questAt(this.keyFor(this.near!.id)) ? 'bubbleq' : 'bubble').setPosition(this.near!.x, this.near!.y - this.near!.lift + (still.matches ? 0 : Math.round(Math.sin(time / 200))));
    this.look(still.matches ? 1 : 1 - Math.exp(-dt * 9));
    this.drawWeather(dt, time); this.drawLight(dt, time);
    if (time > this.hudAt) { this.hudAt = time + 400; this.hud(); }
    if (z.inside) this.headroom();
  }
  private stepPlayer(mx: number, my: number, v: number, dt: number) {
    const p = this.p, ox = p.x, oy = p.y;
    if (mx && this.free(p.x + mx * v, p.y)) p.x += mx * v;
    if (my && this.free(p.x, p.y + my * v)) p.y += my * v;
    if (p.x === ox && p.y === oy && !(mx && my)) nudge: for (let d = 2; d <= 8; d += 2) for (const s of [-1, 1]) { // slide round corners, as the classics do
      if (!mx && this.free(p.x + s * d, p.y + my * 2) && this.free(p.x + s * v, p.y)) { p.x += s * v; break nudge; }
      if (!my && this.free(p.x + mx * 2, p.y + s * d) && this.free(p.x, p.y + s * v)) { p.y += s * v; break nudge; }
    }
    if (Math.abs(mx) === 1 && (Math.abs(my) < 1 || p.dir === 2)) { p.dir = 2; p.flip = mx < 0; } else if (my) { p.dir = my < 0 ? 1 : 0; p.flip = false; }
    this.walk += dt * 8;
  }
  /** Indoors the camera can look above the north wall, so the doors and signs there clear the status box and buttons. */
  private headroom() {
    if (this.ui.busy) return; const c = this.game.canvas.getBoundingClientRect(); if (!c.height) return;
    const low = Math.max(...['quest', 'buttons'].map(id => $(id).getBoundingClientRect().bottom)); this.head = Math.max(0, Math.ceil((low - c.top + 6) * this.cameras.main.height / c.height));
  }
  private look(k: number) {
    const cam = this.cameras.main;
    if (this.ui.modal?.id === 'title' && this.zone.id === 'square') { // pose the statue beside (or under) the title
      const wide = cam.width > cam.height;
      this.cx = F.x - (wide ? cam.width * .24 : 0); this.cy = wide ? F.y - 8 : F.y + 10 - cam.height * .24;
    } else { this.cx += (this.p.x - this.cx) * k; this.cy += (this.p.y - 12 - this.cy) * k; }
    const fit = (c: number, size: number, view: number) => Math.round(size <= view ? (size - view) / 2 : Math.min(size - view, Math.max(0, c - view / 2)));
    cam.setScroll(fit(this.cx, this.zone.w, cam.width), this.zone.inside ? Math.round(this.zone.h + this.head <= cam.height ? (this.zone.h + this.head - cam.height) / 2 - this.head : Math.max(-this.head, Math.min(this.zone.h - cam.height, this.cy - (cam.height + this.head) / 2))) : fit(this.cy, this.zone.h, cam.height));
  }

  // ---------- Time, daylight and weather ----------
  private tick(dt: number) {
    this.clock = (this.clock + dt * MINUTES_PER_SECOND) % 1440;
    this.skyLeft -= dt * MINUTES_PER_SECOND;
    if (this.skyLeft < 0) {
      this.skyLeft = 110 + Math.random() * 190;
      const next = roll(today(), this.clock / 60);
      if (next !== this.sky) { this.sky = next; this.skyAmt = 0; if (!this.zone.inside) this.ui.toast(SKY[next].arrive); }
    }
    this.skyAmt = Math.min(1, this.skyAmt + dt / 4);
    this.flipNight(false);
  }
  /** 0 in daylight, 1 in full night. */
  get dark() { const s = sun(today()), ramp = (a: number, b: number) => Math.min(1, Math.max(0, (this.clock - a) / (b - a))); return this.clock > 720 ? ramp(s.set - 35, s.set + 55) : 1 - ramp(s.rise - 55, s.rise + 25); }
  private flipNight(quiet: boolean) {
    const now = this.dark > .6, changed = now !== this.night;
    if (!changed && !quiet) return;
    this.night = now;
    for (const q of this.folk) { const on = this.present(q.f); q.img.setVisible(on).setAlpha(q.f.id === 'ghost' ? .72 : 1); q.shadow.setVisible(on && q.f.id !== 'ghost'); }
    if (changed && !quiet) { if (!this.zone.inside) this.ui.toast(now ? DUSK : DAWN); if (!this.free(this.p.x, this.p.y)) { this.p.y += 12; if (!this.free(this.p.x, this.p.y)) this.p.y -= 24; } }
  }
  private hud(now = false) {
    const m = Math.floor(this.clock / 5) * 5, h = Math.floor(m / 60);
    $('clock').textContent = `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    $('sky').textContent = `${temperature(today(), this.clock, this.sky)}°  ${SKY[this.sky].name}`;
    $('cash').textContent = `$${this.pack.cash}`; $('belly').style.setProperty('--full', `${Math.round(this.pack.belly)}%`); $('belly').setAttribute('aria-label', `Fed: ${Math.round(this.pack.belly)}%`);
    if (now || !$('hearts').childElementCount) { $('hearts').replaceChildren(...Array.from({ length: this.hearts }, (_, i) => { const e = document.createElement('i'); e.className = i < this.dignity ? 'on' : ''; return e; })); $('hearts').classList.toggle('low', this.dignity === 1); $('hearts').setAttribute('aria-label', `Dignity: ${Math.max(0, this.dignity)} of ${this.hearts}`); }
  }
  private drawWeather(dt: number, time: number) {
    const cam = this.cameras.main, out = !this.zone.inside, s = this.sky, wet = s === 'rain' || s === 'storm', bits = wet ? 110 : s === 'snow' ? 70 : s === 'pollen' ? 46 : s === 'windy' ? 16 : 0;
    const leaf = { spring: 0xf7c5d8, summer: 0x74b552, fall: 0xd97b35, winter: 0xb5a873 }[seasonOf(today())];
    this.weather.forEach((w, i) => {
      const on = out && i < bits * this.skyAmt && !(still.matches && i % 4);
      w.setVisible(on); if (!on) return;
      const seed = (i * 97.13) % 1, t = still.matches ? 0 : time / 1000, speed = wet ? 330 + i % 5 * 30 : s === 'windy' ? 26 : s === 'snow' ? 24 + i % 4 * 6 : 9 + i % 4 * 4, drift = wet ? (s === 'storm' ? -110 : -40) : s === 'windy' ? 150 + i % 5 * 20 : Math.sin(i) * 12;
      const wrap = (v: number, n: number) => ((v % n) + n) % n, W = cam.width + 20, H = cam.height + 20;
      const x = wrap(i * 61.7 + t * drift - cam.scrollX + (wet ? 0 : Math.sin(t + i) * 8), W) - 10, y = wrap(i * 37.3 + seed * 90 + t * speed - cam.scrollY, H) - 10;
      w.setTexture(wet ? 'rain' : 'drop').setPosition(cam.scrollX + x, cam.scrollY + y).setAngle(s === 'storm' ? 16 : 0).setTint(s === 'pollen' ? 0xf2d94a : s === 'windy' ? leaf : 0xffffff).setAlpha(s === 'pollen' ? .8 : 1);
    });
    sfx.rain(wet ? (out ? s === 'storm' ? 1 : .6 : .15) * this.skyAmt : 0);
    this.flash = Math.max(0, this.flash - dt * 2.5);
    if (s === 'storm' && out && !still.matches && (this.nextFlash -= dt) < 0) { this.nextFlash = 7 + Math.random() * 9; this.flash = .5; sfx.pop(); }
  }
  private drawLight(_dt: number, time: number) {
    const cam = this.cameras.main, w = cam.width, h = cam.height, z = this.zone, sick = this.outbreak && !z.inside, d = z.inside ? z.dark ? .8 : 0 : sick ? Math.max(.38, this.dark) : this.dark;
    if (!this.lightCanvas || this.lightCanvas.width !== w || this.lightCanvas.height !== h) {
      this.lightImg?.destroy(); this.haze?.destroy(); if (this.textures.exists('light')) this.textures.remove('light');
      this.lightTex = this.textures.createCanvas('light', w, h)!; this.lightCanvas = this.lightTex.getSourceImage() as HTMLCanvasElement; this.lightCtx = this.lightTex.getContext() as Ctx;
      this.lightImg = this.add.image(0, 0, 'light').setOrigin(0).setScrollFactor(0).setDepth(9500).setBlendMode(Phaser.BlendModes.MULTIPLY);
      this.haze = this.add.image(0, 0, '__WHITE').setOrigin(0).setScrollFactor(0).setDepth(9450).setDisplaySize(w, h);
    }
    const g = this.lightCtx, day = z.inside ? [255, 255, 255] : mix([255, 255, 255], { clear: [255, 255, 255], cloudy: [218, 222, 232], rain: [178, 188, 208], storm: [142, 150, 178], fog: [222, 226, 230], snow: [226, 234, 248], pollen: [255, 246, 196], windy: [246, 244, 240] }[this.sky], this.skyAmt);
    const dusk = z.inside ? [120, 90, 130] : [255, 178, 138], night = [58, 64, 122];
    const amb = d < .45 ? mix(day, dusk.map((v, i) => v * day[i] / 255), d / .45) : mix(dusk.map((v, i) => v * day[i] / 255), night, (d - .45) / .55);
    if (sick) mix([176, 206, 150], [52, 84, 78], this.dark).forEach((v, i) => { amb[i] = v; });
    this.lightImg.setVisible(amb.some(v => v < 250)); if (!this.lightImg.visible && !this.flash) { this.haze.setVisible(false); return; }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false;
    g.fillStyle = `rgb(${amb.map(v => Math.round(Math.min(255, v + this.flash * 200))).join(',')})`; g.fillRect(0, 0, w, h);
    const lit = Math.max(0, Math.min(1, (d - .3) / .4));
    if (lit > 0) {
      g.globalCompositeOperation = 'lighter';
      const spot = (x: number, y: number, r: number, c: string, a = 1, ry = r) => { const sx = Math.round(x - cam.scrollX), sy = Math.round(y - cam.scrollY); if (sx < -r || sy < -ry || sx > w + r || sy > h + ry) return; g.globalAlpha = lit * a; g.drawImage(this.glow[c], sx - r, sy - ry, r * 2, ry * 2); };
      this.glows.forEach((l, i) => spot(l.x, l.y, l.r, l.color, still.matches || l.r > 40 ? 1 : .7 + Math.sin(time / 300 + i * 2) * .3));
      const beam = !z.inside && this.night && (this.pack.gear.lantern || this.pack.gear.flashlight && this.pack.charge > 0);
      spot(this.p.x, this.p.y - 8, beam ? 52 : 30, 'warm', beam ? .8 : .5);
      if (beam) { const [bx, by] = [[0, 1], [0, -1], [this.p.flip ? -1 : 1, 0]][this.p.dir]; spot(this.p.x + bx * 44, this.p.y - 8 + by * 44, 46, 'gold', .9); spot(this.p.x + bx * 92, this.p.y - 8 + by * 92, 60, 'gold', .7); }
      for (const f of this.flies) if (f.img.visible) spot(f.x, f.y, 14, 'gold', f.img.alpha);
      for (const b of this.bursts) if (b.t > 0) spot(b.x, b.y, 22, 'pink', b.t * .5);
      for (const u of this.units) if (u.img.visible && u.kind !== 'band') { const { x, y, leg } = onLoop(u.s), [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][leg]; spot(x + a * 44, y - 6 + b * 40, leg % 2 ? 20 : 36, 'gold', 1, leg % 2 ? 36 : 18); if (u.kind === 'float') spot(x, y - 14, 34, 'pink'); }
      if (this.night && this.zone.id === 'square') spot(300, 360, 30, 'cool');
    }
    g.globalAlpha = 1; this.lightTex.refresh();
    const fog = this.sky === 'fog' && !z.inside ? .34 * this.skyAmt : this.sky === 'pollen' && !z.inside ? .1 * this.skyAmt : 0, mist = sick ? Math.max(fog, .1) : fog;
    this.haze.setVisible(mist > 0).setAlpha(mist).setTint(sick ? 0x9fd05a : this.sky === 'pollen' ? 0xf2e24a : 0xe6edf2);
  }

  // ---------- Street life ----------
  /** Dale laps the square forever. On parade days he is stuck behind the parade. */
  private street(dt: number, time: number, paused: boolean) {
    if (!this.units.length) return;
    const hour = this.clock / 60, marching = hour >= 9 && hour < 23;
    let ahead = Infinity;
    this.units.forEach((u, i) => {
      const show = u.kind === 'dale' || marching; u.img.setVisible(show); if (!show) return;
      const v = (this.units.length > 1 && marching ? 24 : 44) * dt, inWay = this.touching(u, u.s + 12) || this.touching(u, u.s + 2);
      if (inWay && u.kind === 'dale') {
        this.stuck += dt;
        if (this.stuck > .25 && time > this.bark && !paused) { this.bark = time + 4000; sfx.honk(); this.ui.toast('Dale: ' + DALE_BARKS[(time / 4000 | 0) % DALE_BARKS.length]); }
      } else if (u.kind === 'dale') this.stuck = 0;
      const gap = i && this.units[i - 1].kind !== 'band' || u.kind !== 'band' ? 40 : u.lane > 0 ? 0 : 18;
      if (!paused && !inWay && u.s + v <= ahead - gap + .01) u.s += v;
      ahead = u.s;
      const at = onLoop(u.s), vert = at.leg % 2 === 1;
      if (u.kind === 'dale') u.img.setTexture(['dale0', 'dale2', 'dale0', 'dale1'][at.leg]).setFlipX(at.leg === 2);
      else if (u.kind === 'float') u.img.setTexture(vert ? 'float1' : 'float0');
      else u.img.setFrame([2, 0, 2, 1][at.leg] * 3 + (inWay || paused ? 0 : [1, 0, 2, 0][(time / 130 | 0) % 4])).setFlipX(at.leg === 2);
      const x = Math.round(at.x + (vert ? u.lane : 0)), y = Math.round(at.y + (vert ? 0 : u.lane));
      u.img.setPosition(x, y).setDepth(y);
      if (u.kind === 'dale') { const s = this.spots.find(q => q.id === 'dale'); if (s) { s.x = x; s.y = y - 6; } }
    });
  }
  private water(time: number) {
    this.drops.forEach((d, i) => {
      const t = still.matches ? i / 18 : (time / 900 + i * .37) % 1, a = (i % 6) / 6 * 6.28 + .5;
      d.setPosition(F.x + Math.cos(a) * (18 + t * 22), F.y + 4 + Math.sin(a) * (12 + t * 18) - Math.sin(t * 3.14) * 16).setDepth(F.y + Math.sin(a) * 30).setAlpha(1 - t * .5);
    });
    Object.values(this.clues).forEach((c, i) => c?.[1].setScale(still.matches ? 1 : Math.abs(Math.sin(time / 300 + i)) + .3));
    this.tintWater?.setAlpha(.55 + Math.sin(time / 700) * .05);
  }
  private flock(dt: number, time: number) {
    for (const b of this.birds) {
      const d = Math.hypot(b.x - this.p.x, b.y - this.p.y);
      if (!b.away && d < 22) { b.away = time + 3500 + Math.random() * 3000; const a = Math.atan2(b.y - this.p.y, b.x - this.p.x); b.vx = Math.cos(a) * 70; b.vy = -50 - Math.random() * 40; }
      let fly = false;
      if (b.away && time < b.away) { b.x += b.vx * dt; b.y += b.vy * dt; fly = true; }
      else if (b.away) {
        const hd = Math.hypot(b.hx - b.x, b.hy - b.y);
        if (hd < 3) { b.away = 0; b.x = b.hx; b.y = b.hy; } else { b.x += (b.hx - b.x) / hd * Math.min(hd, 90 * dt); b.y += (b.hy - b.y) / hd * Math.min(hd, 90 * dt); fly = true; }
      }
      b.img.setPosition(Math.round(b.x), Math.round(b.y)).setDepth(fly ? 8000 : b.y).setFrame(fly ? ((time / 80 | 0) % 2 ? 2 : 0) : Math.sin(time / 260 + b.hx) > .8 ? 1 : 0);
      if (fly) b.img.setFlipX(b.away > time ? b.vx < 0 : b.hx < b.x);
    }
  }
  /** Fireflies in the warm months, runaway twinkle lights in the cold ones, plus concert crowds and trick-or-treaters. */
  private nightlife(dt: number, time: number, paused: boolean) {
    const z = this.zone, p = this.p;
    if (this.night && !z.inside && !paused && this.flies.length < 9 && Math.random() < dt * 2) {
      const x = p.x + (Math.random() - .5) * 260, y = p.y + (Math.random() - .5) * 180;
      if (z.grass(x, y) && Math.hypot(x - p.x, y - p.y) > 40) this.flies.push({ img: this.keep(this.add.image(x, y, 'spark').setDepth(9600)), x, y, t: Math.random() * 9 });
    }
    const warm = [4, 5, 6, 7, 8].includes(today().getMonth() + 1);
    this.flies = this.flies.filter((f, i) => {
      f.t += dt; f.x += Math.sin(f.t * 1.3 + i) * 12 * dt; f.y += Math.cos(f.t * .9 + i * 2) * 10 * dt;
      f.img.setPosition(f.x, f.y).setScale(.7).setVisible(this.night).setAlpha(.45 + Math.abs(Math.sin(f.t * 1.8)) * .55).setTint(warm ? 0xe8ff7a : [0xff8a8a, 0x8affa0, 0x8ac0ff, 0xffe08a][i % 4]);
      if (this.night && !paused && Math.hypot(f.x - p.x, f.y - p.y + 10) < 14) {
        this.bugs++; sfx.select();
        if (this.bugs % JARFUL === 0) { this.dignity = this.hearts; this.hud(true); sfx.jingle(); this.ui.toast(warm ? JAR : 'Twelve twinkle lights returned to the Parks Dept. Dignity restored.'); }
        else this.ui.toast(`${warm ? 'Firefly' : 'Runaway twinkle light'}! ${this.bugs % JARFUL}/${JARFUL}`);
        f.img.destroy(); this.save(); return false;
      }
      if (f.t > 40 || Math.hypot(f.x - p.x, f.y - p.y) > 320) { f.img.destroy(); return false; }
      return true;
    });
    for (const b of this.balls) { const k = still.matches ? .5 : Math.abs((time / b.s) % 2 - 1), y = b.a.y + (b.b.y - b.a.y) * k; b.img.setPosition(b.a.x + (b.b.x - b.a.x) * k, y - Math.sin(k * Math.PI) * b.h - 6).setDepth(y + 20); }
    if (!still.matches) for (const { img, f } of this.folk) if (f.mute && (this.night || z.inside || this.balls.length)) img.setY(f.y - Math.abs(Math.sin(time / 190 + f.x)) * 4);
    for (const k of this.kids) { k.t += dt; const a = k.t * .55, x = k.x0 + Math.sin(a) * 46; k.img.setVisible(this.night).setPosition(Math.round(x), k.y - (still.matches ? 0 : Math.round(Math.abs(Math.sin(k.t * 9)) * 2))).setDepth(k.y).setFrame(6 + ((k.t * 8 | 0) % 2 ? 1 : 2)).setFlipX(Math.cos(a) < 0); }
  }
  private sparkle(dt: number, time: number) {
    if (this.night && !this.zone.inside && this.holidays.some(h => h.fireworks) && !still.matches && time > this.nextBoom) {
      this.nextBoom = time + 900 + Math.random() * 1600; sfx.pop();
      const cam = this.cameras.main, x = cam.scrollX + cam.width * (.15 + Math.random() * .7), y = cam.scrollY + cam.height * (.12 + Math.random() * .35), c = this.holidays.find(h => h.fireworks)!.colors, tint = parseInt(c[Math.random() * c.length | 0].slice(1), 16);
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, v = i % 2 ? 62 : 36; this.bursts.push({ img: this.keep(this.add.image(x, y, 'drop').setDepth(9650).setTint(tint < 0x404040 ? 0xffffff : tint)), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1 }); }
    }
    this.bursts = this.bursts.filter(b => { b.t -= dt * .8; b.vy += 22 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t <= 0) { b.img.destroy(); return false; } b.img.setPosition(b.x, b.y).setAlpha(Math.min(1, b.t * 1.6)); return true; });
  }
}

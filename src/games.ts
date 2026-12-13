// The little games at the lodge: mini golf, mini bowling and three arcade machines.
// Every one of them works with a single button, so they play the same on a phone and a keyboard.
import * as sfx from './sound';
import { ell, type Ctx } from './art';

const W = 240, H = 160, INK = '#2a1f2d', $ = (id: string) => document.getElementById(id)!;
interface Game { title: string; help: () => string; press(): void; step(dt: number): void; draw(g: Ctx): void; done?: { tickets: number; text: string } }
const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const text = (g: Ctx, t: string, x: number, y: number, c = '#fff7e2', size = 16, align: CanvasTextAlign = 'center') => { g.font = `${size}px VT323, monospace`; g.textAlign = align; g.fillStyle = c; g.fillText(t, x, y); };
const bounce = (t: number) => Math.abs((t % 2) - 1); // 1 → 0 → 1
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------- Mini golf ----------
type Box = [number, number, number, number];
const HOLES: { name: string; tee: [number, number]; cup: [number, number]; walls: Box[]; pond?: Box }[] = [
  { name: 'Pine Straw Alley', tee: [32, 84], cup: [204, 84], walls: [[112, 26, 10, 38], [112, 104, 10, 42]] },
  { name: 'The Log Jam', tee: [32, 120], cup: [206, 48], walls: [[84, 26, 10, 66], [146, 80, 10, 66]] },
  { name: 'Skeeter’s Pond', tee: [32, 84], cup: [208, 84], walls: [], pond: [92, 58, 52, 52] },
];
function golf(): Game {
  let hole = 0, strokes = 0, total = 0, stage: 'aim' | 'power' | 'roll' | 'in' = 'aim', t = 0, angle = 0, power = 0, x = 0, y = 0, vx = 0, vy = 0, wait = 0, from: [number, number] = [0, 0], note = '';
  const tee = () => { [x, y] = HOLES[hole].tee; strokes = 0; stage = 'aim'; t = 0; aim(); }, aim = () => { const [cx, cy] = HOLES[hole].cup; angle = Math.atan2(cy - y, cx - x) - .9; };
  const inside = (b: Box, r = 0) => x > b[0] - r && x < b[0] + b[2] + r && y > b[1] - r && y < b[1] + b[3] + r;
  const game: Game = {
    title: 'Mini Golf', help: () => stage === 'aim' ? 'Tap to pick a direction.' : stage === 'power' ? 'Tap to pick how hard.' : note || 'Go, go, go…',
    press() { if (stage === 'aim') { stage = 'power'; t = 1; sfx.select(); } else if (stage === 'power') { strokes++; from = [x, y]; const v = 40 + power * 215; vx = Math.cos(angle) * v; vy = Math.sin(angle) * v; stage = 'roll'; note = ''; sfx.bonk(); } },
    step(dt) {
      t += dt; const q = HOLES[hole];
      if (stage === 'aim') angle += dt * 1.5; else if (stage === 'power') power = 1 - bounce(t * 1.1);
      else if (stage === 'roll') {
        for (let i = 0; i < 4; i++) {
          const h = dt / 4, walls = q.walls; x += vx * h; if (x < 15 || x > 225 || walls.some(b => inside(b, 3))) { x -= vx * h; vx *= -.8; } y += vy * h; if (y < 29 || y > 143 || walls.some(b => inside(b, 3))) { y -= vy * h; vy *= -.8; }
          const d = Math.hypot(x - q.cup[0], y - q.cup[1]), v = Math.hypot(vx, vy);
          if (d < 6 && v < 150) { stage = 'in'; wait = 1.3; [x, y] = q.cup; sfx.jingle(); note = strokes === 1 ? 'HOLE IN ONE!' : `In! ${many(strokes, 'stroke')}.`; break; }
        }
        const k = Math.exp(-1.35 * dt); vx *= k; vy *= k;
        if (stage === 'roll' && q.pond && inside(q.pond)) { sfx.splash(); [x, y] = from; stage = 'aim'; strokes++; note = ''; aim(); }
        else if (stage === 'roll' && Math.hypot(vx, vy) < 7) { if (strokes >= 7) { stage = 'in'; wait = 1.3; note = 'Seven’s plenty. Pick it up and smile.'; } else { stage = 'aim'; aim(); } }
      } else if ((wait -= dt) < 0) { total += strokes; if (++hole < HOLES.length) { note = ''; tee(); } else { hole = 2; game.done = { tickets: Math.max(4, 26 - total * 2), text: total <= 4 ? `${total} strokes for three holes! Pearl rings the bell. She hasn’t rung the bell since June.` : total <= 10 ? `${total} strokes for three holes. Solid! The carved bear is proud of you.` : `${total} strokes. You got to play more golf than anybody here today.` }; } }
    },
    draw(g) {
      const q = HOLES[hole]; box(g, '#7a4a2a', 0, 0, W, H); box(g, '#c98a52', 8, 22, 224, 128); box(g, '#4fae5a', 12, 26, 216, 120); for (let i = 12; i < 228; i += 24) box(g, '#58bb64', i, 26, 12, 120);
      if (q.pond) { box(g, '#e0d2b0', q.pond[0] - 2, q.pond[1] - 2, q.pond[2] + 4, q.pond[3] + 4); box(g, '#5cc3e2', ...q.pond); for (let i = 0; i < 4; i++) box(g, '#c9f2fb', q.pond[0] + 6 + i * 11, q.pond[1] + 8 + (i * 17) % 34, 8, 1); }
      for (const b of q.walls) { box(g, INK, b[0] - 1, b[1] - 1, b[2] + 2, b[3] + 2); box(g, '#a9764a', ...b); box(g, '#c98a52', b[0] + 2, b[1], 2, b[3]); }
      ell(g, INK, q.cup[0], q.cup[1], 5, 4); box(g, INK, q.cup[0], q.cup[1] - 24, 1, 24); box(g, '#e0483e', q.cup[0] + 1, q.cup[1] - 24, 11, 8);
      if (stage === 'aim' || stage === 'power') for (let i = 1; i < 9; i++) ell(g, '#fffaf0', Math.round(x + Math.cos(angle) * i * 6), Math.round(y + Math.sin(angle) * i * 6), 1, 1);
      if (stage === 'power') { box(g, INK, 60, 151, 120, 8); box(g, power > .75 ? '#e0483e' : power > .4 ? '#f2c53d' : '#8fe05a', 61, 152, 118 * power, 6); }
      ell(g, INK, Math.round(x), Math.round(y) + 1, 4, 4); ell(g, '#fffaf0', Math.round(x), Math.round(y), 3, 3);
      text(g, `${hole + 1}. ${q.name}`, 10, 15, '#fff7e2', 16, 'left'); text(g, `Strokes: ${strokes}`, 230, 15, '#ffe9b0', 16, 'right');
    },
  };
  tee(); return game;
}

// ---------- Mini bowling ----------
function bowl(): Game {
  let frame = 1, ball = 1, total = 0, t = 0, stage: 'place' | 'aim' | 'roll' | 'rest' = 'place', y = 84, angle = 0, b = { x: 20, y: 84, vx: 0, vy: 0 }, wait = 0, note = '';
  let pins: { x: number; y: number; hx: number; hy: number; vx: number; vy: number; down: boolean }[] = [];
  const rack = () => { pins = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { const hx = 176 + r * 11, hy = 84 - r * 6.5 + i * 13; pins.push({ x: hx, y: hy, hx, hy, vx: 0, vy: 0, down: false }); } };
  const hit = (a: { x: number; y: number; vx: number; vy: number }, c: typeof a, reach: number, ma: number, mc: number) => { const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy); if (d >= reach || !d) return; const nx = dx / d, ny = dy / d, v = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny; if (v <= 0) return; const j = 1.75 * v / (1 / ma + 1 / mc); a.vx -= j / ma * nx; a.vy -= j / ma * ny; c.vx += j / mc * nx; c.vy += j / mc * ny; };
  const game: Game = {
    title: 'Mini Bowling', help: () => stage === 'place' ? 'Tap to pick your spot.' : stage === 'aim' ? 'Tap to let it go.' : note || 'Come on, come on…',
    press() { if (stage === 'place') { stage = 'aim'; t = .5; sfx.select(); } else if (stage === 'aim') { b = { x: 22, y, vx: Math.cos(angle) * 190, vy: Math.sin(angle) * 190 }; stage = 'roll'; wait = 2.4; sfx.whoosh(); } },
    step(dt) {
      t += dt;
      if (stage === 'place') y = 60 + bounce(t * .8) * 48; else if (stage === 'aim') angle = (bounce(t * .9) - .5) * .5;
      else if (stage === 'roll') {
        const before = pins.filter(p => p.down).length;
        for (let i = 0; i < 5; i++) {
          const h = dt / 5, up = pins.filter(p => Math.abs(p.x - p.hx) < 60); b.x += b.vx * h; b.y += b.vy * h; if (b.y < 49 || b.y > 119) { b.y = b.y < 84 ? 45 : 123; b.vy = 0; }
          if (b.y > 48 && b.y < 120) for (const p of up) hit(b, p, 9, 5, 1);
          for (const p of up) { for (const q of up) if (q !== p) hit(p, q, 6.4, 1, 1); p.x += p.vx * h; p.y += p.vy * h; if (Math.hypot(p.x - p.hx, p.y - p.hy) > 2.5) p.down = true; }
        }
        for (const p of pins) { p.vx *= 1 - dt * 2.2; p.vy *= 1 - dt * 2.2; }
        if (pins.filter(p => p.down).length > before) sfx.bonk();
        if ((wait -= dt) < 0) {
          const down = pins.filter(p => p.down).length, strike = down === 10; stage = 'rest'; wait = 1.2;
          note = strike ? ball === 1 ? 'STRIKE!' : 'Spare!' : `${many(down, 'pin')} down.`; if (strike) { sfx.jingle(); total += ball === 1 ? 5 : 2; }
          if (strike || ball === 2) { total += down; frame++; ball = 1; } else ball = 2;
        }
      } else if ((wait -= dt) < 0) {
        if (frame > 3) { frame = 3; game.done = { tickets: Math.max(4, Math.round(total * .8)), text: total >= 38 ? `${total} points! Rosalind turns on the disco ball. It’s only for emergencies.` : total >= 20 ? `${total} points! The girl in the cast gives you a nod. High praise.` : `${total} points. The gutters have never felt so loved.` }; return; }
        if (ball === 1) rack(); else pins = pins.filter(p => !p.down); stage = 'place'; t = 0; note = '';
      }
    },
    draw(g) {
      box(g, '#2f2a4a', 0, 0, W, H); box(g, INK, 10, 40, 224, 88); box(g, '#4a4458', 12, 42, 220, 84); box(g, '#e0b070', 12, 50, 220, 68); for (let i = 0; i < 7; i++) box(g, '#cf9d5c', 12, 59 + i * 9, 220, 1); for (let i = -1; i < 2; i++) box(g, '#a8452f', 80 + (i ? 0 : 6), 83 + i * 14, 7, 2);
      for (const p of pins) { const X = Math.round(p.x), Y = Math.round(p.y); if (X > 231) continue; if (p.down) { box(g, INK, X - 5, Y - 2, 10, 5); box(g, '#fffaf0', X - 4, Y - 1, 8, 3); box(g, '#e0483e', X + 1, Y - 1, 1, 3); } else { ell(g, INK, X, Y, 4, 4); ell(g, '#fffaf0', X, Y, 3, 3); box(g, '#e0483e', X - 2, Y - 1, 4, 1); } }
      const X = Math.round(stage === 'roll' ? b.x : 22), Y = Math.round(stage === 'roll' ? b.y : y);
      if (stage === 'aim') for (let i = 2; i < 12; i++) ell(g, '#fffaf0', Math.round(22 + Math.cos(angle) * i * 8), Math.round(y + Math.sin(angle) * i * 8), 1, 1);
      if (stage !== 'rest' && X < 236) { ell(g, INK, X, Y, 6, 6); ell(g, '#4a90d9', X, Y, 5, 5); ell(g, '#a9d2f5', X - 2, Y - 2, 1, 1); }
      text(g, `Frame ${Math.min(frame, 3)} of 3, ball ${ball}`, 12, 24, '#fff7e2', 18, 'left'); text(g, `Score: ${total}`, 230, 24, '#ffe9b0', 18, 'right'); if (stage === 'rest') text(g, note, 110, 92, '#a8452f', 30);
    },
  };
  rack(); return game;
}

// ---------- Howl at the Moon: stop the light on top ----------
function howl(): Game {
  const N = 20; let at = 5, tries = 3, won = 0, wait = 0, note = '', speed = 15;
  const game: Game = {
    title: 'Howl at the Moon', help: () => wait > 0 ? note : `Tap when the light reaches the moon. ${many(tries, 'try').replace('trys', 'tries')} left.`,
    press() { if (wait > 0) return; const k = Math.round(at) % N, off = Math.min(k, N - k), pay = [20, 10, 5, 3][off] ?? 1; won += pay; tries--; speed += 3; wait = 1.2; note = off ? `${many(pay, 'ticket')}!` : 'AWOOOO! Right on the moon! 20 tickets!'; if (off) sfx.select(); else sfx.howl(); },
    step(dt) { if (wait > 0) { if ((wait -= dt) <= 0 && !tries) game.done = { tickets: won, text: won >= 40 ? `${won} tickets! The moon would like a word with your manager.` : `${won} tickets! The machine howls politely.` }; } else at = (at + dt * speed) % N; },
    draw(g) { box(g, '#1f2444', 0, 0, W, H); for (let i = 0; i < 30; i++) box(g, '#ffffff88', i * 83 % W, i * 47 % H, 1, 1); const on = Math.round(at) % N;
      for (let i = 0; i < N; i++) { const a = i / N * 6.283 - 1.571, x = Math.round(120 + Math.cos(a) * 80), y = Math.round(84 + Math.sin(a) * 58); if (!i) { ell(g, INK, x, y, 13, 13); ell(g, i === on ? '#fffbe0' : '#d9cf9c', x, y, 12, 12); ell(g, '#c2b784', x - 4, y + 2, 2, 2); ell(g, '#c2b784', x + 4, y - 4, 3, 2); } else { ell(g, INK, x, y, 6, 6); ell(g, i === on ? '#f2c53d' : '#4a4f7c', x, y, 5, 5); } }
      text(g, String(won), 120, 92, '#f2c53d', 36); text(g, 'tickets', 120, 108, '#cdd2f0', 16); },
  }; return game;
}

// ---------- The claw ----------
function claw(): Game {
  const prizes = [[46, 5], [82, 10], [120, 25], [158, 10], [194, 5]].map(([x, pay]) => ({ x, pay, gone: false })); let t = .5, x = 30, y = 30, tries = 3, won = 0, stage: 'swing' | 'down' | 'up' | 'rest' = 'swing', held: typeof prizes[number] | undefined, note = '', wait = 0;
  const game: Game = {
    title: 'The Claw', help: () => stage === 'rest' ? note : stage === 'swing' ? `Tap to drop the claw. ${tries === 1 ? 'Last try' : tries + ' tries left'}.` : 'Steady…',
    press() { if (stage === 'swing') { stage = 'down'; tries--; sfx.select(); } },
    step(dt) {
      if (stage === 'swing') { t += dt; x = 26 + bounce(t * .62) * 188; }
      else if (stage === 'down') { y += dt * 95; if (y >= 112) { held = prizes.filter(p => !p.gone).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (held && Math.abs(held.x - x) > 9) held = undefined; stage = 'up'; } }
      else if (stage === 'up') { y -= dt * 70; if (held) held.x = x; if (y <= 30) { y = 30; stage = 'rest'; wait = 1.2; if (held) { held.gone = true; won += held.pay; note = `Got it! ${held.pay} tickets!`; sfx.jingle(); } else note = 'So close! The claw shrugs.'; } }
      else if ((wait -= dt) < 0) { held = undefined; if (tries) stage = 'swing'; else game.done = { tickets: Math.max(2, won), text: won ? `${won} tickets! They said it was honest, and it was.` : 'Nothing but air. Two tickets fall out anyway. The machine likes you.' }; }
    },
    draw(g) { box(g, '#7a2f5c', 0, 0, W, H); box(g, INK, 12, 12, 216, 130); box(g, '#f6d7e6', 14, 14, 212, 126); box(g, '#e9b8d0', 14, 122, 212, 18); box(g, INK, 14, 20, 212, 3);
      for (const p of prizes) if (!p.gone) { const Y = Math.round(p === held ? y + 12 : 122), X = Math.round(p.x), c = p.pay === 25 ? '#f2c53d' : p.pay === 10 ? '#5cc3e2' : '#8fe05a'; ell(g, INK, X, Y, 10, 10); ell(g, c, X, Y, 9, 9); box(g, '#ffffff99', X - 8, Y - 1, 16, 2); text(g, String(p.pay), X, Y + 5, INK, 14); }
      const X = Math.round(x), Y = Math.round(y), open = stage === 'up' ? 5 : 9; box(g, INK, X - 1, 22, 2, Y - 22); box(g, '#9aa7b0', X - 6, Y - 4, 12, 6); for (const d of [-1, 1]) { box(g, INK, X + d * open - 1, Y + 2, 3, 9); box(g, INK, X + d * (open - 2) - 1, Y + 10, 3, 3); }
      text(g, `${won} tickets`, 120, 155, '#fff7e2', 16); },
  }; return game;
}

// ---------- Roll-a-ball ----------
function skee(): Game {
  const RINGS = [[.18, 10], [.36, 20], [.52, 30], [.66, 40], [.78, 50]]; let t = 1, power = 0, balls = 5, score = 0, stage: 'power' | 'roll' | 'rest' = 'power', go = 0, aim = 0, note = '', wait = 0;
  const value = (p: number) => p > .88 ? 10 : RINGS.reduce((v, [at, pts]) => p >= at - .08 ? pts : v, 0), yOf = (p: number) => 138 - p * 118;
  const game: Game = {
    title: 'Roll-a-Ball', help: () => stage === 'rest' ? note : stage === 'power' ? `Tap to roll. The top ring’s near, but not at, full power. ${many(balls, 'ball')} left.` : 'Roll, roll, roll…',
    press() { if (stage === 'power') { aim = power; go = 0; balls--; stage = 'roll'; sfx.whoosh(); } },
    step(dt) { if (stage === 'power') { t += dt; power = 1 - bounce(t * .85); } else if (stage === 'roll') { go += dt * 1.6; if (go >= 1) { const v = value(aim); score += v; note = v === 50 ? 'FIFTY! Right in the top!' : v ? `${v} points!` : 'It rolls back to you, like a puppy.'; if (v === 50) sfx.jingle(); else sfx.bonk(); stage = 'rest'; wait = .9; } } else if ((wait -= dt) < 0) { if (balls) stage = 'power'; else game.done = { tickets: Math.max(3, Math.round(score / 7)), text: score >= 200 ? `${score} points! Nana’s high score is nervous.` : `${score} points! Your elbow has found its calling.` }; } },
    draw(g) { box(g, '#24344f', 0, 0, W, H); box(g, INK, 60, 6, 120, 146); box(g, '#c98a52', 62, 8, 116, 142); box(g, '#e8dcc0', 70, 10, 100, 112); for (const [at, pts] of RINGS) { const y = Math.round(yOf(at)), r = 22 - pts / 5; ell(g, INK, 120, y, r + 1, 8); ell(g, '#fffaf0', 120, y, r, 7); ell(g, INK, 120, y, 8, 5); text(g, String(pts), 120 + r + 10, y + 5, '#a8452f', 15); }
      const y = stage === 'roll' ? 142 - Math.min(1, go) * (142 - yOf(aim)) : 142; if (stage !== 'rest') { ell(g, INK, 120, Math.round(y), 6, 6); ell(g, '#e0483e', 120, Math.round(y), 5, 5); }
      box(g, INK, 24, 20, 14, 122); if (stage === 'power') { const h = 120 * power; box(g, power > .88 ? '#e0483e' : power > .7 ? '#8fe05a' : '#f2c53d', 25, 141 - h, 12, h); } text(g, String(score), 210, 80, '#f2c53d', 30); text(g, 'points', 210, 95, '#cdd2f0', 16); },
  }; return game;
}

const GAMES: Record<string, () => Game> = { golf, bowl, howl, claw, skee };
/** Runs one game at a time inside the #play sheet. */
export class Arcade {
  game?: Game; private name = ''; private last = 0;
  constructor(private won: (tickets: number) => number) {
    const view = $('play-view') as HTMLCanvasElement; view.width = W * 3; view.height = H * 3;
    for (const el of [view, $('play-go')]) el.addEventListener('pointerdown', e => { e.preventDefault(); this.press(); });
  }
  start(name: string) { this.name = name; this.game = GAMES[name](); $('play-title').textContent = this.game.title; this.last = performance.now(); this.frame(this.last); }
  press() { if (!this.game) return; if (this.game.done) this.start(this.name); else this.game.press(); }
  private paid = false;
  private frame = (now: number) => {
    const g = this.game; if (!g) return; if ($('play').hidden) { if (now - this.last > 500) { this.game = undefined; return; } } else {
      const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; if (!g.done) { this.paid = false; g.step(dt); }
      const [c, pen] = [$('play-view') as HTMLCanvasElement, ($('play-view') as HTMLCanvasElement).getContext('2d')!]; pen.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); pen.imageSmoothingEnabled = false; g.draw(pen);
      if (g.done && !this.paid) { this.paid = true; const all = this.won(g.done.tickets); $('play-help').textContent = `${g.done.text} You win ${g.done.tickets} tickets, and have ${all}.`; $('play-go').textContent = 'Play again'; sfx.jingle(); }
      else if (!g.done) { const h = g.help(); if ($('play-help').textContent !== h) $('play-help').textContent = h; if ($('play-go').textContent !== 'Tap!') $('play-go').textContent = 'Tap!'; }
    }
    requestAnimationFrame(this.frame);
  };
}

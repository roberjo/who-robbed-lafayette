// Placeholder pixel art, all drawn in code. Original work: nothing is taken from any other game.
import type Phaser from 'phaser';
import type { Holiday, Season } from './season';
import { LODGE_ART, lodgeFront } from './lodge-art';
import { CARRY_ART } from './carry';
import { NEON_ART } from './neon';
import { EXHIBITS, JARS, ODDS } from './exhibits';

export type Ctx = CanvasRenderingContext2D;
const INK = '#2a1f2d';

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
export const rect = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
/** Outlined box */
export const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { rect(g, INK, x, y, w, h); rect(g, c, x + 1, y + 1, w - 2, h - 2); };
/** Filled ellipse with hard pixel edges */
export function ell(g: Ctx, c: string, cx: number, cy: number, rx: number, ry: number, half?: 'bottom') {
  g.fillStyle = c;
  for (let y = half ? 0 : -ry; y < ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + .5) / ry) ** 2)));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---------- Tiny lettering for signs ----------
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', É: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', O: '010101101101010', P: '110101110100100', Q: '010101101110011',
  R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010',
  X: '101101010101101', Y: '101101010010010', Z: '111001010100111', '&': '010101010101011', "'": '010010000000000', '.': '000000000000010',
  M: '1000111011101011000110001', W: '1000110001101011101110001', N: '10011101110110111001',
};
export function sign(g: Ctx, text: string, cx: number, y: number, color: string, k = 1) {
  if (k > 1) { g.save(); g.translate(cx, y); g.scale(k, k); sign(g, text, 0, 0, color); g.restore(); return; }
  const widths = [...text].map(c => c === ' ' ? 2 : GLYPHS[c].length / 5);
  let x = Math.round(cx - (widths.reduce((a, b) => a + b + 1, -1)) / 2);
  g.fillStyle = color;
  [...text].forEach((c, i) => {
    const w = widths[i];
    if (c !== ' ') [...GLYPHS[c]].forEach((b, k) => { if (b === '1') g.fillRect(x + k % w, y + Math.floor(k / w), 1, 1); });
    if (c === 'É') { g.fillRect(x + 2, y - 3, 1, 1); g.fillRect(x + 1, y - 2, 1, 1); }
    x += w + 1;
  });
}
export const signWidth = (t: string) => [...t].reduce((a, c) => a + (c === ' ' ? 2 : GLYPHS[c].length / 5) + 1, -1);

// ---------- People: 16x24, three directions by three frames ----------
export interface Look { skin: string; hair: string; shirt: string; pants: string; hat?: string; beard?: string; glasses?: boolean; skirt?: boolean; apron?: string; bun?: boolean; ears?: boolean; crew?: boolean; wolf?: boolean }
const FRONT = [
  '.....KKKKKK.....', '....KHHHHHHK....', '...KHHHHHHHHK...', '...KHHHHHHHHK...', '...KHHHSSHHHK...', '...KHSSSSSSHK...',
  '...KSESSSSESK...', '...KSESSSSESK...', '....KSSSSSSK....', '....KKSSSSKK....', '...KTTTSSTTTK...', '..KTTTTTTTTTTK..',
  '..KTKTTTTTTKTK..', '..KSKTTTTTTKSK..', '..KSKTTTTTTKSK..', '...KKDDDDDDKK...'];
const BACK = FRONT.map((r, i) => i >= 4 && i <= 7 ? '...KHHHHHHHHK...' : i === 8 ? '....KHHHHHHK....' : i === 9 ? '....KKHHHHKK....' : r.replace('TTTSSTTT', 'TTTTTTTT'));
const SIDE = [
  '.....KKKKKK.....', '....KHHHHHHK....', '...KHHHHHHHHK...', '...KHHHHHHHHK...', '...KHHHHHSSSK...', '...KHHHSSSSSK...',
  '...KHHHSSSESK...', '...KHHSSSSESSK..', '....KHSSSSSK....', '....KKSSSSKK....', '....KTTTTTTK....', '....KTTTTTTK....',
  '....KTTKTTTK....', '....KTTKKTTK....', '....KTTSSKTK....', '....KDDDDDDK....'];
const dark = (hex: string, k = .75) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

function person(g: Ctx, ox: number, dir: number, frame: number, L: Look) {
  const bob = frame ? 1 : 0, oy = 2 + bob;
  // Legs first, so the body overlaps them
  const top = 18, legs = dir === 2
    ? [[5, 0], [5, 0], [7, 0]].slice(0, 1).concat([[8, 0]]).map(([x], i) => [x + (frame ? (i ? 1 : -1) * (frame === 1 ? 1 : -2) : 0), frame && i === frame - 1 ? 1 : 0])
    : [[4, frame === 1 ? 1 : 0], [8, frame === 2 ? 1 : 0]];
  for (const [x, up] of legs) { box(g, L.pants, ox + x, top - 1, 4, 6 - up); rect(g, '#4a3138', ox + x + 1, top + 3 - up, 2, 1); }
  if (L.skirt) { box(g, L.pants, ox + 3, top - 1 + bob, 10, 4); }
  const map: Record<string, string> = { K: INK, H: L.hair, S: L.skin, E: INK, T: L.shirt, D: dark(L.pants) };
  [FRONT, BACK, SIDE][dir].forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') rect(g, map[c], ox + x, oy + y, 1, 1); }));
  rect(g, dark(L.shirt, .82), ox + 5, oy + 14, 6, 1);
  if (L.hat) { rect(g, INK, ox + 4, oy, 8, 1); rect(g, L.hat, ox + 4, oy + 1, 8, 2); rect(g, INK, ox + (dir === 2 ? 4 : 2), oy + 3, 12, 1); rect(g, dark(L.hat), ox + (dir === 2 ? 5 : 3), oy + 3, 10, 1); }
  if (L.bun) box(g, L.hair, ox + (dir === 2 ? 2 : 6), oy - 2 + (dir === 2 ? 3 : 0), 4, 4);
  if (L.beard && dir !== 1) { rect(g, L.beard, ox + (dir ? 7 : 5), oy + 8, dir ? 4 : 6, 2); }
  if (L.glasses && dir !== 1) { rect(g, '#e8f4ff', ox + (dir ? 10 : 4), oy + 6, 2, 1); if (!dir) { rect(g, '#e8f4ff', ox + 10, oy + 6, 2, 1); rect(g, INK, ox + 6, oy + 6, 4, 1); } }
  if (L.crew) { // the lodge uniform: forest green, a gold neckerchief and a white paw
    rect(g, '#f2c53d', ox + (dir === 2 ? 6 : 5), oy + 10, dir === 2 ? 4 : 6, 1); if (!dir) rect(g, '#f2c53d', ox + 7, oy + 11, 2, 1);
    const x = ox + (dir === 0 ? 9 : 7), y = oy + 12; if (dir !== 2) { rect(g, '#fffaf0', x, y + 1, 2, 1); rect(g, '#fffaf0', x - 1, y - (dir ? 1 : 0), 1, 1); rect(g, '#fffaf0', x + 2, y - (dir ? 1 : 0), 1, 1); if (dir) { rect(g, '#fffaf0', x - 1, y + 1, 4, 1); rect(g, '#fffaf0', x, y - 2, 2, 1); } }
  }
  if (L.wolf) { if (!dir) { rect(g, '#f4efe2', ox + 6, oy + 7, 4, 2); rect(g, INK, ox + 7, oy + 7, 2, 1); rect(g, '#f4efe2', ox + 6, oy + 12, 4, 3); } else if (dir === 2) { rect(g, '#f4efe2', ox + 10, oy + 7, 3, 2); rect(g, INK, ox + 13, oy + 7, 1, 1); rect(g, L.shirt, ox + 2, oy + 13, 3, 2); } else { rect(g, INK, ox + 6, oy + 13, 4, 5); rect(g, L.hair, ox + 7, oy + 13, 2, 4); } }
  if (L.ears) for (const i of dir === 2 ? [5] : [3, 10]) { rect(g, INK, ox + i, oy - 2, 4, 5); rect(g, '#8d97a5', ox + i + 1, oy - 1, 2, 4); if (dir !== 1) rect(g, '#f0b8c4', ox + i + 1, oy, 1, 2); }
  if (L.apron && dir === 0) { rect(g, L.apron, ox + 6, oy + 11, 4, 5); }
}
export const PEOPLE: Record<string, Look> = {
  hero: { skin: '#e8b088', hair: '#7a3b1e', shirt: '#e0483e', pants: '#3b5b9a' },
  darlene: { skin: '#8a5a3c', hair: '#2f2026', shirt: '#4f9a4a', pants: '#c9b27c', glasses: true, bun: true },
  earl: { skin: '#f0c4a0', hair: '#e9e6df', shirt: '#7c9cc4', pants: '#8a6a48', beard: '#f4f1ea', hat: '#c9a35a' },
  kip: { skin: '#f3cfae', hair: '#1f1b2e', shirt: '#3a3350', pants: '#57407c', hat: '#7a3fa0' },
  hank: { skin: '#e2a67e', hair: '#b5652b', shirt: '#b84a32', pants: '#3f4a5c', beard: '#b5652b', apron: '#6b4a34' },
  opal: { skin: '#6f4630', hair: '#c9c3cc', shirt: '#b565b8', pants: '#b565b8', skirt: true, hat: '#f0a8d0' },
  ghost: { skin: '#dff3ff', hair: '#b9d8ea', shirt: '#9cc4dc', pants: '#c4e2f0', hat: '#8ab4cf' },
  renee: { skin: '#b77a52', hair: '#3a2320', shirt: '#f2c53d', pants: '#39697a', apron: '#fff7e2', bun: true },
};

// ---------- Buildings ----------
export interface Building { id: string; col: number; row: number; w: number; h: number; wall: string; trim: string; text: string; sub?: string; awning?: string; kind?: 'church' | 'theater' | 'grand' | 'barn' | 'factory' | 'lodge' }
export function building(b: Building): HTMLCanvasElement {
  const W = b.w * 16, H = b.h * 16, extra = b.kind === 'church' ? 44 : 0;
  const [c, g] = canvas(W, H + extra);
  g.translate(0, extra);
  if (b.kind === 'lodge') { lodgeFront(g, W, H, b.text); return c; }
  const roof = 22, lit = '#ffe7a3', glass = '#6fa3b8';
  // Flat roof seen from above, then the facade
  box(g, dark(b.wall, .55), 0, 0, W, roof + 1);
  rect(g, dark(b.wall, .68), 3, 3, W - 6, roof - 6);
  if (!b.kind) { box(g, '#9aa0a4', W - 22, 6, 12, 9); rect(g, '#6d7377', W - 20, 9, 8, 1); rect(g, '#6d7377', W - 20, 11, 8, 1); }
  box(g, b.trim, 0, roof - 3, W, 7);
  for (let x = 4; x < W - 4; x += 6) rect(g, dark(b.trim, .8), x, roof + 1, 3, 2);
  box(g, b.wall, 0, roof + 3, W, H - roof - 3);
  for (let y = roof + 6; y < H - 2; y += 3) for (let x = (y % 2) * 3 + 2; x < W - 4; x += 7) if (rnd() > .45) rect(g, dark(b.wall, rnd() > .5 ? .88 : 1.0), x, y, 5, 1);
  const mid = W >> 1, dw = 14;
  const win = (x: number, y: number, w: number, h: number) => { box(g, rnd() > .6 ? lit : glass, x, y, w, h); rect(g, '#ffffff88', x + 2, y + 1, 1, h - 2); rect(g, b.trim, x - 1, y + h, w + 2, 1); };
  const signY = H - 40;
  if (b.kind === 'church') {
    // Gable, steeple and arched windows
    for (let i = 0; i < 26; i++) { rect(g, INK, mid - i * 1.5 - 1, roof - 24 + i, i * 3 + 2, 1); rect(g, b.trim, mid - i * 1.5, roof - 24 + i, i * 3, 1); }
    box(g, b.trim, mid - 9, -20, 18, 24);
    for (let i = 0; i < 22; i++) { rect(g, INK, mid - i * .5 - 1, -42 + i, i + 2, 1); rect(g, '#5d6f8c', mid - i * .5, -42 + i, i, 1); }
    box(g, '#5d4a3a', mid - 4, -14, 8, 12);
    for (const x of [8, 24, W - 34, W - 18]) { box(g, '#d86a5a', x, signY + 16, 10, 24); rect(g, '#f2c53d', x + 2, signY + 20, 6, 6); rect(g, '#5aa0c8', x + 2, signY + 28, 6, 8); }
  } else if (b.kind === 'theater') {
    for (const x of [10, W - 26]) { box(g, '#f4ead0', x, signY + 14, 16, 24); rect(g, '#e0483e', x + 3, signY + 18, 10, 8); rect(g, INK, x + 3, signY + 30, 10, 1); rect(g, INK, x + 3, signY + 33, 7, 1); }
  } else if (b.kind === 'grand') {
    for (let x = 12; x < W - 18; x += 22) if (Math.abs(x + 6 - mid) > 16) { box(g, lit, x, signY + 14, 11, 24); rect(g, '#fff', x + 5, signY + 15, 1, 22); rect(g, b.trim, x - 1, signY + 12, 13, 2); }
    for (let x = 3; x < W - 6; x += 22) { box(g, b.trim, x, roof + 4, 7, H - roof - 4); rect(g, '#fff', x + 2, roof + 6, 1, H - roof - 10); box(g, b.trim, x - 1, H - 5, 9, 5); }
    box(g, '#8c2f2a', mid - 22, H - 30, 44, 6); for (let x = mid - 21; x < mid + 20; x += 6) rect(g, '#f2c53d', x, H - 26, 3, 1);
  } else if (b.kind === 'barn') {
    for (let i = 0; i < 24; i++) { rect(g, INK, mid - i * 2 - 1, roof - 20 + i, i * 4 + 2, 1); rect(g, b.wall, mid - i * 2, roof - 20 + i, i * 4, 1); }
    for (const x of [12, W - 34]) { box(g, b.trim, x, signY + 14, 22, 24); box(g, b.wall, x + 2, signY + 16, 18, 20); for (let i = 0; i < 18; i++) { rect(g, b.trim, x + 2 + i, signY + 17 + i, 2, 1); rect(g, b.trim, x + 18 - i, signY + 17 + i, 2, 1); } }
    for (let x = 6; x < W - 6; x += 8) rect(g, lit, x, signY + 10 + (x / 8 | 0) % 2, 2, 2);
  } else if (b.kind === 'factory') {
    for (let x = 6; x < W - 10; x += 12) rect(g, dark(b.wall, .93), x, roof + 5, 1, H - roof - 6);
    for (let x = 14; x + 40 < W; x += 52) if (Math.abs(x + 20 - mid) > 40) { box(g, '#8a94a0', x, H - 44, 40, 44); for (let y = H - 40; y < H; y += 5) rect(g, '#707a86', x + 1, y, 38, 1); rect(g, '#f2c53d', x, H - 47, 40, 2); }
    for (let x = 20; x < W - 20; x += 46) { box(g, '#9aa0a4', x, 4, 18, 11); rect(g, '#6d7377', x + 3, 8, 12, 1); }
  } else {
    for (let x = 7; x + 10 < W - 4; x += 17) win(x, roof + 7, 9, 9);
    const left = mid - dw / 2 - 12, ww = left - 4;
    if (ww > 10) { win(8, signY + 16, ww - 2, 20); win(W - ww - 6, signY + 16, ww - 2, 20); }
  }
  // Door
  box(g, b.kind ? '#8c2f2a' : dark(b.trim, .6), mid - dw / 2, H - 25, dw, 25);
  rect(g, b.kind ? '#a94a3e' : lit, mid - dw / 2 + 3, H - 22, dw - 6, 10);
  rect(g, '#f2c53d', mid + 3, H - 10, 2, 2);
  if (b.awning) {
    for (let x = 4; x < W - 4; x += 6) { const col = (x / 6 | 0) % 2 ? '#fff7e2' : b.awning; const w = Math.min(6, W - 4 - x); rect(g, col, x, signY + 10, w, 6); rect(g, dark(col, .8), x, signY + 16, w, 2); }
    rect(g, INK, 4, signY + 18, W - 8, 1);
  }
  if (b.kind === 'factory') { const w = signWidth(b.text) * 4 + 16; box(g, '#1f2a36', mid - w / 2, roof + 12, w, 30); sign(g, b.text, mid, roof + 17, '#fffaf0', 4); return c; }
  const sw = signWidth(b.text) + 8;
  const sy = b.kind === 'church' ? signY + 2 : signY;
  box(g, b.kind === 'theater' ? '#f2c53d' : '#2f2a3a', mid - sw / 2, sy - 1, sw, 11);
  sign(g, b.text, mid, sy + (b.text.includes('É') ? 3 : 2), b.kind === 'theater' ? '#2a1f2d' : '#fff7e2');
  if (b.sub) { const w = signWidth(b.sub) + 8; box(g, '#d8372f', mid - w / 2, sy + 9, w, 10); sign(g, b.sub, mid, sy + 11, '#fffaf0'); }
  return c;
}

// ---------- Props ----------
// Two tree colourings and a grass per season. Georgia lawns really do go tan in winter.
const FOLIAGE = {
  spring: [['#4a8f45', '#6cb85a', '#a5dc7c'], ['#d77f9f', '#f2a9c0', '#ffe1ea']],
  summer: [['#2f6b3a', '#469048', '#74b552'], ['#35763a', '#52994a', '#86c060']],
  fall: [['#7a6a2c', '#b09a3a', '#dcc45a'], ['#b3562c', '#d97b35', '#f0a648']],
  winter: [['#24533a', '#33704a', '#57916a'], null],
} as const;
export const GRASS: Record<Season, [string, string, string]> = { spring: ['#79c053', '#5fa548', '#9dd86e'], summer: ['#6fb04e', '#5a9a44', '#8cc863'], fall: ['#9aa653', '#848f45', '#b9bd6a'], winter: ['#b5a873', '#9c8f5c', '#cbbf8c'] };
function tree(kind: number, season: Season) {
  const [c, g] = canvas(34, 44), p = FOLIAGE[season][kind];
  if (!p) { // bare winter branches
    const limb = (x: number, y: number, a: number, len: number, w: number, pass: number) => {
      for (let k = 0; k < len; k++) { x += Math.cos(a); y += Math.sin(a); if (pass) { rect(g, '#86684f', x | 0, y | 0, w, w); rect(g, '#a88a6c', x | 0, y | 0, 1, w); } else rect(g, INK, (x | 0) - 1, (y | 0) - 1, w + 2, w + 2); }
      if (len > 4) for (const d of [-.62, .5]) limb(x, y, a + d, len * .68, Math.max(1, w - 1), pass);
    };
    for (const pass of [0, 1]) limb(15, 43, -1.55, 15, 4, pass);
    return c;
  }
  box(g, '#7a5236', 14, 30, 7, 13); rect(g, '#5d3c28', 18, 31, 2, 11);
  ell(g, INK, 17, 18, 17, 17); ell(g, p[0], 17, 18, 16, 16); ell(g, p[1], 16, 16, 13, 13); ell(g, p[2], 13, 12, 7, 6);
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, r = rnd() * 13; rect(g, p[(rnd() * 3) | 0], 17 + Math.cos(a) * r | 0, 18 + Math.sin(a) * r | 0, 3, 2); }
  return c;
}
function statue() {
  const [c, g] = canvas(40, 78);
  // Pedestal
  box(g, '#b9b2a4', 5, 66, 30, 12); box(g, '#d8d1c1', 8, 40, 24, 28); rect(g, '#b9b2a4', 27, 41, 4, 26); box(g, '#e8e2d4', 6, 37, 28, 5);
  box(g, '#8f7a4c', 13, 48, 14, 10); rect(g, '#e0c88a', 15, 51, 10, 1); rect(g, '#e0c88a', 15, 54, 7, 1);
  const M = '#5f8f7e', D = '#42695e', L = '#8fc0aa';
  // Legs, long coat, head, then the famous raised arm with nothing in it
  box(g, D, 14, 27, 6, 11); box(g, D, 20, 27, 6, 11);
  box(g, M, 12, 14, 16, 18); rect(g, L, 14, 16, 3, 12); rect(g, D, 20, 16, 1, 15); rect(g, D, 24, 17, 3, 13);
  box(g, M, 9, 16, 5, 13); rect(g, L, 10, 17, 1, 9);
  // Head: swept-back hair over the ears, brow, nose and a cravat
  ell(g, INK, 20, 9, 7, 7); ell(g, D, 20, 9, 6, 6); box(g, D, 13, 9, 4, 6); box(g, D, 23, 9, 4, 6);
  rect(g, M, 17, 7, 6, 7); rect(g, L, 17, 7, 5, 2); rect(g, INK, 18, 10, 1, 1); rect(g, INK, 21, 10, 1, 1); rect(g, L, 20, 10, 1, 2); rect(g, D, 19, 13, 2, 1);
  rect(g, L, 18, 15, 4, 4); rect(g, D, 19, 17, 2, 1);
  box(g, M, 26, 8, 5, 10); box(g, M, 28, 1, 5, 10); rect(g, M, 29, 8, 2, 4); rect(g, L, 29, 2, 1, 7);
  rect(g, INK, 27, 0, 1, 3); rect(g, INK, 33, 0, 1, 3);
  return c;
}
/** dir 0 = facing right, 1 = facing up, 2 = facing down */
function car(body: string, dir: number) {
  if (dir === 0) {
    const [c, g] = canvas(36, 22);
    box(g, body, 7, 1, 20, 11); box(g, '#a8d4e0', 10, 3, 7, 7); box(g, '#a8d4e0', 18, 3, 7, 7);
    box(g, body, 1, 9, 34, 10); rect(g, dark(body), 2, 15, 32, 3); rect(g, '#ffe7a3', 32, 11, 2, 3); rect(g, '#d8372f', 2, 11, 2, 3);
    for (const x of [5, 23]) { ell(g, INK, x + 4, 18, 4, 4); ell(g, '#b9b2a4', x + 4, 18, 2, 2); }
    return c;
  }
  const [c, g] = canvas(24, 32);
  box(g, '#1d1822', 2, 26, 5, 6); box(g, '#1d1822', 17, 26, 5, 6);
  box(g, body, 1, 8, 22, 21); box(g, dark(body, 1), 3, 1, 18, 14); box(g, '#a8d4e0', 5, dir === 1 ? 9 : 10, 14, 7);
  rect(g, dark(body), 2, 23, 20, 4);
  for (const x of [3, 18]) rect(g, dir === 1 ? '#d8372f' : '#ffe7a3', x, 20, 3, 3);
  box(g, '#fff7e2', 9, 22, 6, 4);
  return c;
}
function truck() {
  const [c, g] = canvas(90, 48);
  box(g, '#d9822b', 0, 2, 72, 38); rect(g, '#a85a1c', 1, 32, 70, 7); box(g, '#d9822b', 70, 14, 19, 26); box(g, '#a8d4e0', 75, 17, 12, 11);
  box(g, '#2a1f2d', 15, 14, 42, 14); rect(g, '#ffe7a3', 16, 15, 40, 5); box(g, '#fff7e2', 13, 27, 46, 4);
  for (let i = 0; i < 7; i++) rect(g, i % 2 ? '#fff7e2' : '#e0483e', 15 + i * 6, 12, 6, 4);
  box(g, '#f2c53d', 2, 3, 68, 9); sign(g, 'THE CURRY MAN', 36, 5, '#2a1f2d');
  for (const x of [15, 75]) { ell(g, INK, x, 41, 6, 6); ell(g, '#b9b2a4', x, 41, 3, 3); }
  return c;
}
const simple: Record<string, [number, number, (g: Ctx) => void]> = {
  bench: [30, 16, g => { box(g, '#9a6238', 0, 1, 30, 6); rect(g, '#c98a52', 1, 2, 28, 1); box(g, '#9a6238', 0, 8, 30, 4); rect(g, INK, 3, 12, 2, 4); rect(g, INK, 25, 12, 2, 4); }],
  lamp: [10, 38, g => { rect(g, INK, 3, 10, 4, 27); rect(g, '#51505f', 4, 10, 2, 27); box(g, '#51505f', 1, 34, 8, 4); box(g, '#ffe7a3', 1, 1, 8, 10); rect(g, '#fff', 3, 3, 2, 5); rect(g, INK, 3, 0, 4, 1); }],
  flowers: [32, 14, g => { box(g, '#3f7d3c', 0, 2, 32, 12); for (let i = 0; i < 22; i++) { const x = 2 + rnd() * 26 | 0, y = 3 + rnd() * 8 | 0; rect(g, ['#f26d85', '#fff7e2', '#f2c53d', '#b565b8'][i % 4], x, y, 2, 2); } }],
  signpost: [16, 18, g => { rect(g, INK, 6, 9, 4, 9); rect(g, '#9a6238', 7, 9, 2, 8); box(g, '#f4ead0', 0, 0, 16, 11); rect(g, '#d8372f', 3, 3, 10, 1); rect(g, INK, 3, 5, 8, 1); rect(g, INK, 3, 7, 9, 1); }],
  barrier: [32, 18, g => { rect(g, INK, 4, 8, 3, 10); rect(g, INK, 25, 8, 3, 10); box(g, '#fff7e2', 0, 2, 32, 8); for (let x = 2; x < 30; x += 8) rect(g, '#ee7b30', x, 3, 4, 6); }],
  bin: [12, 16, g => { box(g, '#4d6b58', 1, 3, 10, 13); box(g, '#6c8f78', 0, 1, 12, 4); rect(g, '#38503f', 4, 6, 1, 8); rect(g, '#38503f', 7, 6, 1, 8); }],
  table: [26, 18, g => { box(g, '#c98a52', 0, 2, 26, 8); rect(g, '#e6ad74', 1, 3, 24, 1); rect(g, INK, 5, 10, 2, 8); rect(g, INK, 19, 10, 2, 8); }],
  ticket: [12, 8, g => { box(g, '#f4d58a', 0, 0, 12, 8); rect(g, '#d8372f', 3, 3, 6, 1); rect(g, INK, 3, 5, 4, 1); }],
  cap: [8, 8, g => { ell(g, INK, 4, 4, 4, 4); ell(g, '#f2c53d', 4, 4, 3, 3); rect(g, '#d8372f', 3, 3, 2, 2); }],
  bulletin: [10, 12, g => { box(g, '#fffdf2', 0, 0, 10, 12); rect(g, '#5d6f8c', 4, 2, 2, 5); rect(g, '#5d6f8c', 3, 3, 4, 1); rect(g, '#999', 2, 9, 6, 1); }],
  spark: [7, 7, g => { rect(g, '#fff', 3, 0, 1, 7); rect(g, '#fff', 0, 3, 7, 1); rect(g, '#fff7b0', 2, 2, 3, 3); }],
  drop: [2, 2, g => rect(g, '#f2fdff', 0, 0, 2, 2)],
  bandshell: [168, 76, g => {
    ell(g, INK, 84, 64, 82, 64); ell(g, '#e8e2d4', 84, 64, 80, 62); ell(g, '#c9b27c', 84, 64, 72, 54); ell(g, '#5d4a6b', 84, 64, 64, 46); ell(g, '#463751', 84, 64, 50, 34);
    g.clearRect(0, 66, 168, 10); box(g, '#9a6238', 4, 58, 160, 18); rect(g, '#c98a52', 5, 59, 158, 5); for (let x = 12; x < 160; x += 14) rect(g, '#6d4426', x, 65, 1, 10);
    box(g, INK, 18, 38, 14, 22); box(g, INK, 136, 38, 14, 22); ell(g, '#69677a', 25, 52, 5, 5); ell(g, '#69677a', 143, 52, 5, 5); rect(g, INK, 84, 44, 1, 16); box(g, '#b9b2a4', 82, 41, 5, 5); }],
  trailer: [52, 24, g => { rect(g, INK, 0, 15, 12, 2); box(g, '#f4ead0', 10, 4, 40, 12); rect(g, '#d8372f', 11, 10, 38, 2); box(g, '#a8d4e0', 26, 0, 10, 6); box(g, INK, 46, 2, 5, 10); rect(g, INK, 10, 17, 38, 2); for (const x of [26, 36]) { ell(g, INK, x, 19, 4, 4); ell(g, '#b9b2a4', x, 19, 2, 2); } }],
  kayak: [34, 12, g => { ell(g, INK, 17, 6, 17, 6); ell(g, '#ee7b30', 17, 6, 16, 5); ell(g, '#f7b35a', 17, 5, 12, 2); ell(g, INK, 17, 6, 6, 3); }],
  paddle: [28, 5, g => { rect(g, '#c98a52', 3, 2, 22, 1); box(g, '#f2c53d', 0, 0, 6, 5); box(g, '#f2c53d', 22, 0, 6, 5); }],
  cooler: [16, 12, g => { box(g, '#e8f4ff', 0, 0, 16, 6); box(g, '#d8372f', 0, 4, 16, 8); }],
  reeds: [18, 18, g => { for (const [x, h] of [[2, 12], [6, 16], [10, 11], [14, 15]]) { rect(g, '#4f7c3a', x, 18 - h, 2, h); rect(g, '#7a5236', x, 18 - h, 2, 5); } }],
  shelf: [40, 32, g => { box(g, '#7a5236', 0, 0, 40, 32); for (const y of [3, 13, 23]) { rect(g, '#4a3138', 2, y, 36, 7); for (let x = 3; x < 36; x += 4) rect(g, ['#e0483e', '#f2c53d', '#5d8fd0', '#74b552', '#f4ead0', '#b565b8'][rnd() * 6 | 0], x, y + 1 + (rnd() * 3 | 0), 3, 6); rect(g, '#c98a52', 1, y + 7, 38, 1); } }],
  counter: [64, 22, g => { box(g, '#c98a52', 0, 0, 64, 9); rect(g, '#e6ad74', 1, 1, 62, 2); box(g, '#8a5a3c', 1, 8, 62, 14); for (let x = 12; x < 60; x += 12) rect(g, '#6d4426', x, 10, 1, 10); box(g, '#51505f', 44, 0, 12, 7); rect(g, '#8fc0aa', 46, 2, 8, 2); }],
  desk: [36, 22, g => { box(g, '#9a6238', 0, 4, 36, 18); rect(g, '#c98a52', 1, 5, 34, 5); box(g, '#f4ead0', 6, 2, 9, 6); box(g, '#51505f', 20, 0, 11, 8); rect(g, '#a8d4e0', 22, 2, 7, 4); }],
  roundtable: [40, 30, g => { ell(g, INK, 20, 17, 20, 13); ell(g, '#d9cdb4', 20, 16, 19, 12); ell(g, '#fffaf0', 20, 11, 19, 10); for (const [x, y] of [[8, 10], [30, 10], [19, 5], [19, 16]]) ell(g, '#c9d6e0', x + 1, y + 1, 3, 2); box(g, '#f26d85', 17, 7, 6, 5); rect(g, '#74b552', 19, 11, 2, 3); }],
  cafetable: [24, 22, g => { ell(g, INK, 12, 8, 12, 8); ell(g, '#c98a52', 12, 8, 11, 7); rect(g, INK, 10, 15, 4, 6); box(g, '#fffaf0', 8, 4, 6, 5); }],
  pew: [72, 20, g => { box(g, '#8a5a3c', 0, 0, 72, 12); rect(g, '#c98a52', 1, 1, 70, 2); box(g, '#9a6238', 0, 11, 72, 6); rect(g, INK, 3, 17, 3, 3); rect(g, INK, 66, 17, 3, 3); }],
  pulpit: [26, 30, g => { box(g, '#9a6238', 3, 6, 20, 24); box(g, '#c98a52', 0, 2, 26, 7); box(g, '#fffdf2', 7, 0, 12, 5); rect(g, '#f2c53d', 12, 13, 2, 10); rect(g, '#f2c53d', 9, 16, 8, 2); }],
  seats: [72, 16, g => { for (let x = 0; x < 72; x += 12) { box(g, '#8c2f3a', x, 0, 12, 10); rect(g, '#b8485a', x + 2, 2, 8, 2); box(g, '#6d2430', x + 1, 9, 10, 5); } }],
  curtain: [176, 46, g => { box(g, '#1d1822', 0, 0, 176, 46); for (const x of [1, 139]) for (let i = 0; i < 36; i += 6) { rect(g, '#a8342f', x + i, 1, 4, 43); rect(g, '#7c2430', x + i + 4, 1, 2, 43); } rect(g, '#d8372f', 1, 1, 174, 7); rect(g, '#f2c53d', 1, 8, 174, 1); }],
  ghostlight: [10, 34, g => { rect(g, INK, 4, 8, 2, 24); box(g, INK, 0, 31, 10, 3); ell(g, '#ffe7a344', 5, 5, 5, 5); ell(g, '#fff7b0', 5, 5, 3, 3); }],
  lunchcounter: [176, 30, g => { box(g, '#fffaf0', 0, 0, 176, 10); rect(g, '#c9d6e0', 1, 8, 174, 1); box(g, '#d8372f', 0, 9, 176, 14); rect(g, '#fffaf0', 1, 14, 174, 2); for (let i = 0; i < 7; i++) { const x = 14 + i * 24; rect(g, '#b9c4cc', x + 4, 20, 3, 9); ell(g, INK, x + 5, 19, 7, 4); ell(g, '#e0483e', x + 5, 18, 6, 3); } for (const x of [30, 84, 132]) { box(g, '#f4d58a', x, 1, 12, 5); rect(g, '#b84a32', x + 1, 2, 10, 2); rect(g, '#f2c53d', x + 3, 2, 6, 1); } }],
  colacooler: [26, 38, g => { box(g, '#d8372f', 0, 0, 26, 38); box(g, '#a8d4e0', 3, 10, 20, 22); for (const y of [12, 22]) for (let x = 5; x < 22; x += 4) { rect(g, '#4a2418', x, y + 2, 2, 7); rect(g, '#fffaf0', x, y + 4, 2, 2); } rect(g, '#fffaf0', 3, 4, 8, 2); rect(g, '#fffaf0', 10, 5, 8, 2); rect(g, '#fffaf0', 17, 4, 6, 2); }],
  jukebox: [24, 34, g => { ell(g, INK, 12, 12, 12, 12); ell(g, '#f2c53d', 12, 12, 11, 11); box(g, '#d8372f', 0, 12, 24, 22); box(g, '#8fd0e0', 4, 6, 16, 10); for (let x = 4; x < 20; x += 4) rect(g, '#f2c53d', x, 20, 2, 10); }],
  picnic: [44, 26, g => { box(g, '#8a5a3c', 0, 15, 44, 6); box(g, '#fffaf0', 3, 2, 38, 13); for (let x = 4; x < 40; x += 6) for (let y = 3; y < 13; y += 6) rect(g, '#d8372f', x, y, 3, 3); rect(g, INK, 6, 21, 3, 5); rect(g, INK, 35, 21, 3, 5); box(g, '#d8372f', 20, 0, 4, 7); box(g, '#b84a32', 27, 4, 8, 5); }],
  smoker: [44, 34, g => { ell(g, INK, 20, 18, 20, 9); ell(g, '#3a3540', 20, 18, 19, 8); rect(g, '#5d5666', 8, 12, 22, 2); rect(g, INK, 4, 17, 32, 1); box(g, '#3a3540', 33, 2, 6, 18); rect(g, '#b9c4cc', 18, 19, 6, 2); for (const x of [8, 30]) rect(g, INK, x, 25, 3, 9); rect(g, '#ee7b30', 10, 22, 4, 2); rect(g, '#f2c53d', 15, 22, 3, 2); }],
  tank: [30, 48, g => { box(g, '#b9c4cc', 2, 6, 26, 34); ell(g, INK, 15, 7, 14, 7); ell(g, '#d7e0e6', 15, 7, 12, 5); rect(g, '#eef4f7', 6, 14, 3, 22); rect(g, '#8a94a0', 21, 14, 5, 24); rect(g, INK, 5, 40, 3, 8); rect(g, INK, 22, 40, 3, 8); ell(g, '#f2c53d', 15, 24, 4, 4); }],
  taps: [96, 24, g => { box(g, '#6d4426', 0, 8, 96, 16); rect(g, '#c98a52', 1, 8, 94, 4); for (let i = 0; i < 6; i++) { rect(g, '#b9c4cc', 12 + i * 14, 4, 3, 6); if (i < 5) box(g, ['#d8372f', '#f2c53d', '#5d8fd0', '#74b552', '#b565b8'][i], 11 + i * 14, 0, 5, 6); } }],
  barberchair: [22, 28, g => { box(g, '#d8372f', 3, 0, 16, 14); box(g, '#b02a28', 1, 12, 20, 8); rect(g, '#b9c4cc', 9, 20, 4, 5); box(g, '#b9c4cc', 4, 24, 14, 4); }],
  plant: [16, 26, g => { box(g, '#b84a32', 3, 16, 10, 10); ell(g, INK, 8, 9, 8, 9); ell(g, '#469048', 8, 9, 7, 8); rect(g, '#74b552', 5, 5, 3, 5); }],
  belt: [208, 34, g => { box(g, '#51505f', 0, 18, 208, 14); for (let x = 3; x < 204; x += 8) rect(g, '#69677a', x, 20, 5, 9); rect(g, '#f2c53d', 0, 32, 208, 2); ['#d8372f', '#f4ead0', '#5d8fd0', '#4d6b58'].forEach((b, i) => g.drawImage(car(b, 0), 10 + i * 50, 4)); }],
  arm: [30, 44, g => { box(g, '#51505f', 6, 34, 18, 10); box(g, '#ee7b30', 11, 14, 8, 22); box(g, '#ee7b30', 11, 8, 19, 8); ell(g, INK, 15, 12, 6, 6); ell(g, '#f7b35a', 15, 12, 4, 4); box(g, '#b9c4cc', 25, 14, 4, 9); }],
  cart: [24, 20, g => { rect(g, INK, 0, 2, 5, 2); box(g, '#b9c4cc', 3, 3, 20, 11); for (let x = 6; x < 22; x += 4) rect(g, '#707a86', x, 4, 1, 9); rect(g, '#707a86', 4, 8, 18, 1); rect(g, INK, 5, 14, 16, 2); for (const x of [6, 19]) ell(g, INK, x, 17, 3, 3); }],
  robot: [26, 24, g => { box(g, '#ee7b30', 1, 10, 24, 9); box(g, '#51505f', 4, 2, 18, 9); rect(g, '#f2c53d', 2, 16, 22, 1); rect(g, '#d8372f', 11, 0, 4, 2); for (const x of [6, 20]) ell(g, INK, x, 20, 3, 3); }],
  jetski: [34, 24, g => { ell(g, INK, 17, 17, 17, 6); ell(g, '#f2c53d', 17, 16, 16, 5); box(g, '#d8372f', 18, 8, 10, 8); box(g, '#39697a', 10, 5, 8, 10); box(g, '#e2a67e', 11, 0, 7, 7); rect(g, '#b5652b', 11, 0, 7, 2); }],
  ants: [20, 12, g => { ell(g, INK, 10, 7, 10, 5); ell(g, '#a8542f', 10, 7, 9, 4); ell(g, '#c9764a', 9, 5, 5, 2); rect(g, INK, 9, 4, 3, 1); for (const [x, y] of [[2, 10], [16, 10], [5, 3], [15, 3], [12, 8]]) rect(g, '#5a1a14', x, y, 2, 1); }],
  cone: [9, 12, g => { ell(g, INK, 4, 6, 4, 6); ell(g, '#8a5a3c', 4, 6, 3, 5); for (const y of [3, 6, 9]) rect(g, '#5d3c28', 2, y, 5, 1); }],
  rain: [2, 9, g => rect(g, '#cfe6f2aa', 0, 0, 1, 9)],
  alert: [10, 14, g => { box(g, '#f2c53d', 0, 0, 10, 14); rect(g, INK, 4, 3, 2, 5); rect(g, INK, 4, 10, 2, 2); }],
  'item-snack': [13, 11, g => { box(g, '#fffaf0', 0, 2, 13, 9); rect(g, '#d8372f', 1, 5, 11, 2); rect(g, INK, 4, 0, 5, 1); rect(g, INK, 4, 1, 1, 1); rect(g, INK, 8, 1, 1, 1); }],
  'item-battery': [12, 11, g => { for (const x of [0, 6]) { box(g, '#3f4a5c', x, 1, 6, 10); rect(g, '#f2c53d', x + 1, 2, 4, 3); rect(g, '#b9c4cc', x + 2, 0, 2, 1); } }],
  'item-candy': [13, 9, g => { rect(g, INK, 0, 1, 3, 7); rect(g, INK, 10, 1, 3, 7); rect(g, '#f7a8c0', 1, 2, 2, 5); rect(g, '#f7a8c0', 10, 2, 2, 5); ell(g, INK, 6, 4, 4, 4); ell(g, '#e0486a', 6, 4, 3, 3); rect(g, '#fff', 5, 2, 2, 1); }],
  'item-bandage': [14, 8, g => { box(g, '#e6b98e', 0, 0, 14, 8); rect(g, '#f7dcc0', 5, 1, 4, 6); rect(g, '#b98a62', 2, 3, 1, 1); rect(g, '#b98a62', 11, 3, 1, 1); }],
  'item-cash': [14, 9, g => { box(g, '#5fa05a', 0, 0, 14, 9); rect(g, '#b8e0a8', 2, 2, 10, 5); rect(g, '#2f6b3a', 6, 2, 2, 5); }],
  trunk: [38, 30, g => { box(g, '#57407c', 1, 10, 36, 16); box(g, INK, 4, 2, 30, 15); rect(g, '#3a2a50', 5, 3, 28, 12); for (let x = 6; x < 32; x += 5) rect(g, x % 2 ? '#ee7b30' : '#f7e08a', x, 4, 2, 2); ell(g, '#ee7b30', 11, 13, 4, 3); ell(g, '#ee7b30', 26, 13, 4, 3); rect(g, '#e0486a', 17, 11, 4, 3); rect(g, '#d8372f', 3, 18, 3, 4); rect(g, '#d8372f', 32, 18, 3, 4); for (const x of [8, 30]) { ell(g, INK, x, 26, 4, 4); ell(g, '#b9b2a4', x, 26, 2, 2); } }],
  // Callaway Tower, after the campanile in Venice: plain brick shaft, arched belfry, pointed roof
  calltower: [64, 196, g => {
    for (let i = 0; i < 34; i++) { rect(g, INK, 31 - i * .72 - 1, 2 + i, i * 1.44 + 4, 1); rect(g, '#5f9b86', 31 - i * .72, 2 + i, i * 1.44 + 2, 1); rect(g, '#7fbca4', 31 - i * .72, 2 + i, i * .5, 1); } rect(g, '#f2c53d', 31, 0, 2, 4);
    box(g, '#f4ecd8', 4, 36, 56, 10); rect(g, '#c9bb9c', 5, 42, 54, 3); box(g, '#e9dcc0', 6, 46, 52, 26);
    for (const x of [10, 21, 32, 43]) { rect(g, INK, x, 52, 9, 19); ell(g, INK, x + 4, 52, 4, 4); rect(g, '#3a2f4a', x + 1, 52, 7, 18); rect(g, '#f2c53d', x + 3, 55, 3, 4); }
    box(g, '#f4ecd8', 4, 72, 56, 6); box(g, '#a8533c', 8, 78, 48, 108);
    for (let y = 80; y < 184; y += 3) for (let x = 10 + y % 2 * 2; x < 54; x += 5) if (rnd() > .55) rect(g, '#96472f', x, y, 3, 1);
    for (const x of [9, 20, 31, 42, 53]) { rect(g, '#bd6a50', x, 79, 2, 100); } for (const y of [96, 120, 144]) { box(g, '#2a1f2d', 30, y, 4, 9); }
    box(g, '#e9dcc0', 5, 180, 54, 16); box(g, '#f4ecd8', 22, 162, 20, 34); ell(g, INK, 32, 172, 8, 8); box(g, '#4a3428', 24, 172, 16, 24); for (const [x, y] of [[28, 178], [35, 178], [28, 185], [35, 185]]) { rect(g, '#f2c53d', x, y, 2, 4); rect(g, '#f2c53d', x - 1, y, 4, 1); rect(g, '#f2c53d', x - 1, y + 3, 4, 1); } }],
  mark: [10, 16, g => { box(g, '#f2c53d', 2, 0, 6, 10); box(g, '#f2c53d', 2, 11, 6, 5); }],
  bubbleq: [14, 15, g => { box(g, '#f2c53d', 0, 0, 14, 11); rect(g, INK, 5, 11, 4, 1); rect(g, '#f2c53d', 6, 10, 2, 2); rect(g, INK, 6, 12, 2, 1); rect(g, INK, 6, 2, 2, 5); rect(g, INK, 6, 8, 2, 1); }],
  cockade: [12, 12, g => { ell(g, INK, 6, 6, 6, 6); ell(g, '#d8372f', 6, 6, 5, 5); ell(g, '#fffaf0', 6, 6, 4, 4); ell(g, '#3b6fc0', 6, 6, 2, 2); }],
  heldpie: [14, 14, g => { ell(g, INK, 7, 4, 7, 4); ell(g, '#c9c3cc', 7, 4, 6, 3); ell(g, '#e0a030', 7, 3, 5, 3); rect(g, '#d8372f', 4, 2, 2, 1); rect(g, '#d8372f', 8, 3, 2, 1); rect(g, '#d8372f', 6, 4, 2, 1); }],
  candle: [8, 32, g => { rect(g, '#f2c53d', 3, 1, 2, 3); rect(g, '#ffe7a3', 3, 2, 1, 1); rect(g, INK, 2, 4, 4, 7); rect(g, '#fffaf0', 3, 4, 2, 6); rect(g, '#d8372f', 1, 10, 6, 2); }],
  labshelf: [48, 40, g => { box(g, '#c3d3d6', 0, 0, 48, 40); for (const y of [4, 16, 28]) { rect(g, '#7f949a', 2, y + 9, 44, 2); for (let x = 5; x < 43; x += 6) { const col = ['#8fe05a', '#5ab4e0', '#e0607a', '#f2c53d'][(x + y) % 4]; rect(g, INK, x - 1, y + 1, 5, 8); rect(g, '#f4ffff', x, y + 2, 3, 2); rect(g, col, x, y + 4, 3, 4); } } }],
  bed: [44, 28, g => { box(g, '#8a9aa0', 1, 10, 42, 12); box(g, '#f4f8f8', 2, 6, 40, 12); box(g, '#d7ecf0', 3, 5, 10, 10); rect(g, '#7fb7c4', 15, 8, 26, 8); rect(g, INK, 5, 22, 3, 5); rect(g, INK, 36, 22, 3, 5); }],
  fist: [10, 9, g => { box(g, '#e8b088', 0, 0, 10, 9); rect(g, '#b97f5c', 3, 2, 1, 5); rect(g, '#b97f5c', 6, 2, 1, 5); }],
  swingbar: [22, 7, g => { rect(g, INK, 0, 1, 22, 5); rect(g, '#b02a28', 1, 2, 18, 3); rect(g, INK, 17, 0, 5, 4); rect(g, '#d8564a', 18, 1, 3, 2); rect(g, '#e07a6a', 2, 2, 14, 1); }],
  firebarrel: [16, 26, g => { rect(g, '#f2c53d', 4, 2, 3, 8); rect(g, '#ee7b30', 7, 0, 3, 10); rect(g, '#f2c53d', 10, 4, 2, 6); rect(g, '#ffe7a3', 7, 5, 2, 4); box(g, '#5f5a5a', 2, 9, 12, 16); rect(g, '#7c7575', 3, 14, 10, 1); rect(g, '#7c7575', 3, 19, 10, 1); rect(g, '#b86a3a', 4, 16, 3, 2); }],
  goo: [30, 14, g => { ell(g, '#4f7a2a', 13, 7, 12, 6); ell(g, '#8fe05a', 13, 6, 10, 4); ell(g, '#8fe05a', 25, 9, 4, 3); ell(g, '#d6ff9a', 10, 5, 3, 1); }],
  litter: [28, 14, g => { for (const [x, y, c] of [[2, 3, '#e9dcc0'], [12, 8, '#fffaf0'], [20, 2, '#d9cdb4'], [8, 1, '#b86a5a']] as const) { rect(g, INK, x, y, 7, 5); rect(g, c, x + 1, y + 1, 5, 3); } }],
  tipped: [24, 18, g => { rect(g, INK, 2, 4, 18, 11); for (let x = 3; x < 19; x += 3) rect(g, '#b9c4cc', x, 5, 2, 9); rect(g, '#e0483e', 18, 2, 4, 3); ell(g, INK, 5, 3, 3, 3); ell(g, INK, 14, 3, 3, 3); }],
  foldmap: [20, 16, g => { box(g, '#f4ead0', 0, 2, 20, 13); rect(g, '#8fb565', 2, 4, 5, 9); rect(g, '#6cc3da', 8, 4, 4, 9); rect(g, '#8fb565', 13, 4, 5, 9); rect(g, '#c9bb9c', 7, 3, 1, 11); rect(g, '#c9bb9c', 12, 3, 1, 11); rect(g, '#d8372f', 14, 6, 3, 1); rect(g, '#d8372f', 15, 5, 1, 3); rect(g, '#f2c53d', 3, 9, 8, 1); }],
  chest: [28, 24, g => { box(g, '#8a5a32', 0, 8, 28, 16); box(g, '#a8703f', 0, 0, 28, 10); for (const x of [4, 21]) rect(g, '#f2c53d', x, 1, 3, 22); box(g, '#f2c53d', 11, 7, 6, 7); rect(g, INK, 13, 9, 2, 3); }],
  chestopen: [28, 28, g => { box(g, '#8a5a32', 0, 0, 28, 10); rect(g, '#3a2a20', 2, 2, 24, 6); box(g, '#2a1f2d', 0, 9, 28, 6); box(g, '#8a5a32', 0, 14, 28, 14); for (const x of [4, 21]) rect(g, '#f2c53d', x, 15, 3, 12); }],
  torch: [10, 26, g => { rect(g, INK, 3, 11, 4, 15); rect(g, '#7a4a2c', 4, 12, 2, 13); ell(g, '#ee7b30', 5, 7, 4, 6); ell(g, '#f7e08a', 5, 8, 2, 4); }],
  goldloom: [56, 44, g => { box(g, '#f2c53d', 0, 0, 6, 44); box(g, '#f2c53d', 50, 0, 6, 44); box(g, '#f7e08a', 0, 4, 56, 6); box(g, '#d9a520', 0, 32, 56, 8); for (let x = 8; x < 49; x += 3) rect(g, '#fffaf0', x, 10, 1, 22); rect(g, '#b02a28', 8, 24, 41, 8); sign(g, 'BLESS', 28, 25, '#fffaf0'); }],
  cushionstand: [26, 30, g => { box(g, '#e9dcc0', 4, 12, 18, 18); box(g, '#f4ecd8', 1, 10, 24, 5); ell(g, INK, 13, 8, 12, 5); ell(g, '#8c2f5a', 13, 7, 11, 4); ell(g, '#6d2346', 13, 7, 5, 2); }],
  jars: [44, 26, g => { box(g, '#7a4a2c', 0, 18, 44, 8); for (let i = 0; i < 4; i++) { box(g, '#bfe3da', 2 + i * 10, 4 - i % 2 * 2, 9, 15 + i % 2 * 2); rect(g, '#e0a860', 4 + i * 10, 11 - i * 2, 5, 7 + i * 2); rect(g, '#51505f', 2 + i * 10, 2 - i % 2 * 2, 9, 3); } }],
  pipes: [64, 40, g => { for (const [y, c] of [[2, '#b5652b'], [14, '#8a94a0'], [26, '#b5652b']] as const) { box(g, c, 0, y, 64, 8); rect(g, '#ffffff44', 1, y + 2, 62, 2); for (const x of [12, 44]) box(g, c, x, y - 2, 6, 12); } ell(g, INK, 31, 18, 8, 8); ell(g, '#d8372f', 31, 18, 7, 7); ell(g, INK, 31, 18, 3, 3); }],
  moose: [40, 44, g => { box(g, '#7a4a2c', 4, 20, 32, 16); for (const x of [6, 28]) box(g, '#5d3c28', x, 34, 6, 10); box(g, '#8a5a3c', 0, 10, 16, 14); for (const x of [0, 10]) { rect(g, '#e9dcc0', x, 2, 2, 9); rect(g, '#e9dcc0', x - 2, 2, 8, 2); rect(g, '#e9dcc0', x + 4, 0, 2, 4); } rect(g, '#fffaf0', 4, 14, 3, 3); rect(g, INK, 5, 15, 1, 1); rect(g, INK, 1, 20, 5, 1); }],
  clockcase: [20, 50, g => { box(g, '#5d3c28', 0, 4, 20, 46); box(g, '#7a4a2c', 2, 0, 16, 8); ell(g, '#fffaf0', 10, 14, 6, 6); rect(g, INK, 10, 10, 1, 5); rect(g, INK, 10, 14, 4, 1); box(g, '#2a1f2d', 5, 24, 10, 20); ell(g, '#f2c53d', 10, 38, 3, 3); rect(g, '#f2c53d', 10, 25, 1, 12); }],
  hedge: [16, 18, g => { box(g, '#2f6b3a', 0, 0, 16, 18); rect(g, '#4b9350', 1, 1, 14, 7); for (let i = 0; i < 9; i++) rect(g, i % 2 ? '#74b552' : '#24533a', 2 + rnd() * 11 | 0, 2 + rnd() * 13 | 0, 2, 1); }],
  topiary: [18, 32, g => { box(g, '#b84a32', 4, 24, 10, 8); for (const [y, r] of [[18, 8], [9, 6], [3, 3]]) { ell(g, INK, 9, y, r, r); ell(g, '#3f8048', 9, y, r - 1, r - 1); rect(g, '#74b552', 6, y - 2, 3, 2); } }],
  urn: [16, 22, g => { box(g, '#d8d1c1', 3, 9, 10, 9); box(g, '#b9b2a4', 1, 17, 14, 5); ell(g, '#f26d85', 8, 5, 6, 4); ell(g, '#4b9350', 8, 8, 6, 2); }],
  pool: [72, 44, g => { ell(g, INK, 36, 24, 36, 20); ell(g, '#e8e2d4', 36, 23, 35, 19); ell(g, '#3f93b5', 36, 24, 28, 14); ell(g, '#6cc3da', 36, 26, 20, 8); for (const [x, y] of [[20, 24], [46, 28], [34, 18]]) { ell(g, '#469048', x, y, 5, 2); rect(g, '#f7a8c0', x - 1, y - 2, 3, 2); } }],
  volleynet: [70, 24, g => { rect(g, INK, 0, 0, 3, 24); rect(g, INK, 67, 0, 3, 24); rect(g, '#fffaf0', 3, 2, 64, 2); for (let x = 5; x < 67; x += 4) rect(g, '#fffaf0aa', x, 4, 1, 8); for (let y = 6; y < 13; y += 3) rect(g, '#fffaf0aa', 3, y, 64, 1); }],
  tennisnet: [62, 14, g => { rect(g, INK, 0, 0, 2, 14); rect(g, INK, 60, 0, 2, 14); rect(g, '#fffaf0', 2, 2, 58, 2); rect(g, '#2a1f2d88', 2, 4, 58, 8); }],
  soccergoal: [22, 42, g => { rect(g, '#fffaf0', 0, 0, 3, 42); rect(g, '#fffaf0', 0, 0, 22, 2); rect(g, '#fffaf0', 19, 0, 2, 36); for (let y = 4; y < 40; y += 4) rect(g, '#ffffff77', 3, y, 17, 1); for (let x = 5; x < 20; x += 4) rect(g, '#ffffff77', x, 2, 1, 36); }],
  goalpost: [10, 60, g => { rect(g, INK, 3, 30, 4, 30); rect(g, '#f2c53d', 4, 30, 2, 29); rect(g, '#f2c53d', 0, 4, 2, 27); rect(g, '#f2c53d', 8, 0, 2, 31); rect(g, '#f2c53d', 0, 29, 10, 2); }],
  bleachers: [176, 40, g => { box(g, '#8a94a0', 0, 0, 176, 40); for (let y = 2; y < 38; y += 9) { rect(g, '#c9d2d8', 1, y, 174, 4); rect(g, '#69707a', 1, y + 4, 174, 3); } for (const x of [44, 88, 132]) rect(g, '#51505f', x - 3, 1, 6, 38); }],
  scoreboard: [72, 50, g => { rect(g, INK, 12, 34, 4, 16); rect(g, INK, 56, 34, 4, 16); box(g, '#1f2a36', 0, 0, 72, 36); sign(g, 'HOME', 18, 4, '#fffaf0'); sign(g, 'AWAY', 54, 4, '#fffaf0'); box(g, '#0d1218', 8, 12, 20, 14); box(g, '#0d1218', 44, 12, 20, 14); rect(g, '#ee7b30', 14, 14, 3, 10); rect(g, '#ee7b30', 20, 14, 3, 10); rect(g, '#ee7b30', 50, 14, 8, 2); rect(g, '#ee7b30', 50, 22, 8, 2); rect(g, '#ee7b30', 50, 14, 2, 10); rect(g, '#ee7b30', 56, 14, 2, 10); }],
  floodlight: [26, 70, g => { rect(g, INK, 11, 16, 4, 54); rect(g, '#8a94a0', 12, 16, 2, 53); box(g, '#51505f', 0, 0, 26, 17); for (const x of [2, 10, 18]) for (const y of [2, 9]) rect(g, '#fff7d0', x, y, 6, 5); }],
  ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => ['easel' + i, [26, 36, (g: Ctx) => {
    rect(g, INK, 4, 20, 2, 16); rect(g, INK, 20, 20, 2, 16); box(g, '#f2c53d', 0, 0, 26, 24); rect(g, ['#5d8fd0', '#f7e08a', '#2a1f2d', '#fffaf0', '#d86a5a'][i], 3, 3, 20, 18);
    if (i === 0) { rect(g, '#74b552', 3, 15, 20, 6); ell(g, '#f2c53d', 17, 8, 3, 3); rect(g, '#b8452f', 6, 11, 6, 5); } // a farm
    if (i === 1) for (let k = 0; k < 4; k++) rect(g, ['#b02a28', '#3b6fc0', '#2a1f2d', '#b02a28'][k], 4 + k * 5, 5 + k * 3, 4, 14 - k * 3); // "Parking, 5 p.m."
    if (i === 2) { ell(g, '#fffaf0', 13, 9, 5, 5); ell(g, '#2a1f2d', 15, 8, 4, 4); rect(g, '#57407c', 3, 17, 20, 4); } // a moon
    if (i === 3) { ell(g, '#4b9350', 13, 14, 2, 6); for (const [x, y] of [[10, 8], [16, 8], [13, 5], [13, 10]]) ell(g, '#f26d85', x, y, 3, 3); ell(g, '#f2c53d', 13, 8, 2, 2); } // a camellia
    if (i === 4) { rect(g, '#f7a8c0', 10, 10, 8, 8); for (let k = 0; k < 4; k++) rect(g, '#f7a8c0', 10 + k * 2, 5 + k % 2, 1, 6); rect(g, '#f7a8c0', 7, 12, 3, 2); } // an empty hand
  }]])) as Record<string, [number, number, (g: Ctx) => void]>,
  musicstand: [12, 18, g => { box(g, '#2a1f2d', 0, 0, 12, 8); rect(g, '#fffaf0', 2, 2, 8, 4); rect(g, INK, 5, 8, 2, 8); rect(g, INK, 2, 16, 8, 2); }],
  cello: [12, 24, g => { rect(g, '#5d3c28', 5, 0, 2, 11); ell(g, INK, 6, 12, 5, 4); ell(g, INK, 6, 19, 6, 5); ell(g, '#b5652b', 6, 12, 4, 3); ell(g, '#b5652b', 6, 19, 5, 4); rect(g, '#2a1f2d', 5, 10, 2, 10); }],
  piano: [52, 34, g => { ell(g, INK, 30, 12, 22, 12); box(g, INK, 0, 10, 50, 14); ell(g, '#3a3346', 30, 12, 20, 10); rect(g, '#fffaf0', 3, 18, 44, 4); for (let x = 5; x < 46; x += 4) rect(g, INK, x, 18, 2, 2); for (const x of [4, 44]) rect(g, INK, x, 24, 3, 10); }],
  ball: [6, 6, g => { ell(g, INK, 3, 3, 3, 3); ell(g, '#fffaf0', 3, 3, 2, 2); }],
  tennisball: [4, 4, g => { ell(g, '#d8f04a', 2, 2, 2, 2); }],
  shadow: [14, 6, g => ell(g, '#00000044', 7, 3, 7, 3)],
  ripple: [18, 8, g => { ell(g, '#dff8ff', 9, 4, 9, 4); g.globalCompositeOperation = 'destination-out'; ell(g, '#000', 9, 4, 7, 2); }],
  bubble: [14, 15, g => { box(g, '#fffdf2', 0, 0, 14, 11); rect(g, INK, 5, 11, 4, 1); rect(g, '#fffdf2', 6, 10, 2, 2); rect(g, INK, 6, 12, 2, 1); for (const x of [3, 6, 9]) rect(g, INK, x, 5, 2, 2); }],
};
function pigeon() {
  const [c, g] = canvas(36, 10);
  for (let f = 0; f < 3; f++) {
    const x = f * 12;
    rect(g, '#77808f', x + 2, 4, 7, 4); rect(g, '#5a9a8a', x + 7, f === 1 ? 4 : 2, 3, 3); rect(g, INK, x + 9, f === 1 ? 5 : 3, 1, 1); rect(g, '#ee9a3a', x + 10, f === 1 ? 6 : 4, 1, 1);
    if (f < 2) { rect(g, '#c96a5a', x + 4, 8, 1, 2); rect(g, '#c96a5a', x + 6, 8, 1, 2); rect(g, '#555d6b', x + 1, 5, 4, 2); } else rect(g, '#a9b2c0', x + 3, 0, 3, 5);
  }
  return c;
}

function raccoon() {
  const [c, g] = canvas(66, 22);
  for (let f = 0; f < 3; f++) {
    const x = f * 22, up = f === 2 ? 1 : 0;
    for (let i = 0; i < 4; i++) box(g, i % 2 ? '#3a3540' : '#9a94a0', x + i * 2, 8 + i - up, 4, 5);
    box(g, '#8a8490', x + 6, 10 - up, 10, 8); box(g, '#a9a3ae', x + 12, 6 - up, 9, 8); rect(g, INK, x + 13, 9 - up, 7, 2); rect(g, '#fff7b0', x + 15, 9 - up, 1, 1); rect(g, '#fff7b0', x + 18, 9 - up, 1, 1); rect(g, INK, x + 13, 4 - up, 2, 2); rect(g, INK, x + 18, 4 - up, 2, 2);
    rect(g, INK, x + (f === 1 ? 9 : 7), 18, 2, 3); rect(g, INK, x + (f === 1 ? 12 : 14), 18, 2, 3);
  }
  return c;
}
function goose() {
  const [c, g] = canvas(66, 22);
  for (let f = 0; f < 3; f++) {
    const x = f * 22, low = f === 1 ? 6 : 0;
    ell(g, INK, x + 8, 13, 8, 5); ell(g, '#a08a6c', x + 8, 13, 7, 4); rect(g, '#f4ead0', x + 2, 14, 5, 2);
    box(g, INK, x + 13, 3 + low, 4, 11 - low); box(g, INK, x + 13, 1 + low, 7, 5); rect(g, '#fff', x + 14, 4 + low, 3, 1); rect(g, '#ee9a3a', x + 19, 3 + low, 3, 2);
    if (f < 2) { rect(g, '#ee9a3a', x + 6, 18, 2, 3); rect(g, '#ee9a3a', x + 10, 18, 2, 3); } else { box(g, '#c4ad8a', x + 3, 1, 8, 11); }
  }
  return c;
}
/** Everyone at the lodge: staff in uniform, and guests, most of whom have given in and put on the ears. */
const CREW = 'paige valet poolguard guard snack prizes starter lanes buffet grill sweets gifts swim candy house laundry pumps chef break crew0 crew1 folder tech dj'.split(' '), BARE = ['poolguard', 'guard', 'chef', 'putter', 'dad', 'guest2'];
function stranger(id: string): Look {
  const L = randomLook(id), who = id.slice(3); if (!id.startsWith('gw-')) return L;
  if (who === 'dj') return { skin: '#6b7482', hair: '#4a5160', shirt: '#1d1822', pants: '#2a2440', ears: true, wolf: true };
  if (who === 'mascot' || who === 'wolfy') { const suit = { shirt: '#8d97a5', pants: '#7d8796', wolf: true, ears: true }; return who === 'wolfy' ? { ...L, ...suit, wolf: undefined, hat: undefined, bun: undefined } : { skin: '#b9c1cc', hair: '#8d97a5', ...suit }; }
  if (/^(milo|kid|twins|bowler|teen|pup\d)$/.test(who)) { L.beard = undefined; if (L.hair === '#c9c3cc') L.hair = '#7a3b1e'; }
  const crew = CREW.includes(who), ears = !BARE.includes(who);
  return { ...L, ears, crew, ...(ears ? { hat: undefined, bun: undefined } : {}), ...(crew ? { shirt: who.endsWith('guard') ? '#d0392f' : '#2f6b4a', pants: who.endsWith('guard') ? '#2b4a6b' : '#b89a68', skirt: undefined, apron: ['chef', 'buffet', 'grill', 'sweets'].includes(who) ? '#fffaf0' : undefined } : {}) };
}
/** Someone to stand behind each counter. The same id always gets the same outfit. */
function randomLook(id: string): Look {
  let h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);
  const pick = <T,>(a: T[]) => { h = (h * 1103515245 + 12345) >>> 0; return a[(h >>> 8) % a.length]; };
  return {
    skin: pick(['#f3cfae', '#e2a67e', '#b77a52', '#8a5a3c', '#6f4630']), hair: pick(['#2f2026', '#7a3b1e', '#b5652b', '#d9b25a', '#c9c3cc']),
    shirt: pick(['#5d8fd0', '#e0483e', '#4f9a4a', '#f2c53d', '#b565b8', '#3aa6a0', '#f4ead0']), pants: pick(['#3b5b9a', '#57407c', '#6d4426', '#3f4a5c']),
    glasses: pick([true, false, false]), bun: pick([true, false]), apron: pick(['#fff7e2', undefined, undefined]),
  };
}

// ---------- Holiday decorations ----------
const star = (g: Ctx, c: string, x: number, y: number) => { rect(g, c, x + 3, y, 2, 8); rect(g, c, x, y + 2, 8, 2); rect(g, c, x + 1, y + 4, 6, 2); rect(g, c, x + 1, y + 6, 2, 2); rect(g, c, x + 5, y + 6, 2, 2); };
const heart = (g: Ctx, c: string, x: number, y: number) => { rect(g, c, x, y + 1, 8, 3); rect(g, c, x + 1, y, 2, 1); rect(g, c, x + 5, y, 2, 1); rect(g, c, x + 1, y + 4, 6, 1); rect(g, c, x + 2, y + 5, 4, 1); rect(g, c, x + 3, y + 6, 2, 1); };
const clover = (g: Ctx, c: string, x: number, y: number) => { for (const [a, b] of [[2, 0], [0, 3], [4, 3]]) rect(g, c, x + a, y + b, 4, 3); rect(g, c, x + 3, y + 5, 1, 3); };
const mask = (g: Ctx, c: string, x: number, y: number) => { rect(g, c, x, y + 2, 8, 4); rect(g, INK, x + 1, y + 3, 2, 1); rect(g, INK, x + 5, y + 3, 2, 1); rect(g, '#f2c53d', x + 3, y, 2, 2); };
const usflag = (g: Ctx, x: number, y: number, w: number, h: number) => { rect(g, INK, x - 1, y - 1, w + 2, h + 2); for (let i = 0; i < h; i++) rect(g, i % 2 ? '#fffaf0' : '#d8372f', x, y + i, w, 1); rect(g, '#3b5b9a', x, y, w * .45 | 0, h * .55 | 0); };
const yard = (icon: (g: Ctx, c: string, x: number, y: number) => void, c: string, bg: string): [number, number, (g: Ctx) => void] => [18, 24, g => { rect(g, INK, 7, 14, 4, 10); rect(g, '#9a6238', 8, 14, 2, 9); box(g, bg, 0, 0, 18, 15); icon(g, c, 5, 4); }];
const DECOR: Record<string, [number, number, (g: Ctx) => void]> = {
  'sign-star': yard(star, '#f2c53d', '#3b3560'), 'sign-heart': yard(heart, '#e0486a', '#fff0f4'), 'sign-clover': yard(clover, '#2f8f4a', '#eaf7e4'), 'sign-mask': yard(mask, '#6a3fa0', '#f7e8b0'),
  xmastree: [26, 42, g => {
    box(g, '#7a5236', 10, 34, 6, 8);
    for (const [y, w] of [[6, 12], [14, 18], [22, 24]]) for (let i = 0; i < 13; i++) { const k = Math.max(2, Math.round(w * (i + 2) / 14)); rect(g, INK, 13 - k / 2 - 1, y + i, k + 2, 1); rect(g, i > 9 ? '#24533a' : '#33804a', 13 - k / 2, y + i, k, 1); }
    ['#f2c53d', '#d8372f', '#5d8fd0', '#f26d85', '#fffaf0'].forEach((c, i) => { for (const [x, y] of [[11, 13], [15, 16], [8, 22], [17, 24], [12, 27], [5, 31], [19, 32], [13, 19]].filter((_, k) => k % 5 === i)) rect(g, c, x, y, 2, 2); });
    star(g, '#f2c53d', 9, 0); }],
  menorah: [34, 32, g => { const c = '#e0b040'; rect(g, INK, 15, 12, 4, 18); rect(g, c, 16, 12, 2, 18); box(g, c, 9, 28, 16, 4); for (let i = 0; i < 9; i++) { const x = 1 + i * 4, top = i === 4 ? 7 : 11; rect(g, c, x, top + 4, 1, 12 - Math.abs(i - 4) * 2); rect(g, '#fffaf0', x - 0, top, 1, 4); rect(g, '#ee7b30', x, top - 3, 1, 3); rect(g, '#f7e08a', x, top - 2, 1, 1); } rect(g, c, 1, 18, 33, 1); rect(g, c, 5, 21, 25, 1); rect(g, c, 9, 24, 17, 1); }],
  kinara: [32, 26, g => { box(g, '#7a5236', 1, 18, 30, 8); box(g, '#9a6238', 5, 14, 22, 6); ['#c8372f', '#c8372f', '#c8372f', '#2a1f2d', '#3f8f4a', '#3f8f4a', '#3f8f4a'].forEach((c, i) => { rect(g, c, 4 + i * 4, 6, 2, 12); rect(g, '#f7e08a', 4 + i * 4, 3, 2, 3); rect(g, '#ee7b30', 4 + i * 4, 5, 2, 1); }); }],
  lantern: [16, 30, g => { rect(g, INK, 7, 18, 2, 12); rect(g, '#f2c53d', 5, 1, 6, 2); ell(g, INK, 8, 10, 8, 8); ell(g, '#d8372f', 8, 10, 7, 7); rect(g, '#f26d50', 4, 5, 2, 10); rect(g, '#a82a24', 10, 5, 2, 10); rect(g, '#f2c53d', 5, 17, 6, 2); }],
  egg: [16, 20, g => { ell(g, INK, 8, 11, 8, 9); ell(g, '#f7a8c0', 8, 11, 7, 8); rect(g, '#fffaf0', 2, 8, 12, 2); for (let x = 2; x < 14; x += 4) rect(g, '#5d8fd0', x, 12, 2, 2); rect(g, '#f7e08a', 3, 15, 10, 2); }],
  flagpole: [26, 46, g => { rect(g, INK, 3, 2, 4, 44); rect(g, '#d7dde2', 4, 3, 2, 42); box(g, '#f2c53d', 2, 0, 6, 4); usflag(g, 8, 5, 17, 11); }],
  pumpkin: [20, 18, g => { ell(g, INK, 10, 11, 10, 7); ell(g, '#ee7b30', 10, 11, 9, 6); rect(g, '#c95f1c', 6, 6, 1, 10); rect(g, '#c95f1c', 13, 6, 1, 10); rect(g, '#4d7a35', 9, 1, 3, 5); rect(g, '#f7e08a', 5, 9, 3, 2); rect(g, '#f7e08a', 12, 9, 3, 2); rect(g, '#f7e08a', 6, 13, 8, 2); rect(g, '#ee7b30', 9, 13, 2, 1); }],
  haybale: [30, 22, g => { box(g, '#d9b25a', 0, 6, 30, 16); for (let i = 0; i < 20; i++) rect(g, '#b8903a', 2 + rnd() * 24 | 0, 8 + rnd() * 11 | 0, 3, 1); rect(g, '#8a5a3c', 8, 7, 1, 14); rect(g, '#8a5a3c', 21, 7, 1, 14); ell(g, INK, 10, 5, 5, 4); ell(g, '#ee7b30', 10, 5, 4, 3); ell(g, INK, 20, 5, 4, 4); ell(g, '#c9552f', 20, 5, 3, 3); }],
  diya: [20, 14, g => { ell(g, INK, 10, 9, 10, 5); ell(g, '#c9552f', 10, 9, 9, 4); ell(g, '#f2a03d', 10, 7, 7, 2); rect(g, '#ee7b30', 9, 1, 3, 5); rect(g, '#f7e08a', 10, 2, 1, 4); }],
  snowman: [18, 26, g => { ell(g, INK, 9, 19, 9, 7); ell(g, '#f4faff', 9, 19, 8, 6); ell(g, INK, 9, 9, 6, 6); ell(g, '#f4faff', 9, 9, 5, 5); rect(g, INK, 7, 8, 1, 1); rect(g, INK, 11, 8, 1, 1); rect(g, '#ee7b30', 9, 10, 4, 1); rect(g, INK, 4, 3, 11, 2); rect(g, INK, 6, 0, 7, 3); rect(g, '#d8372f', 4, 13, 10, 2); }],
  lampflag: [14, 9, g => usflag(g, 1, 1, 12, 7)],
  lampwreath: [12, 12, g => { ell(g, INK, 6, 6, 6, 6); ell(g, '#33804a', 6, 6, 5, 5); g.globalCompositeOperation = 'destination-out'; ell(g, '#000', 6, 6, 2, 2); g.globalCompositeOperation = 'source-over'; rect(g, '#d8372f', 4, 9, 4, 2); rect(g, '#d8372f', 2, 4, 1, 1); rect(g, '#d8372f', 9, 5, 1, 1); }],
};
/** Triangles of bunting, or a sagging string of bulbs, sized to a storefront. */
export function bunting(w: number, colors: string[], bulbs: boolean): HTMLCanvasElement {
  const [c, g] = canvas(w, 14);
  for (let x = 0; x < w; x++) { const sag = Math.round(Math.sin((x % 32) / 32 * Math.PI) * 4); rect(g, INK, x, sag, 1, 1);
    if (bulbs ? x % 5 === 2 : x % 8 === 1) { const col = colors[(x / (bulbs ? 5 : 8) | 0) % colors.length]; if (bulbs) { rect(g, col, x, sag + 1, 2, 3); rect(g, '#ffffffcc', x, sag + 1, 1, 1); } else for (let i = 0; i < 6; i++) rect(g, col, x + i / 2, sag + 1 + i, 6 - i, 1); } }
  return c;
}
function float(h: Holiday, front: boolean) {
  const [c, g] = canvas(front ? 30 : 48, 38), w = c.width, [a, b, d] = [h.colors[0], h.colors[1], h.colors[2] ?? h.colors[0]];
  box(g, a, 0, 20, w, 14); for (let x = 2; x < w - 4; x += 6) for (let i = 0; i < 5; i++) rect(g, (x / 6 | 0) % 2 ? b : d, x + i / 2, 21 + i, 5 - i, 1);
  for (const x of [8, w - 8]) { ell(g, INK, x, 34, 4, 4); ell(g, '#b9b2a4', x, 34, 2, 2); }
  const deco = DECOR[h.display]; const [t, tg] = canvas(deco[0], deco[1]); deco[2](tg); const k = Math.min(deco[1], 22); g.drawImage(t, 0, 0, deco[0], k, (w - deco[0]) / 2 | 0, 21 - k, deco[0], k);
  return c;
}
const COSTUMES: Record<string, Look> = {
  kid0: { skin: '#f4f1ea', hair: '#f4f1ea', shirt: '#f4f1ea', pants: '#f4f1ea', skirt: true }, kid1: { skin: '#7fb35a', hair: '#2a1f2d', shirt: '#4a3560', pants: '#4a3560', hat: '#3a2a50', skirt: true },
  kid2: { skin: '#e2a67e', hair: '#ee7b30', shirt: '#ee7b30', pants: '#4d7a35', hat: '#4d7a35' }, kid3: { skin: '#c9d6e0', hair: '#1f1b2e', shirt: '#2a1f2d', pants: '#2a1f2d' },
  santa: { skin: '#f0c4a0', hair: '#f4f1ea', shirt: '#d8372f', pants: '#d8372f', hat: '#d8372f', beard: '#fffaf0' }, bunny: { skin: '#fffaf0', hair: '#f4e6ee', shirt: '#f7a8c0', pants: '#f4e6ee' },
  zombie0: { skin: '#8fb06a', hair: '#3a4030', shirt: '#7c8f9c', pants: '#4a4a55' }, zombie1: { skin: '#9dbb78', hair: '#6b5a3a', shirt: '#a86a5a', pants: '#4f5a48', bun: true },
  zombie2: { skin: '#84a562', hair: '#d8d3c4', shirt: '#8a6a94', pants: '#5a5148', glasses: true }, zombie3: { skin: '#a3bf80', hair: '#2f2f2a', shirt: '#b9a86a', pants: '#57604f', beard: '#4a4a3a' },
  zombie4: { skin: '#93b56c', hair: '#8a4a2a', shirt: '#ff8a4a', pants: '#2f3a55', hat: '#ff8a4a' }, zombie5: { skin: '#7f9f5c', hair: '#2a2a2a', shirt: '#b02a28', pants: '#e9e2d0', hat: '#b02a28' },
  band: { skin: '#b77a52', hair: '#2f2026', shirt: '#d8372f', pants: '#fffaf0', hat: '#d8372f' },
};

/** Planks over the windows and a hand-painted sign, for when the neighbors are hungry. */
export function boards(b: Building, words?: string): HTMLCanvasElement {
  const W = b.w * 16, [c, g] = canvas(W, 46), mid = W / 2, span = Math.min(mid - 18, 56);
  for (const x0 of [mid - 13 - span, mid + 13]) for (const [i, tilt] of [[0, 2], [1, -2], [2, 1]] as const) for (let x = 2; x < span - 2; x++) { const y = 20 + i * 8 + Math.round((x / span - .5) * tilt * 2); rect(g, INK, x0 + x, y - 1, 1, 7); rect(g, i % 2 ? '#a9764a' : '#b98656', x0 + x, y, 1, 5); if (x === 5 || x === span - 6) rect(g, '#5a4636', x0 + x, y + 2, 1, 1); }
  if (words) { const w = signWidth(words) + 8, x = Math.max(0, mid - w / 2); rect(g, INK, x - 1, 2, w + 2, 12); rect(g, '#e9dcc0', x, 3, w, 10); sign(g, words, mid, 5, '#b02a28'); }
  return c;
}
/** What the player has on. Every piece shows, so finding things changes how you look. */
export interface Outfit { top?: 'coat' | 'raincoat'; hood?: boolean; waders?: boolean; skates?: boolean; hat?: boolean; crest?: boolean; whistle?: boolean; crowbar?: boolean; ears?: boolean; plush?: boolean; shades?: boolean; fins?: boolean; swim?: boolean; light?: 'lantern' | 'flashlight' }
export function wearing(o: Outfit): HTMLCanvasElement {
  const [c, g] = canvas(16 * 9, 24), L: Look = { ...PEOPLE.hero }, rain = o.top === 'raincoat', yellow = '#f2c53d';
  if (o.top === 'coat') L.shirt = '#2f8f83'; if (rain) L.shirt = yellow; if (o.waders) L.pants = '#6b7f45'; if (o.hood) L.hair = yellow; if (o.hat) L.hat = '#fffaf0'; if (o.swim) { L.shirt = '#2f8fb0'; L.pants = '#ee7b30'; }
  for (let d = 0; d < 3; d++) for (let f = 0; f < 3; f++) {
    const x = (d * 3 + f) * 16, y = f ? 1 : 0, side = d === 2, front = d === 0;
    if (o.crowbar && side) rect(g, INK, x + 2, y + 8, 3, 12);
    person(g, x, d, f, L);
    if (o.top === 'coat') { for (let i = side ? 5 : 4; i < (side ? 11 : 12); i++) rect(g, i % 2 ? '#fff0c8' : '#f2c53d', x + i, y + 14, 1, 1); if (!side) rect(g, '#1f6b62', x + 5, y + 12, 6, 1); }
    if (rain) { box(g, yellow, x + (side ? 4 : 3), y + 15, side ? 8 : 10, 5); if (front) rect(g, '#a8761c', x + 8, y + 13, 1, 6); rect(g, '#d9a428', x + (side ? 5 : 4), y + 18, side ? 6 : 8, 1); }
    if (o.waders && !rain) for (const i of side ? [7] : [5, 10]) rect(g, '#6b7f45', x + i, y + 12, 1, 5);
    if (o.hat) { rect(g, '#24345c', x + 4, y + 4, 8, 1); rect(g, INK, x + (side ? 4 : 2), y + 5, 12, 1); if (front) rect(g, yellow, x + 7, y + 3, 2, 2); }
    if (o.whistle && d !== 1) { rect(g, '#fffaf0', x + (side ? 9 : 7), y + 12, 2, 1); rect(g, '#b9c4cc', x + (side ? 9 : 7), y + 13, 2, 1); }
    if (o.crest && d !== 1) { rect(g, INK, x + (side ? 8 : 9), y + 12, 3, 3); rect(g, '#ffd84a', x + (side ? 9 : 10), y + 13, 1, 1); rect(g, '#ffd84a', x + (side ? 8 : 9), y + 12, 2, 1); }
    if (o.crowbar && d === 1) { for (let i = 0; i < 8; i++) { rect(g, INK, x + 4 + i, y + 18 - i, 3, 2); } for (let i = 0; i < 8; i++) rect(g, '#d0392f', x + 5 + i, y + 18 - i, 1, 1); rect(g, '#d0392f', x + 11, y + 10, 1, 1); }
    if (o.crowbar && side) rect(g, '#d0392f', x + 3, y + 9, 1, 10);
    if (o.crowbar && front) { rect(g, INK, x + 1, y + 8, 3, 13); rect(g, '#d0392f', x + 2, y + 9, 1, 11); rect(g, '#d0392f', x + 3, y + 9, 1, 1); }
    if (o.light && d !== 1) { const i = x + (side ? 10 : 12), lamp = o.light === 'lantern'; rect(g, INK, i, y + 15, 4, 5); rect(g, lamp ? '#ffe7a3' : '#9aa7b0', i + 1, y + 16, 2, 3); if (!lamp) rect(g, '#ffe7a3', i + 1, y + 18, 2, 1); }
    if (o.swim) { if (front) rect(g, '#fffaf0', x + 6, y + 13, 4, 1); if (o.fins) for (const i of side ? [5, 9] : [3, 9]) { rect(g, INK, x + i - 1, 21, 6, 3); rect(g, '#f2c53d', x + i, 22, 4, 1); } }
    if (o.shades && d !== 1) { rect(g, INK, x + (side ? 8 : 4), y + 8, side ? 5 : 8, 2); rect(g, '#8fbdea', x + (side ? 10 : 5), y + 8, 1, 1); if (front) rect(g, '#8fbdea', x + 9, y + 8, 1, 1); }
    if (o.ears) for (const i of side ? [5] : [3, 10]) { rect(g, INK, x + i, y, 4, 5); rect(g, '#8d97a5', x + i + 1, y + 1, 2, 4); if (d !== 1) rect(g, '#f0b8c4', x + i + 1, y + 2, 1, 2); }
    if (o.plush) { const i = x + (side ? 3 : 11), k = y + 8; rect(g, INK, i, k, 5, 6); rect(g, '#aab3bf', i + 1, k + 1, 3, 4); rect(g, INK, i, k - 1, 1, 2); rect(g, INK, i + 4, k - 1, 1, 2); if (d !== 1) rect(g, INK, i + 1, k + 2, 1, 1), rect(g, INK, i + 3, k + 2, 1, 1); }
    // Wheels go on last, under both boots
    if (o.skates) for (const i of side ? (f ? [f === 1 ? 4 : 3, f === 1 ? 9 : 6] : [5, 8]) : [4, 8]) { rect(g, '#fffaf0', x + i, 21, 4, 1); rect(g, INK, x + i, 22, 4, 2); rect(g, '#ff6fa0', x + i, 23, 1, 1); rect(g, '#ff6fa0', x + i + 3, 23, 1, 1); }
  }
  return c;
}
export function makeArt(t: Phaser.Textures.TextureManager, extras: string[], season: Season, holidays: Holiday[]) {
  for (const [k, [w, h, draw]] of Object.entries(DECOR)) { const [c, g] = canvas(w, h); draw(g); t.addCanvas(k, c); }
  if (holidays[0]) { t.addCanvas('float0', float(holidays[0], false)); t.addCanvas('float1', float(holidays[0], true)); }
  for (const [k, look] of [...Object.entries(PEOPLE), ...Object.entries(COSTUMES), ...extras.map(id => [id, stranger(id)] as const)]) {
    const [c, g] = canvas(16 * 9, 24);
    for (let d = 0; d < 3; d++) for (let f = 0; f < 3; f++) { const o = (d * 3 + f) * 16; person(g, o, d, f, look); if (k.startsWith('zombie')) { const y = 13 + (f ? 1 : 0); if (d === 2) { box(g, look.skin, o + 10, y, 6, 3); rect(g, look.shirt, o + 9, y + 1, 3, 1); } else if (d === 0) for (const x of [2, 11]) box(g, look.skin, o + x, y, 3, 6); if (d !== 1) rect(g, '#e9f0b0', o + (d ? 10 : 5), 8 + (f ? 1 : 0), 1, 1); } }
    const tx = t.addCanvas(k, c)!;
    for (let i = 0; i < 9; i++) tx.add(i, 0, i * 16, 0, 16, 24);
  }
  const sets = [simple, LODGE_ART, NEON_ART, { masonjars: JARS }, ODDS, Object.fromEntries(Object.entries(EXHIBITS).map(([k, e]) => ['ex-' + k, [e.w ?? 52, e.h ?? 54, e.draw] as const])), Object.fromEntries(Object.entries(CARRY_ART).map(([k, v]) => ['held-' + k, v]))], names = sets.flatMap(q => Object.keys(q)), twice = names.find((k, i) => names.indexOf(k) !== i);
  if (twice) console.error(`two pictures are both named “${twice}”`); // the second would quietly replace the first
  for (const [k, [w, h, draw]] of sets.flatMap(q => Object.entries(q))) { const [c, g] = canvas(w, h); draw(g); t.addCanvas(k, c); }
  t.addCanvas('tree0', tree(0, season)); t.addCanvas('tree1', tree(1, season)); t.addCanvas('statue', statue()); t.addCanvas('truck', truck());
  ['#d8372f', '#5d8fd0', '#f4ead0', '#4d6b58'].forEach((b, i) => t.addCanvas('car' + i, car(b, 0)));
  ['dale0', 'dale1', 'dale2'].forEach((k, d) => t.addCanvas(k, car('#e8a33a', d)));
  const p = t.addCanvas('pigeon', pigeon())!;
  for (let i = 0; i < 3; i++) p.add(i, 0, i * 12, 0, 12, 10);
  const o = t.addCanvas('goose', goose())!;
  const k = t.addCanvas('raccoon', raccoon())!;
  for (let i = 0; i < 3; i++) { o.add(i, 0, i * 22, 0, 22, 22); k.add(i, 0, i * 22, 0, 22, 22); }
}

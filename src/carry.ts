// What the player is holding for a quest, and how it looks in their hands.
import { box, ell, rect, type Ctx } from './art';
const INK = '#2a1f2d';
export interface Held { key: string; name: string; note: string; quiet?: true }  // quiet: in the backpack, not in your hands
/** Quest id → [from step, up to step, what]. A step number is how many steps of the quest are done. */
const CARRY: Record<string, [number, number, Held][]> = {
  lodge: [
    [1, 99, { key: 'band', name: 'Wristband', note: 'Opens the water park and the guest rooms at Great Wolf Lodge.', quiet: true }],
    [4, 6, { key: 'badge', name: 'Staff badge', note: '“HELLO, MY NAME IS A FRIEND.” Opens the staff door.', quiet: true }],
    [5, 6, { key: 'biscuit', name: 'Biscuit, the lost wolf', note: 'Warm, fluffy, and wearing a washcloth cape. Milo is waiting by the lobby fireplace.' }]],
  trade: [
    [1, 2, { key: 'shoe', name: 'One left shoe', note: 'Size eleven. It has a certain confidence.' }], [2, 3, { key: 'bowtie', name: 'Bow tie', note: 'A clip-on. Tell no one.' }],
    [3, 4, { key: 'sword', name: 'Foam sword', note: 'Hath slain mine cousin nightly.' }], [4, 5, { key: 'garage', name: 'The Garage Door', note: 'A pizza. You can’t see over it.' }], [5, 6, { key: 'wheel', name: 'Steering wheel', note: 'Perfect, except that it only turns left.' }]],
  dale: [[3, 4, { key: 'form', name: 'Form 12', note: 'One space on the square, for whoever has been waiting longest.' }], [4, 5, { key: 'reserved', name: 'Reserved sign', note: 'For Dale.' }]],
  casserole: [
    [1, 2, { key: 'dish', name: 'A casserole', note: 'From Miss Opal. It’s hot, and it weighs as much as a tire.' }], [2, 3, { key: 'dish', name: 'A counter-casserole', note: 'From Reverend Sue. It has crackers on top. Crushed by hand.' }],
    [3, 4, { key: 'dish', name: 'The one with the onions', note: 'From Miss Opal. This is no longer about food.' }], [4, 5, { key: 'dishes', name: 'Two casseroles', note: 'You can’t feel your arms.' }]],
  cats: [[2, 5, { key: 'poster', name: 'Lost cat poster', note: 'Duke. Or Princess. Or Mr. Business.', quiet: true }]],
  ghost: [
    [2, 5, { key: 'lilyheld', name: 'A water lily, and a frog', note: 'The frog wasn’t discussed.' }], [3, 5, { key: 'jar', name: 'A jar of lake', note: 'Notes of sunscreen. Contains one minnow.' }],
    [4, 5, { key: 'record', name: 'Gus Live: “Check”', note: 'Just the one word, for forty minutes.' }]],
  finale: [[5, 9, { key: 'thing', name: 'The thing', note: 'It belongs in Lafayette’s hand.' }]],
  outbreak: [
    [2, 4, { key: 'cooler', name: 'Lab cooler', note: 'Something inside goes “clink.” Carry gently.' }], [7, 10, { key: 'sauce', name: 'The sixth sauce', note: 'It’s warm. It isn’t near anything warm.' }],
    [8, 10, { key: 'dish', name: 'Casserole of last resort', note: 'They were just hungry.' }], [9, 10, { key: 'strong', name: 'The strong one', note: 'Legally, a soup.' }], [10, 11, { key: 'antidote', name: 'The antidote', note: 'The color of homecoming. Pour it in the fountain.' }]],
};
/** Quest things that lie where the story says they are, until you pick them up: area, where, picture, and whether it is still there. */
export const STRAYS: { zone: string; x: number; y: number; key: string; there: (state: Record<string, number>) => boolean }[] = [
  { zone: 'in:annex', x: 150, y: 173, key: 'held-thing', there: s => (s.finale ?? 0) < 5 },
  { zone: 'in:hotdogs', x: 222, y: 90, key: 'held-cooler', there: s => s.outbreak === 1 },
];
/** Everything being carried right now. The newest thing from `last`, the quest just worked on, comes at the end. */
export function carrying(state: Record<string, number>, last?: string): Held[] {
  const of = (id: string) => CARRY[id].filter(([a, b]) => (state[id] ?? 0) >= a && (state[id] ?? 0) < b).map(q => q[2]);
  return [...Object.keys(CARRY).filter(id => id !== last).flatMap(of), ...(last && CARRY[last] ? of(last) : [])];
}
const dish = (g: Ctx, y: number, top: string) => { box(g, '#c9764a', 0, y, 14, 6); rect(g, top, 1, y, 12, 3); rect(g, '#fff3b0', 3, y + 1, 2, 1); rect(g, '#fff3b0', 8, y, 2, 1); };
export const CARRY_ART: Record<string, [number, number, (g: Ctx) => void]> = {
  biscuit: [12, 12, g => { rect(g, INK, 1, 0, 3, 4); rect(g, INK, 8, 0, 3, 4); rect(g, '#6b7482', 2, 1, 1, 3); rect(g, '#6b7482', 9, 1, 1, 3); box(g, '#aab3bf', 1, 2, 10, 7); rect(g, '#f4efe2', 4, 5, 4, 3); rect(g, INK, 3, 4, 1, 1); rect(g, INK, 8, 4, 1, 1); rect(g, INK, 5, 5, 2, 1); box(g, '#fffaf0', 1, 8, 10, 4); rect(g, '#9fdcf0', 2, 10, 8, 1); }],
  shoe: [12, 9, g => { box(g, '#7a4a2a', 0, 0, 6, 8); box(g, '#7a4a2a', 3, 4, 9, 5); rect(g, '#c98a52', 1, 1, 4, 1); rect(g, '#2a1f2d', 1, 7, 10, 1); rect(g, '#fffaf0', 5, 5, 2, 1); }],
  bowtie: [12, 8, g => { for (let i = 0; i < 4; i++) { rect(g, INK, i, i, 2, 8 - i * 2); rect(g, INK, 10 - i, i, 2, 8 - i * 2); } for (let i = 0; i < 4; i++) { rect(g, '#d8372f', i + 1, i + 1, 1, Math.max(1, 6 - i * 2)); rect(g, '#d8372f', 10 - i, i + 1, 1, Math.max(1, 6 - i * 2)); } rect(g, '#f2c53d', 5, 3, 2, 2); }],
  sword: [8, 18, g => { box(g, '#c9d3d6', 2, 0, 4, 12); rect(g, '#fff', 3, 1, 1, 10); box(g, '#f2c53d', 0, 11, 8, 3); rect(g, '#7a4a2a', 3, 14, 2, 4); }],
  garage: [30, 14, g => { box(g, '#c98a52', 0, 0, 30, 14); rect(g, '#f2c53d', 2, 2, 26, 10); for (const [x, y] of [[4, 4], [10, 8], [15, 3], [21, 8], [25, 4], [5, 9]]) ell(g, '#c8372f', x + 1, y + 1, 2, 1); }],
  wheel: [14, 14, g => { ell(g, INK, 7, 7, 7, 7); ell(g, '#c9d3d6', 7, 7, 5, 5); rect(g, INK, 2, 6, 10, 2); rect(g, INK, 6, 7, 2, 5); ell(g, '#5d8fd0', 7, 7, 2, 2); }],
  form: [10, 12, g => { box(g, '#fffaf0', 0, 0, 10, 12); for (const y of [2, 4, 6]) rect(g, '#8d979c', 2, y, 6, 1); rect(g, '#d8372f', 5, 8, 3, 2); }],
  reserved: [16, 18, g => { rect(g, INK, 7, 8, 2, 10); box(g, '#d8372f', 0, 0, 16, 10); rect(g, '#fffaf0', 2, 3, 12, 1); rect(g, '#fffaf0', 2, 6, 12, 1); }],
  dish: [14, 7, g => dish(g, 1, '#e0a84a')], dishes: [14, 14, g => { dish(g, 8, '#e0a84a'); dish(g, 1, '#f4e2b0'); }],
  lilyheld: [12, 10, g => { ell(g, INK, 6, 7, 6, 3); ell(g, '#4f9a4a', 6, 7, 5, 2); ell(g, '#f6c7d8', 6, 4, 3, 3); rect(g, '#fffaf0', 5, 2, 2, 3); rect(g, '#79c06a', 1, 4, 3, 2); rect(g, INK, 1, 4, 1, 1); }],
  jar: [10, 12, g => { box(g, '#9aa7b0', 1, 0, 8, 3); box(g, '#5cc3e2', 0, 2, 10, 10); rect(g, '#d8f5fb', 2, 4, 1, 6); rect(g, '#f2c53d', 5, 7, 3, 1); }],
  record: [14, 14, g => { box(g, '#ee7b30', 0, 0, 14, 14); ell(g, '#1d1822', 7, 7, 5, 5); ell(g, '#f2c53d', 7, 7, 1, 1); }],
  thing: [10, 11, g => { ell(g, INK, 5, 5, 5, 5); ell(g, '#3b5b9a', 5, 5, 4, 4); ell(g, '#fffaf0', 5, 5, 3, 3); ell(g, '#d8372f', 5, 5, 1, 1); rect(g, '#d8372f', 3, 9, 1, 2); rect(g, '#3b5b9a', 6, 9, 1, 2); }],
  cooler: [16, 12, g => { rect(g, INK, 3, 0, 10, 1); rect(g, INK, 3, 0, 1, 4); rect(g, INK, 12, 0, 1, 4); box(g, '#fffaf0', 0, 2, 16, 4); box(g, '#4a90d9', 0, 5, 16, 7); rect(g, '#fffaf0', 7, 6, 2, 5); rect(g, '#fffaf0', 5, 8, 6, 1); }],
  sauce: [8, 13, g => { rect(g, '#8fe05a', 3, 0, 2, 3); box(g, '#a8322a', 1, 2, 6, 11); rect(g, '#f2c53d', 2, 6, 4, 3); }],
  strong: [10, 12, g => { box(g, '#fffaf0', 0, 2, 10, 10); rect(g, '#8a5a3c', 1, 5, 8, 4); rect(g, '#1d1822', 0, 1, 10, 2); rect(g, '#d7dde2', 3, 0, 1, 1); rect(g, '#d7dde2', 6, 0, 1, 1); }],
  antidote: [10, 13, g => { rect(g, '#c98a52', 4, 0, 2, 2); box(g, '#c9f2fb', 3, 1, 4, 5); ell(g, INK, 5, 8, 5, 5); ell(g, '#f2a03d', 5, 8, 4, 4); rect(g, '#fff3b0', 3, 6, 2, 2); }],
};

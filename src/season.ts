// The real calendar, from the player's own clock: seasons, daylight, holidays and weather for LaGrange, Georgia.
import type { Page } from './story';

export type Season = 'spring' | 'summer' | 'fall' | 'winter';
const DAY = 864e5;
const d0 = (y: number, m: number, d: number) => new Date(y, m - 1, d);
/** Open the page at #date-2026-07-04 to see another day. The almanac in the journal does the same. */
let preview: Date | null = null;
export const setPreview = (d: Date | null) => { preview = d; };
export function today(): Date {
  const m = /^#date-(\d{4})-(\d\d)-(\d\d)$/.exec(location.hash);
  const d = preview ?? (m ? d0(+m[1], +m[2], +m[3]) : new Date());
  return d0(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
export const seasonOf = (d: Date): Season => (['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall', 'winter'] as const)[d.getMonth()];

// ---------- Date rules ----------
const nth = (y: number, m: number, dow: number, n: number) => { const f = d0(y, m, 1); return d0(y, m, 1 + (dow - f.getDay() + 7) % 7 + (n - 1) * 7); };
const lastMon = (y: number, m: number) => { const l = d0(y, m + 1, 0); return d0(y, m, l.getDate() - (l.getDay() + 6) % 7); };
export function easter(y: number) {
  const a = y % 19, b = y / 100 | 0, c = y % 100, d = b >> 2, e = b % 4, g = (8 * b + 13) / 25 | 0, h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451 | 0;
  const n = h + l - 7 * m + 114; return d0(y, n / 31 | 0, n % 31 + 1);
}
const near = (d: Date, on: Date, before: number, after = 0) => { const k = Math.round((d.getTime() - on.getTime()) / DAY); return k >= -before && k <= after; };
/** Day and month in another calendar, using the browser's own tables. */
function other(d: Date, cal: string): { day: number; month: string } {
  try {
    const p = new Intl.DateTimeFormat('en-u-ca-' + cal, { day: 'numeric', month: 'long' }).formatToParts(d);
    return { day: parseInt(p.find(x => x.type === 'day')?.value ?? '0'), month: p.find(x => x.type === 'month')?.value ?? '' };
  } catch { return { day: 0, month: '' }; }
}
function sinceOther(d: Date, cal: string, month: RegExp, day: number, len: number) { // day k of a festival that starts on that calendar date
  for (let k = 0; k < len; k++) { const o = other(new Date(d.getTime() - k * DAY + DAY / 2), cal); if (o.day === day && month.test(o.month)) return true; }
  return false;
}
const DIWALI: Record<number, [number, number]> = { 2025: [10, 20], 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2], 2033: [10, 22], 2034: [11, 10], 2035: [10, 30] };

// ---------- Holidays ----------
export interface Holiday {
  id: string; name: string; on: (d: Date, y: number) => boolean;
  colors: string[];                        // bunting or light strings
  display: string;                         // what stands around the square
  lights?: true; flags?: true; parade?: true; fireworks?: true; kids?: true; water?: string;
  who: string; says: string[];             // the person in the square; lines starting with * are the narrator
}
const RWB = ['#d8372f', '#fffaf0', '#3b5b9a'];
// In order of who gets the bunting when two overlap. Every active one still gets its displays.
export const HOLIDAYS: Holiday[] = [
  { id: 'newyear', name: 'New Year’s', on: (d, y) => near(d, d0(y, 12, 31), 0) || near(d, d0(y, 1, 1), 0, 1), colors: ['#f2c53d', '#fffaf0', '#8a94a0'], display: 'sign-star', lights: true, fireworks: true, who: 'Coach Pettus, Reveler', says: ['This is my year. I said that last year, but I was wrong about which year.', '*He is wearing 2019 glasses. They were on sale.'] },
  { id: 'kwanzaa', name: 'Kwanzaa', on: (d, y) => near(d, d0(y, 12, 26), 0, 5) || near(d, d0(y, 1, 1), 0), colors: ['#c8372f', '#2a1f2d', '#3f8f4a'], display: 'kinara', who: 'Ms. Imani', says: ['Habari gani! We light one candle each night. Seven principles, seven candles.', 'Come by for the feast. And before you ask, yes, there will be leftovers.'] },
  { id: 'christmas', name: 'Christmas', on: (d, y) => near(d, d0(y, 12, 1), 0, 25), colors: ['#d8372f', '#3f8f4a', '#f2c53d', '#5d8fd0'], display: 'xmastree', lights: true, parade: true, who: 'Santa (It’s Definitely Walt)', says: ['Ho ho ho! And what do you want for Christmas?', '*It is clearly Walt from the hardware store. He has priced the reindeer.', 'Every tree around this square was decorated by a different committee. Do NOT pick a favorite. I’ve seen what happens.'] },
  { id: 'hanukkah', name: 'Hanukkah', on: d => sinceOther(d, 'hebrew', /Kislev/, 25, 8), colors: ['#3b6fc0', '#fffaf0', '#c9d6e0'], display: 'menorah', lights: true, who: 'Ruth', says: ['Chag sameach! Here, have a latke.', 'Applesauce or sour cream? Think carefully. Families have split over this.', '*You say “both.” A hush falls. Then she nods.'] },
  { id: 'mlk', name: 'Martin Luther King Jr. Day', on: (d, y) => near(d, nth(y, 1, 1, 3), 2), colors: ['#57407c', '#f2c53d', '#fffaf0'], display: 'sign-star', parade: true, who: 'Deacon Harris', says: ['We march at ten and we serve at noon. A day on, not a day off.', 'Grab a rake or a ladle. There’s a job for everybody.'] },
  { id: 'lunar', name: 'Lunar New Year', on: d => sinceOther(d, 'chinese', /First|1|正/, 1, 4), colors: ['#d8372f', '#f2c53d'], display: 'lantern', lights: true, fireworks: true, who: 'Mrs. Chen', says: ['Happy New Year! Eat something. No, more than that.', 'Sweep the bad luck out before midnight. Dale’s been swept twice.'] },
  { id: 'mardigras', name: 'Mardi Gras', on: (d, y) => near(d, new Date(easter(y).getTime() - 47 * DAY + DAY / 8), 4), colors: ['#6a3fa0', '#3f8f4a', '#f2c53d'], display: 'sign-mask', parade: true, lights: true, who: 'Beau, Krewe of Troup', says: ['Throw me something, mister!', '*You have nothing to throw. You offer a soggy ticket stub. He is thrilled.', 'There’s a baby in that king cake. Don’t swallow it. We lost ’22’s.'] },
  { id: 'valentine', name: 'Valentine’s Day', on: (d, y) => near(d, d0(y, 2, 14), 7), colors: ['#e0486a', '#fffaf0', '#f7a8c0'], display: 'sign-heart', water: '#f26d85', who: 'Clay, Last-Minute Shopper', says: ['Is the flower shop still open? What about the gas station?', 'She said “don’t get me anything.” That’s a trap, isn’t it.', '*It is a trap.'] },
  { id: 'presidents', name: 'Presidents’ Day', on: (d, y) => near(d, nth(y, 2, 1, 3), 2), colors: RWB, display: 'flagpole', flags: true, who: 'Abe (It’s Earl in a Hat)', says: ['Four score and seven mattress sales ago…', '*The beard is real. The hat is not.'] },
  { id: 'stpatrick', name: 'St. Patrick’s Day', on: (d, y) => near(d, d0(y, 3, 17), 4), colors: ['#2f8f4a', '#fffaf0', '#ee7b30'], display: 'sign-clover', water: '#37b05a', parade: true, who: 'Shannon O’Something', says: ['Everybody’s Irish today! I found out this morning!', 'We dyed the fountain. Darlene doesn’t know it’s washable. Don’t tell her yet.'] },
  { id: 'eid', name: 'Eid al-Fitr', on: d => sinceOther(d, 'islamic-umalqura', /Shawwal/, 1, 3), colors: ['#2f8f7a', '#f2c53d', '#fffaf0'], display: 'lantern', lights: true, who: 'Amina', says: ['Eid Mubarak! Take a plate. Take two, one’s for your neighbor.', '*You don’t know your neighbor yet. You do now.'] },
  { id: 'passover', name: 'Passover', on: d => sinceOther(d, 'hebrew', /Nisan/, 15, 8), colors: ['#3b6fc0', '#fffaf0'], display: 'sign-star', who: 'Ruth', says: ['Why is this night different from all other nights? For one thing, there’s parking.', '*Somewhere in the distance, Dale gasps.'] },
  { id: 'easter', name: 'Easter', on: (d, y) => near(d, easter(y), 9, 1), colors: ['#f7a8c0', '#f7e08a', '#a8d8f0', '#c8b0e8'], display: 'egg', who: 'The Easter Bunny', says: ['*He does not speak. He holds out a basket. The costume has seen things.', '*There were 400 eggs hidden here. 399 have been found. It has been nine days. Pray for the square.'] },
  { id: 'earth', name: 'Earth Day', on: (d, y) => near(d, d0(y, 4, 22), 1), colors: ['#3f8f4a', '#5d8fd0'], display: 'sign-clover', who: 'Willow, Volunteer', says: ['We pulled eleven shopping carts out of the creek.', 'Nine had bad wheels. The other two are still at large.'] },
  { id: 'cinco', name: 'Cinco de Mayo', on: (d, y) => near(d, d0(y, 5, 5), 2), colors: ['#2f8f4a', '#fffaf0', '#d8372f', '#f2c53d'], display: 'sign-star', lights: true, who: 'Señora Delgado', says: ['It’s the Battle of Puebla, 1862. It is NOT Mexican Independence Day. That’s in September.', 'You listened to the whole thing? You get the good salsa.'] },
  { id: 'mother', name: 'Mother’s Day', on: (d, y) => near(d, nth(y, 5, 0, 2), 2), colors: ['#f7a8c0', '#fffaf0', '#b565b8'], display: 'sign-heart', who: 'Four Generations of Mothers', says: ['Have you called your mother?', '*All four of them said it. At the same time. Call your mother.'] },
  { id: 'memorial', name: 'Memorial Day', on: (d, y) => near(d, lastMon(y, 5), 3), colors: RWB, display: 'flagpole', flags: true, who: 'Sgt. Whitfield, Ret.', says: ['We put out a flag for every name on the county’s list.', '*You walk the row and read a few. Nobody’s in a hurry. Even Dale has turned his radio off.'] },
  { id: 'juneteenth', name: 'Juneteenth', on: (d, y) => near(d, d0(y, 6, 19), 4), colors: ['#c8372f', '#2a1f2d', '#3f8f4a', '#f2c53d'], display: 'sign-star', parade: true, fireworks: true, who: 'Ms. Imani', says: ['Happy Juneteenth! Red drink’s in the cooler, ribs are on the grill, history’s on the main stage.', 'Start with the history. The ribs will wait. They need another hour anyway.'] },
  { id: 'father', name: 'Father’s Day', on: (d, y) => near(d, nth(y, 6, 0, 3), 2), colors: ['#3b5b9a', '#c9b27c'], display: 'sign-star', who: 'A Dad', says: ['Hi, New Here. I’m Dad.', '*You never said “I’m new here.” He simply knew.'] },
  { id: 'july4', name: 'the Fourth of July', on: (d, y) => near(d, d0(y, 7, 4), 4, 1), colors: RWB, display: 'flagpole', flags: true, parade: true, fireworks: true, who: 'Uncle Sam (On Stilts)', says: ['Happy Fourth! Lafayette would be proud!', '*Lafayette, who actually fought in that one, looks on with an empty hand.', 'Fireworks after dark. Stand back from Randy. Randy brought his own.'] },
  { id: 'labor', name: 'Labor Day', on: (d, y) => near(d, nth(y, 9, 1, 1), 3), colors: RWB, display: 'flagpole', flags: true, who: 'Donna, Off the Clock', says: ['I am not working today. Ask me anything. I won’t do it.'] },
  { id: 'rosh', name: 'Rosh Hashanah', on: d => sinceOther(d, 'hebrew', /Tishri/, 1, 2), colors: ['#f2c53d', '#d8372f', '#fffaf0'], display: 'sign-star', who: 'Ruth', says: ['Shana tova! Apples and honey, for a sweet year.', '*You have had a wet year. It’s a start.'] },
  { id: 'indigenous', name: 'Indigenous Peoples’ Day', on: (d, y) => near(d, nth(y, 10, 1, 2), 1), colors: ['#c9552f', '#3aa6a0', '#f2c53d', '#fffaf0'], display: 'sign-star', who: 'Ms. Harjo, Guest Speaker', says: ['This was Muscogee Creek land long before it had a square. Half the river names still are.', 'My talk’s at two. There are good chairs. People tend to stay longer than they planned.'] },
  { id: 'diwali', name: 'Diwali', on: (d, y) => !!DIWALI[y] && near(d, d0(y, ...DIWALI[y]), 2, 1), colors: ['#f2a03d', '#e0486a', '#b565b8'], display: 'diya', lights: true, fireworks: true, who: 'Priya', says: ['Happy Diwali! I closed the bookstore early to light all these.', 'Take some sweets. Earl has had nine. He says it’s “research.”'] },
  { id: 'halloween', name: 'Halloween', on: d => d.getMonth() === 9, colors: ['#ee7b30', '#6a3fa0', '#2a1f2d'], display: 'pumpkin', lights: true, kids: true, who: 'A Skeleton (It’s Gus)', says: ['Boo. Check. Boo. Check one.', 'Trick-or-treaters come out after dark. Guard your knees.'] },
  { id: 'veterans', name: 'Veterans Day', on: (d, y) => near(d, d0(y, 11, 11), 3), colors: RWB, display: 'flagpole', flags: true, parade: true, who: 'Sgt. Whitfield, Ret.', says: ['Parade’s slow this year. Half of us are on new knees.', '*You thank the Sergeant. “You’re welcome,” the Sergeant says, and means it.'] },
  { id: 'thanksgiving', name: 'Thanksgiving', on: (d, y) => near(d, nth(y, 11, 4, 4), 10, 2), colors: ['#c9552f', '#e0a030', '#7a5236'], display: 'haybale', who: 'Aunt Pearl', says: ['You got somewhere to go Thursday?', '*You hesitate for half a second.', 'You’re at my table. Bring rolls. No, everybody’s bringing rolls. Bring ice.'] },
];
export const holidaysOn = (d: Date) => HOLIDAYS.filter(h => h.on(d, d.getFullYear()));
/** The next date a holiday is on, for the almanac. */
export function nextDate(h: Holiday, from = new Date()): Date {
  for (let k = 0; k < 400; k++) { const d = d0(from.getFullYear(), from.getMonth() + 1, from.getDate() + k); if (h.on(d, d.getFullYear())) { // aim for the middle of it
    let e = k; while (h.on(d0(from.getFullYear(), from.getMonth() + 1, from.getDate() + e + 1), d0(from.getFullYear(), from.getMonth() + 1, from.getDate() + e + 1).getFullYear()) && e < k + 40) e++;
    return d0(from.getFullYear(), from.getMonth() + 1, from.getDate() + (k + e >> 1)); } }
  return from;
}
export const holidayTalk = (h: Holiday): Page[] => h.says.map(t => t.startsWith('*') ? { text: t.slice(1) } : { who: h.who, text: t });

// ---------- Daylight at 33° north ----------
export function sun(d: Date): { rise: number; set: number } { // minutes after midnight
  const y = d.getFullYear(), n = Math.round((d.getTime() - d0(y, 1, 1).getTime()) / DAY) + 1;
  const tilt = -.4093 * Math.cos(2 * Math.PI / 365 * (n + 10)), half = Math.acos(-Math.tan(.5766) * Math.tan(tilt)) * 720 / Math.PI + 4;
  const dst = d >= nth(y, 3, 0, 2) && d < nth(y, 11, 0, 1), noon = 12 * 60 + 40 + (dst ? 60 : 0);
  return { rise: noon - half, set: noon + half };
}

// ---------- Weather: rolled from what each month is really like here ----------
export type Sky = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow' | 'pollen' | 'windy';
const HIGH = [56, 60, 68, 75, 82, 88, 91, 90, 85, 75, 66, 58], LOW = [34, 37, 43, 49, 58, 66, 69, 69, 63, 51, 42, 36];
export const SKY: Record<Sky, { name: string; arrive: string }> = {
  clear: { name: 'Clear', arrive: 'The sky clears. People say “well, would you look at that.”' },
  cloudy: { name: 'Cloudy', arrive: 'Clouds roll in. Somebody’s knee predicted this.' },
  rain: { name: 'Rain', arrive: 'It’s raining. Your socks feel vindicated.' },
  storm: { name: 'Thunderstorm', arrive: 'Pop-up thunderstorm! Watch for falling pine cones.' },
  fog: { name: 'Fog', arrive: 'Fog drifts up from the lake. Very cinematic. Very damp.' },
  snow: { name: 'Snow', arrive: 'Three snowflakes! Schools are closed. The bread is gone.' },
  pollen: { name: 'Pollen', arrive: 'The pollen is here. Every car is now yellow.' },
  windy: { name: 'Windy', arrive: 'The wind picks up. A wig goes by.' },
};
export function roll(d: Date, hour: number, rand = Math.random()): Sky {
  const m = d.getMonth(), summer = m >= 5 && m <= 8, cold = m === 11 || m <= 1, morning = hour >= 4 && hour < 9, late = hour >= 13 && hour < 21;
  const w: [Sky, number][] = [
    ['clear', 46], ['cloudy', 20], ['rain', summer ? 8 : [1, 2, 11].includes(m) ? 18 : 13],
    ['storm', summer && late ? 22 : m >= 2 && m <= 4 ? 9 : 3], ['fog', morning ? 18 : 2], ['snow', cold ? 3 : 0],
    ['pollen', m === 2 || m === 3 ? 22 : 0], ['windy', m >= 9 || m <= 3 ? 10 : 3]];
  let r = rand * w.reduce((a, [, n]) => a + n, 0);
  for (const [k, n] of w) if ((r -= n) < 0) return k;
  return 'clear';
}
export function temperature(d: Date, minutes: number, sky: Sky): number {
  const m = d.getMonth(), t = Math.cos((minutes / 60 - 15.5) / 24 * 2 * Math.PI) * .5 + .5;
  const base = LOW[m] + (HIGH[m] - LOW[m]) * t + (d.getDate() * 7 % 9 - 4);
  const cooler: Partial<Record<Sky, number>> = { rain: 6, storm: 8, cloudy: 3, fog: 3 };
  return sky === 'snow' ? Math.min(32, Math.round(base - 14)) : Math.round(base - (cooler[sky] ?? 0));
}

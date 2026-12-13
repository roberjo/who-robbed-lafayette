// Hidden things: where they are, when they open, and what's inside.
// The Callaway legends here (the Order, the bobbins, the vault) are invented for the game.
// The tower itself is real: built in 1929, modeled on the bell tower in Venice, with a day's pay from every mill worker.
import type { Flag, Page } from './story';
import type { Gear, Item } from './pack';

export interface Prize { cash?: number; items?: Partial<Record<Item, number>>; gear?: Gear; heal?: true; bobbin?: true }
export interface Secret {
  id: string; zone: string; x: number; y: number; r: number;
  hours?: [number, number];                      // minutes after midnight; may wrap past it
  found: Page[]; again: string; prize?: Prize;
  room?: { zone: string; x: number; y: number }; // where it leads
  needs?: number;                                // golden bobbins required
  pickup?: string;                               // lies in plain sight, drawn with this sprite, and goes away once taken
  chest?: true;                                  // drawn as a chest, so not hidden once you're in the room
}
const n = (text: string, set?: Flag): Page => ({ text, set });
const s = (who: string, text: string): Page => ({ who, text });
const at = (h: number, m = 0) => h * 60 + m;

export const SECRETS: Secret[] = [
  // ----- The Callaway bobbins -----
  { id: 'cellar', zone: 'hills', x: 200, y: 428, r: 12, hours: [at(11), at(13, 30)], room: { zone: 'den:cellar', x: 112, y: 160 },
    found: [n('It’s noon. The sundial has no shadow at all, so it points the only way it can: at this hedge.'), n('You lean on the hedge. The hedge is a door. The door is very pleased with itself.')], again: 'The hedge swings open again. You nod at it. It rustles.' },
  { id: 'study', zone: 'in:estate', x: 110, y: 85, r: 14, room: { zone: 'den:study', x: 112, y: 160 },
    found: [n('A whole shelf of books, and one called “Extremely Dull Facts About Doorknobs.”'), n('Nobody would ever check that out. You pull it.'), n('The bookcase swings open. The docent studies the ceiling, hard.')], again: 'Extremely Dull Facts About Doorknobs, Volume One. Click.' },
  { id: 'tunnel', zone: 'college', x: 552, y: 122, r: 14, hours: [at(22), at(4)], room: { zone: 'den:tunnel', x: 34, y: 92 },
    found: [n('A steam grate between Smith Hall and the art center. By day there’s a student asleep on it.'), n('It’s after ten. The student has gone to bed. The grate lifts right up.')], again: 'The grate lifts. Warm air and the smell of a hundred years of homework.' },
  { id: 'island', zone: 'lake', x: 186, y: 428, r: 12, hours: [at(5), at(9, 30)], prize: { bobbin: true, cash: 5 },
    found: [n('The morning sun comes in low and lights up one patch of sand. It’s shaped like a C.'), n('You dig with your hands, like a professional.'), n('A tin box! Inside: a GOLDEN BOBBIN, five dollars and a fishing license from 1931. It’s expired. So’s the fish.')], again: 'Just a hole now. Captain Wade has put a chair in it.' },
  // ----- The vault -----
  { id: 'vault', zone: 'campus', x: 930, y: 696, r: 20, needs: 4, room: { zone: 'den:vault', x: 176, y: 208 },
    found: [n('Four bobbins. Four keyholes. You wind them in, one at a time.'), n('Far above you, the tower clears its throat. Then the floor politely goes down.')], again: 'The four bobbins turn. Down you go.' },
  // ----- Everything else -----
  { id: 'works', zone: 'square', x: 362, y: 292, r: 13, hours: [at(23, 30), at(2, 30)], room: { zone: 'den:works', x: 112, y: 160 },
    found: [n('The fountain shuts off for a minute at midnight. Union rules.'), n('Behind the statue, under all those wishes, there’s a hatch. It was never locked. Nobody wanted to look like they were stealing pennies.')], again: 'Through the hatch, under the fountain.' },
  { id: 'trapdoor', zone: 'in:theater', x: 34, y: 78, r: 14, room: { zone: 'den:trap', x: 112, y: 160 },
    found: [n('Offstage left, one board is painted a slightly different black.'), n('It’s a trapdoor. Naturally, you’re standing on it.')], again: 'You step on the different black. Whoosh.' },
  { id: 'backstage', zone: 'boyd', x: 384, y: 118, r: 16, hours: [at(17, 30), at(22, 30)], prize: { gear: 'whistle' },
    found: [n('Behind the bandshell, where the band parks its snacks.'), n('A silver whistle hangs on a nail. The tag says: GOOSE.'), n('You blow it. You hear nothing. Every goose in the county sits down.')], again: 'Behind the bandshell. Gus has labeled the empty nail “whistle??”' },
  { id: 'alley', zone: 'events', x: 344, y: 112, r: 15, prize: { cash: 15 },
    found: [n('The gap between the pizza place and Del’avant. One brick is loose.'), n('Behind it: fifteen dollars and a note. “For whoever needs it. If you don’t, put it back.”'), n('You look at your shoes. You need it.')], again: 'The loose brick. You think about putting some money back. You think about it very generously.' },
  { id: 'bleachers', zone: 'campus', x: 480, y: 564, r: 14, hours: [at(19), at(23, 59)], prize: { heal: true, cash: 10 },
    found: [n('With the lights on, something glints under the bleachers.'), n('A ticket from opening night, 1958. On the back: “Panthers by six. Meet me at the rail. — B.”'), n('You turn it in to the booth. Gus reads it over the loudspeaker. Somewhere in row nine, a very old man stands up and waves.')], again: 'Under the bleachers. The old man saved you a seat.' },
  { id: 'hymnal', zone: 'lots', x: 320, y: 238, r: 15, hours: [at(6), at(9, 30)], prize: { items: { snack: 3, candy: 6 } },
    found: [n('A cooler, hidden in the flowerbed, at sunrise. A label: “DECOY CASSEROLE. Do not tell the Methodists.”'), n('Under the decoy: three boxed lunches and a bag of candy. The decoy is also delicious.')], again: 'The flowerbed. A new label: “DECOY DECOY.”' },
  { id: 'lunchbox', zone: 'kia', x: 808, y: 60, r: 15, prize: { items: { battery: 4 }, cash: 10 },
    found: [n('A lunchbox behind the far tree, where the cameras don’t look.'), n('Four batteries, ten dollars and a tiny car carved out of soap. The soap car has better mileage than yours.')], again: 'Somebody has left a second soap car. It’s an SUV.' },
  { id: 'frisbee', zone: 'college', x: 60, y: 670, r: 15, prize: { items: { bandage: 3 }, cash: 5 },
    found: [n('Behind the last tree on the hill: a graveyard of 41 frisbees.'), n('One has a name on it. It’s yours. You’ve been here one day.'), n('Someone also left five dollars and three Band-Aids. Frisbee is not a game.')], again: 'Forty-one frisbees. Forty-two now.' },
];
/** What the rooms hold. Drawn as chests; not counted as secrets of their own. */
export const CHESTS: Secret[] = [
  { id: 'c-cellar', zone: 'den:cellar', x: 112, y: 92, r: 22, chest: true, prize: { bobbin: true, gear: 'lantern' }, again: 'An empty chest. A fern has moved in.',
    found: [n('A GOLDEN BOBBIN, wrapped in a seed catalog.'), n('And a MILL LANTERN. It’s still lit. It has been lit since 1916. You decide not to ask what it burns.')] },
  { id: 'c-study', zone: 'den:study', x: 112, y: 92, r: 22, chest: true, prize: { bobbin: true, cash: 10 }, again: 'An empty chest, and a strong sense of being a guest.',
    found: [n('A GOLDEN BOBBIN, on a velvet pillow, on a smaller velvet pillow.'), n('Under it, minutes from a meeting of THE ORDER OF THE GOLDEN BOBBIN. “Motion to remain mysterious. Seconded. Refreshments were served.”')] },
  { id: 'c-tunnel', zone: 'den:tunnel', x: 248, y: 88, r: 22, chest: true, prize: { bobbin: true, items: { battery: 2 } }, again: 'An empty chest. The pipes hum a little Beethoven.',
    found: [n('A GOLDEN BOBBIN, warm from the pipes.'), n('A brass plate reads: “Dug so that no Callaway need ever be late to the symphony.”')] },
  { id: 'c-works', zone: 'den:works', x: 112, y: 92, r: 22, chest: true, prize: { cash: 40, gear: 'waders' }, again: 'An empty chest. You could start making wishes of your own.',
    found: [n('Ninety years of wishes, sorted by a very lonely man into jars. One jar says “TAKE THIS ONE.” It’s forty dollars in nickels.'), n('And the PARKS DEPT. WADERS. Darlene has been looking for these since spring. You’ll walk through water like it isn’t there.')] },
  { id: 'c-trap', zone: 'den:trap', x: 112, y: 92, r: 22, chest: true, prize: { gear: 'skates' }, again: 'An empty chest. A costume moose watches you leave.',
    found: [n('ROLLER SKATES, from the 1987 all-skating production of “Our Town.”'), n('They fit. They’re very fast. Reviews at the time said the same.')] },
  { id: 'c-vault', zone: 'den:vault', x: 176, y: 96, r: 24, chest: true, prize: { gear: 'crest', cash: 100, heal: true }, again: 'An empty chest, a full heart.',
    found: [n('One hundred dollars, in an envelope marked “A Day’s Pay.”'), n('Every worker in the mills gave one to build the tower overhead. Somebody has been quietly paying it forward ever since.'), n('And a small gold pin: HONORARY COUSIN. You gain a FOURTH HEART of dignity, for good.', 'vault')] },
];
/** Useful things lying about. Not secrets, just waiting. */
const FINDS: Secret[] = [
  { id: 'map', zone: 'square', x: 262, y: 360, r: 17, pickup: 'foldmap', prize: { gear: 'map' }, again: '',
    found: [n('A folded map beside the trash can. Some tourist missed.'), n('TROUP COUNTY AND EVERYTHING IN IT. It’s been folded wrong so many times that it’s now a kind of sculpture.'), n('You got a MAP! Open it any time to see where everything is.')] },
];
export const ALL = [...SECRETS, ...CHESTS, ...FINDS];
export const EARL_MAP: Page[] = [s('Earl, Historian', 'Lost? Some tourist pitched a perfectly good map at that trash can. Missed by a foot.'), n('He’s right. It’s just lying there.')];

export const opened = (seen: string[], id: string) => seen.includes('s:' + id);
export const bobbins = (seen: string[]) => ALL.filter(q => q.prize?.bobbin && opened(seen, q.id)).length;
export const secretCount = (seen: string[]) => SECRETS.filter(q => opened(seen, q.id)).length;
export const within = (t: number, [a, b]: [number, number]) => a <= b ? t >= a && t <= b : t >= a || t <= b;

export const LOCKED = (have: number): Page[] => [
  n('CALLAWAY TOWER. 1929. A bell tower from Venice, in a town with no canals.'),
  n(`There’s a small door at the bottom with four keyholes, each shaped like a spool of thread. You have ${have} golden bobbin${have === 1 ? '' : 's'}.`),
  n('You knock. Far below, somebody turns down a radio.'),
];

const RIDDLES: [string, string][] = [
  ['c-cellar', 'One sleeps beneath the hedges, where a clock without hands tells the truth at noon.'],
  ['c-study', 'One is in the big house, behind the book no guest would ever open.'],
  ['c-tunnel', 'One runs warm beneath the hill, beside the oldest hall, and opens after ten at night.'],
  ['island', 'One waits across the water for whoever sees the morning first.'],
];
/** Visible spots and people that only matter to the secrets. */
export const DEN_TALK: Record<string, (seen: string[]) => Page[]> = {
  papers: seen => [
    n('THE CALLAWAY FAMILY PAPERS, box 9 of 9. A sticky note says “legends, mostly.”'),
    n('The family ran the mills and built half the town. Box 9 says they also ran a secret society, mainly for the snacks.'),
    ...RIDDLES.filter(([id]) => !opened(seen, id)).map(([, t]) => n('“' + t + '”')),
    n('“Four golden bobbins wind the tower.”'),
    s('Ms. Okafor, Librarian', 'None of that’s documented. That’s how you know it’s the good stuff.')],
  'x-earl': () => [
    s('Earl, Night Man', 'Took you long enough.'), n('Earl? You were just on the square.'),
    s('Earl, Night Man', 'Was I? Good. That means it’s working.'),
    s('Earl, Night Man', 'Somebody has to mind the vault. Pay’s a sandwich a week. It’s a very good sandwich.')],
  cushion: () => [
    n('A velvet cushion with a dent in it, exactly the size of a thing a statue might hold.'),
    n('The card reads: “LAFAYETTE’S. Checked out again. Ask whoever has the good napkins.”'),
    n('So it was here. It’s been regifted. AGAIN.')],
  loom: () => [n('A full-size loom made of gold. It’s threaded. The cloth on it says “BLESS YOUR HEA—” and stops.')],
  ledger: () => [n('The ledger of the Order. Every page is a good deed, dated, with the name left blank.'), n('The last entry is today. “Let the newcomer think they found it on their own.”')],
  wishes: () => [n('Wishes, sorted. “Pony.” “Rain.” “No more rain.” The biggest jar by far is “Parking.”')],
  moose: () => [n('A costume moose, two-person. One half is missing. You try not to think about which.')],
  roots: () => [n('From under here you can see the roots of the garden. They spell something too. It says “DOWNSTAIRS.”')],
  clock: () => [n('A grandfather clock that runs thirteen minutes fast, so that the family would always arrive looking relaxed.')],
};

export function secretJournal(seen: string[]): { title: string; text: string }[] {
  const k = secretCount(seen), b = bobbins(seen);
  return [{ title: `Secrets: ${k} of ${SECRETS.length}`, text: k === SECRETS.length ? 'Every last one. The town has nothing left to hide. That’s what it wants you to think.' : 'Look for a twinkle where there’s no reason for one. Some only show at certain hours. The town library keeps the Callaway family papers.' },
    ...b ? [{ title: `Golden bobbins: ${b} of 4`, text: b < 4 ? 'They wind something. Something tall.' : opened(seen, 'vault') ? 'The tower knows you now.' : 'All four. The tower by the stadium has four keyholes.' }] : []];
}

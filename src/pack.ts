// The backpack: what you carry, what you need, what's lying around and who sells it.
export type Item = 'snack' | 'battery' | 'candy' | 'bandage' | 'beer';
export type Gear = 'flashlight' | 'coat' | 'raincoat' | 'skates' | 'waders' | 'lantern' | 'whistle' | 'crest' | 'map' | 'hat' | 'crowbar' | 'ears' | 'plush' | 'shades' | 'fins';
export interface Pack { cash: number; belly: number; charge: number; items: Record<Item, number>; gear: Partial<Record<Gear, true>> }
export const newPack = (): Pack => ({ cash: 12, belly: 80, charge: 0, items: { snack: 0, battery: 0, candy: 0, bandage: 0, beer: 0 }, gear: {} });
/** Accepts whatever an older save holds and fills in the rest. */
export function readPack(v: unknown): Pack {
  const p = newPack(), s = (v ?? {}) as Partial<Pack>, num = (x: unknown, d: number, hi: number) => Number.isFinite(x) ? Math.min(hi, Math.max(0, x as number)) : d;
  p.cash = num(s.cash, p.cash, 9999); p.belly = num(s.belly, p.belly, 100); p.charge = num(s.charge, 0, 100);
  for (const k of Object.keys(p.items) as Item[]) p.items[k] = num(s.items?.[k], 0, 99);
  for (const k of Object.keys(GEAR_INFO) as Gear[]) if (s.gear?.[k]) p.gear[k] = true;
  return p;
}

export const ITEM_INFO: Record<Item, { name: string; use?: string; note: string }> = {
  snack: { name: 'Boxed lunch', use: 'Eat', note: 'Fills you up and mends one heart.' },
  battery: { name: 'Batteries', note: 'Load themselves into the flashlight.' },
  candy: { name: 'Candy', note: 'For trick-or-treaters, and the church lots in October.' },
  bandage: { name: 'Band-Aid', use: 'Apply', note: 'Mends one heart.' },
  beer: { name: 'Bold Hop can', use: 'Drink', note: 'Mends one heart. Crisp, golden and made down the street.' },
};
export const GEAR_INFO: Record<Gear, { name: string; note: string }> = {
  flashlight: { name: 'Flashlight', note: 'Comes on by itself after dark. Needs batteries.' },
  coat: { name: 'Warm sweater', note: 'Keeps out the cold.' },
  raincoat: { name: 'Raincoat', note: 'Keeps out the rain. Goes on by itself when it pours.' },
  skates: { name: 'Roller skates', note: 'You’re a third faster. You always were, on the inside.' },
  waders: { name: 'Parks Dept. waders', note: 'Full speed through water.' },
  lantern: { name: 'Mill lantern', note: 'Lights your way forever. No batteries.' },
  whistle: { name: 'Goose whistle', note: 'Geese leave you alone.' },
  ears: { name: 'Wolf ears', note: 'From Great Wolf Lodge. You forget you have them on. Nobody else does.' },
  plush: { name: 'Plush wolf', note: 'Rides on your shoulder. Good listener.' },
  shades: { name: 'Cool sunglasses', note: 'Sixty percent cooler. It’s been measured.' },
  fins: { name: 'Swim fins', note: 'Full speed through water.' },
  crowbar: { name: 'Crowbar', note: 'From aisle four. Hits harder and reaches farther than your hands.' },
  hat: { name: 'Captain’s hat', note: 'You paddle half again as fast. You also say “ahoy” now.' },
  map: { name: 'Folded map', note: 'Shows where everything is.' },
  crest: { name: 'Honorary Cousin pin', note: 'A fourth heart of dignity. It’s on your chest.' },
};

export interface Offer { label: string; price: number; line: string; item?: Item; n?: number; gear?: Gear; meal?: true; drink?: true }
const togo = (price: number, line: string): Offer => ({ label: 'One to go', price, item: 'snack', line });
/** Who sells what, by building id ('renee' is the food truck). */
export const STOCK: Record<string, Offer[]> = {
  clinic: [{ label: 'Band-Aids', price: 2, item: 'bandage', n: 2, line: 'Two Band-Aids. Nurse Odom gives you a sticker, too. It says “I WAS BRAVE-ISH.”' }],
  'gw-buffet': [{ label: 'The whole buffet', price: 8, meal: true, line: 'THE BUFFET. You have a waffle, a taco, a second waffle and a slice of pie. Chef Lorraine gives you a standing ovation from behind the eggs.' }],
  'gw-grill': [
    { label: 'Burger and fries', price: 6, meal: true, line: 'It comes wrapped in paper, hot and perfect, with a little flag stuck in it. You keep the flag.' },
    { label: 'One to go', price: 4, item: 'snack', line: 'A burger in a box. Javier draws a wolf on the lid. It’s a good wolf.' }],
  'gw-sweets': [
    { label: 'Warm cookie', price: 2, meal: true, line: 'It bends before it breaks. You close your eyes. Winnie has seen this many times and waits kindly.' },
    { label: 'A sundae with everything', price: 5, meal: true, line: 'Three scoops, two sauces, one sparkler. A child at the next table whispers, “They got the SPARKLER.”' }],
  'gw-snack': [
    { label: 'Nachos', price: 4, meal: true, line: 'Pool nachos. Nothing on land has ever tasted this good.' },
    { label: 'A pretzel to go', price: 3, item: 'snack', line: 'A soft pretzel, bigger than your head. Bo salutes it as it leaves.' }],
  'gw-gifts': [{ label: 'Wolf sweater', price: 8, gear: 'coat', line: 'Soft, warm, and there’s a wolf on the tag. Harriet makes you turn around twice so she can admire it.' }],
  'gw-swim': [{ label: 'Swim fins', price: 5, gear: 'fins', line: 'Yellow ones! You flap across the shop to try them out. Kai flaps with you.' }, { label: 'Raincoat', price: 5, gear: 'raincoat', line: 'It’s a raincoat for getting to the pool without getting wet. You don’t question it.' }],
  'gw-candy': [{ label: 'Bag of candy', price: 2, item: 'candy', n: 6, line: 'One perfect scoop from bin nineteen. Mr. Plum nods slowly. “Nineteen,” he says. “I knew it.”' }],
  hardware: [
    { label: 'Flashlight', price: 6, gear: 'flashlight', line: 'Walt demonstrates the on button for six minutes.' },
    { label: 'Batteries', price: 2, item: 'battery', line: 'Batteries. “They’re the good kind,” says Walt, of the only kind.' },
    { label: 'Band-Aids', price: 2, item: 'bandage', n: 2, line: 'Two Band-Aids. Walt doesn’t ask. Walt knows about the goose.' }],
  bait: [
    { label: 'Batteries', price: 2, item: 'battery', line: 'They were next to the worms. Wipe them off.' },
    { label: 'Raincoat', price: 5, gear: 'raincoat', line: 'It’s yellow. It smells like a bass. You’re dry.' }, togo(3, 'A boxed lunch. You don’t ask which side of the cooler.')],
  boutique: [{ label: 'Sweater that says “blessed”', price: 8, gear: 'coat', line: 'It was $48. She saw your face and made it $8.' }],
  shoes: [{ label: 'Raincoat', price: 5, gear: 'raincoat', line: '“Final sale,” says Mr. Tuttle, for the 29th year.' }],
  antiques: [{ label: 'Bag of candy', price: 2, item: 'candy', n: 6, line: 'Six butterscotches. Vintage. They’re all technically one butterscotch now.' }],
  pizza: [
    { label: 'Pizza by candlelight', price: 6, meal: true, line: 'PIZZA BY CANDLELIGHT. Sal lights the candle when you order. Forty minutes later the pizza arrives and the candle has passed away. It’s still the best date you’ve had since moving here.' },
    { label: 'A salad', price: 4, meal: true, line: 'A SALAD. The whole kitchen comes out to see who ordered it. It’s a good salad. It has a slice of pizza on it, “for balance.”' },
    { label: 'A slice', price: 3, meal: true, line: 'It takes forty minutes. It’s worth thirty-eight of them.' }, togo(3, 'A slice in a box. The box is also very good.')],
  marvelas: [
    { label: 'Fried pickles', price: 4, meal: true, line: 'FRIED PICKLES. You came for pizza. You’ve forgotten what pizza is.' },
    { label: 'Wings and sauce', price: 5, meal: true, line: 'WINGS and SAUCE. You asked how hot the sauce was. A student at the next table put a hand on your shoulder.' },
    { label: 'A Bold Hop pint', price: 4, drink: true, line: 'Local beer, from Bold Hop on the square. You can taste the toasted grain and the care. The whole table next to you raises a glass.' },
    { ...togo(3, 'A slice in a box. Somebody’s notes are printed on the lid. You learn a little calculus.'), label: 'A slice to go' }],
  whosepie: [togo(3, 'A slice to go. The box says “YOURS.” You’ve never felt so sure of anything.')],
  coffee: [{ label: 'A muffin to go', price: 3, item: 'snack', line: 'A muffin the size of a hubcap.' }, { label: 'Bag of candy', price: 2, item: 'candy', n: 6, line: 'Six fancy caramels. Sea salt. The kids will be suspicious.' }],
  renee: [togo(4, 'Curry, boxed and double-bagged. Your backpack has never smelled better.')],
  hotdogs: [togo(3, 'A dog to go, wrapped in foil, warm as a handshake.')],
  gentrys: [togo(4, 'A pulled pork plate to go. She adds an extra roll. Everyone always adds a roll.')],
  mogers: [togo(4, 'A brisket box. You promise yourself you’ll save it. You’re lying.')],
  brewery: [
    { label: 'A pint', price: 4, drink: true, line: 'A cold golden pint with a perfect inch of foam. Honey, toast, a little orange. Tess watches your face and beams. Enjoy it slowly.' },
    { label: 'A root beer', price: 2, meal: true, line: 'Their own root beer, brewed with vanilla and sassafras, with a scoop of ice cream on top because Tess thought you’d like it. You do.' },
    { label: 'A can to go', price: 3, item: 'beer', line: 'One can, canned this morning. Tess: “Share it with somebody. It tastes better that way.”' }],
};
/** These places feed you when you stop to talk. Three dollars if you have it, on the house if you don't. */
export const FEEDS = ['renee', 'hotdogs', 'gentrys', 'mogers', 'whosepie'];

/** What turns up on the ground, weighted by the moment. */
export function found(night: boolean, october: boolean): Item | 'cash' {
  const w: [Item | 'cash', number][] = [['cash', 34], ['battery', night ? 26 : 14], ['snack', 14], ['bandage', 14], ['candy', october ? 34 : 10]];
  let r = Math.random() * w.reduce((a, [, n]) => a + n, 0);
  for (const [k, n] of w) if ((r -= n) < 0) return k;
  return 'cash';
}
export const FOUND: Record<Item | 'cash', string> = {
  beer: 'An unopened Bold Hop can, still cold. What a lovely town.',
  cash: 'You found two dollars! It was just lying there, like an invitation.', battery: 'Batteries! Somebody’s remote is very quiet tonight.',
  snack: 'A sealed boxed lunch. No name on it. You check twice.', bandage: 'A Band-Aid, still wrapped. The town provides.', candy: 'Candy! Three pieces. You’re not proud, but you’re quick.',
};
/** Anywhere you can sit down and eat, which is how you get your dignity back. */
export const EATS: Record<string, string> = { renee: 'The Curry Man truck', coffee: 'Frulee Coffee', pizza: 'Pizza Zilla', marvelas: 'Marvelas', whosepie: 'Whose Pie', hotdogs: 'Barley Yosef’s', gentrys: 'Gentry’s BBQ', mogers: 'Moger’s Pitcooked', lodge: 'the dining hall, inside Great Wolf Lodge' };
export const NEEDS = {
  hungry: 'You’re getting hungry. Every restaurant can smell it on you.', starving: 'You’re starving. Your feet have slowed down in protest.',
  cold: 'You’re freezing. Try the yarn shop or the boutique for something warm.', soaked: 'You’re soaked. The shoe store and the bait shop sell raincoats.',
  dark: 'It’s awfully dark. Walt sells flashlights at the hardware store.', dead: 'Your flashlight dies. It needs batteries.', swap: 'You pop fresh batteries in the flashlight.',
};

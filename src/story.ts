// Every word in the game lives here. Edit freely; no other file needs to change.
// People and businesses are fictional. Get permission before swapping in real ones.

export type Flag =
  | 'met' | 'ticket' | 'cap' | 'bulletin'
  | 'leadTheater' | 'leadBrewery' | 'leadChurch' | 'done'
  | 'palace' | 'delavant' | 'lakelead' | 'kialead' | 'vault' | 'told' | 'home' | 'around';
export type Flags = Partial<Record<Flag, true>>;

export interface Page {
  who?: string;            // omitted = the narrator
  text: string;
  set?: Flag;              // set when the page is shown
  heal?: true;             // refills dignity
  wait?: 'night' | 'day';  // skips the clock ahead
  tune?: true;             // the orchestra plays
  next?: true;             // finishes the current quest step
  decide?: () => boolean;  // finishes it only if this says so
  run?: () => string | void; // does something when shown; may replace the text
  choices?: { label: string; then: Page[] }[];
}

/** The theater's name, used on its sign and everywhere in the text. */
export const THEATER = 'SPLA Performing Arts';

const CLUES: Flag[] = ['ticket', 'cap', 'bulletin'];
const LEADS: Flag[] = ['leadTheater', 'leadBrewery', 'leadChurch'];
export const count = (f: Flags, list: Flag[]) => list.filter(k => f[k]).length;
export const clueCount = (f: Flags) => count(f, CLUES);
export const leadCount = (f: Flags) => count(f, LEADS);

const n = (text: string, set?: Flag): Page => ({ text, set });
const s = (who: string) => (text: string, set?: Flag): Page => ({ who, text, set });

const darlene = s('Darlene, Parks Dept.');
const earl = s('Earl, Historian');
const kip = s('Kip, Actor');
const hank = s('Hank, Brewer');
/** Hank will happily show anybody how it's done. */
const brewing = (): Page => ({ who: 'Hank, Brewer', text: 'Want to see how it’s made? I never get tired of showing people.', choices: [
  { label: 'Show me!', then: [
    hank('First we steep the grain in hot water, like a giant pot of tea. Taste that. Sweet, right? That’s all barley.'),
    n('He hands you a wooden paddle taller than you are. You stir. The steam smells like the best breakfast of your life.'),
    hank('Then we boil it and add the hops. Early for the bite, late for the perfume. That part’s timing, and a little bit of love.'),
    hank('Then the yeast takes over. We just keep it warm and wait. Folks have been making beer this way for thousands of years.'),
    n('He holds a glass up to the light. It glows like late afternoon. He looks at it the way other people look at babies.'),
    hank('Grain from a field, water from here, and two weeks of patience. Then friends sit down around it. That’s my favorite part.')] },
  { label: 'Another time', then: [hank('Door’s always open. So’s the patio.')] }] });
const opal = s('Miss Opal');
const renee = s('Renée, Food Truck');
const dale = s('Dale, Motorist');

export const INTRO: Page[] = [
  n('LaGrange, Georgia. You have lived here for eleven minutes.'),
  n('You came for the low cost of living and the lake. You have seen neither. You have seen a woman yelling at a fountain.'),
  n('You could mind your own business. But you are in a small town now, and that is no longer legal.'),
];

export function objective(f: Flags): string {
  if (f.home || f.around) return 'Wander around. You live here now.';
  if (f.kialead) return 'Get into Callaway Tower, by the stadium. The library may know how';
  if (f.lakelead) return 'Ask inside the Kia plant, south of the lake';
  if (f.palace && f.delavant) return 'Find the Captain on the lake island. Borrow a kayak at a boat ramp';
  if (f.done) return `Follow the cloth napkins: Del’avant on Main, the Palace on Dallis (${count(f, ['palace', 'delavant'])}/2)`;
  if (!f.met && !clueCount(f)) return 'See about the woman yelling at the fountain';
  if (clueCount(f) < 3) return `Wade in the fountain for clues (${clueCount(f)}/3)`;
  if (leadCount(f) < 3) return `Ask around about the clues (${leadCount(f)}/3)`;
  return 'Report back to Darlene';
}

export function journal(f: Flags, bugs = 0): { title: string; text: string }[] {
  const out: { title: string; text: string }[] = [];
  if (f.met) out.push({ title: 'The crime', text: 'Somebody stole the thing out of Lafayette’s hand. Nobody can tell you what the thing was. Everybody is furious about it.' });
  if (f.ticket) out.push({ title: 'Soggy ticket stub', text: f.leadTheater ? `From ${THEATER}. Kip says the prop table gained an item Friday, then lost it at intermission.` : `Admit one, ${THEATER}. Somebody at the theater, just south of the square, may know more.` });
  if (f.cap) out.push({ title: 'Bottle cap', text: f.leadBrewery ? 'From Bold Hop. Hank used the thing as a tap handle for one night, and the whole room sang.' : 'Stamped BOLD HOP BREWING. The brewery is south of the square, facing the alley.' });
  if (f.bulletin) out.push({ title: 'Church bulletin', text: f.leadChurch ? 'From First Second Baptist. Miss Opal saw the thing on a dessert table, beside a congealed salad.' : 'First Second Baptist. The church is on the east side. Bring an appetite.' });
  if (f.palace) out.push({ title: 'The Palace on Dallis', text: 'It was the centerpiece at an anniversary party. It got a toast. The couple did not.' });
  if (f.delavant) out.push({ title: 'Del’avant', text: 'Table nine took it home as the “Best Boat” trophy. Table nine was the lake crowd.' });
  if (f.lakelead) out.push({ title: 'Captain Wade', text: 'No boat. Had the trophy. Gave it to a cousin at the Kia plant.' });
  if (f.kialead) out.push({ title: 'The Kia plant', text: 'It passed inspection, then somebody signed it out. Destination: “the tower.”' });
  if (f.vault) out.push({ title: 'The vault', text: 'There’s an empty cushion under Callaway Tower. The thing was there. It’s been regifted again.' });
  if (bugs) out.push({ title: `Fireflies: ${bugs}`, text: bugs >= 12 ? 'A full jar. You let them go. You’re practically a local now.' : 'They come out after dark wherever there’s grass. Fill the jar: 12.' });
  if (!out.length) out.push({ title: 'Nothing yet', text: 'You have been here eleven minutes. Pace yourself.' });
  return out;
}

export const ITEMS: Record<'ticket' | 'cap' | 'bulletin', (f: Flags) => Page[]> = {
  ticket: f => [
    n('You plunge your arm into the fountain, in front of everyone.'),
    n(`You found a SOGGY TICKET STUB. “${THEATER}. Admit One. No Refunds, No Exceptions, No Intermission Nachos.”`, 'ticket'),
    ...wet(f),
  ],
  cap: f => [
    n('You found a BOTTLE CAP, stamped “Bold Hop Brewing.”', 'cap'),
    n('You also found $1.37 in wishes. You put it back. You are new here, not a monster.'),
    ...wet(f),
  ],
  bulletin: f => [
    n('You found a CHURCH BULLETIN. The ink has run, but “covered dish” is still legible. It is always legible.', 'bulletin'),
    ...wet(f),
  ],
};
function wet(f: Flags): Page[] {
  const c = clueCount(f); // counted before this clue is added
  if (c === 0) return [n('Your socks are wet. They will remain wet for the rest of the game.')];
  if (c === 2) return [n('Three clues. The fountain has nothing left to give, except possibly a rash.'), n('Time to bother some strangers: the church to the east, and the theater and the brewery behind the shops to the south.')];
  return [];
}

export const TALK: Record<string, (f: Flags, night: boolean) => Page[]> = {
  darlene: f => {
    if (f.home) return [darlene('He looks good up there. I had the fountain cleaned. I had the PIGEONS cleaned.'), darlene('They made me permanent, by the way. I cried on the form. It’s a Form 12.')];
    if (f.around) return [darlene('Last I heard, it was at a quinceañera in Hogansville. They sent a thank-you note. They sent a PIÑATA.'), darlene('They made me permanent, by the way. My new title’s “Director of Parks and Whatever This Is.”')];
    if (f.done) return [darlene('I’ve updated the incident report. Under “suspects” I put “everyone.” It felt good.'), darlene('Now find those cloth napkins. Try the event spaces. Del’avant’s south on Main Street, and the Palace is west of there on Dallis.')];
    if (leadCount(f) === 3) return [
      darlene('Well? You smell like a fountain, so I assume there’s progress.'),
      n('You explain. The theater had it. Then the brewery had it. Then it was on a dessert table.'),
      darlene('So it’s been passed around town like a fruitcake, and not one person said a word.'),
      darlene('That’s not a robbery. That’s a regifting.'),
      n('A chill passes through the square. Or it’s your socks.'),
      darlene('Somebody had it first, somebody has it now, and half this town is lying about it to be polite.', 'done'),
    ];
    if (!f.met) {
      const start: Page[] = clueCount(f)
        ? [darlene('Excuse me! That fountain is for looking! Wait. Did you find something in there?', 'met')]
        : [darlene('GIVE IT BACK!', 'met'), darlene('Sorry. Not you. I was addressing the general public.')];
      return [
        ...start,
        darlene('I’m Darlene. Interim Deputy Parks Director. I’ve been interim for nine years.'),
        darlene('Look up at Lafayette. Look at his hand. What do you see?'),
        n('You see a hand.'),
        darlene('EXACTLY. He’s supposed to be holding a thing!'),
        {
          who: 'Darlene, Parks Dept.', text: 'Will you help me find it?', choices: [
            { label: 'Of course. What was it?', then: [darlene('The... thing. The award. You know. The thing he holds.'), n('She does not know what it is.')] },
            { label: 'I just moved here.', then: [darlene('Perfect. You’re the only person in town without an alibi or an opinion.')] },
          ],
        },
        darlene('Whoever did it climbed through the water. There are steps on this side. Go wade around in there.'),
        darlene('I’d go myself, but there’s a sign that says not to, and I’m the one who put it up.'),
      ];
    }
    if (clueCount(f) < 3) return [darlene('Steps are right there. Follow the sparkles. Don’t drink it.')];
    return [darlene('A ticket, a bottle cap and a bulletin. So our thief enjoys theater, beer and church.'), darlene('That narrows it down to the entire county. Go ask around.')];
  },

  earl: f => {
    if (f.home || f.around) return [earl('Book ten’s coming along. It’s called “I Was Wrong.” Chapter one’s nine books long.'), earl('Sit down, sit down. Ask me something. If I don’t know, I’m going to try saying so.'), n('You ask him what time it is. He takes a deep breath. “I don’t know,” he says. He looks ten years younger.')];
    if (f.done) return [earl('Regifted! In 1974 we had a ham go around this town for six years.'), earl('We buried it with honors.')];
    if (clueCount(f)) return [earl('Found some clues, did you? In my day we just blamed somebody and went to lunch.')];
    return [
      earl('Sit down, sit down. I know everything about that statue.'),
      earl('What he’s holding is a trophy. Best Posture, 1824. He beat out three other marquises.'),
      n('This is not true.'),
      earl('And it’s a copy! The original’s in France. Ours is on permanent loan from the college.'),
      n('That part, astonishingly, is true.'),
      earl('Most overdue item in the history of the college, if you ask me.'),
    ];
  },

  kip: f => {
    if (!f.ticket) return [
      kip('Hark! A stranger approacheth, with moist or possibly dry feet!'),
      n('He has been rehearsing outside the theater for some time. Nobody has asked him to.'),
      kip('I canst not break character. Mine director is also mine cousin, and Thanksgiving draweth nigh.'),
    ];
    if (f.leadTheater) return [kip('The show must go on! The show closeth Sunday.')];
    return [
      n('You hold up the ticket stub. It drips on his costume.'),
      kip('Forsooth! ’Tis from Friday! We sold eleven tickets, a house record!'),
      kip('Verily, a strange shiny thing did appear upon our prop table. I used it as a goblet. Then a crown.'),
      n('Was it goblet-shaped or crown-shaped?'),
      kip('I am a very good actor.'),
      kip('But at intermission it vanished! A fellow smelling of hops was admiring it.', 'leadTheater'),
    ];
  },

  hank: f => {
    if (!f.cap) return [hank('You picked a good day! I mashed in at dawn. Smell that? That’s barley turning into something wonderful.'), brewing()];
    if (f.leadBrewery) return [hank('If you find it, tell it thank you from me. It poured a lot of happy pints that night.'), brewing()];
    return [
      hank('That’s one of ours! I drew that little hop myself. Thank you for fishing it out. A cap belongs on a bottle, not in a fountain.'),
      n('You ask about the thing from the statue.'),
      hank('Oh, that! Somebody left it on my bar Friday. It was so pretty I put it on a tap. The whole room was singing by nine.'),
      hank('Saturday morning, gone. In its place: a thank-you note and half a pound cake.'),
      n('He lowers his voice.'),
      hank('That was church pound cake. You can’t fake that.', 'leadBrewery'),
    ];
  },

  opal: f => {
    if (!f.bulletin) return [
      opal('Well hey, sugar. You’re new. Have you found a church home yet?'),
      n('You have been here eleven minutes. This is the fourth time you’ve been asked.'),
      opal('You’re too thin. Take this casserole.'),
      n('You now have a casserole. There is no inventory slot for it. You simply have it, spiritually.'),
    ];
    if (f.leadChurch) return [opal('You come Sunday. You don’t have to bring anything.'), n('You absolutely have to bring something.')];
    return [
      opal('Is that our bulletin? Sopping wet? Bless your heart.'),
      n('You have been in the South long enough to know that was not a blessing.'),
      opal('Now, I’m not one to gossip.'),
      n('She settles into a more comfortable gossiping stance.'),
      opal('That shiny thing was on the dessert table Sunday, next to the congealed salad. Prettiest centerpiece we ever had.'),
      opal('Then somebody carried it off to an event. A fancy one. With cloth napkins.', 'leadChurch'),
    ];
  },

  renee: f => [
    renee('Welcome to The Curry Man! You look like you lost an argument with a goose.'),
    { who: 'Renée, Food Truck', text: 'Here. Eat. That’ll put some dignity back in you.', heal: true },
    n('It is extraordinary. You briefly forget about the crime, the town and your socks. DIGNITY RESTORED.'),
    renee(f.done ? 'We cater all the event spaces, you know. Del’avant, the Palace. Those folks use CLOTH napkins.' : 'Come back any time you’re feeling low. Everybody does. That’s the whole business model.'),
  ],

  dale: () => [
    dale('You leaving? Is that your spot? Are you LEAVING?'),
    n('This is Dale. He has been circling the square for parking since Tuesday.'),
    dale('There’s a free deck one block over, but I’m not walking from there like some kind of animal.'),
  ],

  statue: f => [
    n('The Marquis de Lafayette, hero of two revolutions, gazes nobly over the available parking.'),
    n(f.home ? 'The cockade’s in his hand. It turns out he was holding it OUT, all along.' : f.around ? 'His hand is empty, and wide open. Somebody’s left a sticky note on it: “Back Thursday, probably.”' : f.done ? 'His hand is still empty. He looks less robbed now, and more regifted.' : 'His raised hand is empty. He appears to be hailing a cab.'),
  ],
  fountainSign: () => [n('“NO WADING. NO SWIMMING. NO EXCEPTIONS. — Parks Dept.”'), n('Below, in the same handwriting: “(one exception)”')],
  truck: () => [n('THE CURRY MAN. The smell has its own gravity. People are walking here from Alabama.')],

  // Event Row
  sound: (_f, night) => night ? [
    s('Gus, Sound Guy')('CHECK! CHECK ONE! We have a SHOW! There are PEOPLE!'),
    n('He is crying. The hum is louder than ever. It’s in tune.'),
  ] : [
    s('Gus, Sound Guy')('Check. Check one. Check.'),
    n('The show isn’t until after dark. It is not after dark. He has simply found a microphone and a purpose.'),
    s('Gus, Sound Guy')('Hear that hum? Nobody else hears that hum.'),
  ],
  stage: () => [n('You step up to the amphitheater stage. The empty seats regard you warmly. It’s the best crowd you’ve ever had.')],
  closedEast: () => [n('ROAD CLOSED. The rest of Troup County is under construction.'), n('It will be ready when it’s ready. This is also the official policy on the actual roads.')],

  // LaGrange College and points west
  professor: () => [
    s('Professor Abernathy')('This is the highest hill in LaGrange, you know. Every class is uphill. Both ways. We’ve measured.'),
    n('A student jogs past in tears, carrying a diorama.'),
  ],
  frisbee: () => [s('Theo, Sophomore')('We need a fourth for frisbee.'), n('You throw it. It lands on the roof of Smith Hall.'), s('Theo, Sophomore')('We need a frisbee.')],
  collegeSign: () => [n('LAGRANGE COLLEGE. Founded 1831. Lender of one (1) statue.')],
  gardener: () => [
    s('Mr. Boone, Boxwoods')('Sarah Ferrell started this garden in the 1840s. Those hedges spell things, if you stand right.'),
    s('Mr. Boone, Boxwoods')('There’s a maze, too. Folks go in for five minutes. I bring them sandwiches.'),
    n('Historically, there is no maze. The Parks Dept. would like you to know the game added it.'),
  ],
  maze: () => [n('The heart of the maze! A sundial, a bench and a folded note.'), n('“Congratulations. Now get back out. — Mr. Boone”')],
  lily: () => [n('The lily pond. A frog looks at you as if you’re the one who’s out of place.')],

  // Callaway Campus and the stadium
  volley: () => [
    s('Marisol, Beach Volleyball')('Yes, it’s a beach. The sand’s real. The ocean’s four hours that way. Don’t ruin this.'),
    { who: 'Marisol, Beach Volleyball', text: 'You in?', choices: [
      { label: 'Serve', then: [n('You serve. It goes over the net! It goes over the fence. It goes over Dallis Street.'), s('Marisol, Beach Volleyball')('…Again!')] },
      { label: 'Just watching', then: [s('Marisol, Beach Volleyball')('Watching is also a position. It’s called “libero’s roommate.”')] }] },
  ],
  tennis: () => [s('Coach Lindqvist, Tennis')('Bend your knees.'), n('You’re just standing there.'), s('Coach Lindqvist, Tennis')('Bend them anyway. For life.')],
  soccer: () => [
    { who: 'Omari, Striker', text: 'Penalty kick! Left or right?', choices: [
      { label: 'Left', then: [n('You shoot left. The keeper dives left. It’s saved! The whole team pats your head, one at a time.')] },
      { label: 'Right', then: [{ text: 'You shoot right. The keeper dives left. GOAL! You are carried eleven feet. DIGNITY RESTORED.', heal: true }] }] },
  ],
  coach: (_f, night) => night ? [
    s('Coach Pruitt, Football')('FRIDAY NIGHT, BABY!'), n('It may not be Friday. Under these lights, it’s always Friday.'),
    s('Coach Pruitt, Football')('Run Panther Left! No, the OTHER left!'),
  ] : [s('Coach Pruitt, Football')('Come back after dark. The lights come on, the whole county shows up, and Gus does the announcing.'), n('From somewhere, faintly: “Check.”')],
  fans: () => [{ who: 'The Student Section', text: 'GIVE ME A “P”!', choices: [
    { label: '“P!”', then: [{ text: 'The roar nearly lifts you off the ground. You belong to something now. DIGNITY RESTORED.', heal: true }] },
    { label: '“Why?”', then: [s('The Student Section')('That’s… not how it works.')] }] }],
  campusSign: () => [n('CALLAWAY CAMPUS. Auditorium, soccer, tennis, beach volleyball, and Callaway Stadium across Dallis Street.')],

  // After dark
  ghost: f => [
    s('The Ghost of Lafayette')('Bonsoir. Do not be alarmed. I am only here for the fountain. The acoustics, they are very good.'),
    ...(f.kialead ? [s('The Ghost of Lafayette')('The tower, yes? Good. It has a better view than I do. Forty-nine years I am looking at the same bank.')]
      : f.done ? [s('The Ghost of Lafayette')('It is passed from hand to hand, like a bad fruitcake. In France we call this… also a fruitcake.')]
      : [s('The Ghost of Lafayette')('My hand is cold. I had a thing in it. I designed it myself, you know.')]),
    n('You ask him what it was.'),
    s('The Ghost of Lafayette')('A cock—'),
    n('A truck honks. He dissolves in embarrassment. It’s Dale. It’s always Dale.'),
  ],
  fan: () => [
    { who: 'Concertgoer', text: 'This band is INCREDIBLE. Are you going to dance or just stand there being new?', choices: [
      { label: 'Dance', then: [n('You dance. It is not good. It is, however, sincere.'), { text: 'Four strangers nod at you. In this town that’s a parade. DIGNITY RESTORED.', heal: true }] },
      { label: 'Stand there', then: [n('You stand there, being new.')] },
    ] },
  ],
  stargazer: () => [
    s('Nadia, Stargazer')('You can see everything from out here. That’s Orion. That’s Venus. That’s Randy’s headlights.'),
    n('Randy is still backing up the trailer.'),
  ],
  bench: (_f, night) => [{
    text: night ? 'A bench. It’s late. You could rest your eyes until morning.' : 'A bench. You could sit here until dark. The town’s different at night.',
    choices: [
      { label: night ? 'Sleep until morning' : 'Sit until dark', then: [{ text: night ? 'You wake up at seven with a bench pattern on your face.' : 'You sit. Four people ask if you’re all right. The streetlights flicker on.', wait: night ? 'day' : 'night' }] },
      { label: 'Keep moving', then: [] },
    ],
  }],

  // Inside Whose Pie
  pieguy: () => {
    const pie = s('Man Holding a Pie');
    return [{ who: 'Man Holding a Pie', text: 'WHOSE PIE is this? Is this YOUR PIE?', choices: [
      { label: 'No', then: [pie('Then WHOSE PIE is it?'), n('You say you don’t know.'), { who: 'Man Holding a Pie', text: 'So it COULD be YOUR PIE.', choices: [
        { label: 'I guess it could', then: [pie('HA!'), n('He writes your name on the box. He looks at it. He crosses it out.'), pie('I got excited. WHOSE PIE is this?')] },
        { label: 'It couldn’t', then: [pie('That’s EXACTLY what somebody with a PIE would say.')] }] }] },
      { label: 'Yes, it’s my pie', then: [pie('It IS?'), n('His whole face changes. He’s been asking since 2009.'), pie('What KIND of pie is it?'), n('You look at the pie. You can see the pie. You say pepperoni.'), n('It’s a long, terrible silence.'), pie('…Lucky guess.'), n('He reaches under the table and takes out a second pie.'), pie('Then WHOSE PIE is THIS?')] },
      { label: 'Is it YOUR pie?', then: [n('He opens his mouth. He looks at the pie. He looks at his hands, which are holding the pie.'), pie('Nobody’s ever asked me that.'), n('He sits down. He takes a bite. He weeps.'), pie('It’s not mine. It has OLIVES.'), n('He stands back up.'), pie('WHOSE PIE IS THIS?')] }] }];
  },

  // The church lots
  potluck: () => [
    s('Sister Glenda, Both Churches')('This lot’s the Baptists’. That lot’s the Methodists’. I park on the flowerbed. I’m nondenominational.'),
    s('Sister Glenda, Both Churches')('Every October it’s trunk or treat out here after dark. Bring candy. LOTS of candy. They travel in packs.'),
  ],
  lotSign: () => [n('CHURCH PARKING. Trunk or treat every night in October, after dark. All other nights: just parking. Enjoy it. Dale can’t find this place.')],

  // The lake
  randy: () => [
    s('Randy, Backing Up a Trailer')('Don’t say a word. I almost had it.'),
    n('Randy has been backing this trailer down this ramp since sunrise. The boat has not touched water. The boat has touched several other things.'),
    s('Randy, Backing Up a Trailer')('My wife’s guiding me in. She went home at nine.'),
  ],
  captain: f => {
    const cap = s('Captain Wade');
    if (f.lakelead) return [cap('The plant’s down the road, south of the main ramp. Tell ’em the Captain sent you. They won’t know who that is.')];
    if (!(f.palace && f.delavant)) return [
      cap('Ahoy. You’ve reached my island. I’m a captain.'),
      n('Of what, he does not say. He is sitting on a cooler.'),
      cap('Lake’s been here since the seventies. I’ve been here since lunch.'),
    ];
    return [
      cap('The shiny thing? Sure! They gave it to me at the gala. “Best Boat.” I don’t even have a boat.'),
      n('You look around. You are both on an island.'),
      cap('I’d rather not discuss it.'),
      cap('Anyway, it didn’t match my cooler, so I gave it to my cousin. She’s in quality control down at the Kia plant.', 'lakelead'),
    ];
  },
  rampSign: () => [n('LAKE ACCESS. Three public ramps, one island, and no lifeguard, because you are an adult.'), n('Kayaks are free to borrow. Walk down any ramp and poke the water.')],

  // The plant
  guard: () => [
    s('Officer Lyle, Gatehouse')('Welcome to the Kia plant. Visitors go in the front. Watch for the parts carts.'),
    n('Why, are they dangerous?'),
    s('Officer Lyle, Gatehouse')('They’re PUNCTUAL. Nobody’s ready for it.'),
  ],
};

/** Shouted at you for as long as you're in Whose Pie. */
export const PIE_BARKS = ['“WHOSE PIE is this?”', '“Is this YOUR PIE?”', '“WHOSE PIE is this? Is this YOUR PIE?”', '“Somebody’s PIE is getting COLD!”', '“You look like a person with a PIE.”', '“I’m going to ask ONE more time.”'];

export const DALE_BARKS = ['“You LEAVING?”', '“Is that a spot?”', '“Was that a spot?!”', '“I’ll go around again.”'];

/** Shown on a card when a chapter closes. */
export const CARDS: Partial<Record<Flag, { title: string; text: string[] }>> = {
  done: { title: 'It wasn’t a robbery. It was a regifting.', text: ['Three people had the thing. None of them started it, and somebody with cloth napkins has it now.', 'The roads are open now. Check the map in your backpack and go see who around here irons a napkin.'] },
  kialead: { title: 'To the tower. Eventually.', text: ['It’s been a goblet, a tap handle, a centerpiece, a boat trophy and a cupholder accessory. Now it’s headed for Callaway Tower.', 'It stands past the stadium on Dallis Street, locked up tight. The library keeps the Callaway family papers. Start there.'] },
};

// Mild dangers. Each gets a warning, then a comment if it gets you.
export const DANGER = {
  goose: { warn: 'A goose has noticed you.', hit: 'The goose was right and you were wrong.', shoo: 'You told a goose no. It’ll remember.' },
  cart: { warn: 'Runaway shopping cart!', hit: 'Struck by a cart with one bad wheel.' },
  robot: { warn: 'Parts cart coming through!', hit: 'The parts cart was on schedule. You weren’t.' },
  jetski: { warn: 'Jet ski! Somebody’s nephew!', hit: 'He waved. That made it worse.' },
  raccoon: { warn: 'A raccoon wants your snacks.', hit: 'Mugged by a raccoon. He had such little hands.', shoo: 'The raccoon leaves, muttering.' },
  ants: { warn: 'Fire ants! Watch your step.', hit: 'You’ve met the fire ants.' },
  storm: { warn: 'Pop-up thunderstorm. Dodge the pine cones!', hit: 'Bonked by a pine cone.' },
};
export const FAINT: Page[] = [
  n('You are out of dignity.'),
  { text: 'You sit on the ground for a while. Several people pretend not to see. One brings you a sweet tea.', heal: true },
  n('Okay. Back to it.'),
];
export const DUSK = 'The streetlights are on. Legally, you should be home.';
export const DAWN = 'Morning. The town pretends last night didn’t happen.';
export const JAR = 'A full jar of fireflies! Dignity restored. You let them go, like a decent person.';

// The end of the story, the side quests, and the gossip that points to them.
// A quest is a list of steps. Each step waits at one place until you talk there.
import type { Flag, Flags, Page } from './story';
import type { Gear, Item } from './pack';
import { OUTBREAK } from './outbreak';
import { LODGE_QUEST } from './lodge';

export interface Step {
  at: string;        // a spot's id, 'in:<building>' for whoever's inside, or 'thing1@<building>'
  hint: string;      // what the journal says to do next
  say: (night: boolean) => Page[];  // a page with `next` finishes the step
  night?: true;
  gives?: Gear;      // handed over when the step is done
  need?: Item; lack?: Page[];       // uses one up
  pickup?: { zone: string; x: number; y: number; sprite: string };
}
export interface Quest { id: string; name: string; when?: (f: Flags) => boolean; steps: Step[]; cash?: number; items?: Partial<Record<Item, number>>; gear?: Gear; heal?: true; after: string }

const n = (text: string, more: Partial<Page> = {}): Page => ({ text, ...more });
const s = (who: string) => (text: string, more: Partial<Page> = {}): Page => ({ who, text, ...more });
const ask = (who: string | undefined, text: string, ...c: [string, Page[]][]): Page => ({ who, text, choices: c.map(([label, then]) => ({ label, then })) });
const next = { next: true } as const;

const maestro = s('The Maestro'), glenda = s('Sister Glenda, Both Churches'), dale = s('Dale, Motorist'), clerk = s('Clerk'), prof = s('Professor Abernathy'), darlene = s('Darlene, Parks Dept.'), earl = s('Earl, Historian');
const tuttle = s('Mr. Tuttle'), finch = s('Mr. Finch'), kip = s('Kip, Actor'), sal = s('Sal'), tanya = s('Tanya, Quality Control'), wade = s('Captain Wade');
const law = s('Attorney Beaumont'), walt = s('Walt'), opal = s('Miss Opal'), sue = s('Reverend Sue'), ghost = s('The Ghost of Lafayette'), dez = s('Dez'), gus = s('Gus, Sound Guy'), randy = s('Randy, Backing Up a Trailer'), bern = s('Bernadette'), mike = s('Big Mike'), teller = s('Teller');

/** The last chapter. Starts once you've opened the vault. */
export const FINALE: Quest = {
  id: 'finale', name: 'The long way home', when: f => !!f.vault, after: 'You found out who robbed Lafayette. It’s a better story than the one Earl was telling.',
  steps: [
    { at: 'cushion', hint: 'Look closer at the empty cushion in the vault under Callaway Tower', say: () => [
      n('A velvet cushion with a dent in it, exactly the size of a thing a statue might hold.'),
      n('There’s a thank-you note tucked underneath. In this town there’s always a thank-you note.'),
      n('“Dear Order: Thank you for the loan. We needed something for the big finish. It was VERY LOUD. Gratefully, the Maestro.”'),
      n('So the Order loaned it to the orchestra. You’re not chasing a thief. You’re chasing good manners.', next)] },
    { at: 'in:auditorium', hint: 'Ask the Maestro about the “big finish,” at Callaway Auditorium', say: () => [
      maestro('Ah! You have come about the INSTRUMENT!'), n('Instrument?'),
      maestro('Our triangle went missing. The percussionist counts 212 bars of rest, then plays one note. ONE. I could not take that from him.'),
      maestro('So he struck… the thing.'), n('It went “ting”?'), maestro('It went HALLELUJAH.'),
      maestro('Three people proposed marriage. One of them was already married. It was to the same woman. She said yes again.'),
      maestro('I could never use it twice. One does not follow perfection. I gave it to Sister Glenda, for church bingo.', next)] },
    { at: 'potluck', hint: 'Ask Sister Glenda about bingo, at the church parking lots', say: () => [
      glenda('Bingo! Yes! That was our grand prize. It was that or a ham.'), n('And?'), glenda('And some folks are still upset about the ham.'),
      glenda('Card B-7 won it. She looked it over and said, “Well, that’ll hold a door.”'),
      n('You ask who “she” was.'), glenda('Oh, I couldn’t tell you. That’d be gossip.'), n('She writes the letter D on a napkin, slides it to you, and looks at the sky.', next)] },
    { at: 'dale', hint: 'Somebody with a D. Dale starts with a D. Flag him down on the square', say: () => [
      n('D. You know a D.'), dale('Bingo? Me? I’ve been in this car since Tuesday.'),
      dale('I won a raffle once. First prize was a parking spot.'), n('That’s wonderful.'), dale('It was a PICTURE of a parking spot.'),
      dale('You want to know about doors, though? The Annex Annex door’s been propped open for days. I get a little puff of their air conditioning every lap.'),
      n('A door. Being held.'), dale('Northeast corner. Best four seconds of my day.', next)] },
    { at: 'in:annex', hint: 'See what’s holding the door at the City Hall Annex Annex', say: () => [
      clerk('If it’s about the door, we’re aware. It came like that.'),
      n('You turn around. You look down.'), n('The door is being held open by a shiny thing, about the size of a statue’s hand.'),
      n('You stepped over it when you came in. It’s possible you said “excuse me.”'),
      clerk('The Parks director won it at bingo. She said it was too pretty to throw out and too ugly to keep.'),
      n('Parks director. With a D. Oh no.'),
      n('You pick it up. The door swings shut for the first time in days. Somewhere outside, Dale screams “NO!”'),
      n('You have THE THING! You still don’t know what it is.', next)] },
    { at: 'professor', hint: 'Find out what the thing IS. The statue’s on loan from the college, so ask Professor Abernathy', say: () => [
      prof('Good heavens. Do you know what you’re holding?'),
      n('You say: a goblet, a crown, a tap handle, a centerpiece, a boat trophy, a cupholder accessory, a triangle and a doorstop.'),
      prof('It’s a COCKADE.'), n('You both wait for someone to honk. For once, nobody does.'),
      prof('It’s a ribbon you pin to your hat. Red, white and blue. Lafayette gave it to the French Revolution in 1789.'),
      prof('He’s supposed to have said it would go around the world.'), n('It’s made a decent start on the county.'),
      prof('You see? He isn’t holding up a prize. He’s handing it to somebody. He’s been trying to give it away this whole time.', next)] },
    { at: 'darlene', hint: 'Break it to Darlene, gently, at the fountain', say: () => [
      n('You hold it out. Darlene looks at it for a long time.'), darlene('That’s my doorstop.'), n('You wait.'), darlene('That’s my DOORSTOP.'),
      darlene('I have been yelling at a fountain for a WEEK. I put up FLYERS. I interviewed a DUCK.'),
      darlene('And it was holding my door.'), n('You tell her nobody could say what it looked like, so nobody could have known.'),
      darlene('I filled out the incident report. Under “last seen” I put “unknown.” I was LEANING on it.'),
      n('She sits down on the fountain. It’s the first time she’s sat down in nine years.'),
      darlene('Okay. So that’s where it went. But who took it down in the first place?'),
      n('You think about a history book with the pages torn out. About a library card with one name on it.'),
      n('You both look at the bench.', next)] },
    { at: 'earl', hint: 'Have a seat next to Earl', say: () => [
      n('You sit down. You put the cockade on the bench between you. Earl doesn’t look at it.'),
      earl('Nice weather.'), n('It is whatever weather it is. You wait.'),
      earl('Sixty years I’ve been telling people what he’s holding. A trophy. A telescope. Once, for some tourists, a biscuit.'),
      earl('I wrote nine books. And one night I thought, Earl, you’ve never once gone up there and LOOKED.'),
      earl('So I borrowed Walt’s ladder. And it was a ribbon. All those books, and it was a ribbon for a hat.'),
      n('That’s why the pages are torn out.'),
      earl('It came off in my hand. I panicked. I set it on the prop table at the theater, where it’d look like it belonged.'),
      earl('And then it started going around. And every place it landed, folks had the best night they’d had all year.'),
      earl('I kept meaning to put it back. I just couldn’t figure out how to want to.'),
      ask('Earl, Historian', 'So. You going to tell everybody?',
        ['Tell the truth. It’s a better story', [earl('You think so?'), n('You say nobody ever needed the trophy. They needed somebody to sit down and tell them something.'), earl('Well. Book ten, then. I’ll need you to check the facts. Nobody’s ever checked the facts.', { set: 'told' }), n('Now there’s only one thing left to decide. Lafayette’s waiting.', next)]],
        ['Your secret’s safe with me', [earl('You’re all right, newcomer.'), n('From six feet away, Darlene says, “I can HEAR you, Earl.”'), earl('Dang it.', { set: 'told' }), n('Now there’s only one thing left to decide. Lafayette’s waiting.', next)]])] },
    { at: 'statue', hint: 'Take the cockade to Lafayette, in the fountain', say: () => [
      n('You wade out to the statue with the cockade in your hand. Your socks have made their peace with it.'),
      n('A crowd has gathered. Nobody called anybody. It’s that kind of town.'),
      n('Kip’s here, and Hank, and Miss Opal with a casserole. Captain Wade came by kayak, which doesn’t make sense, and nobody brings it up.'),
      ask(undefined, 'His hand is open. It has been open all along.',
        ['Put it back', [
          n('You climb up and set the cockade in Lafayette’s hand. It clicks. It fits perfectly, as it would.'), n('Everyone goes quiet. Then the percussionist, who has been counting, goes “ting.”'),
          darlene('He looks… less like he’s hailing a cab.'), n('It’s the nicest thing she’s ever said about him.'), n('The whole square eats casserole standing up until the streetlights come on.', { set: 'home', heal: true, ...next })]],
        ['Keep it going around', [
          n('You look at the cockade. You look at the crowd. You turn around and hand it to the person behind you.'), n('It’s Randy. He’s never won anything. He has to set down his keys.'),
          darlene('You can’t just… well. Huh.'), n('She takes out the incident report. She crosses out MISSING and writes ON TOUR.'), n('By the end of the night it’s been a hat, a cake topper and somebody’s best man.', { set: 'around', heal: true, ...next })]])] },
  ],
};
export const ENDINGS: Partial<Record<Flag, { title: string; text: string[] }>> = {
  home: { title: 'Who robbed Lafayette? Nobody, really.', text: ['The cockade’s back where it belongs. Once a year, on the anniversary, they take it down and pass it around. Darlene made a form for it.', 'Somebody stops you on the square and asks for directions. You know the way. You tell them a story about it first.', 'You have lived here for a while now.'] },
  around: { title: 'Who has it now? Wouldn’t you like to know.', text: ['Lafayette’s hand is empty, and everybody knows why. Last week the cockade was on a tractor. This week it’s at a baby shower. It always comes with a thank-you note.', 'Somebody stops you on the square and asks what the statue’s holding. You tell them, “Nothing. He’s giving it to you.”', 'You have lived here for a while now.'] },
};

export const SIDE: Quest[] = [
  OUTBREAK,
  LODGE_QUEST,
  { id: 'trade', name: 'One good trade', gear: 'hat', cash: 15, after: 'One left shoe became one captain’s hat. Economists are furious.', steps: [
    { at: 'in:shoes', hint: 'Talk to Mr. Tuttle at the shoe store', say: () => [
      tuttle('Twenty-nine years I’ve been trying to sell this left shoe.'), n('Just the left one?'), tuttle('The right one walked off.'),
      ask('Mr. Tuttle', 'Take it. Trade it up. That’s how I got this store. It’s also how I’m losing it.',
        ['Take the shoe', [n('You got ONE LEFT SHOE! It’s a size eleven. It has a certain confidence.'), tuttle('Somebody out there only needs the one.', next)]],
        ['I have two already', [tuttle('So did everybody, once.')]])] },
    { at: 'in:tux', hint: 'Trade the left shoe. Who in town needs only one? Try the tux rental, on South Main', say: () => [
      finch('Is that… a left?'), n('He leads you to a mannequin in the window. It has one leg.'), finch('Gerald has waited so long.'),
      n('The shoe fits. Mr. Finch has to turn around for a minute.'), finch('Please. Take this bow tie. It’s a clip-on. Tell no one.'), n('You got a BOW TIE!', next)] },
    { at: 'kip', hint: 'Trade the bow tie. Kip’s costume looks bare at the neck', say: () => [
      kip('Hold! What splendor is this? Mine neck hath been naked since Act One!'), n('You clip it on him. He stands four inches taller.'),
      kip('In trade, take my blade! ’Tis foam, yet it hath slain mine cousin nightly and twice on Saturdays.'), n('You got a FOAM SWORD!', next)] },
    { at: 'in:pizza', hint: 'Trade the foam sword. Somebody must have a terrible time cutting things. Try Sal, at Pizza Zilla', say: () => [
      sal('You want to know why it takes forty minutes?'), n('You’ve wondered.'), sal('Pizza cutter broke in March. We’ve been using a spoon.'),
      n('You offer the foam sword. He swings it once. Eight perfect slices.'), sal('…That shouldn’t work.'), n('Nobody discusses it further.'),
      sal('Here. The Garage Door. It’s a pizza the size of a garage door. It doesn’t fit in the building.'), n('You got THE GARAGE DOOR!', next)] },
    { at: 'in:kia', hint: 'Trade the enormous pizza. Find a lot of hungry people. The Kia plant’s between shifts', say: () => [
      tanya('Visitors can’t bring in outside… is that for EVERYONE?'), n('The line stops for the first time in eleven years. Even the robot arm takes a slice. It has no mouth. It just wanted to be asked.'),
      tanya('Take this steering wheel. It’s perfect, except that it only turns left.'), n('You got a STEERING WHEEL!', next)] },
    { at: 'captain', hint: 'Trade the steering wheel. Who needs a piece of a boat? Paddle out to the Captain’s island', say: () => [
      wade('Is that a WHEEL?'), n('He holds it out in front of him. He turns it left. He makes a small motor sound with his mouth.'),
      wade('You know what this means? I’m five percent of the way to a boat.'), n('He takes off his hat. Under it is a smaller hat.'), wade('You’ve earned this. You’re a captain now. Of what, you don’t have to say.', next)] },
  ] },
  { id: 'dale', name: 'A spot for Dale', when: f => !!f.done, cash: 25, after: 'Dale found a spot. It was never about the spot.', steps: [
    { at: 'dale', hint: 'Flag down Dale on the square', say: () => [
      dale('I had a dream last night. I was parallel parking. There was so much ROOM.'), n('His voice cracks.'),
      ask('Dale, Motorist', 'I can’t do this alone. Would you help me find a spot?',
        ['Of course, Dale', [dale('You mean it? Talk to Beaumont, over at the law office. There’s got to be a law.'), n('He drives off at four miles an hour, crying with the windows down.', next)]],
        ['There’s a free deck', [dale('I thought you were different.')]])] },
    { at: 'in:law', hint: 'Ask Attorney Beaumont whether there’s a law about parking', say: () => [
      law('There is, in fact, a law.'), n('He takes down a huge book and opens it. There’s an egg in it. He takes down a different book.'),
      law('“One space on the square shall be kept for the Marquis, his horse, or whoever has been waiting longest.” Nobody’s ever repealed it. Nobody’s ever read it.'),
      law('You’ll need a Form 12.'), n('Of course you will.', next)] },
    { at: 'in:annex', hint: 'Get a Form 12 at the City Hall Annex Annex', say: () => [
      clerk('Form 12? We found the cabinet! It was in the cabinet room. Take a number.'), n('You’re number 9,005. They are now serving “Doug.”'),
      ask(undefined, 'Nobody has seen Doug in years.',
        ['“I’m Doug.”', [clerk('DOUG!'), n('The whole office stands up. Somebody brings a cake. It’s been ready for a while.'), clerk('We’d almost given up. One Form 12, Doug. It’s so good to see you.'), n('You have to be Doug in here forever now.', next)]],
        ['Wait your turn', [n('You wait. Seasons pass in the window. They’re only painted on it.'), clerk('Doug? Last call for Doug. All right. 9,005.'), n('You got a FORM 12! Outside, a man runs up the steps, sees the sign flip and falls to his knees. Sorry, Doug.', next)]])] },
    { at: 'in:hardware', hint: 'Have a RESERVED sign made at the hardware store', say: () => [
      walt('A sign, huh. What’s it for?'), n('You tell him.'), walt('For DALE?'), n('Walt takes off his cap. Three men come out of aisle four and take off theirs.'),
      walt('No charge. Well. Eleven cents.'), n('You got a RESERVED SIGN! It only took the full forty minutes.', next)] },
    { at: 'dale', hint: 'Bring Dale the good news', say: () => [
      n('You plant the sign at the curb. Dale sees it. He signals. He signals for a very long time.'), n('He parks. He turns off the engine.'), n('You can hear birds. Were there always birds?'),
      dale('So this is it.'), n('Eleven seconds go by.'), dale('What do people… DO? After they park?'), n('You say they usually get out.'), dale('And go WHERE?'),
      n('He looks at the steering wheel. He looks at the road. He smiles, for the first time since Tuesday.'), dale('You know what, I think I like the driving.'),
      n('He pulls out. The spot’s gone in under a second. It’s Randy. With the trailer.', next)] },
  ] },
  { id: 'casserole', name: 'The Casserole Accords', when: f => !!f.leadChurch, items: { snack: 4 }, heal: true, after: 'Two churches, one recipe, no survivors.', steps: [
    { at: 'opal', hint: 'Talk to Miss Opal, outside First Second Baptist', say: () => [
      opal('Sugar, would you run this casserole down to Reverend Sue? It’s just neighborly.'), n('The dish has “OPAL” written on it in four places.'),
      ask('Miss Opal', 'You tell me what her face does.', ['Yes, ma’am', [n('You got a CASSEROLE! An actual one, this time. It’s hot and it weighs as much as a tire.', next)]], ['I’m full', [opal('Nobody asked if you were full.')]])] },
    { at: 'in:methodist', hint: 'Carry the casserole to Reverend Sue, at Second First Methodist', say: () => [
      n('Reverend Sue takes one bite. Her face does nothing. It does nothing so hard that you take a step back.'), sue('Well, isn’t that… brave.'),
      sue('Take her one of mine. Mine has CRACKERS on top. Crushed by hand. Tell her I prayed over it.'), n('You got a COUNTER-CASSEROLE!', next)] },
    { at: 'opal', hint: 'Bring the counter-casserole back to Miss Opal', say: () => [
      opal('Crackers.'), n('A bird stops singing.'), opal('She put CRACKERS on it. On purpose.'), opal('All right. You take her this one. It’s got the fried onions.'), n('Somewhere, a curtain closes. You got THE ONE WITH THE ONIONS!', next)] },
    { at: 'in:methodist', hint: 'Deliver the one with the onions. May God be with you', say: () => [
      sue('Onions.'), n('She locks the front door. She unlocks it again. She was just making a point.'), sue('Then we settle it. One judge. Both casseroles. Sister Glenda, in the parking lot.'), n('You got TWO CASSEROLES! You can’t feel your arms.', next)] },
    { at: 'potluck', hint: 'Take both casseroles to Sister Glenda, at the church lots', say: () => [
      n('Glenda gets out two forks and a folding chair. Both congregations are watching through the hedge.'),
      ask('Sister Glenda, Both Churches', 'I won’t do it. I have to live here. YOU pick.',
        ['The Baptist one', [n('A roar from the hedge on the left. From the right, a silence you can feel in your teeth.'), glenda('Turn the dish over, honey.'), ...recipe()]],
        ['The Methodist one', [n('A roar from the hedge on the right. On the left, somebody whispers, “Bless their heart,” and it lands.'), glenda('Turn the dish over, honey.'), ...recipe()]],
        ['They taste the same', [n('Gasps. A hat falls off.'), glenda('FINALLY. Turn the dish over, honey.'), ...recipe()]])] },
  ] },
  { id: 'cats', name: 'Six lost cats', items: { candy: 8 }, cash: 10, after: 'One cat, six names, full legal representation.', steps: [
    { at: 'thing1@coffee', hint: 'Check the community board at Café Fruleé', say: () => [
      n('Six LOST CAT posters. Duke. Princess. Mr. Business. Tax Return. Biscuit. Steve.'), n('You step back. You step back further.'), n('It’s the same cat.'),
      n('At the bottom: one FOUND CAT. “Very smug. Won’t say where it lives. See Bernadette, at Y Knot Yarn.”', next)] },
    { at: 'in:yarn', hint: 'Ask Bernadette about the smug cat, at Y Knot Yarn', say: () => [
      bern('That’s Princess. She’s mine.'), n('The cat looks at you. The cat knows that you know.'), bern('She sleeps here every night.'), n('Every night?'), bern('Every night until nine. Then she goes out for her “walk.”'), n('You take one of the posters off the stack. Duke belongs to Big Mike, at the barber shop.', next)] },
    { at: 'in:barber', hint: 'Ask Big Mike about Duke, at the barber shop', say: () => [
      mike('Duke! Best barber’s cat there is. Here every morning, six to nine.'), n('And after nine?'), mike('He’s got a job at Loan Some Dove.'), n('He says this like it’s normal. The four men nod. It’s normal.', next)] },
    { at: 'in:bank', hint: 'Ask at Loan Some Dove Bank about a cat with a job', say: () => [
      teller('Mr. Business? He’s our assistant manager.'), n('You laugh. The teller doesn’t.'), teller('He approved my car loan.'), n('There’s a tiny desk. It has a tiny nameplate. It’s better than your desk.'), teller('If this is about custody, he has a lawyer.', next)] },
    { at: 'in:law', hint: 'Talk to the cat’s lawyer', say: () => [
      law('My client has six homes, six names and eleven breakfasts. He has broken no laws.'), law('He would like it to continue.'), n('The cat is on the desk. It was not there a second ago. It’s sitting on an egg.'),
      ask('Attorney Beaumont', 'My client offers you candy and ten dollars for your silence.', ['Take the deal', [n('You shake the paw. It’s a firm paw.'), n('On your way out you hear it ask for a raise.', next)]], ['The people deserve to know', [law('The people deserve to FEEL like they own a cat.'), n('That’s so reasonable that you take the deal anyway.', next)]])] },
  ] },
  { id: 'ghost', name: 'Unfinished business', when: f => !!f.met, cash: 30, heal: true, after: 'He came to see a town named for his home. Now he has.', steps: [
    { at: 'ghost', night: true, hint: 'Talk to the ghost by the fountain, after dark', say: () => [
      ghost('Bonsoir. You have legs, yes? Good ones?'), n('You say they’re fine.'), ghost('I cannot leave this fountain. It is two hundred years, and I have seen one bank, four churches and Dale.'),
      ghost('This town is named for my home. La Grange. And I have never seen it. Not the gardens. Not the lake.'),
      ask('The Ghost of Lafayette', 'You could bring me some of it?', ['I’d be honored', [ghost('A flower from the gardens. Water from the lake. And music! Something of the people!'), n('He salutes. His hand goes through his hat.', next)]], ['I’m kind of busy', [ghost('I, also, was busy. I did two revolutions.')]])] },
    { at: 'lily', hint: 'Bring the ghost a flower, from the lily pond at Hills & Dales', say: () => [
      n('You pick one water lily. You look around. The frog saw everything.'), n('The frog gets in your bag. This wasn’t discussed.'), n('You got a WATER LILY and, it seems, A FROG!', next)] },
    { at: 'rampSign', hint: 'Bring the ghost some lake water, from the boat ramp at West Point Lake', say: () => [
      n('You fill a jar at the ramp. It’s mostly lake, with notes of sunscreen.'), n('There’s a minnow in it. The minnow looks at the frog. The frog looks at the minnow. It’s going to be a long walk.'), n('You got a JAR OF LAKE!', next)] },
    { at: 'in:records', hint: 'Bring the ghost some music of the people, from Vinyl Destination Records', say: () => [
      dez('Something “of the people”? For who?'), n('You tell the truth: a dead French general.'), dez('Huh.'), n('It’s a much shorter “huh” than last time.'),
      dez('Give him this. It’s Gus, live at the amphitheater. Just the one word, for forty minutes. But you can hear the crowd behind him. You can hear EVERYBODY.'), n('You got GUS LIVE: “CHECK”!', next)] },
    { at: 'ghost', night: true, hint: 'Bring it all to the ghost, after dark', say: () => [
      n('You set the lily on the water. You pour in the jar. You play the record on your phone, quietly.'), n('“Check,” says Gus. “Check one.” Behind him, four hundred people laugh at the same time.'),
      ghost('So many of them.'), n('He listens to the whole side.'), ghost('When I came through Georgia I said that it looked like home. I was being polite. One says these things.'),
      ghost('And they named a town for it. And then they went and made it true.'), n('The frog gets out of your bag and sits beside him. They seem to understand each other.'),
      ghost('Take this, my friend. It is thirty dollars. People throw it at me. I do not know why.', next)] },
  ] },
  { id: 'mic', name: 'Open mic night', cash: 20, heal: true, after: 'You killed at Boyd Park. Gus is still explaining your jokes to people.', steps: [
    { at: 'sound', night: true, hint: 'Find Gus at the Boyd Park amphitheater, after dark', say: () => mic() },
  ] },
  { id: 'goose', name: 'The goose treaty', cash: 15, items: { bandage: 2 }, after: 'Peace in our time, near the boat ramp.', steps: [
    { at: 'randy', hint: 'Talk to Randy at the boat ramp, West Point Lake', say: () => [
      randy('I could back this in EASY. It’s not me. It’s HIM.'), n('He points. In the grass by the parked cars stands a goose. It’s standing like it pays rent.'),
      randy('Every time I get close, he honks. I think he’s saying “left.” It’s never left.'),
      ask('Randy, Backing Up a Trailer', 'Somebody’s got to talk to him.', ['I speak a little goose', [randy('Take food. Don’t look him in the eye. Don’t look him in the OTHER eye.', next)]], ['That’s a goose', [randy('That’s what HE wants you to think.')]])] },
    { at: 'q:goose', hint: 'Negotiate with the goose, near the parked cars. Bring a boxed lunch', need: 'snack', pickup: { zone: 'lake', x: 700, y: 436, sprite: 'goose' },
      lack: [n('The goose looks at your hands. They’re empty. The goose looks at you. Talks are suspended.'), n('You’ll need a boxed lunch. Any restaurant will pack one.')], say: () => [
      n('You set the boxed lunch on the grass and sit down across from the goose.'),
      ask('The Goose', 'HONK.', ['“We respect your land.”', [s('The Goose')('Honk.'), n('That one was softer. You think.')]], ['“HONK.”', [s('The Goose')('…'), n('You’ve either said something beautiful or insulted its mother. It thinks it over for a while.')]]),
      ask('The Goose', 'Honk, honk. HONK.', ['Offer Randy’s hat', [n('It accepts. Randy isn’t wearing a hat. That’s now Randy’s problem.')]], ['Offer weekends', [n('It wants weekends AND federal holidays. You give up Presidents’ Day.')]]),
      n('The goose signs the treaty by standing on it.'), n('You got PEACE! Also, the goose is wearing your receipt.', next)] },
    { at: 'randy', hint: 'Tell Randy the ramp is clear', say: () => [
      n('Randy gets in the truck. He takes a breath. The goose walks behind him and raises one wing.'), s('The Goose')('Honk.'), n('Randy turns left. The trailer goes straight in.'),
      randy('It was LEFT! It was left the WHOLE TIME!'), n('The boat floats! So does the truck, briefly.'), randy('Worth it. Here. And don’t tell my wife about the truck. She’s watching. She’s… waving. Hi, honey.', next)] },
  ] },
];

function recipe(): Page[] {
  return [n('Taped to the bottom of each dish is the same recipe card. Same handwriting. “FROM THE KITCHEN OF GLENDA, 1988.”'), glenda('I gave it to both of them at a baby shower. I’ve been waiting thirty-some years for one of them to notice.'),
    n('There’s a long quiet. Then Miss Opal laughs, and Reverend Sue laughs, and that’s the end of the war.'), glenda('Now who’s hungry?', next)];
}

const JOKES: [string, [string, string, number][]][] = [
  ['“I just moved here. I asked a man for directions, and he said…”', [['“Which ones?”', 'A cough. It might’ve been a cough.', 0], ['“Turn where the Kmart used to be.”', 'The place ERUPTS. A man in row two yells “IT’S TRUE!”', 2], ['“Who are your people?”', 'Big laugh. Then eleven of them wait for you to answer.', 1]]],
  ['“You know you’re at a Southern goodbye when…”', [['“…it’s been forty minutes and you’re still in the driveway.”', 'A woman cries laughing. Her husband’s already standing up to leave. He’s been standing for a while.', 2], ['“…somebody says goodbye.”', 'Silence. A cricket declines to comment.', 0], ['“…you leave with more food than you brought.”', 'Laughter, and the rustle of foil.', 1]]],
  ['“I met a fella named Dale today. He says…”', [['“…hello.”', 'You can hear Gus’s hum. It’s disappointed.', 0], ['“…he’s LEAVING. I said, ‘Dale, the car’s been moving since Tuesday.’”', 'Pretty good! Out on the road, a horn honks twice.', 1], ['“…‘You leaving?’ I said, ‘Dale, I’m at a FUNERAL.’”', 'They are on their FEET. Somewhere in the dark, Dale yells, “WELL? WERE YOU?”', 2]]],
];
function mic(): Page[] {
  let score = 0;
  return [gus('You! Our comic canceled! He says he’s “too funny for this venue.” Can you do three minutes?'),
    ask('Gus, Sound Guy', 'Please. I’ve been saying “check” for an HOUR.', ['Give me that mic', [
      ...JOKES.map(([setup, outs]) => ask('You, Onstage', setup, ...outs.map(([label, react, pts]) => [label, [n(react, { run: () => { score += pts; } })]] as [string, Page[]]))),
      n('', { run: () => score >= 5 ? 'A standing ovation! Somebody throws a casserole dish. It’s a compliment. It’s empty.' : score >= 3 ? 'Good, solid applause. A man says he “about laughed,” which here is a rave.' : 'One person claps. It’s Miss Opal. She’d clap for anybody. Gus says you can try again.', decide: () => score >= 3 })]],
      ['I’m more of a writer', [gus('That’s what the last guy said. Check.')]])];
}

/** Overheard when you chat with someone again. The first ones point to quests you haven't started. */
const LEADS: Record<string, string> = {
  lodge: '“They finally opened the road out to Great Wolf Lodge. My nephew went down the slide and won’t stop smiling. It’s been a week.”',
  outbreak: '“That clinic over by the library gives new folks a free checkup. In and out. What’s the worst that could happen?”',
  trade: '“Mr. Tuttle’s still got that one shoe. Says somebody could trade it into something, if they had the gumption.”', dale: '“Somebody ought to help Dale. Not me. Somebody.”',
  casserole: '“Don’t mention casserole in front of Miss Opal. Or Reverend Sue. Or near a window.”', cats: '“Six lost cats on that board at Café Fruleé. SIX. And I’ve only ever seen the one.”',
  ghost: '“My cousin saw a ghost at the fountain after dark. Said he was real polite.”', mic: '“Open mic over at Boyd Park some night soon. Gus is desperate.”', goose: '“Randy and that goose are going to end up in court.”',
  truck: '“Renée over at the food truck could use a hand. She pays, too.”', map: '“Somebody threw out a good map, right by the trash can on the square.”',
};
const GOSSIP = [
  '“They’re putting in a roundabout.” A whole room gasps.', '“I’m not saying it’s haunted. I’m saying I don’t go in there with wet hair.”', '“She said it was store-bought. Out loud. In church.”',
  '“He’s not from here. He’s from Hogansville.”', '“You can’t get there from here. You’ve got to go somewhere else and start.”', '“It’s not the heat. It’s Harold.”',
  '“I’d love to stay and talk,” somebody says, and then stays and talks.', '“We’ve only got two seasons: pollen and football.”', '“He retired in June. By July she’d found him a job.”',
  '“That’s not a pothole. That’s a historic pothole.”', '“I told him I’d pray for him, and I meant it as a threat.”', '“The lake’s low.” “The lake’s high.” They’ve been at this since 1975.',
  '“She waved at me with one finger off the steering wheel. I think we’re best friends.”', '“Bring a jacket.” It’s ninety-four degrees.',
];
export function gossip(state: Record<string, number>, f: Flags, hasMap: boolean): Page {
  const open = [...SIDE.filter(q => !state[q.id] && (q.when?.(f) ?? true)).map(q => q.id), ...state.truck ? [] : ['truck'], ...hasMap ? [] : ['map']];
  const list = Math.random() < .6 && open.length ? open.map(k => LEADS[k]) : GOSSIP;
  return n('You overhear: ' + list[Math.random() * list.length | 0]);
}

export const QUESTS = [FINALE, ...SIDE];
export const stepOf = (q: Quest, state: Record<string, number>) => q.steps[state[q.id] ?? 0] as Step | undefined;
export const active = (q: Quest, state: Record<string, number>, f: Flags) => !!stepOf(q, state) && (q === FINALE ? !!f.vault : !!state[q.id]);
export const questsDone = (state: Record<string, number>) => SIDE.filter(q => (state[q.id] ?? 0) >= q.steps.length).length;

export function questJournal(state: Record<string, number>, f: Flags): { title: string; text: string }[] {
  const on = SIDE.filter(q => active(q, state, f)), done = SIDE.filter(q => state[q.id] && !stepOf(q, state));
  return [...(f.vault && !stepOf(FINALE, state) ? [{ title: FINALE.name, text: FINALE.after }] : []), { title: `Side quests: ${done.length} of ${SIDE.length}`, text: on.length ? 'Look for the gold “!”.' : done.length === SIDE.length ? 'All done. You’re basically on the town council.' : 'Talk to everybody, twice. This town runs on favors.' },
    ...on.map(q => ({ title: q.name, text: stepOf(q, state)!.hint + '.' })), ...done.map(q => ({ title: q.name + ' (done)', text: q.after }))];
}

// ---------- Working the food truck ----------
export interface Day { night: boolean; sky: string; temp: number; sunday: boolean; party: boolean }
const SPOTS: { name: string; crowd: (d: Day) => number; tip: string }[] = [
  { name: 'The square', crowd: d => d.party ? 46 : d.night ? 18 : 30, tip: 'Steady. Packed when there’s a holiday on.' },
  { name: 'The stadium', crowd: d => d.night ? 52 : 8, tip: 'Huge after dark. A ghost town by day.' },
  { name: 'The church lots', crowd: d => d.sunday && !d.night ? 60 : 12, tip: 'Sunday. That’s all. Sunday.' },
  { name: 'The college', crowd: d => d.night ? 34 : 26, tip: 'Hungry, and broke.' },
];
export function shift(d: Day, best: number, earn: (cash: number) => void, roll = Math.random): Page[] {
  const renee = s('Renée, Food Truck'), weather = ({ storm: .35, rain: .55, snow: .6, fog: .9, windy: .9 } as Record<string, number>)[d.sky] ?? 1, mood = d.temp < 50 ? 1.25 : d.temp > 88 ? .8 : 1;
  const sell = (i: number, price: number, made: number): Page[] => {
    const broke = i === 3 && price > 6 ? .6 : 1, want = Math.round(SPOTS[i].crowd(d) * weather * mood * broke * (price < 6 ? 1.3 : price > 9 ? .55 : 1) * (.88 + roll() * .24)), sold = Math.min(want, made), profit = sold * price - made * 2, cut = Math.max(0, Math.round(profit / 8));
    return [n(`You set up at ${SPOTS[i].name.toLowerCase()}. ${weather < .7 ? 'The weather keeps most people home.' : mood > 1 ? 'It’s cold out, and everyone wants something hot.' : mood < 1 ? 'It’s so hot that the curry’s a dare.' : 'It’s a good day for it.'}`),
      n(sold < made ? `You sell ${sold} of ${made} plates. The rest go home with Renée, and a raccoon.` : want > made * 1.25 ? `All ${made} plates, GONE, with a line still around the corner. A man offers to buy the smell.` : `All ${made} plates, sold! That’s what they call “reading the room.”`),
      n('', { run: () => { earn(cut); return cut ? `After costs, that’s $${profit}. Your cut’s $${cut}.${cut > best ? ' A new best!' : ` Your best is still $${best}.`}` : `After costs, that’s ${profit < 0 ? 'a loss' : 'nothing'}. Renée pats your shoulder. “We’ve all had one of those. I had a whole March.”`; } }),
      renee(sold < made * .6 ? 'Next time, cook fewer, or find a bigger crowd.' : want > made * 1.25 ? 'We could’ve sold more than that. Think bigger!' : 'Not bad, newcomer. Not bad at all.')];
  };
  return [renee(`It’s ${d.temp} degrees${d.night ? ', after dark' : ''}${d.sunday ? ', on a Sunday' : ''}${d.party ? ', with a holiday on' : ''}. Where are we parking?`),
    ask('Renée, Food Truck', 'Pick a spot.', ...SPOTS.map((p, i) => [p.name, [renee(p.tip), ask('Renée, Food Truck', 'How many plates should we make? They cost us $2 each.', ...[15, 30, 50].map(made => [`${made} plates`, [ask('Renée, Food Truck', 'And what do we charge?', ...[4, 7, 11].map(price => [`$${price}`, sell(i, price, made)] as [string, Page[]]))]] as [string, Page[]]))]] as [string, Page[]]))];
}

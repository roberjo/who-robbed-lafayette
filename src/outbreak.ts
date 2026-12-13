// The outbreak: a side quest that starts as a checkup and ends as everybody's problem. Nobody gets hurt. They're just very under the weather.
import type { Page } from './story';
import type { Quest } from './quests';

const n = (text: string, more: Partial<Page> = {}): Page => ({ text, ...more });
const s = (who: string) => (text: string, more: Partial<Page> = {}): Page => ({ who, text, ...more });
const ask = (who: string | undefined, text: string, ...c: [string, Page[]][]): Page => ({ who, text, choices: c.map(([label, then]) => ({ label, then })) });
const next = { next: true } as const;
const desk = s('Nurse Odom, Front Desk'), walt = s('Walt'), pit = s('Pitmaster at Gentry’s'), opal = s('Miss Opal'), juniper = s('Juniper, Barista');

/** Steps before this one are the checkup. From here until the cure, the whole county is infested. */
export const BREAK = 4, POUR = 10, STAND = 40;
export const OUTBREAK: Quest = {
  id: 'outbreak', name: 'A routine checkup', cash: 50, heal: true, after: 'You ended a zombie outbreak. You’d also like it noted that nobody can prove who started it.',
  steps: [
    { at: 'in:clinic', hint: 'Check in at the front desk of the Euphony Clinic, near the library', say: () => [
      desk('New in town? Every new resident gets a free checkup. It’s that or a fruit basket, and we’re out of baskets.'),
      n('She hands you a clipboard. It’s forty questions. Question nine is “Why?”'),
      ask('Nurse Odom, Front Desk', 'Any allergies?', ['Geese', [desk('That’s not an allergy, hon. That’s judgment.')]], ['Paperwork', [desk('It’s going around.')]]),
      desk('The doctor’s running behind. Would you do us a favor? Our courier left the lab cooler at Barley Yosef’s. He set it down by the colas and got distracted by a hot dog.', next)] },
    { at: 'thing1@hotdogs', hint: 'Find the lab cooler next to the colas at Barley Yosef’s, on the square', say: () => [
      n('Behind the glass-bottle colas is a second, smaller cooler. It’s humming a different tune.'),
      n('“PROPERTY OF EUPHONY CLINIC. DO NOT SHAKE. DO NOT STIR. DO NOT PUT NEXT TO THE COLAS.”'),
      n('You pick it up by the handle. The handle comes off. You pick it up by the other handle.'), n('You got the LAB COOLER! Something inside goes “clink,” in a friendly way.', next)] },
    { at: 'in:clinic', hint: 'Carry the lab cooler back to the Euphony Clinic. Gently', say: () => [
      desk('You’re a lifesaver. Did you shake it?'), ask('You', 'You think about the walk over. The curb. The goose.', ['“No.”', [desk('Good!'), n('It’s a small lie. You’ll never think about it again.')]], ['“Define shake.”', [desk('Never mind. I don’t want to know, and neither does our insurance.')]]),
      desk('Just set it on the lab shelf in the back. Any spot that isn’t the edge.', next)] },
    { at: 'thing1@clinic', hint: 'Set the cooler on the lab shelf, at the back of the clinic', say: () => [
      n('You set the cooler on the shelf. It’s heavier than it looks, so you give it a little push.'), n('Tink.'),
      n('You look around. Nothing’s different. One of your socks is wet, but that’s been true since the fountain.'),
      n('Something green goes down the floor drain. The drain says “TO EVERYWHERE.” That’s probably a brand name.'),
      s('Nurse Odom, Front Desk')('All done? You’re healthy as a horse! Go on and get some fresh air!', next)] },
    // ---- the outbreak begins ----
    { at: 'in:clinic', hint: 'Ask Nurse Odom what’s going on, at the Euphony Clinic', say: () => [
      desk('There you are. Quick question. Did you hear anything go “tink”?'),
      ask(undefined, 'She’s holding half of a vial. The label says “BATCH NINE.”', ['“I can explain.”', [desk('Don’t. If you explain it, I have to write it down.')]], ['“What’s a vial?”', [n('She looks at your sock. Your sock is green. Your sock is glowing a little.')]]),
      desk('It was supposed to perk up houseplants. It perks up people, too. Mostly their arms.'),
      desk('They’re not dead, so don’t get dramatic. They’re just real tired and real hungry. A good bonk and they’ll go lie down.'),
      desk('I can make an antidote, but you’ll need something better than your hands. Walt’ll have it. Aisle four.', next)] },
    { at: 'in:hardware', hint: 'Get something sturdy from Walt, at the hardware store on the square', gives: 'crowbar', say: () => [
      walt('Zombies, huh.'), n('You never said it was zombies.'), walt('I’ve had a zombie section since 1988.'), n('He takes you down aisle four. He keeps going. You didn’t know aisle four went this far.'),
      walt('Crowbar. Eleven cents.'), n('He watches you hold it. He moves your thumb half an inch. He nods.'), walt('Bend your knees.'), n('You got the CROWBAR! It hits harder and reaches farther.'),
      walt('Odom called. Antidote needs three things. First one’s at Gentry’s. The sixth sauce. The one nobody’s ever explained.', next)] },
    { at: 'in:gentrys', hint: 'Get the sixth sauce from Gentry’s BBQ, on the square', say: () => [
      pit('You want the SIXTH sauce.'), n('The whole line takes one step back. There’s still a line. The world’s ending and there’s still a line.'),
      pit('My grandmother made it once. We’ve just been adding to it since. We don’t wash that bottle. We don’t look at that bottle.'),
      n('You got the SIXTH SAUCE! It’s warm. It isn’t near anything warm.'), pit('Go see Miss Opal. She’s been standing outside the Baptists’ this whole time. Not one of them will go near her.', next)] },
    { at: 'opal', hint: 'Get a casserole from Miss Opal, outside First Second Baptist', say: () => [
      n('Miss Opal is surrounded by a ring of zombies. They’re all sitting down. They all have plates.'), opal('They were just HUNGRY, sugar. Nobody asked them.'),
      opal('That tall one had thirds. I think he’s a Methodist.'), n('You ask for a casserole, to save the county.'), opal('Is that all? Take two. You’re still too thin.'),
      n('You got the CASSEROLE OF LAST RESORT!'), opal('You’ll want something to wake them up, after. That coffee place. It’s nine dollars, so it ought to do SOMETHING.', next)] },
    { at: 'in:coffee', hint: 'Get the strongest coffee in town from Frulee Coffee', say: () => [
      juniper('We’re technically closed for the apocalypse.'), n('Every table is full. Someone’s still writing a sermon. It’s gotten much better.'), juniper('But I do have this.'),
      n('She goes to the back. You hear four locks. She comes out wearing oven mitts.'), juniper('We call it “The Resurrection.” Legally we have to call it a soup.'), n('You got THE STRONG ONE! You smell it, and remember your second-grade locker combination.'),
      juniper('That’s nine dollars.'), n('You look at each other. A zombie presses its face against the window.'), juniper('…It’s on the house.', next)] },
    { at: 'in:clinic', hint: 'Bring the sauce, the casserole and the coffee to Nurse Odom, at the Euphony Clinic', say: () => [
      n('Nurse Odom puts the sauce, the casserole and the coffee in a blender. She puts on goggles. She hands you goggles. She puts a second pair of goggles on over hers.'),
      n('It makes a sound like a tuba apologizing.'), desk('There. ANTIDOTE. It’s the color of homecoming.'), n('You got the ANTIDOTE!'),
      desk('Pour it in the big fountain. It’s on the same pipes as everything else. I’ve seen the plans. Doug drew them.'),
      desk('It’ll need forty seconds to mix, and they’re going to SMELL it. So don’t leave. And don’t fall over.', next)] },
    { at: 'statue', hint: 'Pour the antidote in Lafayette’s fountain, then hold your ground for forty seconds', say: () => [
      n('You wade out to Lafayette and pull the cork. All over the square, heads turn. Some of them turn too far.'), n('You pour. The fountain goes green, then gold, then a color you’d call “Friday.”'),
      ask(undefined, 'Forty seconds. Everyone who’s ever been hungry is walking toward you.', ['“Come and get it!”', [n('They do.', next)]], ['“Please form a line!”', [n('Two of them do. The rest do not.', next)]])] },
  ],
};

export const REVEAL: Page[] = [
  n('Fresh air! You take a nice deep breath.'), n('It smells like pennies and gym class.'), n('Across the way, a jogger waves at you. Good. Friendly town.'),
  n('That’s not a wave. Those are just their arms. That’s just what their arms do now.'), s('Jogger')('Braaaaaiiins.'), n('You check your sock. Your sock is glowing.'), n('Huh.')];
export const CARD = (touch: boolean) => ({ title: 'Well. That’s new.', text: ['Something has gotten into the water, and something has gotten into LaGrange. You have no idea how this could have happened. You stick to that.',
  touch ? 'Punch: the new red button. Poke still pokes.' : 'Punch: press X or F. Space still pokes.', 'They won’t follow you indoors. Nurse Odom at the clinic may know what to do.'] });
export const CURED = { title: 'The outbreak is over.', text: ['All over the county, people sit up, look at their hands and ask what day it is. Then they ask what’s for lunch.', 'City Hall has ruled it “a seasonal allergy.” There will be an inquiry. Doug will lead it.'] };
export const THANKS: Page[] = [n('The fountain goes “glorp.”'), n('Every zombie on the square stops. They blink. One of them says, “Is that barbecue?”'), s('Darlene, Parks Dept.')('WHO put SOUP in my FOUNTAIN?'), n('Everything’s back to normal.')];
export const LOST: Page[] = [n('You go down under a pile of very tired people.'), n('One of them tucks a jacket under your head. They’re still from here.'), n('You wake up a little later, unbitten. It turns out you’re too thin.')];
export const AGAIN = (best: number, go: () => void): Page[] => [ask('Nurse Odom, Front Desk', `Back for another checkup? Your chart says “${best} bonked.” I didn’t write that.`, ['No, thank you', [desk('Smart.')]], ['Bump the shelf again', [n('You lean on the lab shelf. Casually. With your whole body.'), n('Tink.', { run: go }), desk('WHAT is WRONG with you?')]])];
export const MILESTONES: Record<number, string> = { 1: 'Bonk! They go lie down.', 10: 'Ten bonked. Your knees are bent. Walt would be proud.', 25: 'Twenty-five! Somebody’s going to have a lot of sore apologies to make.', 50: 'Fifty! Coach Pruitt wants to know if you’ve got any eligibility left.', 100: 'ONE HUNDRED. The geese have started stepping aside for you.' };
export const BITE = ['A zombie got your elbow. It wasn’t even hungry. It was just being rude.', 'Chomp! Right on the dignity.', 'You’ve been gummed.', 'It hugged you. It was not a nice hug.', 'That one used to be a hugger. It still is.'];
export const AIR = ['You punch the air. The air had it coming.', 'You shadowbox. Four people pretend not to see.', 'You throw a punch at nothing. It’s a tie.'];
/** Painted on the boards over each shop. */
export const SIGNS: Record<string, string> = { bank: 'NO BRAINS HERE', shoes: 'STILL CLOSING FRIDAY', coffee: 'WE ARE OPEN', hardware: 'TOLD YOU', barber: 'A LITTLE OFF THE TOP', annex: 'TAKE A NUMBER', church: 'POTLUCK STILL ON', methodist: 'POTLUCK STILL ON', books: 'QUIET PLEASE', hotdogs: 'YES WE HAVE HOT DOGS', gentrys: 'GET IN LINE', pizza: 'FORTY MINUTES', tux: 'ONE TUX LEFT', barn: 'STILL BOOKED', library: 'SHHH', smith: 'CLASS IS NOT CANCELED', marvelas: 'EXAMS STILL ON', whosepie: 'WHOSE ARM', bait: 'MORE BAIT', mogers: 'DONE WHEN ITS DONE', kia: 'ON SCHEDULE', theater: 'SHOW MUST GO ON', brewery: 'STILL BREWING', palace: 'FORMAL DRESS ONLY', clinic: 'IT WASNT US', lodge: 'OUR WOLVES ARE FINE' };
/** Who's still themselves, and what they have to say about it. */
export const SURVIVORS: Record<string, Page[]> = {
  darlene: [s('Darlene, Parks Dept.')('They’re walking on the GRASS.'), n('She has put up a sign. It says “NO LURCHING.” Three of them have stopped to read it.')],
  earl: [s('Earl, Historian')('This is nothing. You should’ve seen the one in 1954.'), n('There wasn’t one in 1954.'), s('Earl, Historian')('That’s how well we handled it.')],
  kip: [s('Kip, Actor')('Braaains! …Nay, ’tis only I! I have been in character for an hour. They have accepted me. One of them is my understudy.')],
  hank: [s('Hank, Brewer')('The yeast doesn’t know there’s an apocalypse, and I won’t be the one to tell it. There’s a batch due Thursday.'), n('He’s throwing a tennis ball. A zombie is bringing it back.')],
  opal: [opal('I’m down to my last three casseroles. They’re being real sweet about it.'), n('A zombie holds out an empty plate. Miss Opal holds out a napkin first. It takes the napkin.')],
  'gw-valet': [s('Otis, Bell Stand')('The zombies can’t get in. No wristbands.'), n('A zombie in a swimsuit nods sadly and goes back to the end of the line.')],
  renee: [s('Renée, Food Truck')('I’m not closing. I had one come up and say “braaains,” and I said, “We’ve got chicken or chickpea.” He got the chickpea.', { heal: true }), n('You eat fast, standing up, facing the crowd. DIGNITY RESTORED.')],
  dale: [s('Dale, Motorist')('Half the town’s wandering around in the street, and there is STILL no parking.')],
  ghost: [s('The Ghost of Lafayette')('At last. Someone else who cannot leave.'), s('The Ghost of Lafayette')('They are terrible at conversation. But there are so many of them!')],
  sound: [s('Gus, Sound Guy')('Check. Check one. BRAAAAINS. Check.'), n('You raise your fists.'), s('Gus, Sound Guy')('No, no, I’m fine. I just like how it sounds.')],
  professor: [s('Professor Abernathy')('I’ve had three of them turn in papers. One got a B.')],
  gardener: [s('Mr. Boone, Boxwoods')('Eleven of them went in the maze. I haven’t seen a one since. I’ve been leaving sandwiches.')],
  coach: [s('Coach Pruitt, Football')('They don’t feel pain, they don’t know fear, and they can’t turn left. I’ve signed four.')],
  potluck: [s('Sister Glenda, Both Churches')('I’ve seated them by denomination. It’s the calmest potluck we’ve ever had.')],
  randy: [s('Randy, Backing Up a Trailer')('There’s a WHAT? Where? I can’t look right now, I almost have it.')],
  captain: [s('Captain Wade')('They can’t swim. I’ve been waving at them all morning. A captain defends his island.'), n('He’s building a tiny wall out of ice.')],
  guard: [s('Officer Lyle, Gatehouse')('Four of them clocked in this morning. On time. I don’t know what to tell you.')],
};
/** Said at the door of any shop. */
export const BARRED = ['They make you say “casserole” before they let you in. It’s the only word zombies can’t manage.', 'Somebody moves a bookshelf, looks at your pupils and lets you by.', 'There’s a sign-in sheet now. One column says “Bitten? Y / N / A little.”', 'Business as usual, with the lights low and everyone holding a rolling pin.'];

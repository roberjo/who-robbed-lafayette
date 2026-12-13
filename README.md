# Who Robbed Lafayette?

A sarcastic 16-bit style mystery set in LaGrange and Troup County, Georgia. Find out who took the thing from the Lafayette statue's hand, or just wander around.

**[Play it in your browser](https://roberjo.github.io/lafayette/)**, on a computer or a phone.

![Wading in the fountain for clues](docs/fountain.png)

| Friday night at the stadium | The square in December |
|---|---|
| ![Stadium at night](docs/stadium.png) | ![Christmas lights on the square](docs/christmas.png) |

Built with Phaser, TypeScript and Vite. There are no image or sound files: the art and sounds are made in code. Made with [Claude Code](https://claude.com/claude-code).

## Run it yourself

    npm install
    npm run dev      # play at the address it prints (phones on the same Wi-Fi work too)
    npm run test:quick   # under two minutes: every spot is reachable, every quest and both endings finish
    npm test         # the quick check, then the whole game in several Chrome windows at once (about 7 minutes)
    npm run build    # one self-contained file: dist/index.html

| File | What's in it |
|---|---|
| `src/story.ts` | Every line of dialogue, the clues and the journal. Edit jokes here. |
| `src/quests.ts` | The last chapter, both endings, side quests, gossip and the food truck shifts (spoilers!) |
| `src/outbreak.ts` | The zombie outbreak: its story, jokes and shop signs (spoilers!) |
| `src/zombies.ts` | How zombies spawn, chase and get bonked |
| `src/share.ts` | The picture you can share, drawn on the player's own device |
| `src/places.ts` | What's inside each building |
| `src/lodge.ts`, `src/lodge-art.ts` | The water park resort: its rooms, slides, zipline, people and quest |
| `src/lobby.ts`, `src/neon.ts` | The resort's lobby shows and fireplace, and the arcade's neon, lasers and dance floor |
| `src/exhibits.ts` | A picture for each object you can look at inside a building; `npm run test:quick` fails if one is described but not drawn |
| `src/carry.ts` | What you carry for each quest, and how it looks in your hands (spoilers!) |
| `src/games.ts` | Mini golf, mini bowling and the three arcade games, all played with one button |
| `src/trees.ts` | The sixteen Christmas trees around the square, each from a different local group |
| `src/world.ts` | The areas, how they connect, and the county map |
| `src/secrets.ts` | Hidden things, when they open and what they give you (spoilers!) |
| `src/dens.ts` | The secret rooms |
| `src/season.ts` | Holidays, sunrise and sunset, weather odds by month |
| `src/pack.ts` | Supplies, prices and what each thing does |
| `src/hazards.ts` | Geese and other mild dangers |
| `src/art.ts` | Pixel art, drawn in code |
| `src/scene.ts` | Movement, time of day, lighting, saving |
| `src/ui.ts` | Dialogue box, journal, keyboard and touch controls |

Keys: arrows or WASD to walk, Space to poke, X or F to punch, J for the backpack, M for the map (once you find it), N for sound.

To preview another day, open the backpack's Almanac, or add `#date-2026-07-04` to the address.

The areas sit in their real compass directions from the square (positions checked against OpenStreetMap), with distances squeezed and the buildings inside each area arranged for play. Weather is simulated from monthly climate, not live.

This is an unofficial work of fiction. The characters are invented, and so are the Callaway family legends (the Order, the bobbins, the vault). It isn't affiliated with or endorsed by any real place, family or business in it.

# The Forgotten World

A drowned autumn ruin you can walk through. Plain HTML, CSS and JavaScript, no libraries.
Open `index.html` by double-click, or upload the folder to any web host.

## How to move
| | Computer | Phone |
|---|---|---|
| Walk | W A S D or the arrow keys | left thumb on the ring |
| Run | hold Shift | push the ring further out |
| Look around | drag | drag anywhere else |
| Closer, further | wheel | pinch |
| Read, touch | E | the button that appears |
| Unfold or fold the map | M, or click the small one | tap the small one |
| See the ruins from above | V | On foot / Above |
| Pause, close the map, or leave a scene early | Esc | the pause sign |

Four old inscriptions wait to be read, the pond answers when it is touched, and the light goes from morning to night. The map in the corner is blank until you walk: paths, water and places are inked in as you come near them. There is more to find for anyone who looks closely, and some places simply let you walk in. What has been found is remembered in the browser.

## Files
| File | What it does |
|---|---|
| `index.html`, `css/style.css` | the page, the title, the few words and controls |
| `js/explore.js` | the journey: title, descent, camera, controls, inscriptions, water, leaves, fish, birds |
| `js/map.js` | the explorer's map, drawn from the real ground, water and walls |
| `js/world.js` | draws the ruins: blocks, light, shadows, water, mist |
| `js/world-parts.js`, `js/world/`, `js/world-nav.js` | the ruins themselves, and where one can walk |
| `js/wanderer.js`, `js/wanderer-data.js` | the wanderer: his figure, his walk, his cloak |
| `js/sound.js` | the sound, made in the browser, off until it is pressed |
| `js/chamber.js`, `js/chamber-data.js` | loaded only when needed |
| `js/scene.js`, `js/layers-*.js`, `js/passage*.js` | the earlier picture version, shown when a machine cannot draw the walkable one |
| `art/` | the first picture, shown while the ruins load |
| `source/` | the programs that build and light the block world |

If the ruins run slowly, the page lowers its own sharpness first and distant detail second. Phones leave out the outer woods.

Change the inscriptions: `SIGNS` in `js/explore.js`. Change the colours of the hours: `KEYS` in the same file. Change walking speed: `drive()`. Change the names and drawings on the map: `LAND` and `PICS` in `js/map.js`. Change the words that appear near things: `HINTS` in `js/explore.js`.

How it was made, and what can be found: `source/additions/NOTES.md` (it gives the secret away).

Font: Cormorant Garamond, SIL Open Font License (`fonts/words-LICENSE.txt`).

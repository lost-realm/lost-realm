# How the wanderer and the room were made

**This file gives the secret away.**

## The secret
- The way in is the old doorway behind the waterfall. From the start, go around the round temple to the long covered walk, follow it to the end nearest the waterfall, and walk through the opening in the wall beside the water. No key and no click: crossing the opening (`threshold()` in `js/explore.js`) starts the discovery by itself.
- The clues: a warm glimmer behind the falling water, a trail of leaves that thickens towards the opening, small pale flowers that grow nowhere else, worn signs beside the arch (`trail()` and `clues()` in `js/explore.js`), and three quiet lines that appear by closeness (`HINTS`).
- Another clue: after the inscription in the covered walk, the wanderer turns and looks towards the doorway.
- It lasts about a minute the first time and about a quarter of that afterwards. Escape leaves early. It can be seen again as often as you like. The map shows solid wall there until then, and a small sun in an arch afterwards, and a gold mark joins the others at the top once it has been found.
- To forget everything that was found: delete `ruins.found`, `ruins.map` and `ruins.places` (and `ruins.guide` for the controls) from the site's local storage.
- The name is only in `js/chamber.js` (one line for screen readers) and cut into the picture in `js/chamber-data.js`. Neither is loaded until somebody comes near the door.

## Making things again (needs a C++ compiler and Python with numpy and OpenImageIO; Blender's own Python has both)
| What | How |
|---|---|
| the figure | `wanderer.cpp` writes `wanderer.glb` (opens in Blender) and `wanderer.bin` |
| his walk and the light along it | run `../render` once so `/tmp/world.bin` exists, then `nav.cpp > path.js` |
| `js/wanderer-data.js` | `python pack_model.py ../../js/wanderer-data.js` |
| the doorway | `python unpack.py`, `render_patch 3200 2400 60 patch/ 1.12`, `python pack_passage.py ../../js/passage-data.js` |
| the room | in `room/` (it has its own smaller `world.h` and `render.cpp`): `chamber 2640 34 f/`, about 10 minutes, `probe 800 1 x > room.js`, `python pack_chamber.py f/ 2640 ../../../js/chamber-data.js` |
| the walkable ruins | in `world3d/`: run `../../render` once so `/tmp/world.bin` exists; compile `bake.cpp` and `navmap.cpp` with `-I ../.. -I ..`; `./bake` writes `world.dat`, `./navmap` writes `nav.dat`; `python3 split.py world.dat ../../..` writes `js/world/`, `js/world-parts.js` and `js/world-nav.js` |
| the lettering | `room/lettering.html` draws it; `room/cut.ppm` holds the depth of the cut |

Compile with `clang++ -std=c++17 -O3 -pthread file.cpp -o file`.

## Leaves and edges
The block world is unchanged. `js/world.js` turns it into finer things while unpacking: `give()` softens the corners of stone, `lean()` turns leaf blocks into sprigs, `sprigs()` draws the sixteen small leaf pictures, and `SPRIG` hangs them.

## Changing the story
`js/explore.js`: `SIGNS` and `PLACES` list what answers and where; `read()`, `touch()` and `enter()` are the scenes, `HINTS` the lines said by closeness. `js/chamber.js`: `story()`.

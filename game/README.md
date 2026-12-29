# Raccoon Night Alley

A browser side-scroller about a hungry raccoon. Phaser 3, TypeScript, Vite.

## Run

Needs Node.js 22.12 or newer.

```
npm install
npm run dev        # http://localhost:5173, this computer only
npm run dev:phone  # also reachable from a phone on the same network; stop it when done
npm run build      # static site in dist/, works from any folder on a static host
npm run preview    # serves the built site
npm test           # game logic tests, including bots that finish every level
npm run find-routes 4  # after a change to level 4: finds a new winning run for the tests (all 20 levels: 10 minutes or more)
```

`dist/index.html` must be served by a web server; opening it as a file does not work.

## Pages and levels

The cover opens first: play, outfit, settings. "Play" opens the level page with all 20 levels. Level 1 is open, and each finished level opens the next one. Winning a level starts the next one at once; after level 20 the level page opens with the result and a rain of food (a still row of food when the computer asks for less motion). Finished levels can be played again. The level number ("ด่าน 1") shows for 4 seconds at each start and fades out (`src/ui/banner.ts`). It does not come back after a pause or after being caught. Arrows, Enter and Esc work on every page, and so do the mouse and touch. Pause (Esc, P or II) leads back to the level page or the cover.

| Level | Map | Width | Food | Officers | Their speed |
|---|---|---|---|---|---|
| 1 | The first alley and one roof | 3400 | 9 | 2 | 1x |
| 2 | A crate as a stair, two roofs, a yard between them | 3800 | 12 | 3 | 1x |
| 3 | Walkways on two floors, an officer on each | 3500 | 12 | 3 | 1.02x |
| 4 | Three roofs, a guarded street at both ends | 4650 | 15 | 4 | 1.03x |
| 5 | A tall house, walkways, a last roof | 5200 | 15 | 5 | 1.05x |
| 6 | Crates and dumpsters cut the street into four yards | 4000 | 15 | 5 | 1.05x |
| 7 | Two rows of ledges with gaps and seven ropes | 4250 | 15 | 5 | 1.05x |
| 8 | Three floors over the street, an officer on each | 3800 | 18 | 5 | 1.05x |
| 9 | Four guarded roofs, food in the yards between them | 4540 | 18 | 6 | 1.05x |
| 10 | A long way with a bit of everything so far | 5950 | 18 | 6 | 1.05x |
| 11 | Up one side of a house, over it, down the other | 3000 | 18 | 6 | 1.05x |
| 12 | Six roofs, up and down like a stair | 5400 | 21 | 6 | 1.05x |
| 13 | Two towers of four floors | 3650 | 21 | 7 | 1.05x |
| 14 | Tall houses and deep shafts | 4950 | 21 | 7 | 1.05x |
| 15 | The highest one: six floors up, down behind the wall | 2880 | 21 | 7 | 1.05x |
| 16 | Low stalls along a busy street | 5000 | 24 | 7 | 1.05x |
| 17 | An upper street and a third row over its gaps | 4880 | 24 | 8 | 1.05x |
| 18 | Short, full of officers with short rounds | 3820 | 24 | 8 | 1.05x |
| 19 | The longest one | 6950 | 27 | 9 | 1.05x |
| 20 | A tower, roofs, walkways and a yard in one night | 6150 | 30 | 10 | 1.05x |

- To change a level, edit its map: `level1.ts`, `maps.ts` (2 to 5) or `maps6to20.ts` in `src/sim/`, made of the parts in `mapParts.ts`. Then run `npm run find-routes 7` (its number) and `npm test`. A new map goes at the end of `LEVELS` in `src/sim/levels.ts`; the level page has room for 20.
- A map is 900 px high. For floors higher than about y 200, make the map as usual and move it down with `lift`.
- The tests check that all food and the exit can be reached from every place, that the level can be won without being caught, that waiting at a checkpoint is safe, and that nothing floats. The drawing code reads the `kind` of each solid.
- A checkpoint counts within 60 px. `top` and `bottom` let other floors above or below it count too.
- The finished levels are saved in the browser under `raccoon-night-alley-progress` (`src/progress.ts`). To start over: `localStorage.removeItem('raccoon-night-alley-progress')` in the console, then reload.
- The pages are HTML in `src/ui/ui.ts`. Sizes in `style.css` use `--u`, one pixel of the Designer's 960x444 layout. "Language" and "controls" on the settings page are only places kept for later.

## House wall

The buildings in the background come in six kinds (`bg_building_*.png` for the near row, `bg_distant_*.png` for the middle and far rows; the far row gets a haze in code). Size, speed and height of the three rows are in `ROWS`. `src/render/skyline.ts` puts them side by side, some with a narrow gap (`GAP`), in an order that is fixed per level (`skyline` in the level), never the same kind twice in a row. For a new kind, add its size, the solid columns of its wall and the height of its eaves to `BUILDINGS`.

The house wall uses its own lighter, warmer picture (`art/wall/A/foreground/bg_alley.png`), so it stands out from the buildings behind it. To compare, add `?wall=A` to the address, such as `http://localhost:5173/?wall=A`. Links at the top right switch between them (this restarts the level):

- `A` (default): the lighter wall.
- `D`: the plain wall, with darker and cooler buildings behind it.
- `old`: the plain wall and the earlier background.

The colors are in `src/render/wall.ts`. Every solid of the kind `building` gets this wall, and it is solid from the street to the roof. Where the raccoon can walk past, no near wall is drawn, only the street and the far buildings. Its picture ends on the line of the ladder feet, with a soft shadow drawn at both ends. Running into any solid gives a small puff and a thud (the `bump` event). Beside the wall the raccoon picture is kept just outside it (`src/render/standoff.ts`), so its nose never shows in front of the wall. On a rope or ladder grab the picture slides to the middle in 0.16 s. The hitbox does not change.

## Sizes

The game uses the `mix` row. Levels 2 to 20 are made and tested for `mix` only; use level 1 to compare sizes. To compare it with the earlier options, add `?size=mix`, `A`, `B`, `C` or `D` to the address, such as `http://localhost:5173/?size=C`. Links at the top right switch between them (this restarts the level).

| Size | Raccoon, hats | Officer | Dumpster | Ropes, ladders, manholes | Small cans | Crate |
|---|---|---|---|---|---|---|
| mix (default) | 0.8 | 0.66 | 173x124 | 1x | 1x | 76x71 |
| A | 0.8 | 0.66 | 173x124 | 1x | 1x | 60x48 |
| B | 1.0 | 0.66 | 173x124 | 1.25x | 1.25x | 60x48 |
| C | 1.2 | 0.8 | 190x134 | 1.5x | 1.5x | 60x48 |
| D | 1.4 | 0.92 | 220x155 | 1.75x | 1.75x | 60x48 |

In `mix`, A and B, the dumpster stands 43 px further right than in C and D, and the first officer's patrol starts 43 px later. Sizes in the table are the solid boxes. The painted tops rise a little higher: the crate is drawn 80 px high. A held jump reaches 122.8 px, so it clears the crate easily. The dumpster is the lowest one that cannot be jumped on from the street (123 is just out of reach, plus 1 px of room). The way past it is up the rope and over the awning, or up the ladder from the other side. From up there the raccoon can still land on it.

The values are in `src/sim/size.ts`. `npm test` checks all of them.

## Play

Search all trash cans, 3 times each. Each search counts as 1, whatever food it gives, so the count goes to 9 in level 1 and to 30 in level 20. Then leave through the manhole on the far right. It stays shut until then, and the small sign next to it shows the count, such as 5/9. The raccoon jumps out of the first manhole for 1 second before you have control. At the end it jumps into the last one, the picture closes to a circle around the hole, a cat looks out and goes down again, and the circle shuts (4.5 seconds in all; any key or a tap skips it once the circle has closed). Officers see only inside their cone and hear you search nearby. High platforms are safe.

| Action | Keyboard | Touch |
|---|---|---|
| Move | Left/Right or A/D | left/right |
| Climb | Up/Down or W/S | up/down |
| Jump (hold to jump high) | Space or K | โดด |
| Drop through a platform | Down + Jump | down + โดด |
| Search trash (hold) | E or J | magnifier |
| Pause | Esc or P | II |

## Code

- `src/sim/`: rules and state, no Phaser or browser code. `World.step(inputs)` runs at a fixed 60 Hz with one `InputState` per player, so co-op input can be added later. Tuning is in `config.ts`, the levels in `level1.ts`, `maps.ts` and `maps6to20.ts`.
- `src/input/`: keyboard and touch, merged into an `InputState`.
- `src/render/`: draws the world. `src/ui/`: menus, meters, touch buttons. `src/audio.ts`: generated sound.
- `src/render/joins.ts`: builds each rope and ladder as one picture at load, from `props`, `rope_end`, `ladder_top`, `ladder_rails` and `ladder_feet`. Its row numbers belong to these pictures, so check them when the art changes. `ladder_bottom` is not used.
- The food that opens the manhole is `quota` in each level (9 in level 1: 3 cans with 3 pulls each). Each pull counts as 1; the kind of food is random and changes only the picture. A quota the cans cannot hold stops the game with an error at the start.
- Manholes: every level starts at `checkpoints[0]` and ends at `exit`. `World.entering` is the time of the jump out (rules), `src/render/manholeScene.ts` has the timing of both jumps, the circle and the cat, and `src/render/manhole.ts` draws one manhole from `manhole`: the lid is cut out of the shut frame and slides flat onto the street. Its numbers belong to this picture (two frames of 232×80, middle 132), so check them when the art changes. The end of the scene calls `done` in `main.ts`, which starts the next level, or opens the level page after the last one. The pictures `exit_gate`, `gate_*` and `den` are not used.
- `src/colors.ts`: the four raccoon colors (gray, white, cream, brown). Each is a tint on the gray picture. White and cream use a lighter copy of it that the game makes at the start, because a tint can only darken. A color saved by the earlier sliders becomes the nearest of the four.
- `scripts/sync-art.mjs`: copies `../art/*.png` (without `wall_crate.png` and `menu_level_soon.png`, which are not used) to `public/art` before dev and build. `public/art/rope_*.png` belong to the game and are not in `../art`.

## Testing help

Open the page with `?debug` and use the console:

```
raccoon.world.food = 9
raccoon.world.suspicion = 70
Object.assign(raccoon.world.players[0], { x: 2380, y: 520 })
```

## Play online (GitHub Pages)

Every push to `main` runs tests, builds the game and publishes it with GitHub Actions
(`.github/workflows/pages.yml`). One-time setup: in the repository go to
**Settings > Pages > Build and deployment > Source** and choose **GitHub Actions**.
The game is then at https://korakotph.github.io/raccoon_game/

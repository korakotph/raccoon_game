# Trash Panda: Night Alley (1-day demo)

A browser side-scroller about a hungry raccoon. Phaser 3, TypeScript, Vite.

## Run

Needs Node.js 22.12 or newer.

```
npm install
npm run dev        # http://localhost:5173, this computer only
npm run dev:phone  # also reachable from a phone on the same network; stop it when done
npm run build      # static site in dist/, works from any folder on a static host
npm run preview    # serves the built site
npm test           # game logic tests, including a bot that finishes the level
```

`dist/index.html` must be served by a web server; opening it as a file does not work.

## House wall

The buildings in the background come in six kinds (`bg_building_*.png` for the near row, `bg_distant_*.png` for the middle and far rows; the far row gets a haze in code). Size, speed and height of the three rows are in `ROWS`. `src/render/skyline.ts` puts them side by side, some with a narrow gap (`GAP`), in an order that is fixed per level (`SKYLINE_SEED` in `GameScene.ts`), never the same kind twice in a row. For a new kind, add its size, the solid columns of its wall and the height of its eaves to `BUILDINGS`.

The house wall uses its own lighter, warmer picture (`art/wall/A/foreground/bg_alley.png`), so it stands out from the buildings behind it. To compare, add `?wall=A` to the address, such as `http://localhost:5173/?wall=A`. Links at the top right switch between them (this restarts the level):

- `A` (default): the lighter wall.
- `D`: the plain wall, with darker and cooler buildings behind it.
- `old`: the plain wall and the earlier background.

The colors are in `src/render/wall.ts`. The wall is solid from the street to the roof (x 2050 to 2900). Its picture ends on the line of the ladder feet, with a soft shadow drawn at both ends. Running into any solid gives a small puff and a thud (the `bump` event). Beside the wall the raccoon picture is kept just outside it (`src/render/standoff.ts`), so its nose never shows in front of the wall. On a rope or ladder grab the picture slides to the middle in 0.12 s. The hitbox does not change.

## Sizes

The game uses the `mix` row. To compare it with the earlier options, add `?size=mix`, `A`, `B`, `C` or `D` to the address, such as `http://localhost:5173/?size=C`. Links at the top right switch between them (this restarts the level).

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

Search all 3 trash cans, 3 times each. Each search counts as 1, whatever food it gives, so the count goes to 9. Then leave through the manhole on the far right. It stays shut until then, and the small sign next to it shows the count, such as 5/9. The raccoon jumps out of the first manhole for 1 second before you have control. At the end it jumps into the last one, the screen goes black, and a cat looks out of the hole for about 3 seconds (any key or a tap skips it). Officers see only inside their cone and hear you search nearby. High platforms are safe.

| Action | Keyboard | Touch |
|---|---|---|
| Move | Left/Right or A/D | left/right |
| Climb | Up/Down or W/S | up/down |
| Jump (hold to jump high) | Space or K | Jump |
| Drop through a platform | Down + Jump | down + Jump |
| Search trash (hold) | E or J | magnifier |
| Pause (outfit, volume) | Esc or P | II |

## Code

- `src/sim/`: rules and state, no Phaser or browser code. `World.step(inputs)` runs at a fixed 60 Hz with one `InputState` per player, so co-op input can be added later. Tuning is in `config.ts`, the level in `level1.ts`.
- `src/input/`: keyboard and touch, merged into an `InputState`.
- `src/render/`: draws the world. `src/ui/`: menus, meters, touch buttons. `src/audio.ts`: generated sound.
- `src/render/joins.ts`: builds each rope and ladder as one picture at load, from `props`, `rope_end`, `ladder_top`, `ladder_rails` and `ladder_feet`. Its row numbers belong to these pictures, so check them when the art changes. `ladder_bottom` is not used.
- The food that opens the manhole is `quota` in `src/sim/level1.ts` (9: 3 cans with 3 pulls each). Each pull counts as 1; the kind of food is random and changes only the picture. A quota the cans cannot hold stops the game with an error at the start.
- Manholes: every level starts at `checkpoints[0]` and ends at `exit`. `World.entering` is the time of the jump out (rules), `src/render/manholeScene.ts` has the timing of both jumps, the black screen and the cat, and `src/render/manhole.ts` draws one manhole from `manhole`: the lid is cut out of the shut frame and slides flat onto the street. Its numbers belong to this picture (two frames of 232×80, middle 132), so check them when the art changes. The end of the scene calls `done` in `main.ts`: start the next level there. The pictures `exit_gate`, `gate_*` and `den` are not used.
- `src/colors.ts`: the four raccoon colors (gray, white, cream, brown). Each is a tint on the gray picture. White and cream use a lighter copy of it that the game makes at the start, because a tint can only darken. A color saved by the earlier sliders becomes the nearest of the four.
- `scripts/sync-art.mjs`: copies `../art/*.png` (without `wall_crate.png`, which is not used) to `public/art` before dev and build. `public/art/rope_*.png` belong to the game and are not in `../art`.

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

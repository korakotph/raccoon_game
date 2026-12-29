# Trash Panda demo: test report (Tester, 2026-12-29)

**Verdict: the demo is playable and can be finished. No blockers. One major bug to fix (B1).**

## Bugs
| ID | Severity | Steps | Expected | Actual | How checked |
|---|---|---|---|---|---|
| B1 | S2 Major | On a phone, start a run, then turn the phone to portrait | Game pauses behind "Turn your phone" | Game keeps running under the message; officers can catch you unseen | Code only (`.rotate` in `src/ui/style.css` is CSS; nothing calls pause on rotate). Not reproduced on a device |
| B2 | S3 Minor | Touch, 844x390 or 667x375, press Play | Raccoon clearly visible | At the start the raccoon stands inside the D-pad, between Left and Up; the first hint is partly covered by Up | Screenshots, emulated sizes |
| B3 | S4 Polish | Touch, look at the buttons | Jump and Up look different | Both are the same up arrow; only size and side differ (the move hint and README call Jump "big arrow") | Screenshots |
| B4 | S4 Polish | Hold Left, slide the thumb diagonally to Up | Direction changes smoothly | The corner between them is dead: movement stops until the thumb reaches Up | Synthetic touch events |

Suggested fixes: B1 pause when `(orientation: portrait) and (pointer: coarse)` starts matching. B2 raise the camera on touch or make the pad smaller. B3 a different Jump icon.

## Passed
- `npm test` 25/25, `npm run build` OK, dev and preview servers both load and play.
- **Full run with game controls only:** won in 0:56, 13 food, caught 2x, suspicion peak 100%.
- All 4 ropes/ladders up and down; 300 random-input runs of 60 s with officers blinded, never ended up inside a solid or below the ground.
- Waiting at either checkpoint after a catch: 0 of 160 cases caught again within 30 s.
- Waiting on platforms near can 2 for 90 s: never caught.
- Touch: move + jump together, slide Right to Left, climb, Down + Jump drop, search.
- Hat, color, brightness and both volumes restored after reload; damaged save data falls back to defaults.
- P / Esc / focus loss / hidden tab pause the game; Resume and Start over work; no stuck keys.

## Feel
- **Jump:** responsive and predictable. Platform gaps are comfortable.
- **Readability:** cones, "?" / "!" marks, loot dots and search bar are clear. The raccoon is small on a phone but readable.
- **Difficulty:** can 2 is the hard spot. With an officer coming from the right, the low escape platform is toward them, the one above is too high from the ground, and the ladder is far to the left. A second low platform on the left side of can 2 would help.
- **Fairness:** catches were visible coming. But being caught before the roof checkpoint sends you back to the very start, a long repeat walk. A checkpoint after can 1 would help.
- **Tension:** low cost for getting caught (food is kept, suspicion capped at 40), so a player can push through by brute force. Fine for a demo; PM's call.
- **Length:** my winning run was under a minute. A new player will take longer, but the level is short.
- **Fun:** the search, hide, drop back down loop works. The roof with the second officer is the best moment.

## Limits of this test
- The playthrough was a script pressing keys and reading officer positions for timing, not a person's hands. It is not a first-time player's experience.
- Touch used synthetic events in one desktop browser at phone sizes.
- Not tested: real phones, Safari, Firefox, **sound (I could not listen)**, portrait screen on a device, real frame rate on a phone (about 53 fps in the test browser).

## Recheck after size change (2026-12-29)

Two versions were tested, because the code changed at 09:57 during the test:
- **A** = the size in the request (dumpster 130x92), tested on the dev server.
- **mix** = the current default (dumpster 190x134, cans 1.25), tested on a local copy of the 09:57 build.

| # | Point | Result |
|---|---|---|
| 1 | Start to den and win | PASS. A desktop 1920x947 (0:43, caught 2x). mix desktop 1600x800 (1:22, caught 5x). mix touch 844x390 (1:22, caught 5x). |
| 2 | Both ropes and ladders up and down, drop-through on all 9 platforms | PASS (A keyboard, mix touch buttons) |
| 3 | Crate, dumpster, rope and first officer | PASS, no stuck spot found. See N1. |
| 4 | Hide behind dumpster from officer 1 | PASS. Position sweep: never seen. A: two real chases ended without a catch. |
| 5 | Search every can | PASS. A: works from 71 px each side, not from 74. mix: all three emptied in play. |
| 6 | Cap and party hat in all 13 frames, incl. caught | PASS. See N2. |
| 7 | Floating, overlap, cut-off | PASS |

**N1 (S4):** Pressed against the left side of the dumpster, Up does not grab the rope.
Steps: after can 1, hold Right until the dumpster stops you, then hold Up. Expected: climb. Actual: nothing.
Cause: the raccoon stops at x=791, the rope is at 760 and the grab reach is 24 (7 px short). Both sizes.

**N2 (S4, cosmetic):** In the rear-view climb, the cap covers the whole head and reads as an orange ball.
Steps: wear the cap, climb any rope or ladder.

**Design note (mix):** the dumpster (134) is higher than the jump (128), so from officer 1's side you go left by the ladder and then jump to the awning. The README says this is intended.

Earlier bugs: B2 (raccoon under the D-pad at start) and B3 (identical Jump/Up icons) look fixed. B1 and B4 not rechecked.

How it was tested and limits:
- Playthroughs were script-driven through keys or touch buttons, no cheats. The script read officer positions to time moves.
- Climb, drop, jump, search and pose checks placed the raccoon directly, with officers parked or blinded.
- Touch was simulated pointer events. No real phone or fingers. Sound not checked.
- Size A was not tested with touch.

## Recheck of the new default sizes (2026-12-29, build of 10:21)

The code changed several times while this was tested. The request's values are out of date.

| Value | Request | Tested build |
|---|---|---|
| Dumpster | 190x134, right edge 1004 | 173x122, right edge 987 |
| Small cans | 1.25x | 1x |
| Crate | 60x48 | 76x71 |
| npm test | 135 | 140 passed (build passes) |

| # | Point | Result |
|---|---|---|
| 1 | Start to win | PASS. Touch 844x390 (1:22, 16 food, caught 5x). Keyboard desktop (1:22, 15 food, caught 5x). Script-driven. |
| 2 | Dumpster, rope, awning, 640 platform, ladder, both ways; stuck | PASS for passing and no stuck spot. CHANGED: the dumpster CAN now be jumped onto with a held jump (from x 708-791 on the left, 1010-1093 on the right), against the request's "intended: no". The README says "just barely" is intended. |
| 3 | Hiding and perches | PASS. Left of dumpster: no chase. Dumpster top and 715 ledges: officer may chase, never catches in 12 runs of 120 s each. |
| 4 | Cans, crate, ropes, ladders stand on the ground and match | PASS |
| 5 | Can and raccoon not behind touch buttons | PASS at all 3 cans, both sides |
| 6 | Tests and build | PASS, 140 tests (135 expected) |

N1 still happens: pressed against the dumpster's left side (x=791), Up does not grab the rope at 760 (screenshot recheck2-N1-flush.png). N2 (cap in rear-view climb) not rechecked.

Limits: script-driven inputs, not played by hand. Touch was simulated pointer events. No real phone, no sound. Position checks placed the raccoon directly with officers blinded.

## Recheck for request d2384821 (2026-12-29, same build of 10:21)

The request says dumpster 170x120 and crate 130x120. The live build has dumpster 173x122 and crate 76x71, so the 130x120 crate was not tested.

- Crate (76x71): PASS on keyboard and touch-button events at 844x390, both sides, far and flush. A 50 ms tap fails, a 250 ms hold works. 100 ms is enough close to the crate. The hint "Hold Jump to jump high" is visible at the start.
- Dumpster route (rope, awning, 640 platform, ladder) both ways: PASS on this build.
- Crate top: the raccoon stands on it correctly (recheck3-on-crate.png).
- Win, hiding, cans, buttons, tests (140) and build: same results as the section above (same build).
- Note: the dumpster top is a safe spot from the first officer (chases, no catch in 12 runs of 120 s).

## Request 4195ad92: crate 66x62, dumpster 170x120 (2026-12-29)

This version is the 10:10 build. It is no longer the live one: the live game has crate 76x71 and dumpster 173x122 (tested above).

Results for 66x62 / 170x120, from a local copy of the 10:10 build:

| # | Point | Result |
|---|---|---|
| 1 | Crate and can look equal and stand on the ground; easy jump | PASS (recheck4-crate66-can.png). Rule simulation: 50 ms tap fails, 70-80 ms works only from close (about 55 px), 250 ms works from 90 px and more, both sides. |
| 2 | Dumpster jumps, no stuck spot, routes both ways | PASS. Reachable from x 704-791 and 1007-1094. Its top is a safe spot from officer 1. |
| 3 | Hiding left of the dumpster | PASS |
| 4 | Win on keyboard and touch 844x390; cans clear of buttons | PASS, script-driven |
| 5 | Tests and build | PASS at 10:10 and 10:29, 140 tests |

N1 (Up misses the rope when pressed against the dumpster) applies to this version too.

## Request ff987d9e: crate 76x71, dumpster 173x122 (2026-12-29, build of about 10:30 with new ladder, rope and platform art)

| # | Point | Result |
|---|---|---|
| 1 | Crate jump, both sides | PASS. Keys and touch events: 250 ms works, 50 ms fails. Rule simulation: 80 ms fails, 90-100 ms works from close (about 55 px). |
| 2 | Dumpster | PASS. Simulation confirms: held 0.23 s it works from flush to 83 px away; 0.22 s or less never works, so the timing is tight but the hold is short. No stuck spot; rope, awning, 640 platform and ladder route works both ways. Its top is a safe spot from officer 1. |
| 3 | Hiding left of the dumpster | PASS |
| 4 | Looks (new art) | PASS (recheck5-*.png). Ropes end a few px above the street, as hanging ropes. |
| 5 | Win and cans clear of buttons | PASS, script-driven, keyboard (1:22, caught 5x) and touch 844x390 (1:22, caught 5x) |
| 6 | Tests and build | PASS, 140 tests |

"Feels reliable by hand" cannot be judged: inputs were scripted.

## Request c3cf6cbe: ropes, platforms, climbing raccoon, hats (2026-12-29)

Builds tested from a local copy of dist: 10:36, then the 10:46 build (new ladder ends and rope knot). Keyboard and touch events were scripted; positions were set with ?debug for the look checks.

| # | Point | Result |
|---|---|---|
| 1 | Ropes 760 and 1960: top joined, climb up and down | PASS, desktop and 844x390 (phone: climb up) |
| 2 | Ladders 1110 and 3000: climbing looks right | PASS, desktop up and down; 844x390 view at 1110 |
| 3 | Platforms: no gaps or seams, also x 2050 and 2900 | PASS, no seam seen in the views checked |
| 4 | Cap and Party hats: stand, walk, jump, search, climb, caught | PASS, desktop. 844x390: only some poses seen (stand, climb) |
| 5 | Full run to the den | PASS: keyboard (1:22, caught 5x) and touch 844x390 (1:22, caught 5x), both on the 10:46 build |
| - | npm test / build | PASS, 140 tests at 10:47 (build run on the 10:36 sources) |

No new bugs. N2 (cap covers the head from behind) is fixed: the cap is now small and sits between the ears.

NOT checked: a newer build with wall background variants (public/art/wall, GameScene.ts, main.ts, style.css) appeared after these runs. No real phone, no sound, no hand-played input.

## Request 352b4b34: thicker platforms, rope/ladder ends, hats (2026-12-29)

Tested on the build made at 11:03 (copy served on this computer only; port 5173 not touched). Desktop 1920x947 with keyboard events, and 844x390 with simulated touch.
The build changed several times during testing (10:50, 10:57, 11:03, 11:15). The 11:15 build and source changes after 11:03 (including src/sim/world.ts and types.ts) are NOT checked.

| Point | Result | Notes |
|---|---|---|
| 1. Rope tops and bottoms (x760, x1960) | PASS | Plate, ring and knot fully visible, no gap. The fraying at the end is hardly visible at game size. |
| 2. Ladders (x1110, x3000) | PASS | Tops and feet visible, no gaps. Rails end level with the platform top, which Developer confirmed is correct (the "20 above" wording in the request was out of date). |
| 3. Platforms | PASS | No seams at x2050 or x2900 in close-ups. No hidden hint, can or officer seen. |
| 4. Jump through, drop, climb | PASS | Both sizes: 4 climbs up and down, 4 jump-throughs, 9 drops. Movement run on the 10:57 build (movement code unchanged until after 11:03). |
| 5. Hats | PASS | Cap and Party on the head in all poses, seen on the 10:57 build (desktop) and 11:03 build (844x390). Cap "caught" at 844x390 not captured (desktop one is fine). |
| 6. Full run to the den | PASS | 11:03 build, won with 18 food at both sizes; scripted player, caught several times. |

Pictures: screenshots/recheck7-*.jpg. Unit tests on the 11:15 sources: 171/171 pass (not a browser check).
Not checked: real phone, sound, other browsers, the 11:15 build.

## Request fe624cc4: rope knot, ladders, plate, climbing with hats, full run (2026-12-29)

Build of 11:18 for 844x390 climbs, close-ups and both full runs; build of 11:15 for desktop climbs and close-ups. Copy served on this computer only; port 5173 was only loaded, not touched.

| Point | Result | Notes |
|---|---|---|
| Rope bottoms: one single knot | PASS | Both ropes, both sizes. |
| Ladders: rails level with platform top, feet on ground | PASS | No gaps or thin lines. |
| Ladders: iron brackets on the bricks | PASS | Not a bug: Developer confirmed the brackets were removed on purpose after this request (PM asked for no plates on ladders). |
| Rope plate and ring centred in the brick band | PASS | |
| Platforms: thick brick, finished ends, no seams | PASS | Close-ups at x2050 and x2900 and views along the level. |
| Climb all four up and down, step onto platform | PASS | Keyboard (11:15) and touch buttons (11:18). One touch run missed a step (test input dropped); 5 repeats clean. |
| Climbing with no hat, cap, party hat | PASS | Raccoon in front of rope or ladder, hats on the head. |
| Full run to the den | PASS | 844x390 touch: 18 food; desktop keyboard: 14 food (12 needed). Caught several times on the way. |

Pictures: screenshots/recheck8-*.jpg. Not checked: real phone, sound, other browsers, the new house wall art (held).

## Request a0a10abf

Build of 11:28 (frozen copy, served on this computer only; port 5173 only loaded). 171/171 tests passed. Desktop 1920x947 and 844x390.

| Point | Result | Notes |
|---|---|---|
| Rope ends: one single knot in the rope colour | PASS | Both ropes, both sizes. |
| Plate and ring centred in the orange brick band | PASS | |
| Ladder posts: same height below and above, feet on ground, tops level with platform | PASS | About 33 px each in both ladders; feet sit 2 px into the ground line. No gaps or joins seen. |
| Platforms: thick brick, finished ends, no seams | PASS | |
| Climb all four up, step onto platform, down | PASS | 12/12 keyboard, 12/12 touch buttons. |
| No hat, cap, party hat | PASS | Raccoon in front of rope or ladder. |
| Full run to the den | PASS | Test bot: 18 food on touch, 17 on keyboard (12 needed), caught 5 times each. |

Pictures: screenshots/recheck9-*.jpg. Not checked: real phone, sound, other browsers, house wall (held), and the changes made from 11:35 on (exit gate, cat and more; new build 11:39).

## Request b1f23ae0: wall look readability

The build now offers only `old`, `A` and `D` (`?wall=`). `old` is taken as "now". B and C were judged from Developer's pictures (one spot each: rope x=1960), not live. No winner chosen.

| Look | Desktop | 844x390 | Source |
|---|---|---|---|
| now (old) | OK | OK | live, screenshots/wall/tester-old-*.jpg |
| A | OK (looks almost the same as old) | OK (same) | live, tester-A-*.jpg |
| B | OK | OK | pictures only, B-*.jpg |
| C | Problem: thin light line along the wall bottom (known), C-desktop.jpg; things stay easy to see | Same, C-844x390.jpg | pictures only |
| D | OK (background darker, things stand out a bit more) | OK | live, tester-D-*.jpg |

Weakest spot in every look: the climbing raccoon (saved brown color) against dark brick at rope x=1960; still recognisable. Rope and ladder ends at x=760 and x=1110: nothing broken seen.

## Request 7a82ffde: darker background vs before

Finding: the darker background is not the default in the code (`DEFAULT_WALL = 'A'` in game/src/render/wall.ts, last changed 10:57). `/` shows the lighter house wall `A`. The darker look was checked at `?wall=D` against `?wall=old`.

| Item (darker look D) | Desktop | 844x390 |
|---|---|---|
| Raccoon (saved brown color), trash cans, officers, vision cones | OK | OK |
| Ropes and ladders | OK | OK |
| Lamp glow, sky and stars | OK | OK |
| House wall x 2050-2900 against buildings behind | OK, stands out more than before | OK |
| Rope knot and ladder feet joins | OK (close-up, desktop) | OK (seen at game size) |

Weakest spot, before and after: climbing raccoon against dark brick at x=1960, still recognisable. Pictures: screenshots/wall/tester2-*.jpg.

## Request 947d45ae: house wall readability, look A (default) - 2026-12-29

All 5 points PASS at 1920x947 and 844x390.

| Point | 1920x947 | 844x390 |
|---|---|---|
| 1. Wall stands out from buildings behind (rope x1960 to den) | PASS | PASS |
| 2. Platforms, roof, rope, ladders, raccoon, cans, officers, cones easy to see | PASS | PASS |
| 3. Seams (wall edges, top, bottom, rope and ladder ends) | PASS | PASS |
| 4. No `?wall=` gives A and no "Wall" links | PASS | PASS |
| 5. Play rope to den, no movement or collision change seen | PASS | PASS |

- Cosmetic only, both sizes: the shadow under the wall has faint stair steps at both ends on the street (about x2050 and x2870-2900, y800-830). Barely visible in play.
- Weakest spot, not a fail: the brown raccoon against dark brick while climbing the rope at x1960.
- Full runs by bot: 844x390 touch buttons won (20 food, caught 5x); desktop keyboard won (16 food, caught 7x). The desktop run had one bot stall on the roof at x1960; 5 of 5 direct "climb rope, walk right" repeats then moved normally.
- Code changed during testing (11:50: GameScene.ts, main.ts, tone.ts; the gate is now darker). Phone checks and desktop seam close-ups ran before it; desktop playthrough and overview were re-run after. Wall looks unchanged; wall.ts not modified.
- Screenshots in screenshots/wall: tester3-A-desktop.jpg, -desktop-seams.jpg, -desktop-after-gate-tone.jpg, -844x390.jpg, -844x390-seams.jpg.
- Not tested: real phone, sound, other browsers, play by hand, the ?wall=D / old comparison, the new gate tone itself and the cat.

## Request b26648c2: rope and ladder joins (2026-12-29)

**Result: PASS. No join, gap, line or movement problem found.** Ropes x 760 and 1960, ladders x 1110 and 3000, `?debug`.

| Point | Desktop 1920x947 | 844x390 (DSF 2) |
|---|---|---|
| 1. Plate to knot unbroken | PASS | PASS |
| 2. Rails one piece, also under last rung | PASS | PASS |
| 3. No gap or line while scrolling (4 camera positions) or climbing | PASS | PASS |
| 4. Up, down, step off both ways, get on from top, jump off both ways | PASS (keyboard) | PASS (touch buttons) |
| 5. `?size=B` quick look and climb up | PASS | PASS (look only) |
| 5. `?size=D` quick look and climb up | PASS | PASS (look only) |

Notes (not bugs):
- Rounded rail ends under the last rung are a bit darker; same colour and outline.
- With `?size=B` the first rope is at x 724, with `?size=D` at x 653.
- The developer edited game files during the test (manhole, up to 12:06:17). Desktop climbing and phone jump-off were re-run afterwards and passed. One missing-picture box for the raccoon on the title screen appeared mid-edit and did not show after the files settled.

Screenshots: `screenshots/joins/tester-*`.

Not tested: real phone, hand play, sound, other browsers, climbing down and jumping off with `?size=B`/`D`.

## Request 3d487f51: new rope joins, build of 11:09 (2026-12-29)

**Result: PASS. Each rope reads as one piece at normal size; no gap or step when zoomed in.** `?debug`, 4 camera positions per setting.

| Screen | 760 top | 760 knot | 1960 top | 1960 knot |
|---|---|---|---|---|
| Desktop 90% | PASS | PASS | PASS | PASS |
| Desktop 100% | PASS | PASS | PASS | PASS |
| Desktop 110% | PASS | PASS | PASS | PASS |
| Desktop 125% | PASS | PASS | PASS | PASS |
| Desktop 150% | PASS | PASS | PASS | PASS |
| 844x390 (DSF 2) | PASS | PASS | PASS | PASS |

Climb up and down once on both ropes: PASS with keyboard (desktop) and touch buttons (844x390).

Screenshots: `screenshots/joins/tester-rope-new-*`.

Not tested: the browser's own zoom control (zoom was emulated by changing window size and pixel ratio together), smooth scrolling by eye (fixed camera positions instead), real phone, other browsers, `?size=` options, sound.

## Request 29c8cbb3: house wall recheck (2026-12-29)

Tested the build on localhost:5173 at about 12:25 to 13:30, desktop 1920x947 (keyboard) and 844x390 (touch), `?debug` (used to place the raccoon and, in wall tests, to move officers away).

**The stone base and corner posts in the request are not in this build.** `GameScene.ts` draws the painted wall with a dark edge at each end. `screenshots/wall-base/closeup.png` shows the older posts.

| Point | Desktop | 844x390 |
|---|---|---|
| 1. Wall foot and ladder feet on one line, no gaps at corners or under ledges | PASS (base and posts: not there to test) | PASS (same) |
| 2a. Cannot pass or enter the wall | PASS | PASS |
| 2b. No jerk of the picture | **FAIL** (ledge drop, below) | **FAIL** |
| 3. Level can be won, officers patrol | PASS | PASS |
| 4. One puff per run, none while leaning | PASS (see notes) | PASS (see notes) |

### FAIL, minor: sideways snap when dropping from the inner end of a ledge
Steps: stand on the left roof ledge at x 2028 to 2049 (or the right one at x 2901 to 2922), hold Down and press Jump.
Expected: the raccoon falls straight down.
Actual: on the first frame the hitbox jumps out of the wall footprint (up to 22 px, to x 2027 or 2923) and the picture moves 10 to 19 px sideways in one frame.
Picture: `screenshots/wall-base/tester-fail-ledge-drop-snap.jpg`.
Likely cause (from reading behaviour, code-only): the ledge overlaps the wall's side by the hitbox half width, so the solid pushes the raccoon out once it is below the roof line.

### Notes
- Grabbing the rope (x 1960) or ladder (x 3000) from the side snaps the picture 14 to 18 px to the middle of it. This is the grab itself, away from the wall.
- Jumping into the wall gives no puff, also not on landing while still pushing.
- Rapid turning at the wall gives a new puff and thud on each return, even after a step of only 4 px (3 to 5 puffs for 5 quick turns).
- The full wins came down by walking off the right ledge. Ladder 3000 climbing up and down was tested separately: PASS.

Screenshots: `screenshots/wall-base/tester-*`.
Not tested: real phone, hand play, how the thud sounds, other browsers.

## Request de8bbeb2: wall recheck plus crate point (2026-12-29)

No file in `game/src`, `game/public` or `index.html` changed after 12:22, so points 1 to 4 above (run 12:25 to 13:30 on this same build) stand and were not re-run. Point 5 was tested now.

| Point | Desktop | 844x390 |
|---|---|---|
| 1. Wall foot and ladder feet on one line, no gaps | PASS | PASS |
| 2. Cannot pass the wall / no jerk | PASS / **FAIL** (ledge drop) | PASS / **FAIL** |
| 3. Level can be won, officers patrol | PASS | PASS |
| 4. One puff per run, none while leaning | PASS | PASS |
| 5. Crate fully visible, clear of the right edge, no old painted crates or patch | PASS | PASS |

Point 5: there is no stone base or corner post in this build, so "in front of the base, gap to the post" was judged against the wall foot and the wall's right edge. "Behind the raccoon and officers" is from the draw order in code only: neither can overlap the crate in play.

Screenshots: `screenshots/wall-base/tester-desktop-crate.jpg`, `tester-844x390-crate.jpg`.

### Later the same day: game changed during the test (13:31 to 13:46)
- Point 5 was tested on the 12:17 to 13:31 build. From 13:37 `GameScene.ts` no longer draws the near-wall crate.
- Ledge-drop snap (point 2): **fixed** in the 13:31 `world.ts` change. All ledge positions, desktop: largest picture step 3.8 px per frame, never inside the wall. Touch: same for the positions tried.
- 844x390 full win: PASS on the 13:38 build (quota now 9). A desktop keyboard full win was not completed on the newest build (the page kept reloading from edits and the test bot ran out of time).

## Request 2617db1f: house wall recheck (2026-12-29)

The game changed during the test (new background buildings, 13:59 to 14:11). Stable from 14:11:14 to at least 14:25. Pictures, 844x390 checks, both full wins and the right-side ledge drops ran on that build. The other desktop wall-blocking runs were on the 13:49 to 14:02 builds (wall and movement code the same).

| Point | Desktop | 844x390 touch |
|---|---|---|
| 1. Wall foot and ladder feet on one line, no seams | PASS | PASS |
| 1. Both corner posts on that line | **FAIL** (no posts drawn) | **FAIL** |
| 2. No painted crate or concrete band, x 0 to 3400 | PASS | PASS |
| 3. Crate at x 2812 to 2866 visible | **FAIL** (not drawn) | **FAIL** |
| 4. Cannot pass or enter the wall; walk, turn, drop without jerk | PASS | PASS |
| 4. No jerk grabbing rope or ladder | **FAIL** | **FAIL** |
| 5. One puff per run, none leaning | PASS | PASS |
| 6. Level can be won, officers patrol (about x 1042 to 1762 and 2269 to 2832) | PASS | PASS |

### Fails
- **Corner posts missing.** Open `?debug`, stand at x 1900 or 3100. The wall ends in a dark edge and shade only. Picture: `screenshots/wall-base/tester-desktop-wall-sheet.jpg`, the two corner crops.
- **Near-wall crate missing.** Stand at x 3050 and look at x 2812 to 2866: bare wall. `GameScene.ts` no longer loads `wall_crate`. Same picture, "crate spot x2840".
- **Picture jumps on a rope or ladder grab** (minor). From x 1850 hold Right, then press Jump and Up after 0.2 s. On the grab frame the picture jumps sideways: 23 to 26 px at the rope, 13 px at the ladder from the right. Picture: `tester-fail-grab-snap.jpg`.

### Notes
- Pale paper-like sheets on the house wall (about x 2640 to 2750) are part of the wall picture. They may read as patches: the user's call.
- The soft shadow at the two wall corners shows small square steps up close (cosmetic).
- 5 quick turns at the wall give 3 to 4 puffs. Jumping into the wall gives none.
- Pictures: `tester-desktop-level.jpg`, `tester-844x390-level.jpg`, `tester-844x390-wall-sheet.jpg`.
- Not tested: real phone, hand play, sound, other browsers.

## Request dd18415f: grab slide recheck (2026-12-29, build of 14:28, unchanged to 14:32)

| Point | Desktop | 844x390 touch |
|---|---|---|
| 1. Rope grab, running and standing at x 1982 | PASS | PASS |
| 2. Ladder grab from left, right (also running) and Down from the ledge | PASS | PASS |
| 3. Jump off rope and ladder, both ways, nose stays clear of the wall | PASS | PASS |
| 4. Wall corners, no obvious square steps | PASS | PASS |

- Largest sideways picture move per frame: 5.0 px (running is about 4). Hat stayed on the head in the frames checked.
- **Closed** (request 2617db1f): picture jump on rope or ladder grab (fixed); missing corner posts (not a bug, replaced by a soft shadow); missing crate at x 2812 to 2866 (not a bug, removed at the user's request).
- Pictures: `screenshots/wall-base/tester-desktop-slide-jumpoff.jpg` (jump-offs right and left ladder), `tester-844x390-slide-jumpoff.jpg` (all cases), `tester-desktop-corners.jpg`, `tester-844x390-corners.jpg`.
- Not tested: real phone, hand play, sound, other browsers.

## Menu system check, branch V1 (request fedcd15b, 2026-12-29)

Result: no blocker or major bug found. Level 1 can be finished and level 2 unlocks.

| ID | Severity | Setup | Steps | Expected | Actual | Screenshot |
|---|---|---|---|---|---|---|
| MENU-1 | S4 | any size | Open level 1 from the Thai menu | Same language as the menu (or agreed English) | HUD, hints and toasts are English ("Manhole shut", "Calm", "Arrows to move") | screenshots/menu/tester-667-ingame-english.jpg |
| MENU-2 | S4 | 667x375 | Open Customize or Settings | Touch targets at least 44 px high | Color and hat buttons 42 px, fullscreen button 42 px, volume sliders 28 px | screenshots/menu/tester-932-outfit.jpg (same layout, larger size) |

Not tested: real phone and real touch (touch was simulated pointer events), portrait "rotate phone" screen (needs a touch device), sound by ear, fullscreen (the test browser never completed the request; only the call was confirmed), other browsers, hand play by a person (a test bot pressed keys and on-screen buttons).

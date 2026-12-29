# Raccoon DEMO: Test Plan (v0.1)

Source: `GDD.md`, "DEMO (1 day) scope". Numbers marked *(proposed)* are not in the GDD; they are Tester's pass targets until PM or Developer change them.

## Out of scope
Bosses, items/skills, day/night, side quests, co-op, key rebinding.

## Setups
| ID | Viewport | Input | How |
|---|---|---|---|
| D1 | 1920x1080 | keyboard | desktop browser |
| D2 | 1280x720 | keyboard | desktop browser |
| M1 | 844x390 landscape | touch | emulated phone |
| M2 | 667x375 landscape | touch | emulated small phone |
| M3 | 390x844 portrait | touch | rotate hint or usable layout expected |
| R1 | real phone | touch | only if a person can try the hosted build; otherwise reported as not tested |

## Order of a run
1. **Smoke** (stop and report if any fails): build starts, no console errors, level loads, can move, can reach the exit.
2. **Feature cases** below on D1.
3. **Touch and viewport** on M1 to M3.
4. **Full playthroughs**: 3 clean wins, 3 deliberate losses, then the feel rating.

## Cases
P1 = must pass for the demo, P2 = should pass.

### Movement
| ID | P | Steps | Expected |
|---|---|---|---|
| MV1 | P1 | Walk both ways, reverse quickly | Responds at once, no sliding or sticking, faces travel direction |
| MV2 | P1 | Tap jump, then hold jump | Jump is consistent; if height is variable, tap is clearly lower |
| MV3 | P1 | Press jump just after leaving a ledge (coyote time) | Jump still fires within about 100 ms *(proposed)* |
| MV4 | P1 | Press jump just before landing (jump buffer) | Jumps on landing, within about 100 ms *(proposed)* |
| MV5 | P2 | Hold or mash jump in mid-air | No double jump, no repeated auto-hop |
| MV6 | P1 | Grab rope from ground, top and mid-jump; climb, stop, leave | Grabs reliably, no jitter or falling through at either end, can jump off |
| MV7 | P1 | Down + jump on a one-way platform | Drops through only that platform and lands on the next |
| MV8 | P1 | Down + jump on solid ground; jump up through a platform | Never falls out of the level; passes up through one-way platforms cleanly |
| MV9 | P2 | Push into walls, corners, level edges while jumping | No wall sticking, clipping or leaving the map |

### Trash searching
| ID | P | Steps | Expected |
|---|---|---|---|
| TR1 | P1 | Hold action at each of the 3 cans | Progress bar fills, loot awarded once |
| TR2 | P1 | Release early; walk or jump away mid-search | Search cancels, no loot |
| TR3 | P1 | Search an emptied can again | No repeat loot; can looks searched |
| TR4 | P1 | Search near an officer | Noise raises suspicion and the officer reacts |
| TR5 | P1 | Worst possible loot over all 3 cans, several runs | Quota is still reachable |

### Officers
| ID | P | Steps | Expected |
|---|---|---|---|
| OF1 | P1 | Watch patrol for 2 minutes | Stays on route, no getting stuck |
| OF2 | P1 | Stand just inside, outside and behind the vision cone | Seen only inside; drawn cone matches detection |
| OF3 | P1 | Hide behind solid objects or on another floor | No seeing through walls or floors |
| OF4 | P1 | Get seen | Clear warning before the chase, so the player can react |
| OF5 | P1 | Escape by distance, rope, drop-through | Chase ends; officer returns to patrol |
| OF6 | P1 | Get caught, also on a rope, mid-search and mid-jump | One catch, respawn at checkpoint, controls work |
| OF7 | P1 | Wait at the checkpoint after respawn | No instant re-catch (spawn camping) |
| OF8 | P2 | Make noise behind an officer (hearing radius) | Turns or investigates |

### Suspicion meter (3 stages)
| ID | P | Steps | Expected |
|---|---|---|---|
| SU1 | P1 | Raise by noise and by being seen | All 3 stages reachable and visibly different |
| SU2 | P1 | Stay quiet and unseen | Decays to the lowest stage, never below empty |
| SU3 | P1 | Compare officers at stage 1 and 3 | Higher stage is noticeably faster or more numerous |
| SU4 | P1 | Get caught at stage 3; restart level | Meter resets or drops so the level stays winnable |

### Food quota and exit
| ID | P | Steps | Expected |
|---|---|---|---|
| FQ1 | P1 | Reach exit below quota | Stays closed, says how much is missing |
| FQ2 | P1 | Meet quota, reach exit | Level complete screen, can replay |
| FQ3 | P1 | Get caught after collecting food | Food count and can state stay consistent; no soft lock |
| FQ4 | P2 | HUD food count through a whole run | Always matches what was collected |
| FQ5 | P2 | If there is a timer: let it run out | Clear fail screen and clean restart |

### Customization and save
| ID | P | Steps | Expected |
|---|---|---|---|
| CU1 | P1 | Pick each of the 2 hats and none (if offered) | Preview and in-game sprite match |
| CU2 | P1 | Walk, jump, climb with each hat, facing both ways | Hat stays aligned on every frame |
| CU3 | P1 | Move the color picker to extremes and mid values | Only body tint changes; raccoon stays readable on the night background |
| CU4 | P1 | Choose outfit, reload page | Hat and color restored |
| CU5 | P1 | Clear storage; then put broken JSON in the saved key; reload | Game starts with defaults, no crash |
| CU6 | P2 | Block storage (private mode) | Game still plays |

### Volume
| ID | P | Steps | Expected |
|---|---|---|---|
| VO1 | P1 | Set volume to 0, middle, max | Music and effects follow at once |
| VO2 | P1 | Change volume, reload | Setting restored |
| VO3 | P2 | First load on mobile; switch tab away and back | Sound starts after first tap; no sound while hidden |

### Keyboard and touch
| ID | P | Steps | Expected |
|---|---|---|---|
| IN1 | P1 | Finish the level using only the documented keys | Every action has a working key, shown somewhere |
| IN2 | P2 | Hold keys, then Alt-Tab and return | No stuck movement |
| IN3 | P2 | Arrows and space | Page does not scroll |
| IN4 | P1 | Finish the level using only touch (left, right, jump, action) | Climb and drop-through are possible with these controls |
| IN5 | P1 | Hold direction + jump; direction + action (multitouch) | Both register |
| IN6 | P1 | Slide a finger off a button; rotate while holding | No stuck input |
| IN7 | P2 | Long press and double tap | No text selection, menu or zoom |

### Viewport
| ID | P | Steps | Expected |
|---|---|---|---|
| VP1 | P1 | All setups D1 to M2 | No cropped HUD, menus or exit; text readable |
| VP2 | P1 | Touch buttons on M1 and M2 | At least 44 px, do not cover the raccoon or hazards |
| VP3 | P2 | Resize and rotate during play | Game rescales without restarting |
| VP4 | P2 | Play on M2: can an officer be seen before they see you? | Yes, camera shows enough ahead |

### Performance *(all targets proposed)*
| ID | P | Check | Target |
|---|---|---|---|
| PF1 | P1 | Frame rate during a chase at stage 3 | about 60 fps desktop, at least 30 fps under 4x CPU slowdown |
| PF2 | P2 | First load | playable under 5 s on a throttled 4G connection |
| PF3 | P2 | Download size | under 10 MB |
| PF4 | P2 | 10 minutes with repeated restarts | No steady memory growth or slowdown |
| PF5 | P1 | Jumps at 30 fps vs 60 fps vs high refresh rate | Same height and distance (frame-independent) |

## Fun and fairness (rate 1 to 5, with a note)
- **Jump feel:** responsive, lands where intended.
- **Fairness:** every catch was readable and avoidable.
- **Difficulty:** first-time player can win within about 3 tries *(proposed)*.
- **Tension:** searching feels risky but worth it.
- **Pace:** one run takes about 2 to 5 minutes *(proposed)*.
- **Replay:** "would I play once more?"

A tester who knows the code or has many runs will find the game easier than a new player, so the report will say so.

## Bug report format
`ID | Severity | Setup | Steps | Expected | Actual | Screenshot`
- **S1 Blocker:** crash, soft lock, level cannot be finished.
- **S2 Major:** core feature broken or unfair catch.
- **S3 Minor:** wrong but playable.
- **S4 Polish:** looks or feel.

**Demo is ready when:** no open S1 or S2, and all P1 cases pass.

## Open questions (defaults used until answered)
| Question | Default for testing |
|---|---|
| Does the demo have a time limit? (GDD level pattern says yes, DEMO scope does not say) | Optional; FQ5 only if present |
| On catch: is collected food lost? Where is the checkpoint? | Either is fine if consistent and winnable |
| One volume control or separate music/SFX? | One is enough for the demo |
| How does touch do climb and drop-through without up/down buttons? | Must be possible somehow (IN4) |

## Helpful for testing (Developer, optional)
A `?debug` URL option that shows fps, suspicion value, vision cones and hitboxes, plus the documented key list and localStorage key name.

## Menu system (branch V1), results 2026-12-29

Production build served from a subfolder (`/pages/repo/`, built outside the game folder). `npm test`: 251/251 pass. Sizes: 1920x947, 932x430, 844x390, 667x375 (not every case at every size).

| Case | Result |
|---|---|
| Cover: arrows, Enter, Esc, mouse click | PASS |
| All menu pages and pause fit the screen at 932x430 and 667x375, no scroll | PASS (small targets: MENU-2) |
| Level page: 20 levels in 5x4, only 1 open, locked click shows a message | PASS |
| Damaged or odd progress and settings saves | PASS, game starts, safe values |
| Outfit: color and hat saved, shown after reload and in game | PASS |
| Settings: volumes change audio gain and are saved; language and key remap marked not ready | PASS (not heard) |
| Fullscreen button | NOT VERIFIED |
| Pause: resume, restart, outfit, settings, level page, home; world frozen while paused | PASS |
| Full level by test bot, keyboard (1920x947) and on-screen buttons (844x390): walk, jump, rope, ladder, 9/9 food, caught and retry | PASS |
| Exit scene: circle centred sideways on the manhole (a bit higher by design), cat, lid, back to level page, level 2 unlocked, tap to skip, replay level 1 | PASS |
| Files load from a subfolder (no 404) | PASS |

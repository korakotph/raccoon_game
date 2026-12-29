# Raccoon Side-Scroller: Game Design Doc (v0.1)

## Concept
Side-scrolling 2D platformer (MapleStory-like movement). Player is a raccoon: walk, jump, climb ropes/ladders, raid trash cans, find food, evade animal-control officers. 10 levels, light comedy, story connecting levels. Single player now; 4-player co-op later (design for it now).

## Platform / Tech
- Browser, desktop (keyboard) + mobile (touch controls, landscape).
- Phaser 3 + TypeScript + Vite. Static build, hosted as static site.
- Co-op later: keep game state separate from rendering, keep player input as an abstract "input state" so network sync can be added. Do NOT build networking now.

## Art
Cute cartoon, Designer owns. Raccoon base sprite drawn in grayscale/white so color presets (tint in code) work; hats are separate layers per animation frame.

## Core Systems
| System | Notes |
|---|---|
| Movement | walk, jump, rope/ladder climb, drop through platforms, coyote time, jump buffer |
| Trash search | hold button, progress bar, random loot, noise raises suspicion |
| Officers | patrol, vision cone, hearing radius, chase, catch = respawn at checkpoint |
| Suspicion level | global meter, rises with noise/being seen/trash mess; higher = more/faster officers and fewer hiding spots in next levels; decays with quiet time |
| Items and skills | Throwable lid (noise decoy), bag disguise, sneak, double jump etc. Unlocked with food/points |
| Day/night | Per-level time of day; night = shorter officer vision but fewer lights/more dark; timer pressure |
| Side quests and collectibles | Hidden items per level, optional goals, shown in level-end summary |
| Boss / chase | Chase levels (auto-scroll run from dog / animal-control truck), at least one boss |
| Customization | 1 hat slot, body color by 4 presets only (gray default, white, light cream, brown), saved |
| Save / settings | localStorage save (progress, unlocks, outfit), volume sliders (music/SFX), rebindable keys, touch layout |
| Food/energy | Hunger meter, food fills it and counts toward level quota |

## Level goal pattern
Collect food quota -> reach den/exit before time runs out. 10 levels, story beats between levels (short comic dialogue, funny).

## DEMO (1 day) scope
Goal: prove the game is fun. Playable in browser on desktop and mobile.
- 1 level (night alley), rope/ladder, 3 trash cans, 1-2 patrolling officers with vision cone, basic suspicion meter (3 stages), food quota + exit.
- Raccoon with 2 hats and color picker (title screen or pause menu).
- Placeholder or simple cartoon art is fine; Designer supplies sprite sheet + 2 hats + tileset if possible.
- Touch controls (left/right, jump, action) and keyboard.
- Volume setting + save outfit to localStorage.
- NOT in demo: bosses, items/skills, day/night cycle, side quests, co-op, key rebinding.

## Roles
- Developer: game code, repo, build, demo hosting.
- Designer: art (raccoon, hats, officers, tileset, trash can, UI icons), level layout sketch.
- Tester: test plan, desktop + mobile checks, bug list, feel notes (jump, difficulty).
- PM: scope, GDD, coordination.

## Post-demo roadmap
1. Levels 2-4 + items/skills + save slots
2. Day/night + side quests + collectibles
3. Boss/chase levels, story cutscenes
4. Key rebinding, full settings
5. Levels 5-10 polish, balance
6. Co-op 4 players (netcode)

import { G, ground, crate, dumpster, house, ledge, rope, ladder, can, officer } from './mapParts';
import type { LevelDef } from './types';

/**
 * Levels 2 to 5. They are made for the size `mix` (see size.ts): a held jump reaches 122.8 px, so steps up are at
 * most 100 px. A dumpster cannot be jumped on from the street, but from a crate beside it, it can.
 * An officer catches everything lower than 78 px above his feet, and does not see a raccoon 180 px above him while calm.
 * tests/levels.test.ts walks through every map: all food and the exit can be reached from every place.
 */
/** Level 2: a crate is a stair, two roofs, and a yard between them that no officer visits. */
export const twinRoofs: LevelDef = {
  name: 'Twin Roofs',
  width: 3800,
  height: 900,
  groundY: G,
  skyline: 11,
  solids: [
    ground(3800),
    crate(470), dumpster(556),
    house(1650, 2250, 520),
    house(2500, 3150, 470),
  ],
  platforms: [
    ledge(800, 1010, 640),
    ledge(1070, 1190, 715), // to the left of can 2
    ledge(1290, 1410, 715), // to the right of can 2
    ledge(1450, 1650, 610), ledge(1540, 1650, 520), // steps to the first roof
    ledge(1830, 1960, 420), ledge(2010, 2140, 330), // over the first roof
    ledge(2250, 2340, 520), ledge(2410, 2500, 470), // both sides of the yard
    ledge(2690, 2820, 370), ledge(2870, 3000, 370), // over the second roof
    ledge(3150, 3310, 470),
  ],
  climbables: [ladder(880, 640), rope(1495, 610), rope(2297, 520), ladder(3240, 470)],
  cans: [can(300), can(1240), can(2090, 520), can(2420)],
  officers: [
    officer(1330, G, 830, 1390),
    officer(2150, 520, 1760, 2190),
    officer(3050, 470, 2610, 3090),
  ],
  checkpoints: [{ x: 100, y: G }, { x: 850, y: 640 }, { x: 1540, y: 610 }, { x: 2350, y: G, top: 520 }],
  exit: { x: 3600, y: G },
  quota: 12,
  hints: [
    { x: 508, y: G - 170, key: 'stack' },
    { x: 2297, y: 440, key: 'yard' },
    { x: 3600, y: G - 100, key: 'exit' },
  ],
};

/** Level 3: one long house with walkways on two floors, and an officer on each floor and on the street. */
export const walkways: LevelDef = {
  name: 'Walkways',
  width: 3500,
  height: 900,
  groundY: G,
  skyline: 23,
  pace: 1.02,
  solids: [
    ground(3500),
    crate(290), dumpster(660),
    house(2620, 2960, 500),
  ],
  platforms: [
    ledge(420, 610, 640), // past the dumpster
    ledge(890, 2200, 640), // first floor
    ledge(1200, 2360, 460), // second floor
    ledge(1500, 1630, 360), ledge(1860, 1990, 360), // up here nobody looks
    ledge(2440, 2620, 500),
    ledge(2960, 3120, 500),
  ],
  climbables: [
    ladder(510, 640),
    ladder(1000, 640), rope(1800, 640),
    ladder(1290, 460, 640), rope(2100, 460, 640),
    rope(2500, 500), ladder(3050, 500),
  ],
  cans: [can(590), can(1500), can(1650, 640), can(2250, 460)],
  officers: [
    officer(2000, G, 1100, 2300),
    officer(1900, 640, 1240, 2080),
    officer(1500, 460, 1400, 2300),
  ],
  checkpoints: [{ x: 100, y: G }, { x: 560, y: 640 }, { x: 930, y: 640 }, { x: 2560, y: 500 }],
  exit: { x: 3300, y: G },
  quota: 12,
  hints: [
    { x: 940, y: 540, key: 'floors' },
    { x: 3300, y: G - 100, key: 'exit' },
  ],
};

/** Level 4: over three roofs of different heights, and a guarded street at both ends. */
export const roofRun: LevelDef = {
  name: 'Roof Run',
  width: 4650,
  height: 900,
  groundY: G,
  skyline: 37,
  pace: 1.03,
  solids: [
    ground(4650),
    crate(420),
    house(1500, 1990, 560),
    house(2170, 2720, 440),
    house(2920, 3380, 540),
    crate(3900), dumpster(3986), crate(4169),
  ],
  platforms: [
    ledge(640, 760, 715), ledge(840, 960, 630), // over the first street
    ledge(1130, 1260, 640), ledge(1340, 1500, 560),
    ledge(1650, 1780, 460), // over the first roof
    ledge(2080, 2170, 500), // up to the second roof
    ledge(2300, 2430, 340), ledge(2480, 2610, 340), // over the second roof
    ledge(2720, 2800, 440), ledge(2830, 2920, 540),
    ledge(3380, 3540, 540),
    ledge(3640, 3750, 640), ledge(3790, 3880, 715), // over the last street
  ],
  climbables: [ladder(1195, 640), rope(1400, 560), rope(2125, 500), rope(2875, 540), ladder(3460, 540)],
  cans: [can(800), can(1890, 560), can(2455, 440), can(2770), can(3760)],
  officers: [
    officer(1100, G, 560, 1240),
    officer(1900, 560, 1610, 1930),
    officer(2600, 440, 2280, 2650),
    officer(3700, G, 3560, 3830),
  ],
  checkpoints: [{ x: 100, y: G }, { x: 1200, y: 640 }, { x: 2125, y: G, top: 500 }, { x: 2875, y: 540 }, { x: 3430, y: 540 }],
  exit: { x: 4430, y: G },
  quota: 15,
  hints: [
    { x: 458, y: G - 170, key: 'hide' },
    { x: 4430, y: G - 100, key: 'exit' },
  ],
};

/** Level 5: up a tall house, down through the walkways behind it, and over one last roof. */
export const bigNight: LevelDef = {
  name: 'Big Night',
  width: 5200,
  height: 900,
  groundY: G,
  skyline: 58,
  pace: 1.05,
  solids: [
    ground(5200),
    crate(330), dumpster(416), crate(1130),
    house(1620, 2220, 380),
    house(3680, 4240, 520),
    crate(4560), dumpster(4646),
  ],
  platforms: [
    ledge(680, 800, 640), ledge(870, 990, 715), // over the first street
    ledge(1330, 1500, 610), ledge(1210, 1350, 530), ledge(1390, 1500, 450), ledge(1530, 1620, 380), // up the tall house
    ledge(1780, 1910, 280), ledge(1970, 2100, 280), // over its roof
    ledge(2220, 2370, 380),
    ledge(2440, 3300, 460), // second floor
    ledge(2300, 3440, 640), // first floor
    ledge(3520, 3680, 520),
    ledge(3880, 4010, 420), // over the last roof
    ledge(4240, 4400, 520),
    ledge(4860, 4980, 640),
  ],
  climbables: [
    ladder(740, 640), rope(1430, 610), ladder(2270, 380, 640), ladder(2420, 640), rope(3100, 460, 640), rope(3360, 640),
    rope(3580, 520), ladder(4320, 520), ladder(4920, 640),
  ],
  cans: [can(835), can(1940, 380), can(2850, 640), can(2950), can(4140, 520)],
  officers: [
    officer(1000, G, 670, 1070),
    officer(2100, 380, 1740, 2160),
    officer(3100, 640, 2560, 3280),
    officer(2700, G, 2520, 3330),
    officer(4100, 520, 3790, 4180),
  ],
  checkpoints: [{ x: 100, y: G }, { x: 1450, y: 450 }, { x: 2470, y: 460, top: 380, bottom: 640 }, { x: 3645, y: G, top: 520 }, { x: 4330, y: G, top: 520 }],
  exit: { x: 5060, y: G },
  quota: 15,
  hints: [{ x: 5060, y: G - 100, key: 'exit' }],
};

import { can, crate, fort, G, ground, house, ladder, ledge, lift, officer, rope } from './mapParts';
import type { LevelDef } from './types';

/**
 * Levels 6 to 20, in three parts: deeper alleys (6 to 10), high roofs (11 to 15) and the night market (16 to 20).
 * Made for the size `mix`, like levels 2 to 5. What the numbers mean in play:
 * - Floors 180 px apart cannot see each other, so a floor without an officer is a place to rest.
 * - A ledge 100 px above an officer can be seen from far away, but he cannot reach it. A second one 80 px higher is a hiding place.
 * - A crate on the street hides everything behind it from an officer on the street.
 */
const base = (name: string, width: number, skyline: number) =>
  ({ name, width, skyline, height: 900, groundY: G, pace: 1.05 });
const start = { x: 100, y: G };
const exitAt = (x: number) => ({ exit: { x, y: G }, hints: [{ x, y: G - 100, key: 'exit' }] });

// ---------------------------------------------------------------- 6 to 10: deeper into the alleys

/** Level 6: the street is cut into four yards by crates and dumpsters. */
export const crateAlley: LevelDef = {
  ...base('Crate Alley', 4000, 71),
  solids: [ground(4000), crate(300), ...fort(900), ...fort(1900), ...fort(2900)],
  platforms: [
    ledge(480, 600, 715), ledge(740, 860, 640),
    ledge(1360, 1480, 715), ledge(1540, 1660, 640), ledge(1720, 1830, 715),
    ledge(2330, 2450, 715), ledge(2500, 2760, 620),
    ledge(3330, 3450, 715), ledge(3510, 3640, 640),
  ],
  climbables: [rope(800, 640), ladder(1600, 640), rope(2560, 620), ladder(3575, 640)],
  cans: [can(660), can(1440), can(2380), can(2700, 620), can(3480)],
  officers: [
    officer(700, G, 460, 800), officer(1800, G, 1320, 1830), officer(2400, G, 2310, 2540),
    officer(2700, G, 2600, 2830), officer(3400, G, 3310, 3560),
  ],
  checkpoints: [start, { x: 800, y: 640 }, { x: 1600, y: 640 }, { x: 2630, y: 620 }, { x: 3575, y: 640 }],
  quota: 15,
  ...exitAt(3820),
};

/** Level 7: ledges in two rows with wide gaps, and a rope at each of them. */
export const ropeYard: LevelDef = {
  ...base('Rope Yard', 4250, 83),
  solids: [ground(4250), crate(420), house(3050, 3500, 480)],
  platforms: [
    ledge(620, 1000, 640), ledge(1180, 1640, 640), ledge(1820, 2300, 640), ledge(2480, 2760, 640),
    ledge(880, 1320, 460), ledge(1500, 1980, 460), ledge(2160, 2600, 460),
    ledge(2820, 3050, 560), ledge(2960, 3050, 480),
    ledge(3210, 3340, 380),
    ledge(3500, 3660, 480),
  ],
  climbables: [
    rope(680, 640), rope(1240, 640), rope(1900, 640), rope(2690, 640),
    rope(940, 460, 640), rope(1580, 460, 640), rope(2230, 460, 640),
    ladder(3590, 480),
  ],
  cans: [can(1060), can(1410, 640), can(1740, 460), can(2380), can(3300, 480)],
  officers: [
    officer(1500, G, 560, 1700), officer(2500, G, 1900, 2900),
    officer(1500, 640, 1240, 1580), officer(1900, 460, 1560, 1920), officer(3400, 480, 3130, 3440),
  ],
  checkpoints: [start, { x: 760, y: 640 }, { x: 2100, y: 640 }, { x: 2560, y: 640 }, { x: 3590, y: G, top: 480 }],
  quota: 15,
  ...exitAt(4040),
};

/** Level 8: three floors over the street, an officer on each. */
export const threeFloors: LevelDef = {
  ...base('Three Floors', 3800, 97),
  solids: [ground(3800), crate(330), house(2900, 3200, 460)],
  platforms: [
    ledge(500, 2900, 640), ledge(800, 2900, 460), ledge(1100, 2600, 280),
    ledge(1000, 1120, 715), ledge(2280, 2400, 715),
    ledge(1620, 1740, 540), ledge(1640, 1760, 360), ledge(1900, 2020, 180),
    ledge(3200, 3330, 460),
  ],
  climbables: [
    ladder(580, 640), rope(1840, 640), ladder(2780, 640),
    ladder(880, 460, 640), rope(2100, 460, 640),
    rope(1180, 280, 460), ladder(2500, 280, 460),
    ladder(3270, 460),
  ],
  cans: [can(1300), can(1500, 640), can(1500, 460), can(1850, 280), can(2350, 640), can(2500)],
  officers: [
    officer(1700, G, 900, 1800), officer(2300, G, 2050, 2780),
    officer(1900, 640, 1000, 2100), officer(2300, 460, 1300, 2500), officer(2200, 280, 1460, 2300),
  ],
  checkpoints: [start, { x: 620, y: 640 }, { x: 1140, y: 280 }, { x: 2840, y: 460 }, { x: 3270, y: G, top: 460 }],
  quota: 18,
  ...exitAt(3600),
};

/** Level 9: four guarded roofs, and food at the bottom of the yards between them. */
export const backYards: LevelDef = {
  ...base('Back Yards', 4540, 109),
  solids: [
    ground(4540), crate(300),
    house(900, 1300, 560), house(1560, 2060, 500), house(2330, 2830, 440), house(3100, 3600, 540),
    crate(3760),
  ],
  platforms: [
    ledge(560, 690, 715), ledge(740, 900, 640),
    ledge(1040, 1160, 460), ledge(1740, 1860, 400), ledge(1800, 1920, 320), ledge(2520, 2650, 340), ledge(2460, 2580, 260), ledge(3290, 3410, 440),
    ledge(1300, 1390, 560), ledge(1470, 1560, 500),
    ledge(2060, 2150, 500), ledge(2240, 2330, 440),
    ledge(2830, 2920, 440), ledge(2990, 3100, 540),
    ledge(3600, 3740, 540),
    ledge(3880, 3980, 715), ledge(4060, 4180, 715),
  ],
  climbables: [rope(790, 640), rope(1345, 560), rope(2105, 500), rope(2875, 440), ladder(3670, 540)],
  cans: [can(620), can(1480), can(2260), can(2600, 440), can(3030), can(4020)],
  officers: [
    officer(650, G, 450, 800), officer(1200, 560, 970, 1240), officer(1900, 500, 1630, 2000),
    officer(2700, 440, 2400, 2760), officer(3450, 540, 3170, 3540), officer(4100, G, 3900, 4150),
  ],
  checkpoints: [
    start, { x: 790, y: 640 }, { x: 1430, y: G, top: 500 }, { x: 2195, y: G, top: 440 },
    { x: 2955, y: G, top: 440 }, { x: 3670, y: G, top: 540 },
  ],
  quota: 18,
  ...exitAt(4340),
};

/** Level 10: a long way with a bit of everything so far. */
export const longAlley: LevelDef = {
  ...base('Long Alley', 5950, 127),
  solids: [ground(5950), crate(320), ...fort(1120), house(2700, 3200, 520), crate(3400), ...fort(4200)],
  platforms: [
    ledge(580, 700, 715), ledge(830, 950, 715),
    ledge(1530, 2560, 640), ledge(1980, 2110, 540),
    ledge(2590, 2700, 550), ledge(2890, 3020, 420),
    ledge(3200, 3340, 520),
    ledge(3640, 3760, 715), ledge(3840, 3960, 640),
    ledge(4960, 5070, 715), ledge(5120, 5240, 630), ledge(5290, 5400, 715),
  ],
  climbables: [ladder(1590, 640), rope(2490, 640), rope(3270, 520), rope(3900, 640), ladder(5180, 630)],
  cans: [can(760), can(2050), can(2200, 640), can(2960, 520), can(3800), can(5100)],
  officers: [
    officer(900, G, 460, 1000), officer(2300, G, 1650, 2450), officer(2300, 640, 1880, 2350),
    officer(3100, 520, 2770, 3140), officer(3900, G, 3560, 4000), officer(5300, G, 4920, 5400),
  ],
  checkpoints: [start, { x: 1570, y: 640 }, { x: 3270, y: G, top: 520 }, { x: 3900, y: 640 }, { x: 4600, y: G }],
  quota: 18,
  ...exitAt(5750),
};

// ---------------------------------------------------------------- 11 to 15: high roofs

/** Level 11: up one side of a tall house, over it, and down the other side. */
export const upAndOver: LevelDef = lift({
  ...base('Up and Over', 3000, 139),
  solids: [ground(3000), crate(320), house(1300, 1700, 340)],
  platforms: [
    ledge(500, 1200, 640), ledge(500, 1200, 460), ledge(500, 1240, 280), ledge(650, 1100, 100),
    ledge(800, 930, 360),
    ledge(1440, 1560, 240),
    ledge(1700, 1900, 340), ledge(1980, 2600, 460), ledge(1800, 2600, 640),
    ledge(2040, 2150, 715), ledge(2260, 2370, 715),
  ],
  climbables: [
    ladder(560, 640), ladder(1120, 460, 640), ladder(570, 280, 460), rope(1020, 100, 280),
    ladder(1850, 340, 640), rope(2060, 460, 640), rope(2540, 640),
  ],
  cans: [can(900), can(800, 460), can(850, 100), can(1500, 340), can(2400, 460), can(2200)],
  officers: [
    officer(1000, G, 460, 1100), officer(1000, 460, 700, 1100), officer(1100, 280, 800, 1180),
    officer(1600, 340, 1370, 1640), officer(2300, 640, 2000, 2540), officer(2400, G, 1820, 2480),
  ],
  checkpoints: [start, { x: 850, y: 640 }, { x: 800, y: 100 }, { x: 2300, y: 460 }],
  quota: 18,
  ...exitAt(2790),
}, 300);

/** Level 12: six roofs, up like a stair and down again. */
export const stairRoofs: LevelDef = {
  ...base('Stair of Roofs', 5400, 151),
  solids: [
    ground(5400),
    house(700, 1150, 600), house(1400, 1900, 520), house(2150, 2700, 420),
    house(2950, 3450, 340), house(3700, 4250, 440), house(4500, 4900, 560),
  ],
  platforms: [
    ledge(430, 550, 715), ledge(580, 700, 640),
    ledge(880, 1000, 500), ledge(1590, 1710, 420), ledge(2360, 2480, 320), ledge(2420, 2540, 240),
    ledge(3140, 3260, 240), ledge(3080, 3200, 160), ledge(3930, 4050, 340), ledge(3990, 4110, 260), ledge(4640, 4760, 460),
    ledge(1150, 1240, 600), ledge(1310, 1400, 520),
    ledge(1900, 1990, 520), ledge(2060, 2150, 430),
    ledge(2700, 2790, 420), ledge(2860, 2950, 340),
    ledge(3450, 3540, 340), ledge(3610, 3700, 440),
    ledge(4250, 4340, 440), ledge(4390, 4500, 540),
    ledge(4900, 5040, 560),
  ],
  climbables: [
    ladder(640, 640), rope(1195, 600), rope(1945, 520), rope(2745, 420), rope(3495, 340), rope(4295, 440), ladder(4970, 560),
  ],
  cans: [can(940, 600), can(1330), can(1680, 520), can(2480, 420), can(3230, 340), can(3640), can(4000, 440)],
  officers: [
    officer(1050, 600, 770, 1090), officer(1800, 520, 1470, 1840), officer(2600, 420, 2220, 2640),
    officer(3350, 340, 3020, 3390), officer(4150, 440, 3770, 4190), officer(4800, 560, 4570, 4840),
  ],
  checkpoints: [
    start, { x: 1275, y: G, top: 520 }, { x: 2025, y: G, top: 430 }, { x: 2825, y: G, top: 340 },
    { x: 3575, y: G, top: 340 }, { x: 4370, y: G, top: 440 }, { x: 4970, y: G, top: 560 },
  ],
  quota: 21,
  ...exitAt(5200),
};

/** Level 13: two towers of four floors, with a house between them. */
export const twinTowers: LevelDef = lift({
  ...base('Twin Towers', 3650, 163),
  solids: [ground(3650), crate(320), house(1500, 1700, 340)],
  platforms: [
    ledge(500, 1300, 640), ledge(500, 1300, 460), ledge(620, 1300, 280), ledge(700, 1200, 100),
    ledge(880, 1000, 360), ledge(950, 1070, 180), ledge(980, 1100, 715),
    ledge(1370, 1500, 340), ledge(1700, 1830, 340),
    ledge(1900, 2800, 640), ledge(1900, 2800, 460), ledge(1900, 2700, 280), ledge(2050, 2600, 100),
    ledge(2300, 2420, 180), ledge(2350, 2470, 360), ledge(2200, 2320, 540), ledge(2200, 2320, 715),
  ],
  climbables: [
    ladder(560, 640), rope(1230, 460, 640), ladder(690, 280, 460), rope(1130, 100, 280),
    rope(2110, 100, 280), ladder(2630, 280, 460), rope(1970, 460, 640), ladder(2740, 640),
  ],
  cans: [can(900), can(900, 460), can(800, 100), can(2500, 100), can(2300, 460), can(2100, 640), can(2400)],
  officers: [
    officer(1000, G, 520, 1200), officer(1100, 460, 700, 1240), officer(1100, 280, 800, 1240),
    officer(2400, 280, 2000, 2640), officer(2500, 460, 2050, 2700), officer(2500, 640, 2060, 2600),
    officer(2500, G, 1800, 2700),
  ],
  checkpoints: [start, { x: 900, y: 640 }, { x: 900, y: 100 }, { x: 2300, y: 100 }, { x: 3050, y: G }],
  quota: 21,
  ...exitAt(3440),
}, 300);

/** Level 14: tall houses and deep shafts between them. */
export const deepShafts: LevelDef = {
  ...base('Deep Shafts', 4950, 179),
  solids: [
    ground(4950), crate(300),
    house(800, 1250, 380), house(1560, 2060, 340), house(2560, 3000, 380), house(3300, 3760, 480),
    crate(3960),
  ],
  platforms: [
    ledge(420, 780, 640), ledge(420, 800, 460),
    ledge(960, 1080, 280), ledge(900, 1020, 200), ledge(1750, 1870, 240), ledge(1810, 1930, 160), ledge(2730, 2850, 280), ledge(2670, 2790, 200), ledge(3470, 3590, 380),
    ledge(1250, 1350, 380), ledge(1470, 1560, 340),
    ledge(2060, 2160, 340), ledge(2060, 2300, 640), ledge(2230, 2330, 300), ledge(2430, 2560, 380),
    ledge(3000, 3100, 380), ledge(3190, 3300, 440),
    ledge(3760, 3900, 480),
    ledge(4200, 4320, 715), ledge(4400, 4520, 715),
  ],
  climbables: [
    ladder(480, 640), rope(720, 460, 640), rope(1300, 380),
    rope(2110, 340, 640), ladder(2250, 640), rope(3050, 380), ladder(3830, 480),
  ],
  cans: [can(620, 640), can(1460), can(1800, 340), can(2420), can(2780, 380), can(3210), can(3540, 480)],
  officers: [
    officer(600, G, 440, 700), officer(1150, 380, 870, 1190), officer(1950, 340, 1630, 2000),
    officer(2400, G, 2130, 2490), officer(2900, 380, 2630, 2940), officer(3650, 480, 3370, 3700),
    officer(4400, G, 4150, 4500),
  ],
  checkpoints: [
    start, { x: 560, y: 460 }, { x: 1410, y: G, top: 340 }, { x: 2200, y: 640, top: 300 },
    { x: 3145, y: G, top: 380 }, { x: 3830, y: G, top: 480 },
  ],
  quota: 21,
  ...exitAt(4740),
};

/** Level 15: the highest one. Up all six floors, and down behind the wall in the middle. */
export const skyTower: LevelDef = lift({
  ...base('Sky Tower', 2880, 191),
  solids: [ground(2880), crate(320), house(1250, 1550, 340)],
  platforms: [
    ledge(500, 1190, 640), ledge(500, 1190, 460), ledge(1610, 2300, 640), ledge(1610, 2300, 460),
    ledge(560, 2240, 280), ledge(700, 2100, 100), ledge(560, 2240, -80), ledge(900, 1800, -260),
    ledge(980, 1100, 715), ledge(820, 940, 360), ledge(1100, 1220, 180), ledge(1600, 1720, 180),
    ledge(1400, 1520, 0), ledge(1350, 1470, -180), ledge(1900, 2020, 360), ledge(1880, 2000, 715),
  ],
  climbables: [
    ladder(560, 640), rope(1120, 460, 640), ladder(620, 280, 460), rope(2030, 100, 280), ladder(760, -80, 100),
    rope(1700, -260, -80), ladder(2180, 280, 460), rope(1680, 460, 640), ladder(2240, 640),
  ],
  cans: [can(850), can(800, 460), can(1400, 280), can(900, 100), can(1900, -80), can(1000, -260), can(2000, 640)],
  officers: [
    officer(1000, G, 460, 1150), officer(1000, 460, 640, 1130), officer(1900, 280, 800, 2000),
    officer(1700, 100, 1000, 1900), officer(1800, -80, 1000, 2000), officer(2100, 460, 1750, 2240),
    officer(2200, G, 1700, 2250),
  ],
  checkpoints: [start, { x: 850, y: 640 }, { x: 1300, y: -260 }, { x: 1950, y: 640 }],
  quota: 21,
  ...exitAt(2670),
}, 600);

// ---------------------------------------------------------------- 16 to 20: the night market

/** Level 16: low stalls along a busy street. */
export const nightMarket: LevelDef = {
  ...base('Night Market', 5000, 211),
  solids: [ground(5000), crate(320), crate(1200), ...fort(2200), crate(3500), crate(4540)],
  platforms: [
    ledge(700, 840, 715), ledge(880, 1040, 630),
    ledge(1400, 1520, 715), ledge(1580, 1860, 630), ledge(1920, 2040, 715),
    ledge(2580, 2680, 715), ledge(2700, 3300, 620), ledge(3340, 3440, 715),
    ledge(2940, 3060, 520), ledge(2940, 3060, 440),
    ledge(3720, 3840, 715), ledge(3900, 4160, 630), ledge(4220, 4340, 715),
  ],
  climbables: [rope(960, 630), ladder(1720, 630), rope(2760, 620), ladder(3240, 620), rope(4030, 630)],
  cans: [can(620), can(950), can(1560), can(1960), can(2800), can(3000, 620), can(3900), can(4300)],
  officers: [
    officer(1000, G, 480, 1080), officer(1700, G, 1360, 1740), officer(2000, G, 1800, 2100),
    officer(3300, G, 2620, 3400), officer(3200, 620, 2770, 3230),
    officer(4000, G, 3660, 4050), officer(4400, G, 4120, 4450),
  ],
  checkpoints: [start, { x: 960, y: 630 }, { x: 1720, y: 630 }, { x: 3000, y: 440, bottom: 620 }, { x: 4030, y: 630 }],
  quota: 24,
  ...exitAt(4800),
};

/** Level 17: the market has an upper street, and a third row over the gaps. */
export const upperMarket: LevelDef = {
  ...base('Upper Market', 4880, 223),
  solids: [ground(4880), crate(330), house(4000, 4350, 520)],
  platforms: [
    ledge(500, 1520, 640), ledge(1690, 2710, 640), ledge(2880, 3930, 640),
    ledge(1100, 2100, 460), ledge(2300, 3300, 460),
    ledge(1060, 1180, 715), ledge(2260, 2380, 715), ledge(3410, 3530, 715),
    ledge(1700, 1820, 360), ledge(2680, 2800, 360), ledge(3300, 3420, 540),
    ledge(3870, 4000, 550), ledge(4120, 4240, 420),
    ledge(4350, 4490, 520),
  ],
  climbables: [
    ladder(560, 640), rope(1440, 640), ladder(1760, 640), rope(2640, 640), ladder(2960, 640), rope(3800, 640),
    rope(1160, 460, 640), ladder(2040, 460, 640), rope(2360, 460, 640), ladder(3240, 460, 640),
    ladder(4420, 520),
  ],
  cans: [can(1000), can(1240, 640), can(1600, 460), can(2200), can(2800, 460), can(3350), can(3500, 640), can(4180, 520)],
  officers: [
    officer(1300, G, 700, 1400), officer(2500, G, 1800, 2600), officer(3700, G, 2950, 3800),
    officer(1300, 640, 860, 1400), officer(3600, 640, 3000, 3700),
    officer(1900, 460, 1160, 2040), officer(3100, 460, 2360, 3240), officer(4250, 520, 4070, 4290),
  ],
  checkpoints: [start, { x: 540, y: 640 }, { x: 2200, y: 640 }, { x: 4420, y: G, top: 520 }],
  quota: 24,
  ...exitAt(4680),
};

/** Level 18: short, and full of officers with short rounds. */
export const fullHouse: LevelDef = {
  ...base('Full House', 3820, 233),
  solids: [ground(3820), crate(330), house(1700, 2100, 460)],
  platforms: [
    ledge(480, 1600, 640), ledge(640, 1700, 460),
    ledge(2200, 3300, 640), ledge(2100, 3200, 460),
    ledge(640, 760, 715), ledge(1120, 1240, 715), ledge(2540, 2660, 715), ledge(2860, 2980, 715),
    ledge(960, 1080, 540), ledge(1230, 1350, 540), ledge(1840, 1960, 360), ledge(2600, 2720, 360),
  ],
  climbables: [
    ladder(540, 640), rope(1080, 640), rope(700, 460, 640), ladder(1560, 460, 640),
    rope(2270, 460, 640), ladder(3130, 460, 640), rope(2740, 640), ladder(3240, 640),
  ],
  cans: [can(760), can(1250), can(1350, 640), can(880, 640), can(1100, 460), can(2750, 640), can(2480), can(3000)],
  officers: [
    officer(800, G, 520, 900), officer(1400, G, 1000, 1500),
    officer(950, 640, 700, 1000), officer(1400, 640, 1150, 1520), officer(2000, 460, 1770, 2040),
    officer(2800, 460, 2400, 2900), officer(2600, G, 2250, 2700), officer(3200, G, 2800, 3250),
  ],
  checkpoints: [start, { x: 900, y: 460 }, { x: 2500, y: 640 }],
  quota: 24,
  ...exitAt(3620),
};

/** Level 19: the longest one. Plan the way before you run. */
export const longWay: LevelDef = {
  ...base('The Long Way', 6950, 251),
  solids: [
    ground(6950), crate(320), house(1200, 1650, 560), ...fort(3150), crate(4420),
    house(4700, 5150, 500), house(5450, 5850, 420), crate(6060),
  ],
  platforms: [
    ledge(560, 680, 715), ledge(780, 960, 640), ledge(1040, 1200, 640), ledge(1360, 1480, 460), ledge(1650, 1740, 560),
    ledge(1850, 3000, 640), ledge(2050, 2900, 460), ledge(2300, 2420, 715), ledge(2400, 2520, 540), ledge(2560, 2680, 360),
    ledge(3800, 3920, 715), ledge(3980, 4140, 630),
    ledge(4540, 4700, 640), ledge(4600, 4700, 560), ledge(4840, 4960, 400), ledge(5150, 5240, 500),
    ledge(5330, 5450, 440), ledge(5600, 5720, 320), ledge(5850, 5990, 420),
    ledge(6260, 6380, 715),
  ],
  climbables: [
    rope(1120, 640), rope(1695, 560), ladder(1910, 640), rope(2940, 640), ladder(2110, 460, 640), rope(2840, 460, 640),
    ladder(4060, 630), rope(4570, 640), rope(5195, 500), ladder(5920, 420),
  ],
  cans: [can(720), can(1450, 560), can(2450), can(2600, 640), can(2500, 460), can(4000), can(4900, 500), can(5360), can(5700, 420)],
  officers: [
    officer(900, G, 460, 1000), officer(1550, 560, 1270, 1590),
    officer(2800, G, 2000, 2900), officer(2800, 640, 2200, 2900), officer(2700, 460, 2350, 2800),
    officer(4200, G, 3700, 4300), officer(5050, 500, 4770, 5090), officer(5750, 420, 5520, 5790),
    officer(6400, G, 6200, 6500),
  ],
  checkpoints: [
    start, { x: 870, y: 640 }, { x: 1890, y: 640 }, { x: 4060, y: 630 }, { x: 5285, y: G, top: 440 }, { x: 5920, y: G, top: 420 },
  ],
  quota: 27,
  ...exitAt(6750),
};

/** Level 20: the market, a tower, deep yards, roofs and walkways in one night. */
export const lastNight: LevelDef = lift({
  ...base('The Last Night', 6150, 269),
  solids: [
    ground(6150), crate(320), crate(1160), house(2200, 2700, 340), house(3050, 3500, 440), ...fort(4850),
  ],
  platforms: [
    ledge(600, 720, 715), ledge(820, 980, 630),
    ledge(1300, 2100, 640), ledge(1300, 2100, 460), ledge(1300, 2100, 280), ledge(1300, 2100, 100),
    ledge(1500, 1620, 715), ledge(1700, 1820, 360), ledge(1650, 1770, 180),
    ledge(2390, 2510, 240), ledge(2700, 2800, 340), ledge(2900, 3050, 400), ledge(3210, 3330, 340),
    ledge(3500, 3590, 440), ledge(3680, 3770, 440),
    ledge(3700, 4700, 640), ledge(3850, 4600, 460), ledge(4060, 4180, 715), ledge(4120, 4240, 540), ledge(4240, 4360, 360),
    ledge(5330, 5450, 715), ledge(5510, 5630, 640),
  ],
  climbables: [
    rope(900, 630), ladder(1360, 640), rope(2040, 460, 640), ladder(1370, 280, 460), rope(2030, 100, 280),
    rope(2750, 340), rope(3545, 440), ladder(3760, 640), ladder(3910, 460, 640), rope(4540, 460, 640), rope(4640, 640),
    ladder(5570, 640),
  ],
  cans: [
    can(760), can(1700), can(1600, 460), can(1700, 100), can(2960), can(3260, 440),
    can(4400, 460), can(4300, 640), can(4200), can(5450),
  ],
  officers: [
    officer(1000, G, 460, 1050), officer(2000, G, 1320, 2050), officer(1900, 460, 1450, 2040), officer(1900, 280, 1500, 2040),
    officer(2600, 340, 2270, 2630), officer(3400, 440, 3120, 3430),
    officer(4500, G, 3800, 4600), officer(4600, 640, 4070, 4640), officer(4500, 460, 4050, 4540),
    officer(5500, G, 5270, 5600),
  ],
  checkpoints: [
    start, { x: 900, y: 630 }, { x: 1700, y: 640 }, { x: 1600, y: 100 }, { x: 2850, y: G, top: 340 },
    { x: 3730, y: 640, top: 440 }, { x: 5570, y: 640 },
  ],
  quota: 30,
  ...exitAt(5940),
}, 300);

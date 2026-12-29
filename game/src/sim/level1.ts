import type { LevelDef } from './types';

const G = 820; // ground
const ROOF = 520;
/** From the first rope to the middle of a raccoon that is pressed against the dumpster. */
export const ROPE_GAP = 31;

/**
 * The officer lane starts at the right edge of the dumpster. The first rope, its awning and the
 * checkpoint follow the left edge, to leave room for the raccoon.
 */
export const buildLevel = (
  dumpster: { w: number; h: number; right: number }, raccoonWidth: number, props: number, cans: number,
  crate: { w: number; h: number },
): LevelDef => {
  const { w, h, right } = dumpster;
  const left = right - w;
  const rope = left - ROPE_GAP - raccoonWidth / 2;
  const crowded = cans > 1.4; // the bigger props push the hints above the awning
  return {
    name: 'Night Alley',
    width: 3400,
    height: 900,
    groundY: G,
    skyline: 3,
    solids: [
      { x: -600, y: G, w: 4600, h: 200, kind: 'ground' },
      { x: 280, y: G - crate.h, ...crate, kind: 'crate' }, // crate, must be jumped over
      { x: left, y: G - h, w, h, kind: 'dumpster' }, // dumpster, tall enough to hide behind, fences off officer 1
      { x: 2050, y: ROOF, w: 850, h: G - ROOF, kind: 'building' }, // building that must be climbed
    ],
    platforms: [
      { x: rope - 100, y: 600, w: 1010 - rope, h: 14 }, // high awning, start of the safe route
      { x: 1050, y: 640, w: 280, h: 14 },
      { x: 1400, y: 610, w: 170, h: 14 }, // right above can 2
      { x: 1285, y: 715, w: 115, h: 14 }, // escape to the left of can 2
      { x: 1590, y: 715, w: 130, h: 14 }, // quick escape from can 2
      { x: 1900, y: ROOF, w: 150, h: 14 }, // ledge at the building
      { x: 2580, y: 415, w: 130, h: 14 }, // roof: water tower steps
      { x: 2390, y: 310, w: 170, h: 14 },
      { x: 2900, y: ROOF, w: 160, h: 14 },
    ],
    climbables: [
      { x: rope, top: 600, bottom: G - 10, kind: 'rope' },
      { x: 1110, top: 640, bottom: G, kind: 'ladder' },
      { x: 1960, top: ROOF, bottom: G - 10, kind: 'rope' },
      { x: 3000, top: ROOF, bottom: G, kind: 'ladder' },
    ],
    cans: [
      { x: 540, y: G, pulls: 3 },
      { x: 1490, y: G, pulls: 3 },
      { x: 2500, y: ROOF, pulls: 3 },
    ],
    officers: [
      { x: 1700, y: G, patrolMin: right + 56, patrolMax: 1760, laneMin: right + 21, laneMax: 1860 },
      { x: 2780, y: ROOF, patrolMin: 2270, patrolMax: 2830, laneMin: 2170, laneMax: 2870 },
    ],
    checkpoints: [
      { x: 100, y: G },
      { x: rope, y: G }, // after can 1, hidden behind the dumpster
      { x: 1925, y: ROOF },
    ],
    exit: { x: 3270, y: G },
    quota: 9, // all 3 cans, 3 pulls each
    hints: [
      { x: 170, y: G - 150, key: 'move' },
      { x: 540, y: G - (crowded ? 235 + (cans - 1.5) * 76 : 145 + (cans - 1) * 52), key: 'search' },
      { x: rope, y: G - (crowded ? 345 : 295), key: 'climb' },
      { x: 1485, y: 505, key: 'drop' },
      { x: 3270, y: G - 100 * props, key: 'exit' },
    ],
  };
};

export const nightAlley = buildLevel({ w: 130, h: 92, right: 944 }, 46, 1, 1, { w: 60, h: 48 });

import { mulberry32 } from '../sim/geometry';

/** One painted building. The left and right edges of its solid wall are inside the picture, as the eaves stick out. */
export interface Building {
  name: string;
  width: number;
  height: number;
  /** First and last column that is solid from the eaves down to the street. */
  left: number;
  right: number;
  /** The wall is solid up to this many pixels above its foot. */
  eaves: number;
}

/** bg_building_*.png (near) and bg_distant_*.png (far) have the same sizes. */
export const BUILDINGS: Building[] = [
  { name: 'rowhouse', width: 149, height: 401, left: 10, right: 138, eaves: 312 },
  { name: 'apartments', width: 213, height: 374, left: 11, right: 201, eaves: 304 },
  { name: 'shop', width: 182, height: 370, left: 10, right: 170, eaves: 291 },
  { name: 'tank', width: 204, height: 292, left: 11, right: 192, eaves: 188 },
  { name: 'stone', width: 166, height: 376, left: 9, right: 155, eaves: 279 },
  { name: 'warehouse', width: 231, height: 252, left: 8, right: 222, eaves: 185 },
];

/** Walls without a gap overlap by this many picture pixels, so no thin line shows between them. */
const OVERLAP = 3;
/** Some neighbors have a narrow gap, in picture pixels. The smallest one is just wider than two eaves. */
export const GAP = { chance: 0.6, min: 18, max: 30 };

/**
 * Three rows. `factor` is how fast a row moves with the camera, so far rows are slower. `raise` lifts a row above
 * the street, so its roofs show over the row in front, which must always hide the foot of the row behind.
 * The gaps between buildings are dark up to `dark` above the foot, for the same reason. No row stands behind the far one.
 */
export const ROWS = {
  near: { factor: 0.5, scale: 1.3, raise: 0, dark: 195 },
  middle: { factor: 0.25, scale: 0.98, raise: 95, dark: 160 },
  far: { factor: 0.1, scale: 0.62, raise: 195, dark: 0 },
};
export type Row = (typeof ROWS)[keyof typeof ROWS];

/** World height of a row's foot. `street` is the real street, `drop` how far the camera can move down. */
export const footOf = (row: Row, street: number, drop: number): number => street - drop * (1 - row.factor) - row.raise;

export interface Placed {
  building: Building;
  /** Left edge of the picture. */
  x: number;
  /** World width of the gap between this wall and the next one, or 0. */
  gap: number;
}

/**
 * A row of buildings, with a narrow gap between some of them, from `from` to at least `to`. The same seed gives the same street.
 * All kinds are used once before any comes again, and never the same kind twice in a row.
 */
export function rowOfBuildings(seed: number, from: number, to: number, scale: number): Placed[] {
  const random = mulberry32(seed);
  const gaps = mulberry32(seed + 1000);
  const row: Placed[] = [];
  let bag: Building[] = [];
  let wall = from;
  while (wall < to) {
    if (!bag.length) {
      bag = [...BUILDINGS];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // The next one is taken from the end.
      if (bag.at(-1) === row.at(-1)?.building) bag.reverse();
    }
    const building = bag.pop()!;
    const size = GAP.min + gaps() * (GAP.max - GAP.min);
    const gap = gaps() < GAP.chance ? size * scale : 0;
    row.push({ building, x: wall - building.left * scale, gap });
    wall += (building.right + 1 - building.left) * scale + (gap || -OVERLAP * scale);
  }
  return row;
}

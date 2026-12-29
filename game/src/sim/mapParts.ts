import type { LevelDef, Rect, Solid } from './types';

/** The street in every map. A tall map is moved down as a whole by `lift`. */
export const G = 820;

export const ground = (width: number): Solid => ({ x: -600, y: G, w: width + 1200, h: 200, kind: 'ground' });
export const crate = (x: number): Solid => ({ x, y: G - 71, w: 76, h: 71, kind: 'crate' });
export const dumpster = (x: number): Solid => ({ x, y: G - 124, w: 173, h: 124, kind: 'dumpster' });
/** A house from the street to its roof at y. */
export const house = (x: number, end: number, y: number): Solid => ({ x, y, w: end - x, h: G - y, kind: 'building' });
export const ledge = (x: number, end: number, y: number): Rect => ({ x, y, w: end - x, h: 14 });
export const rope = (x: number, top: number, bottom = G) => ({ x, top, bottom: bottom - 10, kind: 'rope' as const });
export const ladder = (x: number, top: number, bottom = G) => ({ x, top, bottom, kind: 'ladder' as const });
export const can = (x: number, y = G) => ({ x, y, pulls: 3 });
/** Walks from `from` to `to`, and goes no further than `room` past either end when he runs. */
export const officer = (x: number, y: number, from: number, to: number, room = 40) =>
  ({ x, y, patrolMin: from, patrolMax: to, laneMin: from - room, laneMax: to + room });
/** A dumpster between two crates: the way over it, from both sides. 345 px wide. */
export const fort = (x: number): Solid[] => [crate(x), dumpster(x + 86), crate(x + 269)];

/** Moves a map down by `dy`, to make room above it for floors with a y below about 200. */
export const lift = (level: LevelDef, dy: number): LevelDef => {
  const down = <T extends { y: number }>(r: T): T => ({ ...r, y: r.y + dy });
  return {
    ...level,
    height: level.height + dy,
    groundY: level.groundY + dy,
    solids: level.solids.map(down),
    platforms: level.platforms.map(down),
    climbables: level.climbables.map((c) => ({ ...c, top: c.top + dy, bottom: c.bottom + dy })),
    cans: level.cans.map(down),
    officers: level.officers.map(down),
    checkpoints: level.checkpoints.map((c) => ({
      ...down(c), ...(c.top !== undefined && { top: c.top + dy }), ...(c.bottom !== undefined && { bottom: c.bottom + dy }),
    })),
    exit: down(level.exit),
    hints: level.hints.map(down),
  };
};

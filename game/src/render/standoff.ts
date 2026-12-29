import type { Rect } from '../sim/types';

/** How far the nose and tail reach from the middle of the raccoon picture, in picture pixels. Every pose on the ground or in the air is the same. */
export const REACH = 51;
/** Solids at least this tall are house walls. Crates and dumpsters are lower. */
const WALL_HEIGHT = 250;
/** Falling past the roof line, the picture moves out over this distance, so it never jumps. */
const EASE = 60;

/**
 * Where to draw the raccoon. Its hitbox is narrower than its picture, so beside a house wall
 * the picture is kept just outside the wall, or the nose would show in front of it. Changes no rules.
 */
export function pictureX(x: number, y: number, reach: number, solids: Rect[]): number {
  for (const r of solids) {
    if (r.h < WALL_HEIGHT || y <= r.y || y > r.y + r.h) continue;
    const edge = x < r.x + r.w / 2 ? Math.min(x, r.x - reach) : Math.max(x, r.x + r.w + reach);
    if (edge !== x) return x + (edge - x) * Math.min(1, (y - r.y) / EASE);
  }
  return x;
}

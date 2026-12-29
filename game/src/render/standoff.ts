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

/** Seconds the picture takes to slide onto a rope or ladder, or off it. */
export const GRAB_TIME = 0.12;

/**
 * The rules move the raccoon to the middle of a rope or ladder at once. This lets its picture slide there.
 * Give it the place to draw in every frame; it returns the place with what is left of the slide.
 */
export class GrabSlide {
  private climbing = false;
  private last = NaN;
  private from = 0;
  private start = -Infinity;

  x(target: number, climbing: boolean, time: number): number {
    if (climbing !== this.climbing) {
      this.climbing = climbing;
      this.from = Number.isNaN(this.last) ? 0 : this.last - target;
      this.start = time;
    }
    const left = Math.min(1, Math.max(0, 1 - (time - this.start) / GRAB_TIME));
    // Slow at both ends
    return (this.last = target + this.from * left * left * (3 - 2 * left));
  }
}

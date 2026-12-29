import type { Rect } from './types';

/** Distance (0..maxDist) along a unit direction before a rectangle is hit. */
export function castRay(
  x: number, y: number, dx: number, dy: number, maxDist: number, rects: Rect[],
): number {
  let best = maxDist;
  for (const r of rects) {
    let near = 0;
    let far = best;
    if (Math.abs(dx) < 1e-9) {
      if (x <= r.x || x >= r.x + r.w) continue;
    } else {
      const a = (r.x - x) / dx;
      const b = (r.x + r.w - x) / dx;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    if (Math.abs(dy) < 1e-9) {
      if (y <= r.y || y >= r.y + r.h) continue;
    } else {
      const a = (r.y - y) / dy;
      const b = (r.y + r.h - y) / dy;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    if (near < far) best = Math.min(best, near);
  }
  return best;
}

/** Small seedable random generator, so a run can be replayed (tests, later co-op). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

import { describe, expect, it } from 'vitest';
import { blank, buildLadder, buildRope, ladderRows, type Pixels } from '../src/render/joins';

/** Paints a picture from a function that gives brightness, or 0 for an empty pixel. */
function paint(width: number, height: number, f: (x: number, y: number) => number): Pixels {
  const p = blank(width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const v = f(x, y);
    if (v) p.data.set([v, v, v, 255], (y * width + x) * 4);
  }
  return p;
}
const at = (p: Pixels, x: number, y: number) => p.data[(y * p.width + x) * 4];
const alpha = (p: Pixels, x: number, y: number) => p.data[(y * p.width + x) * 4 + 3];

describe('ropes and ladders drawn as one picture', () => {
  // Strands that repeat every 10 rows, and a knot picture whose strands go on where row 20 of the shaft is.
  const strand = (y: number) => 100 + 10 * (((y % 10) + 10) % 10);
  const inRope = (x: number) => x >= 25 && x < 38;
  const shaft = paint(64, 48, (x, y) => (inRope(x) ? strand(y) : 0));
  const end = paint(64, 40, (x, y) => (inRope(x) && y < 38 ? strand(y - 12 + 20) : 0));

  it.each([100, 137, 264, 364])('runs the strands on through every loop and into the knot (%i rows)', (rows) => {
    const rope = buildRope(shaft, end, rows);
    expect(rope.height).toBe(rows);
    const first = at(rope, 30, 0) / 10 - 10;
    for (let y = 0; y < rows - 2; y++) {
      // Solid over its full width all the way down, so nothing behind it shows at the knot.
      for (const x of [25, 30, 37]) expect(alpha(rope, x, y)).toBeCloseTo(255, 2);
      // Near the knot only its shadow changes the strands.
      const shadow = y > rows - 40 + 14 && y < rows - 40 + 22;
      if (shadow) expect(at(rope, 30, y)).toBeLessThanOrEqual(strand(first + y) + 0.01);
      else expect(at(rope, 30, y)).toBeCloseTo(strand(first + y), 2);
    }
  });

  it('narrows smoothly under the collar and is full width below it', () => {
    const rope = buildRope(shaft, end, 137, 15);
    const width = (y: number) => {
      let sum = 0;
      for (let x = 0; x < 64; x++) sum += alpha(rope, x, y) / 255;
      return sum;
    };
    expect(width(15)).toBeLessThan(10);
    expect(width(27)).toBeCloseTo(13, 1);
    for (let y = 1; y < 99; y++) {
      expect(alpha(rope, 31, y)).toBeCloseTo(255, 2);
      expect(Math.abs(width(y) - width(y - 1))).toBeLessThan(1);
    }
  });

  const rail = (x: number) => (x >= 3 && x < 15) || (x >= 49 && x < 61);
  const art = {
    rails: paint(64, 16, (x) => (rail(x) ? 120 : 0)),
    rung: paint(64, 27, (x, y) => (rail(x) ? 160 : y < 11 || y === 26 ? 200 : 0)),
    top: paint(64, 32, (x, y) => (rail(x) && y >= 3 ? 60 : 0)),
    feet: paint(64, 24, (x, y) => (rail(x) && y < 23 ? 60 : 0)),
  };

  it.each([1, 5, 9])('has two unbroken rails and every rung (%i rungs)', (rungs) => {
    const ladder = buildLadder(art, rungs);
    expect(ladder.height).toBe(ladderRows(rungs));
    for (const x of [6, 57]) {
      for (let y = 0; y < ladder.height; y++) {
        expect(alpha(ladder, x, y)).toBeCloseTo(255, 2);
        // Only the rounded ends get darker, and only in small steps.
        if (y > 6 && y < ladder.height - 6) expect(at(ladder, x, y)).toBe(120);
        if (y > 0) expect(Math.abs(at(ladder, x, y) - at(ladder, x, y - 1))).toBeLessThan(16);
      }
    }
    let count = 0;
    for (let y = 1; y < ladder.height; y++) if (alpha(ladder, 32, y) && !alpha(ladder, 32, y - 1)) count++;
    expect(count).toBe(rungs);
  });
});

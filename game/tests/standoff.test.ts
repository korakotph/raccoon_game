import { describe, expect, it } from 'vitest';
import { pictureX } from '../src/render/standoff';

const wall = { x: 2050, y: 520, w: 850, h: 300 };
const crate = { x: 500, y: 749, w: 76, h: 71 };
const at = (x: number, y: number) => pictureX(x, y, 41, [crate, wall]);

describe('raccoon picture beside a house wall', () => {
  it('keeps the nose outside the wall on both sides', () => {
    expect(at(2027, 820)).toBe(2050 - 41);
    expect(at(2923, 820)).toBe(2900 + 41);
    expect(at(2923, 700)).toBe(2900 + 41);
  });
  it('changes nothing away from the wall, on its roof or beside a crate', () => {
    for (const [x, y] of [[1960, 820], [3000, 820], [2923, 520], [2400, 520], [477, 820]]) expect(at(x, y)).toBe(x);
  });
  it('moves without a jump when the raccoon drops past the roof line or walks up', () => {
    for (let y = 520; y < 820; y++) expect(Math.abs(at(2923, y + 1) - at(2923, y))).toBeLessThan(0.5);
    for (let x = 2923; x < 2990; x++) expect(at(x + 1, 820) - at(x, 820)).toBeLessThanOrEqual(1);
  });
});

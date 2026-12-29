import { describe, expect, it } from 'vitest';
import { nightAlley } from '../src/sim/level1';
import { noInput } from '../src/sim/types';
import { World } from '../src/sim/world';
import { BANNER_FADE, BANNER_STAY, bannerOpacity, sinceStart } from '../src/ui/banner';

describe('the level number at the start', () => {
  it('stays 4 seconds, then fades out and does not come back', () => {
    expect(BANNER_STAY).toBe(4);
    for (const t of [0, 1, 3.5, 4]) expect(bannerOpacity(t)).toBe(1);
    expect(bannerOpacity(4 + BANNER_FADE / 2)).toBeCloseTo(0.5);
    for (const t of [4 + BANNER_FADE + 0.01, 10, 600]) expect(bannerOpacity(t)).toBe(0);
  });

  it('counts from the first moment of the level, through the jump out of the manhole', () => {
    const world = new World(nightAlley, 1, 1);
    expect(sinceStart(world)).toBe(0);
    let last = 0;
    for (let i = 1; i <= 300; i++) {
      world.step([noInput()]);
      const now = sinceStart(world);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(last).toBeGreaterThan(4.9);
    expect(last).toBeLessThan(5.1);
  });

  it('does not stop the raccoon: it walks while the number shows', () => {
    const world = new World(nightAlley, 1, 1);
    const from = world.players[0].x;
    while (sinceStart(world) < 2) world.step([{ ...noInput(), right: true }]);
    expect(world.players[0].x).toBeGreaterThan(from + 50);
    expect(bannerOpacity(sinceStart(world))).toBe(1);
  });
});

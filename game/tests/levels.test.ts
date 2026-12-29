import { beforeAll, describe, expect, it } from 'vitest';
import { OFFICER, PLAYER } from '../src/sim/config';
import { LEVELS } from '../src/sim/levels';
import { applySize, DEFAULT_SIZE } from '../src/sim/size';
import { distances, explore, input, read, type Spot, start } from './helpers/explore';
import routes from './routes.json';

beforeAll(() => applySize(DEFAULT_SIZE));

it('has 20 maps that differ, with more food and officers later', () => {
  expect(LEVELS).toHaveLength(20);
  expect(new Set(LEVELS.map((l) => JSON.stringify([l.solids, l.platforms]))).size).toBe(20);
  expect(new Set(LEVELS.map((l) => l.skyline)).size).toBe(20);
  LEVELS.slice(1).forEach((l, i) => {
    expect(l.quota).toBe(l.cans.length * 3); // the exit opens only with all the food
    expect(l.quota).toBeGreaterThanOrEqual(LEVELS[i].quota);
    expect(l.officers.length).toBeGreaterThanOrEqual(LEVELS[i].officers.length);
    expect(l.pace ?? 1).toBeGreaterThanOrEqual(LEVELS[i].pace ?? 1);
  });
});

describe.each(LEVELS.map((level, i) => ({ n: i + 1, level })))('level $n', ({ n, level }) => {
  it('has no trap: from every place, all food, the exit and every ledge can be reached with the normal moves', () => {
    const spots = explore(level);
    const goals: [string, (s: Spot) => boolean][] = [
      ['exit', (s) => s.exit],
      ...level.cans.map((_, i): [string, (s: Spot) => boolean] => [`can ${i + 1}`, (s) => s.can === i]),
      ...level.platforms.map((p): [string, (s: Spot) => boolean] =>
        [`ledge ${p.x},${p.y}`, (s) => s.y === p.y && s.x > p.x - 23 && s.x < p.x + p.w + 23]),
    ];
    for (const [name, goal] of goals) {
      const far = distances(spots, goal);
      const stuck = [...spots].filter(([key]) => !far.has(key)).map(([, s]) => `${s.x.toFixed()},${s.y.toFixed()}`);
      expect(stuck, `${name} cannot be reached from`).toEqual([]);
    }
  }, 20000);

  it('can be won with all the food and without being caught, with keys only', () => {
    // Found by scripts/find-routes.mjs. After a change to a map or to the movement: npm run find-routes
    const w = start(level);
    for (const [keys, frames] of read(routes[n - 1] ?? '')) for (let i = 0; i < frames && !w.won; i++) w.step(input(keys));
    expect(w).toMatchObject({ won: true, food: level.quota, timesCaught: 0 });
    expect(w.cans.every((c) => c.taken === 3)).toBe(true);
  });

  it('starts again in a safe place: no officer sees or catches a raccoon that waits at a checkpoint', () => {
    for (const { x, y } of level.checkpoints) {
      const w = start(level);
      Object.assign(w.players[0], { x, y });
      for (let i = 0; i < 40 * 60; i++) w.step(input(''));
      expect(w.players[0], `checkpoint ${x}`).toMatchObject({ x, y });
      expect([w.timesCaught, w.peakSuspicion], `checkpoint ${x}`).toEqual([0, 0]);
    }
  });

  it('keeps the officers on their floor, out of the boxes, and slower than the raccoon', () => {
    const half = OFFICER.width / 2;
    for (const { y, laneMin, laneMax, patrolMin, patrolMax, x } of level.officers) {
      const floor = [...level.solids, ...level.platforms].filter((r) => r.y === y && r.x <= laneMin - half && r.x + r.w >= laneMax + half);
      expect(floor.length, `floor of the officer at ${x}`).toBeGreaterThan(0);
      expect(level.solids.filter((r) => r.y < y && r.y + r.h > y - OFFICER.height && r.x < laneMax + half && r.x + r.w > laneMin - half)).toEqual([]);
      expect(patrolMin).toBeGreaterThanOrEqual(laneMin);
      expect(patrolMax).toBeLessThanOrEqual(laneMax);
      expect(x).toBeGreaterThanOrEqual(patrolMin);
      expect(x).toBeLessThanOrEqual(patrolMax);
    }
    expect(Math.max(...OFFICER.chaseSpeed) * (level.pace ?? 1)).toBeLessThan(PLAYER.speed);
  });

  it('stops the raccoon on the street at both sides of every house, the only places with a near wall picture', () => {
    for (const house of level.solids.filter((s) => s.kind === 'building')) {
      for (const [x, keys] of [[house.x - 60, 'R'], [house.x + house.w + 60, 'L']] as const) {
        const w = start({ ...level, officers: [], solids: level.solids.filter((s) => s.kind === 'ground' || s === house) });
        Object.assign(w.players[0], { x, y: level.groundY });
        for (let i = 0; i < 120; i++) w.step(input(keys));
        const p = w.players[0];
        expect(p.y).toBe(level.groundY);
        expect(keys === 'R' ? house.x - p.x : p.x - house.x - house.w, `house at ${house.x}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('has nothing that floats or is cut off', () => {
    for (const box of level.solids.slice(1)) expect(box.y + box.h).toBe(level.groundY);
    for (const c of level.climbables) {
      expect(level.platforms.some((p) => p.y === c.top && p.x + 20 <= c.x && p.x + p.w - 20 >= c.x), `top of the climb at ${c.x}`).toBe(true);
    }
    for (const c of [...level.cans, ...level.checkpoints, level.exit]) {
      expect([...level.solids, ...level.platforms].some((r) => r.y === c.y && r.x <= c.x - 23 && r.x + r.w >= c.x + 23), `floor at ${c.x}`).toBe(true);
    }
    expect(level.width - level.exit.x).toBeGreaterThanOrEqual(130); // room for the sign
  });
});

it('level 4: the first crate hides the raccoon, as its hint says', () => {
  const level = LEVELS[3];
  const crate = level.solids.find((s) => s.kind === 'crate')!;
  const w = start(level);
  Object.assign(w.players[0], { x: crate.x - 25, y: level.groundY });
  for (let i = 0; i < 60 * 60; i++) w.step(input(''));
  expect(w.officers[0].def.laneMin).toBeLessThan(crate.x + 200);
  expect(w.peakSuspicion).toBe(0);
});

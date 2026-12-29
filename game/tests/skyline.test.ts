import { describe, expect, it } from 'vitest';
import { BUILDINGS, footOf, ROWS, rowOfBuildings } from '../src/render/skyline';

const seeds = Array.from({ length: 200 }, (_, i) => i);

describe('row of background buildings', () => {
  it('is the same for the same seed and differs between seeds', () => {
    const names = (seed: number) => rowOfBuildings(seed, 0, 4000, 1).map((p) => p.building.name).join();
    expect(names(7)).toBe(names(7));
    expect(new Set(seeds.map(names)).size).toBeGreaterThan(150);
  });

  it('never has the same kind twice in a row, and shows every kind', () => {
    for (const seed of seeds) {
      const row = rowOfBuildings(seed, -700, 4000, 0.95);
      row.slice(1).forEach((p, i) => expect(p.building).not.toBe(row[i].building));
      expect(new Set(row.map((p) => p.building)).size).toBe(BUILDINGS.length);
    }
  });

  it('covers the whole range, with a narrow gap between some of the walls', () => {
    for (const { scale } of Object.values(ROWS)) for (const seed of seeds) {
      const row = rowOfBuildings(seed, -700, 4000, scale);
      const start = (p: (typeof row)[number]) => p.x + p.building.left * scale;
      const end = (p: (typeof row)[number]) => p.x + (p.building.right + 1) * scale;
      expect(start(row[0])).toBeCloseTo(-700);
      row.slice(1).forEach((p, i) => {
        const space = start(p) - end(row[i]);
        if (row[i].gap) {
          expect(space).toBeCloseTo(row[i].gap);
          expect(space).toBeGreaterThanOrEqual(8);
          expect(space).toBeLessThanOrEqual(40);
        } else expect(space).toBeLessThan(-1);
      });
      expect(end(row.at(-1)!) + row.at(-1)!.gap).toBeGreaterThanOrEqual(4000);
      const open = row.filter((p) => p.gap).length;
      expect(open).toBeGreaterThan(0);
      expect(open).toBeLessThan(row.length);
    }
  });

  it('hides the foot of each row behind the row in front and its dark gaps, at every camera height', () => {
    const { near, middle, far } = ROWS;
    const eaves = Math.min(...BUILDINGS.map((b) => b.eaves));
    for (const [front, behind] of [[near, middle], [middle, far]]) {
      expect(behind.factor).toBeLessThan(front.factor);
      expect(behind.scale).toBeLessThan(front.scale);
      expect(front.dark).toBeLessThan(eaves * front.scale);
      for (let camera = 0; camera <= 360; camera += 10) {
        const onScreen = (row: typeof near) => footOf(row, 804, 360) - camera * row.factor;
        expect(onScreen(behind)).toBeGreaterThan(onScreen(front) - front.dark);
        expect(onScreen(behind)).toBeLessThanOrEqual(onScreen(front));
      }
    }
  });
});

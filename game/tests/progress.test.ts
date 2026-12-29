import { describe, expect, it } from 'vitest';
import { isUnlocked, loadProgress, saveProgress, slotState, withCleared } from '../src/progress';
import { LEVEL_COUNT, levelAt, nextLevel } from '../src/sim/levels';

function memory(first?: string) {
  let saved: string | null = first ?? null;
  return () => ({ getItem: () => saved, setItem: (_: string, v: string) => { saved = v; } });
}

describe('unlocking levels', () => {
  const open = (progress: readonly number[]) =>
    Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1).filter((n) => isUnlocked(progress, n));

  it('starts with level 1 only, and each finished level opens the next', () => {
    expect(LEVEL_COUNT).toBe(20);
    expect(open([])).toEqual([1]);
    expect(open(withCleared([], 1))).toEqual([1, 2]);
    expect(open(withCleared([1], 2))).toEqual([1, 2, 3]);
  });

  it('counts a level once, and has nothing after the last one', () => {
    expect(withCleared([1], 1)).toEqual([1]);
    const all = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1).reduce<readonly number[]>(withCleared, []);
    expect(open(all)).toHaveLength(LEVEL_COUNT);
    expect(withCleared(all, LEVEL_COUNT + 1)).toEqual(all);
  });

  it('shows locked, open and done, also with a save from before levels 6 to 20 were made', () => {
    const slots = (progress: readonly number[]) => Array.from({ length: LEVEL_COUNT }, (_, i) => slotState(progress, i + 1));
    expect(slots([])).toEqual(['open', ...Array(19).fill('locked')]);
    expect(slots([1, 2, 3, 4, 5])).toEqual([...Array(5).fill('done'), 'open', ...Array(14).fill('locked')]);
  });

  it('goes from each level to the next, and stops after level 20', () => {
    const order = [1];
    for (let n = nextLevel(1); n; n = nextLevel(n)) order.push(n);
    expect(order).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it('has a map for every level, and none for broken numbers', () => {
    for (let n = 1; n <= LEVEL_COUNT; n++) expect(levelAt(n)).toBeDefined();
    for (const n of [0, 21, 1.5, NaN]) expect(levelAt(n)).toBeUndefined();
  });
});

describe('saving the progress', () => {
  it('comes back as it was saved', () => {
    const store = memory();
    expect(loadProgress(store)).toEqual([]);
    saveProgress([1, 2], store);
    expect(loadProgress(store)).toEqual([1, 2]);
  });

  it('starts from level 1 when the saved text is damaged', () => {
    for (const text of ['', '{', 'null', '5', '[]', '{"cleared":7}']) expect(loadProgress(memory(text))).toEqual([]);
    expect(loadProgress(memory('{"cleared":[3,1,1,"2",0,21,1.5,null]}'))).toEqual([1, 3]);
  });

  it('does not stop the game when storage is blocked', () => {
    const blocked = () => { throw new Error('blocked'); };
    expect(loadProgress(blocked)).toEqual([]);
    expect(() => saveProgress([1], blocked)).not.toThrow();
  });
});

import { LEVEL_COUNT } from './sim/levels';

/** The numbers of the finished levels, in order. */
export type Progress = readonly number[];
export type SlotState = 'locked' | 'open' | 'done';

const KEY = 'raccoon-night-alley-progress';

/** Keeps only real level numbers, once each. */
const clean = (raw: unknown): Progress =>
  Array.isArray(raw)
    ? [...new Set<number>(raw.filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVEL_COUNT))].sort((a, b) => a - b)
    : [];

export const withCleared = (progress: Progress, level: number): Progress => clean([...progress, level]);

/** Level 1 is always open. Finishing a level opens the next one. */
export const isUnlocked = (progress: Progress, level: number): boolean =>
  level === 1 || progress.includes(level) || progress.includes(level - 1);

export function slotState(progress: Progress, level: number): SlotState {
  if (!isUnlocked(progress, level)) return 'locked';
  return progress.includes(level) ? 'done' : 'open';
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function loadProgress(store: () => Store = () => localStorage): Progress {
  try {
    return clean(JSON.parse(store().getItem(KEY) ?? '{}')?.cleared);
  } catch {
    return []; // Storage blocked or damaged: start from level 1.
  }
}

export function saveProgress(progress: Progress, store: () => Store = () => localStorage): void {
  try {
    store().setItem(KEY, JSON.stringify({ cleared: progress }));
  } catch {
    // Private mode: the progress lasts until the page is closed.
  }
}

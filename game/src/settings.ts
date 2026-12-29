import { colorFromHsv, isColorKey, type ColorKey } from './colors';

export interface Outfit { color: ColorKey; hat: 0 | 1 | 2 }
export interface Settings { outfit: Outfit; music: number; sfx: number }

const KEY = 'raccoon-demo-v1';
const defaults: Settings = { outfit: { color: 'gray', hat: 0 }, music: 50, sfx: 70 };

const num = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;

export function loadSettings(): Settings {
  let raw: Partial<Settings> = {};
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    // Storage blocked or damaged: play with defaults.
  }
  const o: Partial<Outfit> & { hue?: unknown; sat?: unknown; val?: unknown } = raw.outfit ?? {};
  return {
    outfit: {
      // Earlier versions saved the values of three sliders.
      color: isColorKey(o.color) ? o.color : colorFromHsv(num(o.hue, 0, 360, 0), num(o.sat, 0, 100, 0), num(o.val, 40, 100, 100)),
      hat: o.hat === 1 || o.hat === 2 ? o.hat : 0,
    },
    music: num(raw.music, 0, 100, defaults.music),
    sfx: num(raw.sfx, 0, 100, defaults.sfx),
  };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Private mode: the outfit just will not be remembered.
  }
}

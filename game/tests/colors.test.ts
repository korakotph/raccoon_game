import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLORS, colorFromHsv, furColor, lightenGray, type ColorKey } from '../src/colors';
import { loadSettings, saveSettings } from '../src/settings';

const store = (saved?: unknown) => {
  let text = saved === undefined ? null : JSON.stringify(saved);
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: (_: string, v: string) => { text = v; } });
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('raccoon colors', () => {
  it('are gray, white, cream and brown, and all look different', () => {
    expect(Object.keys(COLORS)).toEqual(['gray', 'white', 'cream', 'brown']);
    expect(new Set((Object.keys(COLORS) as ColorKey[]).map(furColor)).size).toBe(4);
  });

  it('lightens the fur and keeps the mask, the stripes and the highlights', () => {
    expect(lightenGray(140)).toBeGreaterThan(225);
    expect([0, 30, 64, 245].map(lightenGray)).toEqual([0, 30, 64, 245]);
  });

  it('starts gray, and remembers a color', () => {
    store();
    const s = loadSettings();
    expect(s.outfit).toEqual({ color: 'gray', hat: 0 });
    s.outfit.color = 'cream';
    saveSettings(s);
    expect(loadSettings().outfit.color).toBe('cream');
  });

  it('turns a saved slider color into the nearest preset, and keeps the hat and the volume', () => {
    store({ outfit: { hue: 25, sat: 60, val: 100, hat: 1 }, music: 20, sfx: 30 });
    expect(loadSettings()).toEqual({ outfit: { color: 'brown', hat: 1 }, music: 20, sfx: 30 });
    expect([colorFromHsv(30, 0, 100), colorFromHsv(40, 25, 100), colorFromHsv(210, 80, 100)]).toEqual(['gray', 'cream', 'gray']);
  });

  it('falls back to gray when the saved color is damaged', () => {
    for (const outfit of [{ color: 'pink' }, { color: 7 }, { color: 'toString' }, { hue: 'x', sat: 90, val: 90 }, null]) {
      store({ outfit });
      expect(loadSettings().outfit.color).toBe('gray');
    }
  });
});

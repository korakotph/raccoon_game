/** The raccoon is painted in gray. A color tints that picture, or a lighter copy of it: a tint alone can only make it darker. */
export const COLORS = {
  gray: { name: 'Gray', tint: 0xffffff, light: false },
  white: { name: 'White', tint: 0xfafaff, light: true },
  cream: { name: 'Cream', tint: 0xffeccc, light: true },
  brown: { name: 'Brown', tint: 0xe4a876, light: false },
} as const;
export type ColorKey = keyof typeof COLORS;

export const isColorKey = (key: unknown): key is ColorKey => typeof key === 'string' && Object.hasOwn(COLORS, key);

/** The nearest color for one saved by the earlier sliders (0-360, 0-100, 0-100). Greens, blues and pinks become gray. */
export function colorFromHsv(hue: number, sat: number, val: number): ColorKey {
  if (!(sat >= 15 && hue >= 10 && hue <= 60)) return 'gray';
  return sat < 35 && val >= 80 ? 'cream' : 'brown';
}

/** Raises the gray of the fur to almost white. The mask, the stripes and the outline are darker than this and stay. */
export function lightenGray(v: number): number {
  const t = Math.max(0, Math.min(1, (v - 70) / 80));
  return v + Math.max(0, 238 - v) * t * t * (3 - 2 * t);
}

/** Lightens a picture, as r, g, b, a bytes, in place. */
export function lighten(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i++) if (i % 4 !== 3) data[i] = lightenGray(data[i]);
}

export const css = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`;

/** The color of the fur, for a button. */
export function furColor(key: ColorKey): string {
  const { tint, light } = COLORS[key];
  const fur = light ? lightenGray(140) : 140;
  const part = (shift: number) => Math.round((((tint >> shift) & 255) * fur) / 255);
  return css((part(16) << 16) | (part(8) << 8) | part(0));
}

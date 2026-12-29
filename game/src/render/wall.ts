/** Looks for the house wall and the buildings behind it, so the wall stands out. Drawing only. */
export interface WallLook {
  /** Picture for the house wall, in public/art. Same size and layout as bg_alley. */
  front: string;
  /** Colors multiplied over the far pictures, and the plain color below each. */
  skyline: number;
  skylineBase: number;
  alley: number;
  alleyBase: number;
}

const old: WallLook = { front: 'bg_alley', skyline: 0xbcaeff, skylineBase: 0x2c2546, alley: 0x7d789c, alleyBase: 0x17132a };

export const WALLS = {
  /** A lighter, warmer picture for the house wall only. */
  A: { ...old, front: 'wall/A/foreground/bg_alley' },
  /** The alley is about 30% darker than in the old look, and cooler. Red stays above green, or lamps turn green. */
  D: { ...old, skyline: 0xb4b0dc, alley: 0x524e8e, alleyBase: 0x0f1022 },
  old,
} satisfies Record<string, WallLook>;

export type WallKey = keyof typeof WALLS;
export const DEFAULT_WALL: WallKey = 'A';
export const isWallKey = (key: string | null): key is WallKey => key !== null && Object.hasOwn(WALLS, key);

import { ENTER_TIME } from '../sim/config';
import type { World } from '../sim/world';

/** Seconds that the level number stays, and then takes to fade out. */
export const BANNER_STAY = 4;
export const BANNER_FADE = 0.8;

/** Game seconds since the level started, with the jump out of the manhole. Stands still while the game is paused. */
export const sinceStart = (world: Pick<World, 'entering' | 'time'>): number => ENTER_TIME - world.entering + world.time;

export const bannerOpacity = (seconds: number): number =>
  Math.max(0, Math.min(1, 1 - (seconds - BANNER_STAY) / BANNER_FADE));

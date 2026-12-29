import { ENTER_TIME } from '../sim/config';

/**
 * Every level starts and ends at a manhole. The raccoon jumps out of the first one while `World.entering`
 * runs down. After the win it jumps into the last one, the screen goes black, and the scene that follows starts.
 */
const part = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const smooth = (v: number) => v * v * (3 - 2 * v);

export interface JumpPose {
  /** Feet above the street, in units of size A. Below 0 is down the hole. */
  height: number;
  /** Partly in the hole: the rim hides what is below it. */
  inHole: boolean;
  open: boolean;
}

/** `t` is seconds since the start of the level, up to ENTER_TIME. */
export function enterPose(t: number): JumpPose {
  const up = t < 0.5;
  const height = up ? 70 - 170 * ((0.5 - Math.max(t, 0.1)) / 0.4) ** 2 : Math.max(0, 70 - 70 * ((t - 0.5) / 0.35) ** 2);
  return { height: t >= ENTER_TIME ? 0 : height, inHole: up, open: t < 0.62 };
}

/** The black part of the way out. The skip button works from FADED on. */
export const FADED = 1;
export const EXIT_SCENE = 4.4;
const PEAK = 0.2;

export interface ExitPose extends JumpPose {
  /** 0 where the raccoon stood, 1 above the middle of the hole. */
  walk: number;
  /** 0 clear, 1 black. */
  dark: number;
  /** 0 down the hole, 1 fully up. */
  cat: number;
  /** The cat has seen something. */
  shocked: boolean;
}

/** `t` is seconds since the raccoon reached the open manhole. */
export function exitPose(t: number): ExitPose {
  return {
    height: Math.max(-160, 50 - 50 * ((t - PEAK) / PEAK) ** 2),
    inHole: t >= PEAK,
    open: t < 3.95,
    walk: smooth(part(t, 0, 0.3)),
    dark: part(t, 0.5, 0.8) * (1 - part(t, FADED, 1.3)),
    cat: smooth(part(t, 1.5, 2.1)) * (1 - smooth(part(t, 3.65, 3.85))),
    shocked: t >= 2.9,
  };
}

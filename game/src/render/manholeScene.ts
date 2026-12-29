import { ENTER_TIME } from '../sim/config';

/**
 * Every level starts and ends at a manhole. The raccoon jumps out of the first one while `World.entering`
 * runs down. After the win it jumps into the last one. Only when it is gone, the picture closes to a
 * circle around the hole, a cat looks out and goes down again, and the circle shuts.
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

/** The raccoon is down the hole and is not drawn any more. */
export const GONE = 0.7;
/** The circle is around the manhole from here on. The skip button works from then on. */
export const CIRCLED = 1.4;
export const SHOCKED = 2.6;
export const EXIT_SCENE = 4.5;
/** The highest point of the jump. */
const PEAK = 0.2;

export interface ExitPose extends JumpPose {
  /** 0 where the raccoon reached the manhole, 1 above the middle of the hole. */
  walk: number;
  falling: boolean;
  gone: boolean;
  /** How far the picture has closed: 0 all visible, 1 the circle around the manhole. */
  circle: number;
  /** The circle itself: 1 its full size, 0 shut. */
  iris: number;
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
    open: t < 3.55,
    walk: smooth(part(t, 0, 0.3)),
    falling: t > PEAK,
    gone: t >= GONE,
    circle: smooth(part(t, GONE, CIRCLED)),
    iris: 1 - smooth(part(t, 3.8, 4.25)),
    cat: smooth(part(t, 1.55, 2.05)) * (1 - smooth(part(t, 3.2, 3.4))),
    shocked: t >= SHOCKED,
  };
}

/** The radius of the visible circle, from the whole view down to `circle` and then to nothing. */
export const irisRadius = (pose: ExitPose, whole: number, circle: number): number =>
  whole * (circle / whole) ** pose.circle * pose.iris;

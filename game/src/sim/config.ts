import type { Food } from './types';

/** All gameplay tuning in one place. Units: world pixels and seconds. */
export const STEP = 1 / 60;
/** How long the raccoon takes to jump out of the first manhole. Nothing else happens in this time. */
export const ENTER_TIME = 1;

export const PLAYER = {
  width: 46,
  height: 58,
  speed: 230,
  accelGround: 2400,
  accelAir: 1700,
  gravity: 1800,
  jumpSpeed: 680,
  jumpCut: 260,
  maxFall: 900,
  coyote: 0.1,
  jumpBuffer: 0.12,
  climbSpeed: 160,
  climbGrab: 24,
  caughtTime: 1.3,
  invulnerable: 1.5,
};

export const SEARCH = { reach: 72, time: 1.1, decay: 1.5 };

export const OFFICER = {
  width: 34,
  height: 84,
  eye: 68,
  halfAngle: (22 * Math.PI) / 180,
  noticePause: 0.35,
  loseTime: 1.5,
  blockedTime: 1.2,
  giveUpTime: 3,
  searchTime: 2.4,
  turnPause: 1,
  investigateSpeed: 115,
  hearingHeight: 230,
  /** Indexed by suspicion stage 1..3 (index 0 unused). */
  vision: [0, 270, 310, 350],
  hearing: [0, 260, 310, 360],
  patrolSpeed: [0, 75, 92, 110],
  chaseSpeed: [0, 185, 202, 218],
};

export const SUSPICION = {
  stage2: 34,
  stage3: 67,
  seenRate: 20,
  searchRate: 5,
  messPerPull: 3,
  chaseStart: 8,
  quietDelay: 2.5,
  decay: 5,
  afterCaught: 40,
};

export const FOODS: Food[] = [
  { id: 'apple', name: 'Apple core' },
  { id: 'fish', name: 'Fish leftovers' },
  { id: 'pizza', name: 'Cold pizza' },
  { id: 'donut', name: 'Stale donut' },
];

/** Abstract player input. Keyboard, touch, a bot or (later) the network all produce this. */
export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  action: boolean;
}

export const noInput = (): InputState => ({
  left: false, right: false, up: false, down: false, jump: false, action: false,
});

/** x, y = top left corner. */
export interface Rect { x: number; y: number; w: number; h: number }

/** What a solid looks like. Only the drawing uses it. */
export type SolidKind = 'ground' | 'crate' | 'dumpster' | 'building';
export interface Solid extends Rect { kind: SolidKind }

export interface Climbable { x: number; top: number; bottom: number; kind: 'rope' | 'ladder' }

export interface OfficerSpawn {
  x: number; y: number;
  patrolMin: number; patrolMax: number;
  laneMin: number; laneMax: number;
}

export interface LevelDef {
  name: string;
  width: number;
  height: number;
  groundY: number;
  solids: Solid[];
  /** One-way platforms: land from above, drop with Down + Jump. */
  platforms: Rect[];
  climbables: Climbable[];
  /** Picks the order of the buildings in the background. */
  skyline: number;
  /** Multiplies how fast the officers walk and run. Keep it at 1.05 or less, or they outrun the raccoon. */
  pace?: number;
  cans: { x: number; y: number; pulls: number }[];
  officers: OfficerSpawn[];
  /** Feet position; index 0 is the manhole where the level starts. `top` and `bottom`: floors up to there count too. */
  checkpoints: { x: number; y: number; top?: number; bottom?: number }[];
  /** The manhole where the level ends. */
  exit: { x: number; y: number };
  /** Pulls from the cans needed to open the exit. Each pull counts as 1, whatever food it gives. */
  quota: number;
  hints: { x: number; y: number; key: string }[];
}

export interface Food { id: string; name: string }

export type PlayerMode = 'ground' | 'air' | 'climb' | 'caught';

/** x = centre, y = feet. */
export interface Player {
  id: number;
  x: number; y: number;
  prevX: number; prevY: number;
  vx: number; vy: number;
  facing: 1 | -1;
  mode: PlayerMode;
  climbIndex: number;
  climbCooldown: number;
  coyote: number;
  jumpBuffer: number;
  jumping: boolean;
  dropPlatform: number;
  /** Walks off a roof edge before it drops through the ledge beside it: 1 right, -1 left, 0 not now. */
  stepOff: 0 | 1 | -1;
  standingOn: number;
  searchingCan: number;
  invulnerable: number;
  caughtTimer: number;
  checkpoint: number;
  prevInput: InputState;
}

export type OfficerMode = 'patrol' | 'notice' | 'chase' | 'investigate' | 'search';

export interface Officer {
  id: number;
  def: OfficerSpawn;
  x: number; y: number;
  prevX: number; prevY: number;
  facing: 1 | -1;
  mode: OfficerMode;
  timer: number;
  /** 0..1, how sure the officer is. 1 = chase. */
  detect: number;
  targetX: number;
  lostTimer: number;
  /** Seconds spent chasing somebody who is out of reach. */
  blockedTimer: number;
  /** After giving up, looks away for this long. */
  gaveUp: number;
  moving: boolean;
}

export interface TrashCan {
  id: number;
  x: number; y: number;
  loot: Food[];
  taken: number;
  progress: number;
}

export type GameEvent =
  /** The raccoon is out of the manhole and the player has control. */
  | { type: 'entered' }
  | { type: 'jump'; player: number }
  | { type: 'land'; player: number }
  /** Ran into the side of a solid. `x` is that side, `side` is where the solid is: 1 right, -1 left. */
  | { type: 'bump'; player: number; x: number; side: 1 | -1 }
  | { type: 'loot'; player: number; can: number; food: Food }
  | { type: 'rustle'; can: number }
  | { type: 'notice'; officer: number }
  | { type: 'chase'; officer: number }
  | { type: 'caught'; player: number }
  | { type: 'respawn'; player: number }
  | { type: 'checkpoint'; index: number }
  | { type: 'stage'; stage: 1 | 2 | 3 }
  /** Enough food: the exit opens. */
  | { type: 'quota' }
  /** Somebody tried the exit while it is shut. */
  | { type: 'needFood' }
  | { type: 'win' };

import { OFFICER, PLAYER, SEARCH } from './config';
import { buildLevel, nightAlley, ROPE_GAP } from './level1';

export type SizeKey = 'mix' | 'A' | 'B' | 'C' | 'D';

interface Size {
  /** Draw scale of the raccoon and hats. Its hitbox and reach grow with it. */
  raccoon: number;
  /** Keep `h` over 123, or a held jump lands on it. `right` is its right edge. The officer lane starts just after it, the first rope hangs just before it. */
  dumpster: { w: number; h: number; right: number };
  /** Draw scale of the officers. */
  officer: number;
  /** Kept under 111, or an officer could catch a raccoon on the low escape ledges. */
  officerHeight: number;
  /** Ropes, ladders and den, compared with option A. */
  props: number;
  /** Small trash cans, compared with option A. */
  cans: number;
  /** The crate near the start. It blocks the street, so keep `h` under 122: a held jump reaches about that high.
   *  The picture is 1.13 times `h`: 71 draws it 80 px high. */
  crate: { w: number; h: number };
}

const SMALL_CRATE = { w: 60, h: 48 };
/** The lowest dumpster that cannot be jumped on from the street: a held jump peaks at 122.83 in every size,
 *  so 123 is just out of reach, and 124 leaves a little room. The way past it is over the awning. */
const DUMPSTER = { w: 173, h: 124, right: 987 };

/** The game uses `mix`, the user's choice. A to D are the earlier options: open the game with ?size=A, B, C or D. */
export const SIZES: Record<SizeKey, Size> = {
  mix: { raccoon: 0.8, dumpster: DUMPSTER, officer: 0.66, officerHeight: 84, props: 1, cans: 1, crate: { w: 76, h: 71 } },
  A: { raccoon: 0.8, dumpster: DUMPSTER, officer: 0.66, officerHeight: 84, props: 1, cans: 1, crate: SMALL_CRATE },
  B: { raccoon: 1, dumpster: DUMPSTER, officer: 0.66, officerHeight: 84, props: 1.25, cans: 1.25, crate: SMALL_CRATE },
  C: { raccoon: 1.2, dumpster: { w: 190, h: 134, right: 944 }, officer: 0.8, officerHeight: 102, props: 1.5, cans: 1.5, crate: SMALL_CRATE },
  D: { raccoon: 1.4, dumpster: { w: 220, h: 155, right: 944 }, officer: 0.92, officerHeight: 108, props: 1.75, cans: 1.75, crate: SMALL_CRATE },
};
export const DEFAULT_SIZE: SizeKey = 'mix';

/** What the renderer needs to know. `grow`, `props` and `cans` are sizes compared with option A. */
export const look = { raccoon: SIZES.A.raccoon, officer: SIZES.A.officer, grow: 1, props: 1, cans: 1 };

/** config.ts holds the values of option A. */
const base = { player: { ...PLAYER }, reach: SEARCH.reach, officer: { ...OFFICER } };

/** Applies one option to the rules, the level and the drawing. Call before creating a World. */
export function applySize(key: SizeKey): void {
  const size = SIZES[key];
  const grow = size.raccoon / SIZES.A.raccoon;
  const officerGrow = size.officer / SIZES.A.officer;
  PLAYER.width = Math.round(base.player.width * grow);
  PLAYER.height = Math.round(base.player.height * grow);
  // Far enough to grab the first rope while pressed against the dumpster.
  PLAYER.climbGrab = Math.max(ROPE_GAP + 1, Math.round(base.player.climbGrab * grow));
  SEARCH.reach = Math.round(base.reach * grow);
  OFFICER.width = Math.round(base.officer.width * officerGrow);
  OFFICER.height = size.officerHeight;
  OFFICER.eye = Math.round(base.officer.eye * officerGrow);
  Object.assign(look, { raccoon: size.raccoon, officer: size.officer, grow, props: size.props, cans: size.cans });
  Object.assign(nightAlley, buildLevel(size.dumpster, PLAYER.width, size.props, size.cans, size.crate));
}

export const isSizeKey = (s: string | null): s is SizeKey => s !== null && Object.hasOwn(SIZES, s);

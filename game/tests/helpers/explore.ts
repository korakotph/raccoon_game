import { STEP } from '../../src/sim/config';
import { noInput, type InputState, type LevelDef, type Player } from '../../src/sim/types';
import { World } from '../../src/sim/world';

/** Held keys: L R U D J(ump) E(at). A move is a list of [keys, frames]. */
export type Move = [string, number][];
const KEYS: Record<string, keyof InputState> = { L: 'left', R: 'right', U: 'up', D: 'down', J: 'jump', E: 'action' };
const inputs = new Map<string, [InputState]>();
export const input = (keys: string): [InputState] => {
  let found = inputs.get(keys);
  if (!found) {
    found = [noInput()];
    for (const k of keys) found[0][KEYS[k]] = true;
    inputs.set(keys, found);
  }
  return found;
};

export function copy(w: World): World {
  const c = Object.assign(Object.create(World.prototype), w) as World;
  c.players = w.players.map((p) => ({ ...p }));
  c.officers = w.officers.map((o) => ({ ...o }));
  c.cans = w.cans.map((x) => ({ ...x }));
  c.foodLog = [];
  return c;
}

export const start = (level: LevelDef): World => {
  const w = new World(level);
  while (w.entering > 0) w.step(input(''));
  return w;
};

const resting = (p: Player) => p.mode === 'climb' || (p.mode === 'ground' && p.vx === 0 && p.stepOff === 0);

/** What a player does with the keys, in coarse steps. After each, the raccoon comes to rest. */
const GROUND: Move[] = [];
for (const d of ['L', 'R']) {
  GROUND.push([[d, 4]], [[d, 14]], [[d, 40]]);
  for (const run of [0, 10]) for (const hold of [8, 30]) for (const steer of [18, 34, 60]) {
    GROUND.push([[d, run], [`${d}J`, Math.min(hold, steer)], [d, Math.max(0, steer - hold)]]);
  }
  GROUND.push([['J', 14], [`${d}J`, 16], [d, 20]]);
}
const DROP: Move = [['DJ', 6]];
const UP: Move = [['U', 20]];
const DOWN: Move = [['D', 20]];
const CLIMB: Move[] = [UP, DOWN, ...['L', 'R'].flatMap((d): Move[] => [[[`${d}J`, 20], [d, 14]], [[`${d}J`, 8]]])];
export const EAT: Move = [['E', 67]];
export const WAIT: Move = [['', 15]];

export const movesFrom = (w: World): Move[] => {
  const p = w.players[0];
  if (p.mode === 'climb') return CLIMB;
  const near = w.level.climbables.some((c) => Math.abs(c.x - p.x) <= 32 && p.y >= c.top - 1 && p.y <= c.bottom + 11);
  return [...GROUND, ...(p.standingOn >= 0 ? [DROP] : []), ...(near ? [UP, DOWN] : [])];
};

/** Plays a move until the raccoon rests or wins. Returns the frames it took, or 0 when `stop` said no. */
export function play(w: World, move: Move, stop: (w: World) => boolean = () => false, log?: Move): number {
  let frames = 0;
  const tick = (keys: string) => {
    w.step(input(keys));
    frames++;
    if (log) {
      const last = log.at(-1);
      if (last?.[0] === keys) last[1]++;
      else log.push([keys, 1]);
    }
    return !stop(w);
  };
  for (const [keys, n] of move) for (let i = 0; i < n; i++) if (!tick(keys)) return 0;
  for (let i = 0; i < 240; i++) {
    if (w.won || resting(w.players[0])) return frames;
    if (!tick('')) return 0;
  }
  throw new Error(`never rests: ${JSON.stringify(move)} from ${w.players[0].x},${w.players[0].y}`);
}

export const place = (w: World): string => {
  const p = w.players[0];
  return p.mode === 'climb' ? `c${p.climbIndex}:${Math.round(p.y / 20)}` : `${Math.round(p.x / 16)}:${Math.round(p.y)}`;
};

export interface Spot { x: number; y: number; next: Map<string, number>; can: number; exit: boolean }

/** Every place the raccoon can come to rest, with all moves tried from each. No officers. */
export function explore(level: LevelDef, from?: { x: number; y: number }): Map<string, Spot> {
  const first = start({ ...level, officers: [] });
  if (from) Object.assign(first.players[0], from);
  const spots = new Map<string, Spot>();
  const spot = (w: World): Spot => {
    const p = w.players[0];
    return {
      x: p.x, y: p.y, next: new Map(), can: w.canInReach(p),
      exit: p.mode === 'ground' && Math.abs(p.x - level.exit.x) < 40 && Math.abs(p.y - level.exit.y) < 10,
    };
  };
  const queue: World[] = [first];
  spots.set(place(first), spot(first));
  for (const w of queue) {
    const here = spots.get(place(w))!;
    for (const move of movesFrom(w)) {
      const c = copy(w);
      const frames = play(c, move);
      const key = place(c);
      if (!spots.has(key)) {
        spots.set(key, spot(c));
        queue.push(c);
      }
      here.next.set(key, Math.min(here.next.get(key) ?? Infinity, frames));
    }
  }
  return spots;
}

/** Frames from every spot to the nearest goal. A spot that is missing cannot get there. */
export function distances(spots: Map<string, Spot>, goal: (s: Spot) => boolean): Map<string, number> {
  const back = new Map<string, [string, number][]>();
  for (const [key, s] of spots) for (const [to, frames] of s.next) {
    if (!back.has(to)) back.set(to, []);
    back.get(to)!.push([key, frames]);
  }
  const best = new Map<string, number>();
  const heap = new Heap<string>();
  for (const [key, s] of spots) if (goal(s)) heap.push(key, 0);
  for (let top = heap.pop(); top; top = heap.pop()) {
    if (best.has(top.item)) continue;
    best.set(top.item, top.cost);
    for (const [key, frames] of back.get(top.item) ?? []) if (!best.has(key)) heap.push(key, top.cost + frames);
  }
  return best;
}

export class Heap<T> {
  private a: { item: T; cost: number }[] = [];
  get size() { return this.a.length; }
  push(item: T, cost: number): void {
    const { a } = this;
    let i = a.push({ item, cost }) - 1;
    for (; i > 0; ) {
      const up = (i - 1) >> 1;
      if (a[up].cost <= a[i].cost) break;
      [a[up], a[i]] = [a[i], a[up]];
      i = up;
    }
  }
  pop(): { item: T; cost: number } | undefined {
    const { a } = this;
    const top = a[0];
    const last = a.pop();
    if (a.length && last) {
      a[0] = last;
      for (let i = 0; ; ) {
        let low = i;
        for (const k of [2 * i + 1, 2 * i + 2]) if (k < a.length && a[k].cost < a[low].cost) low = k;
        if (low === i) break;
        [a[low], a[i]] = [a[i], a[low]];
        i = low;
      }
    }
    return top;
  }
}

export const seconds = (route: Move) => route.reduce((sum, [, n]) => sum + n, 0) * STEP;
/** "R:12 RJ:30 :15" */
export const write = (route: Move) => route.map(([k, n]) => `${k}:${n}`).join(' ');
export const read = (text: string): Move => text.split(' ').map((part) => {
  const [keys, n] = part.split(':');
  return [keys, Number(n)];
});

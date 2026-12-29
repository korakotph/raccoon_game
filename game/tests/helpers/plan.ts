import { OFFICER, PLAYER } from '../../src/sim/config';
import type { LevelDef } from '../../src/sim/types';
import type { World } from '../../src/sim/world';
import { copy, distances, EAT, explore, Heap, type Move, movesFrom, place, play, start, WAIT } from './explore';

interface Node { w: World; frames: number; seen: number; from?: Node; move?: Move }

/** Stays this far from the officers, so the route does not depend on a pixel. */
const ROOM = 30;
const tooClose = (w: World) => {
  const p = w.players[0];
  return w.timesCaught > 0 || w.officers.some((o) =>
    Math.abs(o.x - p.x) < (PLAYER.width + OFFICER.width) / 2 - 6 + ROOM && p.y > o.y - OFFICER.height + 6 && p.y - PLAYER.height < o.y);
};

/**
 * Finds a way to win without being caught: the cans in the order of the level, then the exit. Uses the real rules and only
 * the keys of a player. Looks for each part on its own and keeps the best few ends, so a dead end can be left.
 */
export function plan(level: LevelDef, report: (text: string) => void, limit = 40000): Move {
  const spots = explore(level);
  let ends: Node[] = [{ w: start(level), frames: 0, seen: 0 }];
  for (let part = 0; part <= level.cans.length; part++) {
    const toExit = part === level.cans.length;
    const far = distances(spots, (s) => (toExit ? s.exit : Math.abs(s.x - level.cans[part].x) < 60 && s.y === level.cans[part].y));
    const left = (w: World) => (far.get(place(w)) ?? 9999) + (toExit ? 0 : (3 - w.cans[part].taken) * 67);
    const heap = new Heap<Node>();
    const known = new Set<string>();
    const add = (n: Node) => {
      const { w } = n;
      // Officers far away do not matter yet: without them there are far fewer cases to look at.
      const near = w.officers.filter((o) => Math.abs(o.x - w.players[0].x) < 700 && Math.abs(o.y - w.players[0].y) < 300);
      const key = [place(w), w.food, w.stage, Math.round(n.w.suspicion / 12), ...near.map((o) => `${Math.round(o.x / 30)}${o.mode}${o.facing}`)].join();
      if (known.has(key)) return;
      known.add(key);
      // Being seen costs extra, waiting costs its time.
      heap.push(n, n.frames + n.seen * 3 + left(w) * 1.6);
    };
    ends.forEach(add);
    ends = [];
    let tried = 0;
    for (let top = heap.pop(); top && ends.length < 4 && tried < limit; top = heap.pop()) {
      const node = top.item;
      if (toExit ? node.w.won : node.w.cans[part].taken === 3) {
        ends.push(node);
        continue;
      }
      tried++;
      const { w } = node;
      const moves = [...movesFrom(w), WAIT];
      if (!toExit && w.canInReach(w.players[0]) === part) moves.push(EAT);
      for (const move of moves) {
        const c = copy(w);
        let seen = 0;
        const frames = play(c, move, (x) => {
          if (x.officers.some((o) => o.detect > 0.05)) seen++;
          return !x.won && tooClose(x);
        });
        if (frames) add({ w: c, frames: node.frames + frames, seen: node.seen + seen, from: node, move });
      }
    }
    if (!ends.length) throw new Error(`${level.name}: no way found for part ${part + 1} after ${tried} tries`);
    report(`${level.name} part ${part + 1}: ${(ends[0].frames / 60).toFixed(0)} s, seen ${ends[0].seen} frames, ${tried} tries`);
    if (toExit) break;
  }
  const moves: Move[] = [];
  for (let n: Node | undefined = ends[0]; n?.move; n = n.from) moves.unshift(n.move);
  const w = start(level);
  const log: Move = [];
  for (const m of moves) play(w, m, () => false, log);
  return log;
}

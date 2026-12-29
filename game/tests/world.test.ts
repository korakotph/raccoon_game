import { beforeAll, describe, expect, it } from 'vitest';
import { ENTER_TIME, PLAYER } from '../src/sim/config';
import { nightAlley } from '../src/sim/level1';
import { applySize, type SizeKey } from '../src/sim/size';
import { noInput, type InputState } from '../src/sim/types';
import { World } from '../src/sim/world';

const run = (w: World, seconds: number, input: Partial<InputState> = {}) => {
  const events: string[] = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    w.step([{ ...noInput(), ...input }]);
    events.push(...w.events.map((e) => e.type));
  }
  return events;
};
const place = (w: World, x: number, y: number) => {
  Object.assign(w.players[0], { x, y, vx: 0, vy: 0, mode: 'ground' });
};
/** The raccoon is out of the first manhole. */
const started = (w: World) => {
  while (w.entering > 0) w.step([noInput()]);
  return w;
};
const withoutOfficers = () => started(new World({ ...nightAlley, officers: [] }));

describe.each<SizeKey>(['mix', 'A', 'B', 'C', 'D'])('size %s', (size) => {
beforeAll(() => applySize(size));

describe('movement', () => {
  it('walks and is stopped by a crate', () => {
    const w = withoutOfficers();
    run(w, 2, { right: true });
    expect(w.players[0].x).toBe(280 - PLAYER.width / 2);
  });

  it('jumps about 120 px when held and less when tapped', () => {
    const peak = (hold: number) => {
      const w = withoutOfficers();
      let top = 820;
      for (let i = 0; i < 60; i++) {
        w.step([{ ...noInput(), jump: i < hold }]);
        top = Math.min(top, w.players[0].y);
      }
      return 820 - top;
    };
    expect(peak(60)).toBeGreaterThan(110);
    expect(peak(3)).toBeLessThan(70);
  });

  it('jumps just after leaving an edge (coyote time)', () => {
    const w = withoutOfficers();
    place(w, 1715, 715);
    run(w, 0.02);
    while (w.players[0].mode === 'ground') run(w, 1 / 60, { right: true });
    expect(run(w, 1 / 60, { right: true, jump: true })).toContain('jump');
  });

  it.each(nightAlley.climbables.map((_, i) => i))('climbs %i up and down', (i) => {
    const c = nightAlley.climbables[i];
    const w = withoutOfficers();
    place(w, c.x + 10, 820);
    run(w, 3, { up: true });
    expect(w.players[0]).toMatchObject({ y: c.top, mode: 'ground' });
    run(w, 3, { down: true });
    expect(w.players[0]).toMatchObject({ y: 820, mode: 'ground' });
  });

  it.each(nightAlley.platforms.map((_, i) => i))('drops through platform %i', (i) => {
    const p = nightAlley.platforms[i];
    const w = withoutOfficers();
    place(w, p.x + p.w / 2, p.y);
    run(w, 0.1);
    expect(w.players[0].y).toBe(p.y);
    run(w, 0.5, { down: true, jump: true });
    expect(w.players[0].y).toBeGreaterThan(p.y + 50);
  });

  it('steps off the roof edge without a jerk before it drops through the ledge beside it', () => {
    const roof = nightAlley.solids.find((r) => r.x === 2050)!;
    for (const [edge, side] of [[roof.x, -1], [roof.x + roof.w, 1]]) for (const out of [0, 1, 10, 20]) for (const toWall of [false, true]) {
      const w = withoutOfficers();
      const p = w.players[0];
      place(w, edge + side * out, roof.y);
      run(w, 0.1);
      let step = 0;
      for (let i = 0; i < 40; i++) {
        const x = p.x;
        w.step([{ ...noInput(), down: true, jump: true, right: toWall && side < 0, left: toWall && side > 0 }]);
        step = Math.max(step, Math.abs(p.x - x));
      }
      expect(p.y).toBeGreaterThan(roof.y + 50);
      expect(p.x).toBeCloseTo(edge + side * Math.max(out, PLAYER.width / 2));
      expect(step).toBeLessThan(PLAYER.speed / 60 + 0.01);
    }
  });
});

it('can jump over the crate from both sides, from a stand or a run', () => {
  const crate = nightAlley.solids[1];
  const half = PLAYER.width / 2;
  const failed: string[] = [];
  for (const dir of ['right', 'left'] as const) {
    const sign = dir === 'right' ? 1 : -1;
    const wall = dir === 'right' ? crate.x - half : crate.x + crate.w + half;
    // How far from the crate the jump starts, and how long Jump is held
    for (const gap of [0, 5, 10, 20, 40]) for (const hold of [0.3, 0.6]) for (const runUp of [false, true]) {
      const w = withoutOfficers();
      const p = w.players[0];
      place(w, wall - sign * gap, 820);
      run(w, 0.05);
      if (runUp) p.vx = sign * PLAYER.speed;
      run(w, hold, { [dir]: true, jump: true });
      run(w, 0.8 - hold, { [dir]: true });
      while (p.mode === 'ground' && p.y === crate.y) run(w, 1 / 60, { [dir]: true });
      run(w, 1, { [dir]: true });
      if ((p.x - (crate.x + crate.w / 2)) * sign < crate.w / 2) failed.push(`${dir} gap ${gap} hold ${hold} runUp ${runUp}`);
    }
  }
  expect(failed).toEqual([]);
});

describe('house wall', () => {
  const wall = nightAlley.solids[3]; // its place is the same in every size

  it('is solid from the ground line up to its roof', () => {
    const w = withoutOfficers();
    expect(wall.y + wall.h).toBe(nightAlley.groundY);
    expect(nightAlley.platforms.filter((p) => p.y === wall.y && (p.x + p.w === wall.x || p.x === wall.x + wall.w))).toHaveLength(2);
    expect(w.level.solids).toContainEqual(wall);
  });

  it.each([['right', 1], ['left', -1]] as const)('stops a raccoon going %s, walking or jumping at any height', (dir, sign) => {
    const edge = sign > 0 ? wall.x : wall.x + wall.w;
    const stop = edge - sign * (PLAYER.width / 2);
    for (const jump of [false, true]) {
      const w = withoutOfficers();
      place(w, stop - sign * 100, 820);
      for (let i = 0; i < 300; i++) {
        w.step([{ ...noInput(), [dir]: true, jump: jump && i % 45 < 35 }]);
        expect((stop - w.players[0].x) * sign).toBeGreaterThanOrEqual(0);
      }
      expect(w.players[0].x).toBe(stop);
    }
    for (let y = wall.y + 5; y <= 820; y += 15) {
      const w = withoutOfficers();
      place(w, stop - sign * 3, y);
      run(w, 0.1, { [dir]: true });
      expect(w.players[0].x).toBe(stop);
    }
  });

  it('gives one bump for a run into it, and none for leaning on it', () => {
    const w = withoutOfficers();
    place(w, wall.x - PLAYER.width / 2 - 120, 820);
    expect(run(w, 2, { right: true }).filter((e) => e === 'bump')).toHaveLength(1);
    run(w, 0.5);
    expect(run(w, 1, { right: true })).not.toContain('bump');
  });
});

/** Standing on the dumpster, which no route may need. */
const onDumpster = (w: World) => {
  const p = w.players[0];
  const box = nightAlley.solids[2];
  return p.mode === 'ground' && p.y === box.y && Math.abs(p.x - box.x - box.w / 2) < (box.w + PLAYER.width) / 2;
};

describe('dumpster', () => {
  const G = nightAlley.groundY;
  /** Tries jumps from the street on both sides: distance, stand or run, when to steer, and a press in the air before landing. */
  const landings = (height: number) => {
    const found: string[] = [];
    const solids = nightAlley.solids.map((r, i) => (i === 2 ? { ...r, y: G - height, h: height } : r));
    const box = solids[2];
    const reach = (box.w + PLAYER.width) / 2;
    for (const sign of [1, -1]) for (let gap = 0; gap <= 180; gap += 4) for (const runUp of [false, true]) {
      for (const steer of [0, 8, 16, 22]) for (const again of [false, true]) {
        const w = started(new World({ ...nightAlley, solids, officers: [] }));
        const p = w.players[0];
        place(w, box.x + box.w / 2 - sign * (reach + gap), G);
        run(w, 1 / 60);
        if (runUp) p.vx = sign * PLAYER.speed;
        for (let i = 0; i < (again ? 100 : 55); i++) {
          const go = i >= steer;
          // `again`: let go near the ground and press just before landing, so the next jump starts from the buffer.
          w.step([{ ...noInput(), jump: !again || i < 38 || i > 40, right: go && sign > 0, left: go && sign < 0 }]);
          if (p.mode === 'ground' && p.y === box.y) {
            found.push(`${sign} gap ${gap} runUp ${runUp} steer ${steer} again ${again}`);
            break;
          }
        }
      }
    }
    return found;
  };

  it('cannot be jumped on from the street, and is the lowest that cannot, plus 1 px', () => {
    const { h } = nightAlley.solids[2];
    expect(landings(h)).toEqual([]);
    expect(landings(123)).toEqual([]);
    expect(landings(122).length).toBeGreaterThan(0); // the same jumps do land on a lower one
    if (size === 'mix') expect(h).toBe(124);
  });

  it('lets a raccoon that is pressed against it grab the rope, and go up to the awning', () => {
    const [rope] = nightAlley.climbables;
    const box = nightAlley.solids[2];
    for (const alsoRight of [false, true]) {
      const w = withoutOfficers();
      const p = w.players[0];
      place(w, rope.x - 60, G);
      run(w, 1.5, { right: true }); // until the dumpster stops it
      expect(p.x).toBe(box.x - PLAYER.width / 2);
      run(w, 1 / 60, { up: true, right: alsoRight });
      expect(p).toMatchObject({ mode: 'climb', x: rope.x });
      // Only as far as the top: with Right held it would walk on along the awning.
      for (let i = 0; i < 180 && p.mode === 'climb'; i++) run(w, 1 / 60, { up: true, right: alsoRight });
      expect(p.y).toBe(rope.top);
    }
    // Out of reach still means out of reach
    const w = withoutOfficers();
    place(w, rope.x - PLAYER.climbGrab - 2, G);
    run(w, 0.2, { up: true });
    expect(w.players[0].mode).toBe('ground');
  });

  it('leaves the first can and the rope in reach on the near side', () => {
    const box = nightAlley.solids[2];
    const [rope] = nightAlley.climbables;
    expect(rope.x + PLAYER.width / 2).toBeLessThan(box.x);
    const w = withoutOfficers();
    place(w, nightAlley.cans[0].x + 40, G);
    expect(w.canInReach(w.players[0])).toBe(0);
  });
});

it('can pass the dumpster both ways', () => {
  const w = withoutOfficers();
  const p = w.players[0];
  const [rope, ladder] = nightAlley.climbables;
  const hop = (dir: 'left' | 'right') => { run(w, 0.05, { [dir]: true, jump: true }); run(w, 0.6, { [dir]: true, jump: true }); run(w, 0.3); };
  place(w, rope.x, 820);
  run(w, 3, { up: true });
  while (p.x < 890) run(w, 1 / 60, { right: true });
  hop('right');
  while (p.x < ladder.x) run(w, 1 / 60, { right: true });
  run(w, 3, { down: true });
  expect(p.y).toBe(820);
  run(w, 3, { up: true });
  while (p.x > 1070) run(w, 1 / 60, { left: true });
  hop('left');
  while (p.x > rope.x) run(w, 1 / 60, { left: true });
  run(w, 3, { down: true });
  expect(p.y).toBe(820);
  expect(p.x).toBeLessThan(nightAlley.solids[2].x);
});

describe('trash', () => {
  it('gives an item per full hold, nothing for a short hold', () => {
    const w = withoutOfficers();
    place(w, 540, 820);
    run(w, 0.9, { action: true });
    expect(w.food).toBe(0);
    run(w, 1);
    expect(w.cans[0].progress).toBe(0);
    run(w, 1.2, { action: true });
    expect(w.cans[0].taken).toBe(1);
    expect(w.suspicion).toBeGreaterThan(0);
    run(w, 10, { action: true });
    expect(w.cans[0].taken).toBe(3);
  });

  it('counts 1 for each pull, whatever food comes out: 3 cans, 3 pulls each, 9 in all', () => {
    for (let seed = 0; seed < 10; seed++) {
      const w = started(new World({ ...nightAlley, officers: [] }, 1, seed));
      const counts: number[] = [];
      for (const c of nightAlley.cans) {
        place(w, c.x, c.y);
        for (let i = 0; i < 600; i++) {
          w.step([{ ...noInput(), action: true }]);
          if (w.events.some((e) => e.type === 'loot')) counts.push(w.food);
        }
      }
      expect(counts).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(w.cans.map((c) => c.taken)).toEqual([3, 3, 3]);
      expect(w.exitOpen).toBe(true);
    }
    expect(nightAlley.quota).toBe(9);
  });
});

describe('officers and suspicion', () => {
  it('sees in front, not behind and not through solids', () => {
    const w = started(new World(nightAlley));
    const o = w.officers[0];
    o.x = 1500;
    o.facing = -1;
    place(w, 1350, 820);
    expect(w.canSee(o, w.players[0])).toBe(true);
    o.facing = 1;
    expect(w.canSee(o, w.players[0])).toBe(false);
    o.x = 1000;
    o.facing = -1;
    place(w, nightAlley.solids[2].x - PLAYER.width / 2 - 5, 820);
    expect(w.canSee(o, w.players[0])).toBe(false);
  });

  it('chases, catches and respawns, and calms down with quiet time', () => {
    const w = started(new World(nightAlley));
    w.officers[0].x = 1500;
    place(w, 1300, 820);
    const events = run(w, 5);
    expect(events).toEqual(expect.arrayContaining(['chase', 'caught', 'respawn']));
    expect(w.players[0]).toMatchObject({ x: 100, y: 820 });
    const before = w.suspicion;
    expect(before).toBeGreaterThan(0);
    run(w, 20);
    expect(w.suspicion).toBe(0);
  });

  it('goes to look when it hears a search', () => {
    const w = started(new World(nightAlley));
    w.officers[0].x = 1700;
    w.officers[0].facing = 1;
    place(w, 1490, 820);
    run(w, 0.2, { action: true });
    expect(w.officers[0].mode).toBe('investigate');
  });

  it('does not see the start, can 1 or the respawn ledge', () => {
    for (const [x, y] of [[100, 820], [540, 820], [nightAlley.checkpoints[1].x, 820], [1925, 520]]) {
      const w = started(new World(nightAlley));
      place(w, x, y);
      run(w, 40);
      expect(w.timesCaught).toBe(0);
      expect(w.suspicion).toBe(0);
    }
  });

  it('gives up on a raccoon it cannot reach', () => {
    const w = started(new World(nightAlley));
    const o = w.officers[1];
    Object.assign(o, { x: 2200, facing: -1 });
    place(w, 2000, 520);
    expect(run(w, 2)).toContain('chase');
    run(w, 25);
    expect(o.mode).toBe('patrol');
    expect(w.timesCaught).toBe(0);
    expect(w.suspicion).toBeLessThan(34);
  });

  it('reports three stages', () => {
    const w = started(new World(nightAlley));
    expect([0, 40, 80].map((s) => ((w.suspicion = s), w.stage))).toEqual([1, 2, 3]);
  });
});

describe('start', () => {
  const start = nightAlley.checkpoints[0];

  it('is at the first manhole, on the street and clear of everything', () => {
    const p = new World(nightAlley).players[0];
    expect(p).toMatchObject({ x: start.x, y: nightAlley.groundY, mode: 'ground' });
    expect(start.x - PLAYER.width / 2).toBeGreaterThan(0);
    expect(nightAlley.solids.slice(1).every((r) => r.x > start.x + PLAYER.width)).toBe(true);
  });

  it('ignores input and holds the officers and the clock until the raccoon is out', () => {
    const w = new World(nightAlley);
    const officers = w.officers.map((o) => o.x);
    const events = run(w, ENTER_TIME - 0.1, { right: true, jump: true, action: true });
    expect(events).toEqual([]);
    expect(w.players[0]).toMatchObject({ x: start.x, y: start.y, vx: 0, vy: 0 });
    expect(w.officers.map((o) => o.x)).toEqual(officers);
    expect(w.time).toBe(0);
    expect(run(w, 0.2)).toEqual(['entered']);
    expect(w.entering).toBe(0);
  });

  it('gives control right after: a held direction walks, a held jump waits for a new press', () => {
    const w = new World({ ...nightAlley, officers: [] });
    expect(run(w, ENTER_TIME + 0.3, { right: true, jump: true })).not.toContain('jump');
    expect(w.players[0].x).toBeGreaterThan(start.x + 20);
    run(w, 1 / 60);
    expect(run(w, 1 / 60, { jump: true })).toContain('jump');
  });
});

describe('goal', () => {
  it('keeps the manhole shut while any food is missing', () => {
    const w = withoutOfficers();
    expect(w.exitOpen).toBe(false);
    w.food = nightAlley.quota - 1;
    place(w, nightAlley.exit.x, 820);
    const events = run(w, 5);
    expect(w.exitOpen).toBe(false);
    expect(events).toContain('needFood');
    expect(events).not.toContain('win');
    expect(w.won).toBe(false);
  });

  it('opens the manhole once, with the bite that completes the quota', () => {
    const w = withoutOfficers();
    w.food = nightAlley.quota - 1;
    place(w, nightAlley.cans[0].x, 820);
    expect(run(w, 0.5, { action: true })).not.toContain('quota');
    expect(w.exitOpen).toBe(false);
    expect(run(w, 5, { action: true }).filter((e) => e === 'quota')).toHaveLength(1);
    expect(w.exitOpen).toBe(true);
    expect(w.won).toBe(false); // open, but nobody went through yet
    place(w, nightAlley.exit.x - 200, 820);
    expect(run(w, 2, { right: true })).toContain('win');
  });

  it('uses the quota of the level, and refuses one that the cans cannot hold', () => {
    const w = new World({ ...nightAlley, officers: [], quota: 3 });
    w.food = 3;
    expect(w.exitOpen).toBe(true);
    expect(() => new World({ ...nightAlley, quota: 10 })).toThrow('too high');
  });

  it('needs the quota before the exit works', () => {
    const w = withoutOfficers();
    place(w, 3270, 820);
    expect(run(w, 0.5)).toContain('needFood');
    expect(w.won).toBe(false);
    w.food = nightAlley.quota;
    expect(run(w, 0.1)).toContain('win');
  });
});

describe('full run', () => {
  /** Plays with inputs only, watching the officers like a careful player. */
  const play = (seed: number) => {
    const w = started(new World(nightAlley, 1, seed));
    const p = w.players[0];
    let budget = 60 * 240;
    const tick = (i: Partial<InputState> = {}) => {
      if (--budget < 0) throw new Error(`stuck at ${p.x.toFixed()},${p.y.toFixed()} food ${w.food} cans ${w.cans.map((c) => c.taken)} susp ${w.suspicion.toFixed()} officers ${w.officers.map((o) => `${o.mode} x${o.x.toFixed()} f${o.facing} d${o.detect.toFixed(2)} t${o.timer.toFixed(1)}`)}`);
      w.step([{ ...noInput(), ...i }]);
      if (onDumpster(w)) throw new Error('used the dumpster');
      if (w.timesCaught) throw new Error(`caught at ${p.x.toFixed()},${p.y.toFixed()}`);
    };
    const go = (x: number, extra: () => Partial<InputState> = () => ({})) => {
      while (Math.abs(p.x - x) > 6 && !w.won) tick({ right: p.x < x, left: p.x > x, ...extra() });
      for (let i = 0; i < 8; i++) tick();
    };
    const jumpTo = (x: number) => {
      for (let i = 0; i < 60; i++) {
        const near = Math.abs(p.x - x) < 6;
        tick({ jump: i < 30, right: !near && p.x < x, left: !near && p.x > x });
      }
    };
    const climb = (key: 'up' | 'down', y: number) => {
      while (Math.abs(p.y - y) > 3) tick({ [key]: true });
      tick();
    };
    const wait = (ok: () => boolean) => { while (!ok()) tick(); };

    // Crate, can 1, rope, high route
    go(275 - PLAYER.width / 2); jumpTo(310); go(540);
    while (w.cans[0].taken < 3) tick({ action: true });
    go(nightAlley.climbables[0].x); climb('up', 600);
    go(895); jumpTo(1080); go(1310); jumpTo(1450); go(1490);
    // Can 2: drop when the officer walks away on the far side, then hide on the steps
    const o1 = w.officers[0];
    while (w.cans[1].taken < 3) {
      wait(() => o1.mode === 'patrol' && w.suspicion < 34 && ((o1.x < 1180 && o1.facing < 0)));
      for (let i = 0; i < 40; i++) tick({ down: true, jump: i < 5 });
      const safe = () => Math.abs(o1.x - p.x) > 230 || (o1.mode === 'patrol' && o1.facing < 0 && o1.x < p.x);
      while (w.cans[1].taken < 3 && safe()) tick({ action: true });
      go(1580); jumpTo(1640); jumpTo(1540); go(1490);
    }
    wait(() => o1.mode === 'patrol' && o1.x < 1400 && o1.facing < 0);
    go(1960); climb('up', 520);
    // Roof can 3
    const o2 = w.officers[1];
    while (w.food < nightAlley.quota) {
      wait(() => o2.mode === 'patrol' && o2.facing > 0 && o2.x > 2560 && w.suspicion < 34);
      go(2500);
      while (w.food < nightAlley.quota && w.cans[2].taken < 3 && !(o2.facing < 0 && o2.timer <= 0 && o2.x - p.x < 180)) {
        tick({ action: true });
        if (o2.mode === 'investigate' && o2.x - p.x < 150) break;
      }
      if (w.food >= nightAlley.quota) break;
      go(1925);
    }
    go(1925);
    wait(() => o2.mode === 'patrol' && o2.facing < 0 && o2.x < 2300 && w.suspicion < 34);
    return { w, p, o2, go, jumpTo, wait, tick };
  };

  it('can go back from the exit to the first can, so a can left behind is never lost', () => {
    const w = withoutOfficers();
    const p = w.players[0];
    let budget = 60 * 90;
    const tick = (i: Partial<InputState>) => {
      if (--budget < 0) throw new Error(`stuck at ${p.x.toFixed()},${p.y.toFixed()}`);
      w.step([{ ...noInput(), ...i }]);
      if (onDumpster(w)) throw new Error('used the dumpster');
    };
    const go = (x: number) => {
      while (Math.abs(p.x - x) > 6) tick({ right: p.x < x, left: p.x > x });
      for (let i = 0; i < 40; i++) tick({});
    };
    const climb = (key: 'up' | 'down', y: number) => { while (Math.abs(p.y - y) > 3) tick({ [key]: true }); };
    const [rope, ladder, , roofLadder] = nightAlley.climbables;
    place(w, nightAlley.exit.x - 100, 820);
    go(roofLadder.x); climb('up', roofLadder.top);
    go(1830); // over the roof and off the ledge
    expect(p.y).toBe(820);
    go(ladder.x); climb('up', ladder.top);
    go(1060);
    for (let i = 0; i < 60; i++) tick({ jump: i < 40, left: p.x > 890 });
    expect(p.y).toBe(rope.top);
    go(rope.x); climb('down', 820);
    go(nightAlley.cans[0].x);
    for (let i = 0; i < 600; i++) tick({ action: true });
    expect(w.cans[0].taken).toBe(3);
  });

  it('collects the quota and escapes using inputs only', () => {
    const results: string[] = [];
    let wins = 0;
    for (let seed = 1; seed <= 12; seed++) {
      try {
        const { w, p, o2, go, jumpTo, wait } = play(seed);
        // Cross the roof behind the officer after it turns to the far end
        wait(() => o2.facing > 0 && o2.x > 2500);
        go(2380);
        wait(() => o2.facing > 0 && o2.x > 2780);
        void jumpTo;
        // Up the water tower while the officer turns back, then over its head
        go(2560); jumpTo(2620); jumpTo(2520);
        wait(() => o2.facing < 0 && o2.x < 2420);
        go(3270);
        expect(p.y).toBe(820);
        expect(w.food).toBe(9);
        if (w.won) wins++;
        results.push(`${seed}: won ${w.time.toFixed()}s peak ${w.peakSuspicion.toFixed()}`);
      } catch (e) {
        results.push(`${seed}: ${(e as Error).message}`);
      }
    }
    console.log(`size ${size}\n${results.join('\n')}`);
    expect(wins).toBe(12);
  });
});
});

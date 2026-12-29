import { ENTER_TIME, FOODS, OFFICER, PLAYER, SEARCH, STEP, SUSPICION } from './config';
import { castRay, mulberry32 } from './geometry';
import {
  type Rect,
  noInput,
  type Food, type GameEvent, type InputState, type LevelDef, type Officer, type Player, type TrashCan,
} from './types';

const approach = (v: number, target: number, d: number) =>
  v < target ? Math.min(v + d, target) : Math.max(v - d, target);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * The whole game state and rules. No Phaser, no DOM, no wall clock.
 * Call step() at a fixed 60 Hz with one InputState per player.
 */
export class World {
  readonly level: LevelDef;
  players: Player[] = [];
  officers: Officer[] = [];
  cans: TrashCan[] = [];
  /** Things that happened in the last step, for sound and effects. */
  events: GameEvent[] = [];
  time = 0;
  food = 0;
  foodLog: Food[] = [];
  suspicion = 0;
  peakSuspicion = 0;
  timesCaught = 0;
  won = false;
  /** Seconds until the raccoon is out of the manhole. Until then input is ignored, the officers wait and the clock stands. */
  entering = ENTER_TIME;
  private quiet = 0;
  private needFoodCooldown = 0;
  private rustleTimer = 0;

  constructor(level: LevelDef, playerCount = 1, seed = 1) {
    this.level = level;
    const random = mulberry32(seed);
    const start = level.checkpoints[0];
    for (let id = 0; id < playerCount; id++) {
      const x = start.x + id * (PLAYER.width + 8);
      this.players.push({
        id, x, y: start.y, prevX: x, prevY: start.y, vx: 0, vy: 0, facing: 1, mode: 'ground',
        climbIndex: -1, climbCooldown: 0, coyote: 0, jumpBuffer: 0, jumping: false,
        dropPlatform: -1, stepOff: 0, standingOn: -1, searchingCan: -1, invulnerable: 0, caughtTimer: 0,
        checkpoint: 0, prevInput: noInput(),
      });
    }
    this.officers = level.officers.map((def, id) => ({
      id, def, x: def.x, y: def.y, prevX: def.x, prevY: def.y, facing: -1, mode: 'patrol',
      timer: 0, detect: 0, targetX: def.x, lostTimer: 0, blockedTimer: 0, gaveUp: 0, moving: false,
    }));
    const most = level.cans.reduce((sum, c) => sum + c.pulls, 0);
    if (level.quota > most) throw new Error(`${level.name}: quota ${level.quota} is too high, the cans hold ${most} at most`);
    this.cans = level.cans.map((c, id) => ({
      id, x: c.x, y: c.y, taken: 0, progress: 0,
      loot: Array.from({ length: c.pulls }, () => FOODS[Math.floor(random() * FOODS.length)]),
    }));
  }

  get stage(): 1 | 2 | 3 {
    return this.suspicion >= SUSPICION.stage3 ? 3 : this.suspicion >= SUSPICION.stage2 ? 2 : 1;
  }

  /** The manhole at the exit is shut until the quota is eaten. */
  get exitOpen(): boolean {
    return this.food >= this.level.quota;
  }

  step(inputs: readonly InputState[]): void {
    this.events = [];
    if (this.won) return;
    const dt = STEP;
    if (this.entering > 0) {
      // Remembered, so a Jump that is held from before does not count as a new press.
      for (const p of this.players) p.prevInput = { ...(inputs[p.id] ?? noInput()) };
      this.entering = this.entering > dt * 1.5 ? this.entering - dt : 0;
      if (this.entering === 0) this.events.push({ type: 'entered' });
      return;
    }
    const stageBefore = this.stage;
    this.time += dt;
    this.quiet += dt;
    this.needFoodCooldown -= dt;

    for (const p of this.players) {
      p.prevX = p.x;
      p.prevY = p.y;
      const input = inputs[p.id] ?? noInput();
      this.stepPlayer(p, input, dt);
      p.prevInput = { ...input };
    }
    this.stepSearch(inputs, dt);
    for (const o of this.officers) this.stepOfficer(o, dt);
    this.stepProgress();

    if (this.quiet > SUSPICION.quietDelay) {
      this.suspicion = Math.max(0, this.suspicion - SUSPICION.decay * dt);
    }
    if (this.stage !== stageBefore) this.events.push({ type: 'stage', stage: this.stage });
  }

  private raise(amount: number): void {
    this.suspicion = Math.min(100, this.suspicion + amount);
    this.peakSuspicion = Math.max(this.peakSuspicion, this.suspicion);
    this.quiet = 0;
  }

  // ---------------------------------------------------------------- player

  private stepPlayer(p: Player, input: InputState, dt: number): void {
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.climbCooldown = Math.max(0, p.climbCooldown - dt);

    if (p.mode === 'caught') {
      p.caughtTimer -= dt;
      if (p.caughtTimer <= 0) this.respawn(p);
      return;
    }

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const jumpPressed = input.jump && !p.prevInput.jump;
    if (dir !== 0 && p.mode !== 'climb') p.facing = dir as 1 | -1;

    if (p.mode === 'climb') {
      this.stepClimb(p, input, dir, jumpPressed, dt);
      return;
    }
    if (this.tryGrabClimbable(p, input)) return;

    if (this.stepOffRoof(p, dt)) return;

    const grounded = p.mode === 'ground';
    p.vx = approach(p.vx, dir * PLAYER.speed, (grounded ? PLAYER.accelGround : PLAYER.accelAir) * dt);

    p.coyote = grounded ? PLAYER.coyote : Math.max(0, p.coyote - dt);
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    if (jumpPressed) {
      const roof = this.roofUnder(p);
      const onRoof = roof !== undefined && p.x > roof.x && p.x < roof.x + roof.w;
      if (input.down && grounded && p.standingOn >= 0 && !onRoof) {
        if (roof) {
          p.stepOff = p.x <= roof.x ? -1 : 1;
          this.stepOffRoof(p, dt);
          return;
        }
        this.drop(p);
      } else {
        p.jumpBuffer = PLAYER.jumpBuffer;
      }
    }
    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.vy = -PLAYER.jumpSpeed;
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.jumping = true;
      this.events.push({ type: 'jump', player: p.id });
    }
    // Letting go early gives a short hop.
    if (p.jumping && !input.jump && p.vy < -PLAYER.jumpCut) p.vy = -PLAYER.jumpCut;

    p.vy = Math.min(PLAYER.maxFall, p.vy + PLAYER.gravity * dt);
    this.moveX(p, p.vx * dt);
    this.moveY(p, p.vy * dt);
  }

  /** The solid that the raccoon stands on, also with only a part of its body. */
  private roofUnder(p: Player): Rect | undefined {
    const half = PLAYER.width / 2;
    return this.level.solids.find((r) => Math.abs(p.y - r.y) < 0.01 && p.x + half > r.x && p.x - half < r.x + r.w);
  }

  private drop(p: Player): void {
    p.dropPlatform = p.standingOn;
    p.coyote = 0;
    p.y += 1;
  }

  /** Walks until the body is clear of the roof, then drops. Without this the wall pushes the body out at once. */
  private stepOffRoof(p: Player, dt: number): boolean {
    if (p.stepOff === 0) return false;
    const roof = this.roofUnder(p);
    if (p.mode !== 'ground' || p.standingOn < 0 || !roof) {
      p.stepOff = 0;
      return false;
    }
    const half = PLAYER.width / 2;
    const clear = p.stepOff < 0 ? roof.x - half : roof.x + roof.w + half;
    p.x = approach(p.x, clear, PLAYER.speed * dt);
    p.vx = p.stepOff * PLAYER.speed;
    p.facing = p.stepOff;
    if (p.x === clear) {
      p.stepOff = 0;
      p.vx = 0;
      this.drop(p);
      p.mode = 'air';
    }
    return true;
  }

  private tryGrabClimbable(p: Player, input: InputState): boolean {
    if (p.climbCooldown > 0 || input.up === input.down) return false;
    const index = this.level.climbables.findIndex((c) => {
      if (Math.abs(p.x - c.x) > PLAYER.climbGrab) return false;
      if (input.up) return p.y > c.top + 2 && p.y - PLAYER.height < c.bottom && p.y - 10 < c.bottom + 12;
      // Down from the platform at the top. With Jump held, drop through instead.
      return p.mode === 'ground' && !input.jump && Math.abs(p.y - c.top) < 4;
    });
    if (index < 0) return false;
    const c = this.level.climbables[index];
    p.mode = 'climb';
    p.climbIndex = index;
    p.x = c.x;
    p.vx = 0;
    p.vy = 0;
    p.jumping = false;
    p.standingOn = -1;
    p.dropPlatform = -1;
    p.y = input.down ? c.top + 6 : Math.min(p.y, c.bottom);
    return true;
  }

  private stepClimb(p: Player, input: InputState, dir: number, jumpPressed: boolean, dt: number): void {
    const c = this.level.climbables[p.climbIndex];
    if (jumpPressed) {
      p.mode = 'air';
      p.climbCooldown = 0.3;
      p.vx = dir * PLAYER.speed;
      p.vy = input.down ? 0 : -PLAYER.jumpSpeed * 0.7;
      if (dir !== 0) p.facing = dir as 1 | -1;
      this.events.push({ type: 'jump', player: p.id });
      return;
    }
    p.vy = ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * PLAYER.climbSpeed;
    p.y += p.vy * dt;
    if (p.y <= c.top || (input.up && p.y <= c.top + 4)) {
      p.y = c.top;
      p.vy = 0;
      p.mode = 'ground';
      p.standingOn = this.level.platforms.findIndex(
        (r) => r.y === c.top && p.x >= r.x && p.x <= r.x + r.w,
      );
    } else if (p.y >= c.bottom) {
      p.y = c.bottom;
      if (input.down) {
        p.mode = 'air';
        p.climbCooldown = 0.2;
      }
    }
  }

  private moveX(p: Player, dx: number): void {
    const half = PLAYER.width / 2;
    p.x += dx;
    for (const r of this.level.solids) {
      if (p.y <= r.y || p.y - PLAYER.height >= r.y + r.h) continue;
      if (p.x + half <= r.x || p.x - half >= r.x + r.w) continue;
      const side = p.x < r.x + r.w / 2 ? 1 : -1;
      const x = side > 0 ? r.x : r.x + r.w;
      p.x = x - side * half;
      // Only at a run on the ground, so leaning on a wall stays quiet.
      if (p.mode === 'ground' && Math.abs(p.vx) > PLAYER.speed * 0.6) this.events.push({ type: 'bump', player: p.id, x, side });
      p.vx = 0;
    }
    p.x = clamp(p.x, half, this.level.width - half);
  }

  private moveY(p: Player, dy: number): void {
    const half = PLAYER.width / 2;
    const before = p.y;
    const wasAir = p.mode === 'air';
    const impact = p.vy;
    p.y += dy;
    p.standingOn = -1;
    let landed = false;

    for (const r of this.level.solids) {
      if (p.x + half <= r.x || p.x - half >= r.x + r.w) continue;
      if (p.y <= r.y || p.y - PLAYER.height >= r.y + r.h) continue;
      if (dy >= 0) {
        p.y = r.y;
        landed = true;
      } else {
        p.y = r.y + r.h + PLAYER.height;
      }
      p.vy = 0;
    }
    if (dy >= 0) {
      this.level.platforms.forEach((r, i) => {
        if (i === p.dropPlatform) return;
        if (p.x + half <= r.x || p.x - half >= r.x + r.w) return;
        if (before <= r.y + 0.01 && p.y >= r.y) {
          p.y = r.y;
          p.vy = 0;
          landed = true;
          p.standingOn = i;
        }
      });
    }
    if (p.dropPlatform >= 0 && p.y > this.level.platforms[p.dropPlatform].y + 4) p.dropPlatform = -1;

    if (landed) {
      p.mode = 'ground';
      p.jumping = false;
      p.dropPlatform = -1;
      if (wasAir && impact > 250) this.events.push({ type: 'land', player: p.id });
    } else {
      p.mode = 'air';
    }
  }

  private catchPlayer(p: Player): void {
    p.mode = 'caught';
    p.caughtTimer = PLAYER.caughtTime;
    p.vx = 0;
    p.vy = 0;
    p.searchingCan = -1;
    this.timesCaught++;
    this.events.push({ type: 'caught', player: p.id });
  }

  private respawn(p: Player): void {
    const cp = this.level.checkpoints[p.checkpoint];
    p.x = p.prevX = cp.x;
    p.y = p.prevY = cp.y;
    p.mode = 'ground';
    p.facing = 1;
    p.invulnerable = PLAYER.invulnerable;
    p.climbIndex = -1;
    p.dropPlatform = -1;
    p.jumpBuffer = 0;
    p.jumping = false;
    this.suspicion = Math.min(this.suspicion, SUSPICION.afterCaught);
    for (const o of this.officers) {
      o.mode = 'patrol';
      o.detect = 0;
      o.timer = 0;
      o.gaveUp = 0;
    }
    this.events.push({ type: 'respawn', player: p.id });
  }

  // ---------------------------------------------------------------- trash

  /** The can this player could search from here, or -1. */
  canInReach(p: Player): number {
    if (p.mode !== 'ground') return -1;
    return this.cans.findIndex(
      (c) => c.taken < c.loot.length && Math.abs(c.x - p.x) < SEARCH.reach && Math.abs(c.y - p.y) < 20,
    );
  }

  private stepSearch(inputs: readonly InputState[], dt: number): void {
    const busy = new Set<number>();
    for (const p of this.players) {
      p.searchingCan = -1;
      const input = inputs[p.id];
      if (!input?.action || input.left || input.right) continue;
      const id = this.canInReach(p);
      if (id < 0) continue;
      const can = this.cans[id];
      p.searchingCan = id;
      if (Math.abs(can.x - p.x) > 4) p.facing = can.x > p.x ? 1 : -1;
      busy.add(id);
      can.progress += dt / SEARCH.time;
      this.raise(SUSPICION.searchRate * dt);
      if (can.progress >= 1) {
        const item = can.loot[can.taken++];
        can.progress = 0;
        const wasOpen = this.exitOpen;
        this.food++;
        this.foodLog.push(item);
        this.raise(SUSPICION.messPerPull);
        this.events.push({ type: 'loot', player: p.id, can: id, food: item });
        if (!wasOpen && this.exitOpen) this.events.push({ type: 'quota' });
      }
    }
    for (const c of this.cans) {
      if (!busy.has(c.id)) c.progress = Math.max(0, c.progress - SEARCH.decay * dt);
    }

    this.rustleTimer -= dt;
    if (busy.size > 0 && this.rustleTimer <= 0) {
      this.rustleTimer = 0.4;
      for (const id of busy) {
        this.events.push({ type: 'rustle', can: id });
        this.makeNoise(this.cans[id].x, this.cans[id].y);
      }
    }
  }

  private makeNoise(x: number, y: number): void {
    for (const o of this.officers) {
      if (o.mode === 'chase' || o.mode === 'notice') continue;
      if (Math.abs(o.x - x) > OFFICER.hearing[this.stage]) continue;
      if (Math.abs(o.y - y) > OFFICER.hearingHeight) continue;
      if (o.mode !== 'investigate') this.events.push({ type: 'notice', officer: o.id });
      o.mode = 'investigate';
      o.targetX = clamp(x, o.def.laneMin, o.def.laneMax);
    }
  }

  // ---------------------------------------------------------------- officers

  canSee(o: Officer, p: Player): boolean {
    if (p.mode === 'caught' || p.invulnerable > 0 || o.gaveUp > 0) return false;
    const ex = o.x;
    const ey = o.y - OFFICER.eye;
    const dx = p.x - ex;
    const dy = p.y - PLAYER.height / 2 - ey;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    if (dist > OFFICER.vision[this.stage]) return false;
    if (Math.abs(Math.atan2(dy, dx * o.facing)) > OFFICER.halfAngle) return false;
    return castRay(ex, ey, dx / dist, dy / dist, dist, this.level.solids) >= dist - 0.5;
  }

  private stepOfficer(o: Officer, dt: number): void {
    o.prevX = o.x;
    o.prevY = o.y;
    o.moving = false;
    o.gaveUp = Math.max(0, o.gaveUp - dt);
    const stage = this.stage;
    const def = o.def;
    const { pace = 1 } = this.level;

    let seen: Player | null = null;
    for (const p of this.players) {
      if (this.canSee(o, p) && (!seen || Math.abs(p.x - o.x) < Math.abs(seen.x - o.x))) seen = p;
    }

    if (seen) {
      this.raise(SUSPICION.seenRate * dt);
      const closeness = Math.abs(seen.x - o.x) / OFFICER.vision[stage];
      const before = o.detect;
      o.detect = Math.min(1, o.detect + dt / (0.2 + 0.6 * closeness));
      if (before < 0.3 && o.detect >= 0.3 && o.mode !== 'chase') {
        this.events.push({ type: 'notice', officer: o.id });
      }
      if (o.detect >= 1 && o.mode !== 'chase' && o.mode !== 'notice') {
        o.mode = 'notice';
        o.timer = OFFICER.noticePause;
        this.raise(SUSPICION.chaseStart);
        this.events.push({ type: 'chase', officer: o.id });
      }
    } else if (o.mode !== 'chase' && o.mode !== 'notice') {
      o.detect = Math.max(0, o.detect - dt * 0.8);
    }

    switch (o.mode) {
      case 'patrol':
        if (o.timer > 0) {
          o.timer -= dt;
          if (o.timer <= 0) o.facing = o.x > (def.patrolMin + def.patrolMax) / 2 ? -1 : 1;
        } else if (o.detect < 0.3) {
          this.walk(o, o.facing * OFFICER.patrolSpeed[stage] * pace * dt);
          if ((o.facing > 0 && o.x >= def.patrolMax) || (o.facing < 0 && o.x <= def.patrolMin)) {
            o.timer = OFFICER.turnPause;
          }
        }
        break;
      case 'notice':
        o.timer -= dt;
        if (seen) o.targetX = seen.x;
        if (o.timer <= 0) {
          o.mode = 'chase';
          o.lostTimer = 0;
          o.blockedTimer = 0;
        }
        break;
      case 'chase':
        if (seen) {
          o.targetX = seen.x;
          o.lostTimer = 0;
        } else {
          o.lostTimer += dt;
        }
        this.walkTo(o, o.targetX, OFFICER.chaseSpeed[stage] * pace * dt);
        if (o.lostTimer > OFFICER.loseTime) this.lookAround(o);
        // The raccoon stands where this officer cannot go: grumble and walk off.
        if (o.targetX < def.laneMin - 20 || o.targetX > def.laneMax + 20) {
          if (!o.moving) o.blockedTimer += dt;
          if (o.blockedTimer > OFFICER.blockedTime) {
            o.mode = 'patrol';
            o.detect = 0;
            o.timer = 0;
            o.gaveUp = OFFICER.giveUpTime;
            o.facing = o.targetX < o.x ? 1 : -1;
          }
        }
        break;
      case 'investigate':
        if (o.detect < 0.3 && this.walkTo(o, o.targetX, OFFICER.investigateSpeed * pace * dt)) this.lookAround(o);
        break;
      case 'search': {
        const before = Math.floor(o.timer / 0.8);
        o.timer -= dt;
        if (o.timer <= 0) {
          o.mode = 'patrol';
          o.timer = 0;
          o.detect = 0;
        } else if (Math.floor(o.timer / 0.8) !== before) {
          o.facing = o.facing === 1 ? -1 : 1;
        }
        break;
      }
    }

    for (const p of this.players) {
      if (p.mode === 'caught' || p.invulnerable > 0) continue;
      const touchX = Math.abs(p.x - o.x) < (PLAYER.width + OFFICER.width) / 2 - 6;
      const touchY = p.y > o.y - OFFICER.height + 6 && p.y - PLAYER.height < o.y;
      if (touchX && touchY) {
        this.catchPlayer(p);
        this.lookAround(o);
      }
    }
  }

  private lookAround(o: Officer): void {
    o.mode = 'search';
    o.timer = OFFICER.searchTime;
    o.detect = Math.min(o.detect, 0.5);
  }

  private walk(o: Officer, dx: number): void {
    const before = o.x;
    o.x = clamp(o.x + dx, o.def.laneMin, o.def.laneMax);
    o.moving = Math.abs(o.x - before) > 0.01;
  }

  /** Returns true on arrival. */
  private walkTo(o: Officer, x: number, maxStep: number): boolean {
    const target = clamp(x, o.def.laneMin, o.def.laneMax);
    const dx = target - o.x;
    if (Math.abs(x - o.x) > 4) o.facing = x > o.x ? 1 : -1;
    if (Math.abs(dx) <= maxStep) {
      o.x = target;
      return true;
    }
    this.walk(o, Math.sign(dx) * maxStep);
    return false;
  }

  // ---------------------------------------------------------------- goals

  private stepProgress(): void {
    const { checkpoints, exit } = this.level;
    for (const p of this.players) {
      if (p.mode !== 'ground') continue;
      checkpoints.forEach(({ x, y, top = y, bottom = y }, i) => {
        if (i > p.checkpoint && Math.abs(p.x - x) < 60 && p.y > top - 10 && p.y < bottom + 10) {
          p.checkpoint = i;
          this.events.push({ type: 'checkpoint', index: i });
        }
      });
    }
    const atExit = (p: Player) =>
      p.mode === 'ground' && Math.abs(p.x - exit.x) < 40 && Math.abs(p.y - exit.y) < 10;
    if (this.exitOpen) {
      if (this.players.every(atExit)) {
        this.won = true;
        this.events.push({ type: 'win' });
      }
    } else if (this.needFoodCooldown <= 0 && this.players.some(atExit)) {
      this.needFoodCooldown = 3;
      this.events.push({ type: 'needFood' });
    }
  }
}

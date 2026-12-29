import Phaser from 'phaser';
import type { Sound } from '../audio';
import type { Controls } from '../input/controls';
import { COLORS, lighten } from '../colors';
import type { Outfit } from '../settings';
import { ENTER_TIME, OFFICER, STEP } from '../sim/config';
import { castRay } from '../sim/geometry';
import { look } from '../sim/size';
import type { GameEvent, LevelDef, Player, Rect } from '../sim/types';
import { World } from '../sim/world';
import { type Pixels, blank, buildLadder, buildRope, ladderRows } from './joins';
import { cutHole, cutLid, MANHOLE, Manhole } from './manhole';
import { CIRCLED, enterPose, EXIT_SCENE, exitPose, irisRadius, SHOCKED, type JumpPose } from './manholeScene';
import { BUILDINGS, footOf, type Row, ROWS, rowOfBuildings } from './skyline';
import { GrabSlide, REACH, pictureX } from './standoff';
import type { WallLook } from './wall';

export const VIEW_HEIGHT = 540;

export interface SceneHooks {
  controls: Controls;
  sound: Sound;
  wall: WallLook;
  outfit: () => Outfit;
  /** The level that the next run plays. */
  level: () => LevelDef;
  isTouch: () => boolean;
  onReady: (scene: GameScene) => void;
  onFrame: (world: World) => void;
  onEvent: (event: GameEvent, world: World) => void;
}

const SHEETS: [string, number, number][] = [
  ['raccoon', 128, 128], ['hat_1', 128, 128], ['hat_2', 128, 128],
  ['officer', 128, 160], ['trashcan', 96, 112], ['props', 64, 64], ['platform_thick', 64, 56], ['food', 32, 32], ['manhole', MANHOLE.width, MANHOLE.height], ['cat_peek', 96, 96],
];
const IMAGES = ['manhole_sign', 'bg_sky', 'crate', 'dumpster', 'street', 'rope_mount', 'rope_end', 'ladder_top', 'ladder_rails', 'ladder_feet'];
const FOOD_FRAME: Record<string, number> = { apple: 0, pizza: 1, fish: 2, donut: 3 };

const TOUCH_MARGIN = 290;
/** Sizes at option A. Multiplied by look.cans or look.props for the bigger options. */
const CAN_SCALE = 0.72;
const ROPE_SCALE = 0.8;
const LADDER_SCALE = 0.95;
const MANHOLE_SCALE = 0.95;
/** The rows of the feet in raccoon.png and of the paws in cat_peek.png. */
const FEET = 124;
const CAT_PAWS = 83;
/** The cat's head and paws just fit in the hole. */
const CAT_FIT = 0.8;
/** manhole_sign.png: its left edge from the middle of the manhole, the row on the street, and the middle of its text. */
const SIGN = { x: 67, foot: 34, textX: 32, textY: 15 };
/** The alert pose is painted smaller than the other officer poses. */
const OFFICER_ALERT = 1.2;
/** The street and ledges are painted with some depth. Feet land this far in front of their back edge. */
const STREET_DEPTH = 16;
const HOUSE_TINT = 0xd8d0e6;
/** The part of the wall picture that is used: from below its roof lines to where its painted street starts. */
const WALL_ROWS = { top: 96, street: 286 };
/** Ladder feet and the house wall end this far below the ground line. */
const FOOT = 2;
const LEDGE_DEPTH = 5;
/** How thick a ledge is drawn. Only its top line is solid, so this changes no jumps. */
const LEDGE_THICKNESS = 28;
/** This close to the top, the raccoon pulls itself up instead of reaching into the air. */
const PULL_UP = 45;
/** After the win: the circle that stays visible around the manhole. `up` is from the street line to the middle of the hole. */
const CIRCLE = { radius: 90, up: 10 };
const DEPTH = { back: -10, props: 0, cone: 5, officer: 10, player: 20, fx: 30 };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Draws the World and feeds it input. Holds no rules of its own. */
export class GameScene extends Phaser.Scene {
  world!: World;
  running = false;
  private accumulator = 0;
  private zoom = 1;
  private slides: GrabSlide[] = [];
  private players: { body: Phaser.GameObjects.Sprite; hat: Phaser.GameObjects.Sprite }[] = [];
  private officers: { body: Phaser.GameObjects.Sprite; mark: Phaser.GameObjects.Text }[] = [];
  private cans: Phaser.GameObjects.Sprite[] = [];
  private cones!: Phaser.GameObjects.Graphics;
  private shadows!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private entry!: Manhole;
  private way!: Manhole;
  private signText!: Phaser.GameObjects.Text;
  private iris!: Phaser.GameObjects.Graphics;
  private cat!: Phaser.GameObjects.Sprite;
  private catMark!: Phaser.GameObjects.Text;
  /** The last manhole opens when it is in view, so the player sees it happen. */
  private exitShown = false;
  /** The scene after the win. */
  private exit?: { time: number; circled: () => void; done: () => void };
  /** The level whose scenery is drawn. */
  private drawn?: LevelDef;
  private hintTexts: { text: Phaser.GameObjects.Text; key: string }[] = [];

  constructor(private hooks: SceneHooks) {
    super('game');
  }

  preload(): void {
    this.load.setPath('art/');
    for (const [key, frameWidth, frameHeight] of SHEETS) {
      this.load.spritesheet(key, `${key}.png`, { frameWidth, frameHeight });
    }
    for (const key of IMAGES) this.load.image(key, `${key}.png`);
    for (const { name } of BUILDINGS) {
      for (const kind of ['bg_building', 'bg_distant']) this.load.image(`${kind}_${name}`, `${kind}_${name}.png`);
    }
    this.load.image('wall', `${this.hooks.wall.front}.png`);
  }

  create(): void {
    this.cameras.main.setOrigin(0, 0).setBackgroundColor('#1d1a33');
    this.makeLightRaccoon();
    this.scale.on('resize', () => this.fitCamera());
    this.restart();
    this.fitCamera();
    this.hooks.onReady(this);
  }

  /** Draws what stands still in a level. */
  private drawScenery(level: LevelDef): void {
    if (this.drawn === level) return;
    this.drawn = level;
    this.tweens.killAll();
    this.children.removeAll(true);
    this.players = [];
    this.officers = [];
    this.cans = [];
    this.drawBackground(level);
    this.drawLevel(level);
    this.shadows = this.add.graphics().setDepth(DEPTH.props + 3);
    this.cones = this.add.graphics().setDepth(DEPTH.cone);
    this.bars = this.add.graphics().setDepth(DEPTH.fx);
  }

  /** New run. A new seed gives new loot. */
  restart(): void {
    const level = this.hooks.level();
    this.drawScenery(level);
    this.world = new World(level, 1, Date.now());
    this.accumulator = 0;
    this.exit = undefined;
    this.exitShown = false;
    this.way.setOpen(false, true);
    this.entry.setOpen(true, true);
    this.players.forEach((s) => { s.body.destroy(); s.hat.destroy(); });
    this.officers.forEach((s) => { s.body.destroy(); s.mark.destroy(); });
    this.cans.forEach((s) => s.destroy());

    this.slides = this.world.players.map(() => new GrabSlide());
    this.players = this.world.players.map(() => ({
      body: this.add.sprite(0, 0, 'raccoon', 0).setOrigin(0.5, FEET / 128).setScale(look.raccoon).setDepth(DEPTH.player),
      hat: this.add.sprite(0, 0, 'hat_1', 0).setOrigin(0.5, FEET / 128).setScale(look.raccoon).setDepth(DEPTH.player + 1),
    }));
    this.officers = this.world.officers.map(() => ({
      body: this.add.sprite(0, 0, 'officer', 0).setOrigin(0.5, 156 / 160).setScale(look.officer).setDepth(DEPTH.officer),
      mark: this.add.text(0, 0, '', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '30px', fontStyle: 'bold',
        color: '#ffd166', stroke: '#231d38', strokeThickness: 6, resolution: 2,
      }).setOrigin(0.5, 1).setDepth(DEPTH.fx),
    }));
    this.cans = this.world.cans.map((c) =>
      this.add.sprite(c.x, c.y, 'trashcan', 0).setOrigin(0.5, 108 / 112).setScale(CAN_SCALE * look.cans).setDepth(DEPTH.props + 2));
    this.applyOutfit();
    this.refreshHints();
    this.moveCamera(1);
  }

  applyOutfit(): void {
    const o = this.hooks.outfit();
    const { tint, light } = COLORS[o.color];
    for (const { body, hat } of this.players) {
      body.setTexture(light ? 'raccoon_light' : 'raccoon', body.frame.name).setTint(tint);
      hat.setVisible(o.hat > 0);
    }
  }

  refreshHints(): void {
    const touch = this.hooks.isTouch();
    const copy: Record<string, string> = {
      // Thai has no spaces between words, so the line breaks are set by hand.
      move: touch ? 'กดโดดค้างไว้\nยิ่งค้างยิ่งสูง' : 'กดลูกศรเพื่อเดิน\nกด Space ค้างไว้ โดดสูงขึ้น',
      search: touch ? 'กดแว่นขยายค้างไว้\nเพื่อคุ้ยขยะ' : 'กด E ค้างไว้\nเพื่อคุ้ยขยะ',
      climb: 'กดขึ้นเพื่อปีน',
      drop: touch ? 'กดลงค้างไว้ แล้วแตะโดด\nเพื่อทะลุลงข้างล่าง' : 'กดลง + Space\nเพื่อทะลุลงข้างล่าง',
      stack: 'ถังใหญ่สูงไปเหรอ\nเหยียบลังขึ้นไปสิ',
      yard: 'ข้างล่างมีของกิน\nปีนเชือกกลับขึ้นมาได้',
      floors: 'เจ้าหน้าที่มาเมื่อไหร่\nหนีไปคนละชั้นเลย',
      hide: 'หลังลังนี่แหละ\nที่ซ่อนชั้นดี',
      exit: 'ทางออกอยู่ตรงนี้',
    };
    this.hintTexts.forEach((h) => h.text.setText(copy[h.key]).setVisible(true));
  }

  override update(_time: number, deltaMs: number): void {
    if (this.running) {
      // Cap long frames, so a hiccup never fast-forwards the officers.
      this.accumulator += Math.min(deltaMs / 1000, 0.1);
      while (this.accumulator >= STEP && this.running) {
        this.accumulator -= STEP;
        this.world.step([this.hooks.controls.sample()]);
        for (const e of this.world.events) {
          this.showEvent(e);
          this.hooks.onEvent(e, this.world);
        }
      }
    }
    const alpha = this.running ? this.accumulator / STEP : 1;
    this.draw(alpha);
    this.drawEntry(this.running ? alpha : 0);
    this.drawManholes();
    if (this.exit) this.drawExit(Math.min(deltaMs / 1000, 0.1));
    this.moveCamera(1 - Math.exp(-deltaMs / 130));
    this.hooks.onFrame(this.world);
  }

  // ---------------------------------------------------------------- moving things

  private draw(alpha: number): void {
    const w = this.world;
    const places = w.players.map((p, i) => this.playerPicture(p, i, alpha));
    w.players.forEach((p, i) => {
      const { body, hat } = this.players[i];
      const { x, y } = places[i];
      const frame = this.raccoonFrame(p);
      const blink = p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0 ? 0.35 : 1;
      const rearFacing = p.mode === 'climb' && frame >= 8;
      body.setFrame(frame);
      hat.setTexture(`hat_${this.hooks.outfit().hat || 1}`, frame);
      for (const sprite of [body, hat]) {
        sprite.setPosition(x, y).setFlipX(!rearFacing && p.facing < 0).setAlpha(blink).setCrop();
      }
    });

    this.shadows.clear();
    w.players.forEach((p, i) => {
      if (p.mode !== 'climb') this.drawShadow(places[i].x, places[i].y, 60 * look.grow);
    });
    for (const o of w.officers) this.drawShadow(lerp(o.prevX, o.x, alpha), o.y, 56 * look.officer / 0.66);

    this.cones.clear();
    w.officers.forEach((o, i) => {
      const { body, mark } = this.officers[i];
      const x = lerp(o.prevX, o.x, alpha);
      const alarmed = o.mode === 'chase' || o.mode === 'notice';
      const rate = o.mode === 'chase' ? 13 : 7;
      const frame = o.mode === 'notice' ? 5 : o.moving ? 1 + (Math.floor(w.time * rate) % 4) : 0;
      const size = look.officer * (frame === 5 ? OFFICER_ALERT : 1);
      body.setPosition(x, o.y).setFlipX(o.facing < 0).setFrame(frame)
        .setScale(size);
      const curious = o.mode === 'investigate' || o.mode === 'search' || o.detect > 0.25;
      mark.setText(alarmed ? '!' : curious ? '?' : '').setColor(alarmed ? '#ff6b6b' : '#ffd166');
      mark.setPosition(x, o.y - size * 136 + Math.sin(w.time * 9) * 2);
      this.drawCone(x, o.y - OFFICER.eye, o.facing, alarmed ? 0xff5a5a : curious ? 0xffa94d : 0xffe08a);
    });

    this.bars.clear();
    w.cans.forEach((c, i) => {
      const empty = c.taken >= c.loot.length;
      const busy = w.players.some((p) => p.searchingCan === c.id);
      this.cans[i].setFrame(empty ? 2 : busy || c.taken > 0 ? 1 : 0).setAngle(busy ? Math.sin(w.time * 40) * 3 : 0);
      if (!empty) {
        c.loot.forEach((_, k) => {
          this.bars.fillStyle(k < c.taken ? 0x544a63 : 0xffd166).fillCircle(c.x - 12 + k * 12, c.y - 92 * look.cans, 3.5);
        });
      }
      if (c.progress > 0) {
        this.bars.fillStyle(0x231d38).fillRoundedRect(c.x - 36, c.y - 116 * look.cans, 72, 14, 7);
        this.bars.fillStyle(0x8ad69b).fillRoundedRect(c.x - 33, c.y - 116 * look.cans + 3, Math.max(8, 66 * Math.min(1, c.progress)), 8, 4);
      }
    });
  }

  // ---------------------------------------------------------------- the manholes

  /** The raccoon jumps out of the first manhole. The world counts the time. */
  private drawEntry(alpha: number): void {
    const { entering } = this.world;
    if (entering <= 0) {
      if (this.entry.setOpen(false)) this.hooks.sound.play('land');
      return;
    }
    const pose = enterPose(ENTER_TIME - entering + alpha * STEP);
    this.shadows.clear();
    for (const o of this.world.officers) this.drawShadow(o.x, o.y, 56 * look.officer / 0.66);
    if (this.entry.open && !pose.open) this.hooks.sound.play('land');
    this.entry.setOpen(pose.open);
    this.world.players.forEach((p, i) => this.drawJump(this.entry, i, p.x, p.y, pose, pose.height > 0 && !pose.inHole));
  }

  /** One raccoon on its way into or out of a manhole. */
  private drawJump(hole: Manhole, i: number, x: number, ground: number, pose: JumpPose, falling: boolean): void {
    const { body, hat } = this.players[i];
    // It pulls itself in to fit through the hole.
    const fit = pose.inHole ? 1 - 0.16 * Math.max(0, Math.min(1, (45 - pose.height) / 45)) : 1;
    for (const sprite of [body, hat]) {
      sprite.setScale(look.raccoon * fit, look.raccoon);
      sprite.setFrame(pose.height === 0 ? 0 : falling ? 7 : 6).setPosition(x, ground - pose.height * look.grow).setAlpha(1);
      if (pose.inHole) hole.hide(sprite);
      else sprite.clearMask();
    }
    if (!pose.inHole) this.drawShadow(x, ground - pose.height * look.grow, 60 * look.grow);
  }

  private drawManholes(): void {
    const w = this.world;
    const cam = this.cameras.main;
    const inView = w.level.exit.x < cam.scrollX + this.scale.width / this.zoom;
    if (w.exitOpen && !this.exitShown && (inView || w.won)) this.openExit();
    this.signText.setText(this.way.open ? 'เปิด' : `${Math.min(w.food, w.level.quota)}/${w.level.quota}`)
      .setColor(this.way.open ? '#cfe0a8' : '#ebd8b7');
    if (!this.exit) {
      this.cat.setVisible(false);
      this.catMark.setVisible(false);
      this.iris.clear();
    }
  }

  private openExit(): void {
    this.exitShown = true;
    this.way.setOpen(true);
    this.hooks.sound.play('lid');
    const { x, y } = this.world.level.exit;
    for (let i = 0; i < 8; i++) {
      const puff = this.add.circle(x + (i - 3.5) * 9 * look.props, y - 14, 9, 0xe8d3b0, 0.14).setDepth(DEPTH.fx);
      this.tweens.add({
        targets: puff, x: `+=${(i - 3.5) * 4}`, y: `-=${40 + (i % 3) * 18}`, scale: 2.2, alpha: 0, duration: 900 + (i % 3) * 200,
        ease: 'Cubic.easeOut', onComplete: () => puff.destroy(),
      });
    }
  }

  /** After the win: a circle around the manhole, then `circled` once, the cat, the raccoon jumps in, then `done` once. */
  playExit(circled: () => void, done: () => void): void {
    this.exit = { time: 0, circled, done };
    this.hintTexts.forEach((h) => h.text.setVisible(h.key !== 'exit'));
    this.hooks.sound.play('jump');
  }

  skipExit(): void {
    if (!this.exit) return;
    const { done } = this.exit;
    this.exit = undefined;
    this.way.setOpen(false, true);
    this.players.forEach((s) => { s.body.setVisible(false); s.hat.setVisible(false); });
    this.hooks.sound.play('win');
    done();
  }

  private drawExit(dt: number): void {
    const exit = this.exit!;
    const before = exitPose(exit.time);
    const wasCircled = exit.time >= CIRCLED;
    exit.time += dt;
    const pose = exitPose(exit.time);
    const { way } = this;
    const { props } = look;

    this.shadows.clear();
    for (const o of this.world.officers) this.drawShadow(o.x, o.y, 56 * look.officer / 0.66);
    this.world.players.forEach((p, i) => {
      this.drawJump(way, i, lerp(p.x, way.x, pose.walk), p.y, pose, pose.falling);
      if (pose.gone) for (const sprite of [this.players[i].body, this.players[i].hat]) sprite.setVisible(false);
    });

    this.drawIris(way.x, this.world.level.exit.y - CIRCLE.up * props, irisRadius(pose, this.viewReach(way.x), CIRCLE.radius * props));
    if (!wasCircled && exit.time >= CIRCLED) exit.circled();

    if (pose.shocked && !before.shocked) this.hooks.sound.play('meow');
    if (before.open && !pose.open) this.hooks.sound.play('lid');
    way.setOpen(pose.open);
    const size = MANHOLE_SCALE * props * CAT_FIT;
    const jump = pose.shocked ? Math.sin(Math.min(1, (exit.time - SHOCKED) / 0.25) * Math.PI) * 8 : 0;
    // Its paws hold the front of the ring, which hides the rest of it.
    this.cat.setVisible(pose.cat > 0).setAlpha(1).setFrame(pose.shocked ? 1 : 0).setScale(size)
      .setPosition(way.x, way.edge + (1 - pose.cat) * 96 * size - jump);
    way.hide(this.cat);
    this.catMark.setVisible(pose.cat > 0.9).setText(pose.shocked ? '!' : '?').setColor(pose.shocked ? '#ff6b6b' : '#ffd166')
      .setPosition(way.x, way.edge - 66 * size - jump);
    if (exit.time >= EXIT_SCENE) this.skipExit();
  }

  /** From the manhole to the farthest corner of the view, and a little more. */
  private viewReach(x: number): number {
    const cam = this.cameras.main;
    const width = this.scale.width / this.zoom;
    return Math.hypot(Math.max(x - cam.scrollX, cam.scrollX + width - x), VIEW_HEIGHT) + 40;
  }

  /** Black over everything outside a circle. */
  private drawIris(x: number, y: number, radius: number): void {
    const points: Phaser.Math.Vector2[] = [];
    const ring = (r: number, way: 1 | -1) => {
      for (let i = 0; i <= 96; i++) {
        const a = (way * i * Math.PI * 2) / 96;
        points.push(new Phaser.Math.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r));
      }
    };
    this.iris.clear().fillStyle(0x0b0814);
    if (radius < 1) this.iris.fillCircle(x, y, 4000);
    else {
      ring(4000, 1);
      ring(radius, -1);
      this.iris.fillPoints(points, true);
    }
  }

  private playerPicture(p: Player, i: number, alpha: number): { x: number; y: number } {
    const y = lerp(p.prevY, p.y, alpha);
    const climbing = p.mode === 'climb';
    const x = climbing ? p.x : pictureX(lerp(p.prevX, p.x, alpha), y, REACH * look.raccoon, this.world.level.solids);
    return { x: this.slides[i].x(x, climbing, this.world.time + alpha * STEP), y };
  }

  /** Soft shadow on whatever is under the feet. It shrinks and fades with height. */
  private drawShadow(x: number, y: number, width: number): void {
    const { solids, platforms } = this.world.level;
    const floors = [...solids, ...platforms].filter((b) => x >= b.x && x <= b.x + b.w && b.y >= y - 2).map((b) => b.y);
    if (!floors.length) return;
    const floor = Math.min(...floors);
    const near = Math.max(0, 1 - (floor - y) / 220);
    this.shadows.fillStyle(0x0d0a1c, 0.5 * near).fillEllipse(x, floor, width * (0.6 + 0.4 * near), 8);
  }

  private raccoonFrame(p: Player): number {
    const t = this.world.time;
    if (p.mode === 'caught') return 12;
    const hold = this.world.level.climbables.find((c) => Math.abs(c.x - p.x) < 4);
    if (p.mode === 'climb' && hold && p.y - hold.top < PULL_UP * look.grow) return 6;
    if (p.mode === 'climb') return 8 + (Math.floor(p.y / 16) & 1);
    if (p.mode === 'air') return p.vy < 0 ? 6 : 7;
    if (p.searchingCan >= 0) return 10 + (Math.floor(t * 8) % 2);
    if (Math.abs(p.vx) > 15) return 2 + (Math.floor(t * 11) % 4);
    return t % 3 > 2.85 ? 1 : 0;
  }

  /** Same rays as the rules use, so the cone shows exactly what the officer can see. */
  private drawCone(x: number, y: number, facing: number, color: number): void {
    const range = OFFICER.vision[this.world.stage];
    for (const [part, alpha] of [[1, 0.13], [0.6, 0.12]]) {
      const points = [new Phaser.Math.Vector2(x, y)];
      for (let i = 0; i <= 24; i++) {
        const a = -OFFICER.halfAngle + (i / 24) * 2 * OFFICER.halfAngle;
        const dx = Math.cos(a) * facing;
        const dy = Math.sin(a);
        const d = castRay(x, y, dx, dy, range * part, this.world.level.solids);
        points.push(new Phaser.Math.Vector2(x + dx * d, y + dy * d));
      }
      this.cones.fillStyle(color, alpha).fillPoints(points, true);
    }
  }

  private showEvent(e: GameEvent): void {
    const { sound } = this.hooks;
    switch (e.type) {
      case 'jump': case 'land': case 'rustle': case 'notice': case 'chase':
        sound.play(e.type);
        break;
      case 'loot': {
        sound.play('loot');
        const c = this.world.cans[e.can];
        const icon = this.add.image(c.x, c.y - 60 * look.cans, 'food', FOOD_FRAME[e.food.id]).setDepth(DEPTH.fx);
        const label = this.add.text(c.x + 20, c.y - 60 * look.cans, '+1', {
          fontFamily: 'Trebuchet MS, sans-serif', fontSize: '22px', fontStyle: 'bold',
          color: '#fff4dc', stroke: '#231d38', strokeThickness: 5, resolution: 2,
        }).setOrigin(0, 0.5).setDepth(DEPTH.fx);
        this.tweens.add({
          targets: [icon, label], y: '-=70', alpha: { from: 1, to: 0 }, duration: 1100, ease: 'Cubic.easeOut',
          onComplete: () => { icon.destroy(); label.destroy(); },
        });
        break;
      }
      case 'bump': {
        sound.play('bump');
        const p = this.world.players[e.player];
        for (let i = 0; i < 3; i++) {
          const puff = this.add.circle(e.x, p.y - 4 - i * 5, 5 - i, 0xcfc3dc, 0.7).setDepth(DEPTH.fx);
          this.tweens.add({
            targets: puff, x: e.x - e.side * (10 + i * 8), y: `-=${6 + i * 5}`, scale: 1.8, alpha: 0, duration: 320, ease: 'Cubic.easeOut',
            onComplete: () => puff.destroy(),
          });
        }
        break;
      }
      case 'caught':
        sound.play('caught');
        this.cameras.main.shake(180, 0.006);
        break;
      case 'checkpoint': case 'quota':
        sound.play('good');
        break;
      case 'needFood':
        sound.play('locked');
        this.way.rattle();
        break;
      case 'stage':
        sound.stage = e.stage;
        break;
    }
  }

  // ---------------------------------------------------------------- camera

  private fitCamera(): void {
    this.zoom = this.scale.height / VIEW_HEIGHT;
    this.cameras.main.setSize(this.scale.width, this.scale.height).setZoom(this.zoom);
    this.moveCamera(1);
  }

  private moveCamera(t: number): void {
    const p = this.world.players[0];
    const cam = this.cameras.main;
    const width = this.scale.width / this.zoom;
    const { level } = this.world;
    // On touch, show some wall past both ends, so the raccoon and the manholes are not under the buttons.
    const margin = this.hooks.isTouch() ? TOUCH_MARGIN : 0;
    const x = Phaser.Math.Clamp(
      p.x + p.facing * 60 - width / 2, -margin, Math.max(-margin, level.width + margin - width),
    );
    const y = Phaser.Math.Clamp(p.y - VIEW_HEIGHT * 0.62, 0, level.height - VIEW_HEIGHT);
    cam.setScroll(lerp(cam.scrollX, x, t), lerp(cam.scrollY, y, t));
  }

  // ---------------------------------------------------------------- static scenery

  private drawBackground(level: LevelDef): void {
    this.add.image(0, 0, 'bg_sky').setOrigin(0).setScrollFactor(0).setDepth(DEPTH.back - 3)
      .setDisplaySize(1900, VIEW_HEIGHT);
    const { wall } = this.hooks;
    const foot = (row: Row) => footOf(row, level.groundY - STREET_DEPTH, level.height - VIEW_HEIGHT);
    const width = (factor: number) => level.width * factor + 2600;
    const draw = (kind: string, row: Row, seed: number, bottom: number, tint: number, base: number, depth: number) => {
      const { factor, scale, dark } = row;
      const alleys = this.add.graphics().setScrollFactor(factor).setDepth(depth);
      const buildings = rowOfBuildings(seed, -700, width(factor), scale);
      buildings.forEach(({ building, x, gap }, i) => {
        this.add.image(x, bottom, `${kind}_${building.name}`).setOrigin(0, 1).setScale(scale).setTint(tint)
          .setScrollFactor(factor).setDepth(depth);
        // The gap to the next building gets darker towards the street. It hides where the row behind ends.
        const next = buildings[i + 1]?.building;
        if (!gap || !dark || !next) return;
        const left = x + (building.right + 1) * scale - 2;
        const top = Math.min(building.eaves, next.eaves) * scale;
        alleys.fillGradientStyle(base, base, base, base, 0, 0, 1, 1).fillRect(left, bottom - top, gap + 4, top - dark);
        alleys.fillStyle(base).fillRect(left, bottom - dark - 1, gap + 4, dark + 1);
      });
      this.add.rectangle(-700, bottom - 1, width(factor) + 700, 900, base).setOrigin(0).setScrollFactor(factor).setDepth(depth);
    };
    // Farther rows are smaller, paler and slower.
    for (const { name } of BUILDINGS) this.makeHazy(`bg_distant_${name}`, `bg_far_${name}`, 'rgba(92, 74, 176, 0.62)');
    draw('bg_far', ROWS.far, level.skyline + 2, foot(ROWS.far), 0xffffff, 0x4c3e8c, DEPTH.back - 2.5);
    draw('bg_distant', ROWS.middle, level.skyline + 1, foot(ROWS.middle), wall.skyline, wall.skylineBase, DEPTH.back - 2);
    // Dimmed, so the building in front stands out.
    const near = foot(ROWS.near);
    draw('bg_building', ROWS.near, level.skyline, near + 3, wall.alley, wall.alleyBase, DEPTH.back - 1);
    // From higher up, the pavement in front of the near row can be seen, and more of it in a tall level.
    const rows = 3 + Math.ceil(((level.height - 900) * ROWS.near.factor) / 42);
    for (let i = 0; i < rows; i++) {
      this.add.tileSprite(-700, near + 42 * i, width(ROWS.near.factor) + 700, 43, 'street').setOrigin(0).setTilePosition(600 * i, 0).setTint(wall.alley)
        .setScrollFactor(ROWS.near.factor).setDepth(DEPTH.back - 1);
    }
  }

  private drawLevel(level: LevelDef): void {
    const g = this.add.graphics().setDepth(DEPTH.props);
    const ground = level.solids.find((s) => s.kind === 'ground')!;
    const buildings = level.solids.filter((s) => s.kind === 'building');
    const boxes = level.solids.filter((s) => s.kind === 'crate' || s.kind === 'dumpster');

    // Walls that close the alley at both ends
    for (const x of [-600, level.width]) {
      g.fillStyle(0x3b3049).fillRect(x, 0, 600, level.groundY);
      g.lineStyle(2, 0x332940);
      for (let y = 18, row = 0; y < level.groundY; y += 18, row++) {
        g.lineBetween(x, y, x + 600, y);
        for (let bx = x + (row % 2 ? 22 : 44); bx < x + 600; bx += 44) g.lineBetween(bx, y - 18, bx, y);
      }
      g.fillStyle(0x2b2438).fillRect(x === level.width ? x : -5, 0, 5, level.groundY);
    }

    // Street: two rows of cobblestones, the lower one darker
    g.fillStyle(0x17132a).fillRect(ground.x, ground.y - STREET_DEPTH, ground.w, ground.h);
    this.add.tileSprite(ground.x, ground.y - STREET_DEPTH, ground.w, 43, 'street').setOrigin(0).setDepth(DEPTH.props);
    this.add.tileSprite(ground.x, ground.y - STREET_DEPTH + 42, ground.w, 43, 'street').setOrigin(0).setTilePosition(600, 0)
      .setTint(0x8c86a6).setDepth(DEPTH.props);

    // Drawn over the street, on the line where the ladders and the raccoon stand. Only for solids that block the way:
    // where the raccoon can walk past, no near wall is drawn. Each house shows another piece of the painted wall.
    buildings.forEach((r, i) => this.drawHouse(r, level.groundY + FOOT, i));

    // Shadows under everything that stands still
    const still = this.add.graphics().setDepth(DEPTH.props);
    const shade = (x: number, y: number, w: number) => {
      still.fillStyle(0x0d0a1c, 0.35).fillEllipse(x, y, w + 16, 14);
      still.fillStyle(0x0d0a1c, 0.5).fillEllipse(x, y - 1, w, 8);
    };
    for (const b of boxes) shade(b.x + b.w / 2, b.y + b.h, b.w + (b.kind === 'crate' ? 6 : 0));
    for (const c of level.cans) shade(c.x, c.y, 56 * look.cans);
    for (const c of level.climbables) if (c.kind === 'ladder') shade(c.x, c.bottom, 58 * look.props);

    // Crates and dumpsters. Their painted top face rises a little above the edge you stand on.
    for (const box of boxes) {
      this.add.image(box.x + box.w / 2, box.y + box.h, box.kind).setOrigin(0.5, 1)
        .setDisplaySize(box.w + 2, box.h * 1.13).setDepth(DEPTH.props + 1);
    }

    // Ledges that touch, such as the roof and the ledges beside it, are drawn as one, with ends only at the outside.
    const ledges: { x: number; y: number; end: number }[] = [];
    for (const { x, y, w } of [...level.platforms, ...buildings].sort((a, b) => a.y - b.y || a.x - b.x)) {
      const last = ledges.at(-1);
      if (last && last.y === y && x <= last.end) last.end = Math.max(last.end, x + w);
      else ledges.push({ x, y, end: x + w });
    }
    for (const { x, y, end } of ledges) {
      const s = LEDGE_THICKNESS / 56;
      const cap = 64 * s;
      const top = y - LEDGE_DEPTH;
      // Whole middle pieces only, stretched a little to fit, so the last one is not cut where it meets the end.
      const middle = end - x - 2 * cap;
      const pieces = Math.max(1, Math.round(middle / cap));
      this.add.tileSprite(x + cap, top, middle, LEDGE_THICKNESS, 'platform_thick', 1).setOrigin(0)
        .setTileScale(middle / pieces / 64, s).setDepth(DEPTH.props + 1);
      this.add.image(x, top, 'platform_thick', 0).setOrigin(0).setScale(s).setDepth(DEPTH.props + 1);
      this.add.image(end, top, 'platform_thick', 2).setOrigin(1, 0).setScale(s).setDepth(DEPTH.props + 1);
    }
    // Each rope and ladder is one picture, built from the art row by row (see joins.ts), so it has no joins.
    const shaft = this.pixels('props', 128, 0, 64, 48);
    const knot = this.pixels('rope_end');
    const ladder = {
      top: this.pixels('ladder_top'), rung: this.pixels('props', 192, 25, 64, 27),
      rails: this.pixels('ladder_rails'), feet: this.pixels('ladder_feet'),
    };
    level.climbables.forEach((c, i) => {
      const key = `climb_${i}`;
      if (c.kind === 'rope') {
        // Hangs from an iron plate on the front of the ledge, so the rope itself comes out from behind it.
        const size = ROPE_SCALE * look.props;
        // The last 2 rows of the knot picture are empty. Its last painted row lands 1 row above the bottom.
        const rows = Math.round((c.bottom - c.top) / size) + 1;
        // Row 15 is the middle of the plate; 13.25 px down is the middle of the bricks. Row 33 is the end of the metal collar.
        const plate = c.top + 13.25 - 15 * size * 0.8;
        const collar = Math.round((plate + 33 * size * 0.8 - (c.bottom + size)) / size + rows);
        this.addPicture(key, buildRope(shaft, knot, rows, collar));
        this.add.image(c.x, c.bottom + size, key).setOrigin(0.5, 1).setScale(size).setDepth(DEPTH.props + 0.5);
        this.add.image(c.x, plate, 'rope_mount').setOrigin(0.5, 0).setScale(size * 0.8).setCrop(0, 0, 64, 33)
          .setDepth(DEPTH.props + 1);
      } else {
        // Leans on the ledge: the rails cross its front and end level with its top.
        const size = LADDER_SCALE * look.props;
        const top = c.top - LEDGE_DEPTH - 1;
        const height = c.bottom + FOOT - top;
        // The rails' shadow on the ledge, so the ladder looks fixed to it.
        for (const side of [-1, 1]) {
          this.add.rectangle(c.x + side * 22.5 * size + 3, c.top - LEDGE_DEPTH, 13 * size, LEDGE_THICKNESS, 0x0d0a1c, 0.35)
            .setOrigin(0.5, 0).setDepth(DEPTH.props + 1);
        }
        // Whole rungs only, with the whole ladder stretched a little to fit.
        const rungs = Math.max(1, Math.round((height / size - ladderRows(1)) / 27) + 1);
        this.addPicture(key, buildLadder(ladder, rungs));
        this.add.image(c.x, top, key).setOrigin(0.5, 0).setDisplaySize(64 * size, height).setDepth(DEPTH.props + 1);
      }
    });

    this.addManholes(level);

    this.hintTexts = level.hints.map((h) => ({
      key: h.key,
      text: this.add.text(h.x, h.y, '', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '17px', color: '#fff4dc', align: 'center',
        backgroundColor: '#231d38cc', padding: { x: 10, y: 6 }, resolution: 2, wordWrap: { width: 200 },
      }).setOrigin(0.5, 1).setDepth(DEPTH.props + 3),
    }));
  }

  /** A piece of the painted alley wall, from its roof at r.y to `foot`. The ledges in drawLevel add its roof edge. */
  private drawHouse(r: Rect, foot: number, piece: number): void {
    const contact = this.add.graphics().setDepth(DEPTH.props);
    for (let grow = 8; grow >= 0; grow--) {
      contact.fillStyle(0x0d0a1c, 0.145).fillRect(r.x - grow, foot - 6, r.w + 2 * grow, 6 + 2 + grow * 0.875);
    }
    const { top, street } = WALL_ROWS;
    const scale = (foot - r.y) / (street - top);
    const width = r.w / scale;
    const from = Math.floor(((piece * 0.37) % 1) * Math.max(0, this.textures.get('wall').getSourceImage().width - width));
    this.add.image(r.x - from * scale, r.y - top * scale, 'wall').setOrigin(0).setScale(scale)
      .setCrop(from, top, width, street - top).setTint(HOUSE_TINT).setDepth(DEPTH.props);
    // Both ends: a dark edge where the raccoon stops, a soft shade on the wall, and the wall's shadow on what is behind it.
    const under = r.y - LEDGE_DEPTH + LEDGE_THICKNESS;
    const edge = this.add.graphics().setDepth(DEPTH.props);
    for (const [x, inward] of [[r.x, 1], [r.x + r.w, -1]] as const) {
      const strip = (from: number, alpha: number) =>
        edge.fillStyle(0x0d0a1c, alpha).fillRect(inward > 0 ? x + from : x - from - 1, under, 1, foot - under);
      for (let i = 0; i < 2; i++) strip(i, 0.75);
      for (let i = 2; i < 18; i++) strip(i, 0.4 * (1 - i / 18) ** 1.5);
      for (let i = 1; i <= 16; i++) strip(-i, 0.5 * (1 - i / 17) ** 1.5);
    }
  }

  /** The manholes at both ends of the level, the sign that counts the food, and the cat that lives down there. */
  private addManholes(level: LevelDef): void {
    const size = MANHOLE_SCALE * look.props;
    const font = { fontFamily: 'Trebuchet MS, sans-serif', fontStyle: 'bold', stroke: '#231d38', resolution: 2 };
    const { width, height } = MANHOLE;
    const shut = this.pixels('manhole', 0, 0, width, height);
    this.addPicture('manhole_hole', cutHole(shut, this.pixels('manhole', width, 0, width, height)));
    this.addPicture('manhole_lid', cutLid(shut));
    const manhole = ({ x, y }: { x: number; y: number }, side: 1 | -1) => {
      const body = this.add.image(x, y, 'manhole', 0).setDepth(DEPTH.props + 0.9);
      const glow = this.addLight(x, y - 16 * size, 170 * size, 110 * size, 0.2, 1);
      const lid = this.add.image(x, y, 'manhole_lid').setDepth(DEPTH.props + 0.95);
      return new Manhole(body, lid, glow, 'manhole_hole', x, y + FOOT, size, side);
    };
    this.entry = manhole(level.checkpoints[0], 1);
    this.way = manhole(level.exit, -1); // the sign is on the right

    const { x, y } = level.exit;
    const left = x + SIGN.x * size;
    const top = y + FOOT - SIGN.foot * size;
    this.add.image(left, top, 'manhole_sign').setOrigin(0).setScale(size).setDepth(DEPTH.props + 2);
    this.signText = this.add.text(left + SIGN.textX * size, top + SIGN.textY * size, '', { ...font, fontSize: `${Math.round(15 * look.props)}px`, strokeThickness: 3 })
      .setOrigin(0.5).setDepth(DEPTH.props + 2);
    this.cat = this.add.sprite(x, y, 'cat_peek', 0).setOrigin(0.5, CAT_PAWS / 96).setDepth(DEPTH.player + 1).setVisible(false);
    this.catMark = this.add.text(x, y, '', { ...font, fontSize: '30px', strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(DEPTH.fx).setVisible(false);
    this.iris = this.add.graphics().setDepth(DEPTH.fx + 10);
  }

  /** A soft warm light that is added to what is behind it. */
  private addLight(x: number, y: number, width: number, height: number, alpha: number, depth: number): Phaser.GameObjects.Image {
    if (!this.textures.exists('warm_light')) {
      const texture = this.textures.createCanvas('warm_light', 256, 256)!;
      const light = texture.context.createRadialGradient(128, 128, 0, 128, 128, 128);
      // Many stops on a smooth curve, so the edge cannot be seen.
      for (let r = 0; r <= 10; r++) light.addColorStop(r / 10, `rgba(255, 138, 52, ${(1 - r / 10) ** 2.2})`);
      texture.context.fillStyle = light;
      texture.context.fillRect(0, 0, 256, 256);
      texture.refresh();
    }
    return this.add.image(x, y, 'warm_light').setDisplaySize(width, height).setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.props + depth);
  }

  /** The raccoon with light fur, for the colors that a tint on the gray picture cannot reach. */
  private makeLightRaccoon(): void {
    const from = this.textures.get('raccoon');
    const source = from.getSourceImage() as HTMLImageElement;
    const texture = this.textures.createCanvas('raccoon_light', source.width, source.height)!;
    texture.context.drawImage(source, 0, 0);
    const image = texture.context.getImageData(0, 0, source.width, source.height);
    lighten(image.data);
    texture.context.putImageData(image, 0, 0);
    texture.refresh();
    for (const name of from.getFrameNames()) {
      const { cutX, cutY, cutWidth, cutHeight } = from.get(name);
      texture.add(Number(name), 0, cutX, cutY, cutWidth, cutHeight);
    }
  }

  /** A copy of a picture with a color laid over it, as if there is air in front of it. */
  private makeHazy(from: string, to: string, haze: string): void {
    if (this.textures.exists(to)) return;
    const source = this.textures.get(from).getSourceImage() as HTMLImageElement;
    const texture = this.textures.createCanvas(to, source.width, source.height)!;
    const { context } = texture;
    context.drawImage(source, 0, 0);
    context.globalCompositeOperation = 'source-atop';
    context.fillStyle = haze;
    context.fillRect(0, 0, source.width, source.height);
    texture.refresh();
  }

  /** The pixels of a loaded picture, or of a part of it. */
  private pixels(key: string, x = 0, y = 0, width?: number, height?: number): Pixels {
    const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
    const out = blank(width ?? source.width, height ?? source.height);
    const canvas = document.createElement('canvas');
    canvas.width = out.width;
    canvas.height = out.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(source, -x, -y);
    const { data } = context.getImageData(0, 0, out.width, out.height);
    data.forEach((v, i) => { out.data[i] = i % 4 === 3 ? v : (v * data[i | 3]) / 255; });
    return out;
  }

  private addPicture(key: string, { width, height, data }: Pixels): void {
    if (this.textures.exists(key)) this.textures.remove(key);
    const texture = this.textures.createCanvas(key, width, height)!;
    const image = texture.context.createImageData(width, height);
    data.forEach((v, i) => { image.data[i] = i % 4 === 3 ? v : data[i | 3] ? (v * 255) / data[i | 3] : 0; });
    texture.context.putImageData(image, 0, 0);
    texture.refresh();
  }
}

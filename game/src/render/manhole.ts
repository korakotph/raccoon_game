import type Phaser from 'phaser';
import { blank, type Pixels } from './joins';

/** One frame of manhole.png: frame 0 shut, frame 1 open. `middle` and `foot` are the point on the street. */
export const MANHOLE = { width: 232, height: 80, middle: 132, foot: 77 };
/** The hole in frame 1, up to the inner edge of its iron ring. */
const HOLE = { x: MANHOLE.middle, y: 59.5, rx: 39, ry: 10.5 };
/** The hole and the inner edge of the ring. */
const INNER_EDGE = { ...HOLE, rx: HOLE.rx + 3.5, ry: HOLE.ry + 2.5 };
/** The lid in frame 0. It is as wide as the ring it lies in. */
const LID = { x: MANHOLE.middle, y: 58.5, rx: 42.5, ry: 11, thick: 3 };
/** Where the open lid lies: this far beside the hole, and this much lower, because it is on the street and not on the ring. */
const ASIDE = { x: 88, y: 4.5 };
const SLIDE_MS = 260;

const within = (x: number, y: number, e: { x: number; y: number; rx: number; ry: number }) =>
  ((x + 0.5 - e.x) / e.rx) ** 2 + ((y + 0.5 - e.y) / e.ry) ** 2 < 1;

/** The ring and the hole without the lid: what the open picture has where the shut one is, and the glow over it. */
export function cutHole(shut: Pixels, open: Pixels): Pixels {
  const out = blank(open.width, open.height);
  for (let y = 0; y < open.height; y++) {
    for (let x = 0; x < open.width; x++) {
      const i = (y * open.width + x) * 4;
      const glow = y < HOLE.y && Math.abs(x - HOLE.x) < 30;
      // No more solid than the shut picture there, or the edge of the painted lid stays next to the ring.
      const keep = glow ? 1 : Math.min(1, shut.data[i + 3] / (open.data[i + 3] || 1));
      for (let c = 0; c < 4; c++) out.data[i + c] = open.data[i + c] * keep;
    }
  }
  return soften(out);
}

/** Takes the stair steps off the inner edge of the painted ring. Its outer edge stays sharp. */
function soften(from: Pixels): Pixels {
  const out = blank(from.width, from.height);
  const row = from.width * 4;
  out.data.set(from.data);
  for (let i = row + 4; i < from.data.length - row - 4; i++) {
    if (!within((i % row) >> 2, Math.floor(i / row), INNER_EDGE)) continue;
    let sum = 0;
    for (const [step, weight] of [[-row, 1], [0, 2], [row, 1]]) {
      sum += weight * (from.data[i + step - 4] + 2 * from.data[i + step] + from.data[i + step + 4]);
    }
    out.data[i] = sum / 16;
  }
  return out;
}

/** The lid by itself, cut out of the shut picture, with the thickness and the shadow it has on the street. */
export function cutLid(shut: Pixels): Pixels {
  const out = blank(shut.width, shut.height);
  for (let y = 0; y < shut.height; y++) {
    for (let x = 0; x < shut.width; x++) {
      const i = (y * shut.width + x) * 4;
      if (within(x, y, LID)) out.data.set(shut.data.subarray(i, i + 4), i);
      else if (y > LID.y && within(x, y - LID.thick, LID)) out.data.set([36, 32, 44, 255], i);
      else if (within(x, y, { ...LID, y: LID.y + LID.thick + 1.5, rx: LID.rx + 3 })) out.data[i + 3] = 110;
    }
  }
  return out;
}

/** A manhole in the street: the start or the end of a level. The lid slides off and lies on the street beside it. */
export class Manhole {
  open = false;
  private slid = 0;
  private hole: Phaser.Display.Masks.GeometryMask;

  /** `x`, `foot`: its point on the street. `glow` is the light over the open hole. `side`: 1 when the lid goes to the right, -1 to the left. */
  constructor(
    private body: Phaser.GameObjects.Image, private lid: Phaser.GameObjects.Image, private glow: Phaser.GameObjects.Image,
    private holeKey: string, readonly x: number, private foot: number, private size: number, private side: 1 | -1,
  ) {
    for (const image of [body, lid]) {
      image.setOrigin(MANHOLE.middle / MANHOLE.width, MANHOLE.foot / MANHOLE.height).setPosition(x, foot).setScale(size);
    }
    // All above the middle of the hole, and the front half of the hole. The front of the ring hides the rest.
    const y = foot - (MANHOLE.foot - HOLE.y) * size;
    const shape = body.scene.make.graphics({}, false).fillStyle(0xffffff);
    shape.fillRect(x - 400, y - 600, 800, 600).fillEllipse(x, y, HOLE.rx * 2 * size, HOLE.ry * 2 * size, 48);
    this.hole = shape.createGeometryMask();
    this.setOpen(false, true);
  }

  /** Returns true when this changes it. The lid takes a moment to slide, or none with `now`. */
  setOpen(open: boolean, now = false): boolean {
    const changed = open !== this.open;
    if (!changed && !now) return false;
    this.open = open;
    this.glow.setVisible(open);
    const { tweens } = this.body.scene;
    tweens.killTweensOf([this, this.body]);
    this.body.setX(this.x);
    if (now) this.slide(open ? 1 : 0);
    else {
      tweens.addCounter({
        from: this.slid, to: open ? 1 : 0, duration: SLIDE_MS, ease: 'Sine.easeInOut',
        onUpdate: (tween) => { if (this.open === open) this.slide(tween.getValue() ?? 0); },
      });
    }
    return changed;
  }

  /** 0 is in the ring, 1 is on the street. */
  private slide(slid: number): void {
    this.slid = slid;
    if (slid > 0) this.body.setTexture(this.holeKey);
    else this.body.setTexture('manhole', 0);
    this.lid.setVisible(slid > 0).setPosition(
      this.x + this.side * ASIDE.x * this.size * slid, this.foot + ASIDE.y * this.size * Math.max(0, slid * 2 - 1),
    );
  }

  /** Shows only what is above the street or inside the hole. */
  hide(sprite: Phaser.GameObjects.Sprite): void {
    sprite.setMask(this.hole);
  }

  /** Where the front edge of the hole is, for things that hold on to it. */
  get edge(): number {
    return this.foot - (MANHOLE.foot - HOLE.y - HOLE.ry) * this.size;
  }

  rattle(): void {
    const { tweens } = this.body.scene;
    tweens.killTweensOf(this.body);
    this.body.setX(this.x);
    tweens.add({
      targets: this.body, x: { from: this.x - 2, to: this.x + 2 }, duration: 45, yoyo: true, repeat: 3,
      onComplete: () => this.body.setX(this.x),
    });
  }
}

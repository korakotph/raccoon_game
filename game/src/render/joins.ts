/**
 * Builds each whole rope and ladder as one picture, row by row, so no join can show at any zoom or camera position.
 * Works on plain pixels, without Phaser. Colors are premultiplied by alpha, so blends keep a clean outline.
 */
export interface Pixels {
  width: number;
  height: number;
  /** r, g, b, a for each pixel, 0-255, r, g and b premultiplied. */
  data: Float32Array;
}

export const blank = (width: number, height: number): Pixels => ({ width, height, data: new Float32Array(width * height * 4) });

/** Copies columns [x0, x1) of one row, mixed with what is already there: 1 replaces it, 0 keeps it. */
function copyRow(to: Pixels, toY: number, from: Pixels, fromY: number, mix = 1, x0 = 0, x1 = to.width): void {
  if (toY < 0 || toY >= to.height || fromY < 0 || fromY >= from.height) return;
  for (let i = x0 * 4; i < x1 * 4; i++) {
    const t = toY * to.width * 4 + i;
    to.data[t] += (from.data[fromY * from.width * 4 + i] - to.data[t]) * mix;
  }
}

/** Rows over which one piece turns into the next. */
const BLEND = 4;
/** The strands of the shaft repeat cleanly between these rows. The whole picture (48 rows) does not repeat cleanly. */
const LOOP = { start: 8, rows: 20 };
/**
 * Rows of the end picture: row `from` lies level with row `shaft` of the shaft, so that
 * one whole strand of the shaft fills the dip in the knot. From `body` down it is all knot.
 */
const KNOT = { from: 12, shaft: 20, body: 22 };
/** Columns of the shaft, with its outline. */
const SHAFT = [24, 39];
/** Upper edge of the knot where the shaft goes in behind it: the end picture row for each shaft column. */
const KNOT_EDGE = [17.5, 17.5, 17.6, 17.6, 17.7, 18.1, 18.6, 19.5, 20.5, 21.5, 21.5, 20.5, 19.5, 18.5, 17.6];
/** How far the shadow of the knot, or of the collar at the top, reaches along the shaft. */
const SHADOW = 4;
/** Under the collar the rope is pulled in to this share of its width, and is full again after `rows`. */
const COLLAR = { width: 0.68, rows: 12 };

/**
 * A rope of the given number of rows. The knot is at the bottom.
 * The shaft keeps its full width and its twist until it disappears behind the front of the knot.
 * `collar` is the row where the rope comes out of the metal collar at the top.
 */
export function buildRope(shaft: Pixels, end: Pixels, rows: number, collar = -COLLAR.rows): Pixels {
  const out = blank(shaft.width, rows);
  const join = rows - end.height + KNOT.from;
  for (let y = 0; y < join; y++) {
    const at = (((y - join + KNOT.shaft - LOOP.start) % LOOP.rows) + LOOP.rows) % LOOP.rows;
    copyRow(out, y, shaft, LOOP.start + at);
    // The first rows of each loop fade in over the rows that follow the last loop.
    if (at < BLEND) copyRow(out, y, shaft, LOOP.start + LOOP.rows + at, 1 - (at + 1) / (BLEND + 1));
  }
  for (let row = KNOT.from; row < end.height; row++) {
    const y = join + row - KNOT.from;
    if (row > KNOT.body) {
      copyRow(out, y, end, row);
      continue;
    }
    copyRow(out, y, shaft, KNOT.shaft + row - KNOT.from);
    // Beside the shaft there is only the knot. In front of it, the knot starts at its painted upper edge.
    if (row >= KNOT.body - 6) {
      copyRow(out, y, end, row, 1, 0, SHAFT[0]);
      copyRow(out, y, end, row, 1, SHAFT[1], out.width);
    }
    for (let x = SHAFT[0]; x < SHAFT[1]; x++) {
      const above = KNOT_EDGE[x - SHAFT[0]] - row;
      if (above > 0 && above < SHADOW) darken(out, x, y, (1 - above / SHADOW));
      copyRow(out, y, end, row, Math.min(1, Math.max(0, 0.5 - above)), x, x + 1);
    }
  }
  for (let y = 0; y < Math.min(join, collar + COLLAR.rows); y++) {
    const t = Math.max(0, (y - collar) / COLLAR.rows);
    squeeze(out, y, COLLAR.width + (1 - COLLAR.width) * Math.sin((t * Math.PI) / 2));
    const shade = 1 - Math.max(0, y - collar) / SHADOW;
    if (shade > 0) for (let x = 0; x < out.width; x++) darken(out, x, y, shade);
  }
  return out;
}

/** Shadow at full strength takes this share of red, green and blue away, so the rope stays warm like the painted shadows. */
const SHADE = [0.3, 0.48, 0.7];

function darken(p: Pixels, x: number, y: number, by: number): void {
  const t = (y * p.width + x) * 4;
  for (let c = 0; c < 3; c++) p.data[t + c] *= 1 - by * SHADE[c];
}

/** Makes one row of the shaft narrower around its middle. */
function squeeze(p: Pixels, y: number, width: number): void {
  const row = blank(p.width, 1);
  copyRow(row, 0, p, y);
  const middle = (SHAFT[0] + SHAFT[1] - 1) / 2;
  for (let x = 0; x < p.width; x++) {
    const from = middle + (x - middle) / width;
    const left = Math.floor(from);
    for (let c = 0; c < 4; c++) {
      const value = (i: number) => (i >= 0 && i < p.width ? row.data[i * 4 + c] : 0);
      p.data[(y * p.width + x) * 4 + c] = value(left) + (value(left + 1) - value(left)) * (from - left);
    }
  }
}

export interface LadderArt { top: Pixels; rung: Pixels; rails: Pixels; feet: Pixels }
/** Rows of the top picture: the first painted one, and where its rounded end becomes a plain rail. */
const TOP = { first: 3, plain: 7 };
/** Rows of the feet picture: where the plain rail starts to round off, and the end. */
const FEET = { round: 17, end: 23 };
/** Rows of the rung picture that hold the rung and its outline: the rest is plain rail. The last row belongs to the next rung. */
const RUNG = { outline: 26, last: 12 };
/** Columns of the two rails, up to where the rungs start. */
const RAILS = [[0, 11], [53, 64]];
/** Plain rail above the first rung and below the last one, with the rounded end. */
export const POST = 34;

export const ladderRows = (rungs: number): number => 2 * POST + (rungs - 1) * 27 + RUNG.last + 1;

/** A ladder from its top end to its feet. Both rails are one unbroken strip of rail art; only rungs are laid on them. */
export function buildLadder({ top, rung, rails, feet }: LadderArt, rungs: number): Pixels {
  const rows = ladderRows(rungs);
  const out = blank(rails.width, rows);
  // The rail art repeats cleanly every 16 rows.
  const rail = (y: number) => y % rails.height;
  for (let y = 0; y < rows; y++) copyRow(out, y, rails, rail(y));
  for (let n = 0; n < rungs; n++) {
    for (let y = -1; y <= RUNG.last; y++) {
      copyRow(out, POST + n * 27 + y, rung, y < 0 ? RUNG.outline : y, 1, RAILS[0][1], RAILS[1][0]);
    }
  }
  // Rounded ends: the shape of the painted ends, with the wood running on and getting darker step by step.
  const round = (y: number, art: Pixels, row: number, dark: number) => {
    const wood = blank(out.width, 1);
    copyRow(wood, 0, out, y);
    for (let x = 0; x < out.width; x++) {
      const [w, a] = [x * 4, (row * art.width + x) * 4];
      const t = (y * out.width + x) * 4;
      const alpha = art.data[a + 3];
      const cover = wood.data[w + 3] ? alpha / wood.data[w + 3] : 0;
      for (let c = 0; c < 3; c++) out.data[t + c] = wood.data[w + c] * cover * (1 - dark) + art.data[a + c] * dark;
      out.data[t + 3] = wood.data[w + 3] ? alpha : alpha * dark;
    }
  };
  const caps = TOP.plain - TOP.first;
  for (let i = 0; i < caps; i++) round(i, top, TOP.first + i, 1 - i / caps);
  const start = rows - (FEET.end - FEET.round);
  for (let i = 0; i < FEET.end - FEET.round; i++) round(start + i, feet, FEET.round + i, (i + 1) / (FEET.end - FEET.round));
  return out;
}

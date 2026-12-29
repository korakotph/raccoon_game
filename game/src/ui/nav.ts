export interface Box { left: number; top: number; right: number; bottom: number }

const DIRECTIONS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
export const isArrow = (code: string): boolean => Object.hasOwn(DIRECTIONS, code);

/** The box that an arrow key goes to: the nearest one that way, and rather straight ahead than sideways. -1 when there is none. */
export function nextBox(from: Box, boxes: Box[], arrow: string): number {
  const [dx, dy] = DIRECTIONS[arrow];
  let best = -1;
  let bestCost = Infinity;
  boxes.forEach((to, i) => {
    // The free space ahead. Boxes that start before this one ends are not ahead.
    const ahead = dx > 0 ? to.left - from.right : dx < 0 ? from.left - to.right : dy > 0 ? to.top - from.bottom : from.top - to.bottom;
    if (ahead < -2) return;
    const [a0, a1, b0, b1] = dx ? [from.top, from.bottom, to.top, to.bottom] : [from.left, from.right, to.left, to.right];
    const apart = Math.max(0, b0 - a1, a0 - b1); // 0 when they overlap
    const offset = Math.abs((a0 + a1) / 2 - (b0 + b1) / 2);
    const cost = ahead + apart * 4 + offset * 0.5;
    if (cost < bestCost) [best, bestCost] = [i, cost];
  });
  return best;
}

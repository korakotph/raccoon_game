import { expect, it } from 'vitest';
import { nextBox } from '../src/ui/nav';

// The level page: 4 rows of 5, and a back button under the middle.
const boxes = Array.from({ length: 20 }, (_, i) => {
  const left = (i % 5) * 140;
  const top = Math.floor(i / 5) * 68;
  return { left, top, right: left + 128, bottom: top + 64 };
});
boxes.push({ left: 265, top: 280, right: 423, bottom: 332 });
const go = (from: number, arrow: string) => nextBox(boxes[from], boxes, arrow);

it('moves one slot at a time, and stops at the edges', () => {
  expect([go(0, 'ArrowRight'), go(0, 'ArrowDown'), go(6, 'ArrowUp'), go(6, 'ArrowLeft')]).toEqual([1, 5, 1, 5]);
  expect([go(0, 'ArrowLeft'), go(4, 'ArrowRight'), go(2, 'ArrowUp'), go(20, 'ArrowDown')]).toEqual([-1, -1, -1, -1]);
});

it('reaches the back button from the whole last row, and returns to the middle', () => {
  for (let i = 15; i < 20; i++) expect(go(i, 'ArrowDown')).toBe(20);
  expect(go(20, 'ArrowUp')).toBe(17);
});

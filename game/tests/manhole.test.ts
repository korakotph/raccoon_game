import { describe, expect, it } from 'vitest';
import { cutHole, cutLid, MANHOLE } from '../src/render/manhole';
import { CIRCLED, enterPose, EXIT_SCENE, exitPose, GONE, irisRadius } from '../src/render/manholeScene';
import { ENTER_TIME } from '../src/sim/config';

it('jumps out of the hole, over the lid, and ends on the street where the player takes over', () => {
  expect(enterPose(0)).toMatchObject({ inHole: true, open: true });
  expect(enterPose(0).height).toBeLessThan(-90);
  expect(enterPose(0.55)).toMatchObject({ inHole: false, open: true });
  expect(enterPose(0.55).height).toBeGreaterThan(50);
  expect(enterPose(ENTER_TIME)).toEqual({ height: 0, inHole: false, open: false });
  // Never through the shut lid, and no visible leap in the picture.
  for (let t = 0; t < ENTER_TIME; t += 1 / 60) {
    const pose = enterPose(t);
    if (!pose.open) expect(pose.height).toBeGreaterThanOrEqual(0);
    expect(Math.abs(enterPose(t + 1 / 60).height - pose.height)).toBeLessThan(17);
  }
});

it('raccoon in, circle, cat up, cat down, circle shut, in that order', () => {
  expect(exitPose(0)).toMatchObject({ height: 0, inHole: false, walk: 0, circle: 0, iris: 1, cat: 0, open: true, gone: false });
  // 1. Fully down before it is hidden, while the whole picture is still visible.
  const jumped = exitPose(GONE - 1e-6);
  expect(jumped).toMatchObject({ inHole: true, walk: 1, gone: false });
  expect(jumped.height).toBeLessThan(-90);
  expect(jumped.circle).toBeCloseTo(0);
  expect(exitPose(CIRCLED)).toMatchObject({ gone: true, circle: 1, iris: 1, cat: 0, open: true }); // 2. only the hole
  expect(exitPose(2.3)).toMatchObject({ cat: 1, shocked: false }); // 3.
  expect(exitPose(3)).toMatchObject({ cat: 1, shocked: true, open: true });
  expect(exitPose(3.5)).toMatchObject({ cat: 0, open: true, iris: 1 }); // 4.
  expect(exitPose(EXIT_SCENE)).toMatchObject({ cat: 0, open: false, iris: 0 }); // 5.
  for (let t = 0; t < EXIT_SCENE; t += 1 / 60) {
    const pose = exitPose(t);
    if (pose.circle > 0) expect(pose.gone).toBe(true); // never in the circle
    if (pose.cat > 0) expect(pose).toMatchObject({ circle: 1, iris: 1, open: true });
    if (pose.height < 0) expect(pose.inHole).toBe(true);
  }
});

it('shrinks the circle steadily from the whole view to nothing', () => {
  const radius = (t: number) => irisRadius(exitPose(t), 1200, 90);
  expect(radius(0)).toBe(1200);
  expect(radius(CIRCLED)).toBeCloseTo(90);
  expect(radius(EXIT_SCENE)).toBe(0);
  for (let t = 0; t < EXIT_SCENE; t += 1 / 60) expect(radius(t + 1 / 60)).toBeLessThanOrEqual(radius(t) + 1e-9);
});

describe('the pictures cut out of manhole.png', () => {
  const { width, height, middle: m } = MANHOLE;
  const filled = (value: number) => ({ width, height, data: new Float32Array(width * height * 4).fill(value) });
  const at = (p: { data: Float32Array }, x: number, y: number) => p.data[(y * width + x) * 4 + 3];

  it('leaves the lid out of the open hole', () => {
    const shut = filled(0);
    for (let y = 47; y < 78; y++) for (let x = m - 45; x < m + 46; x++) shut.data[(y * width + x) * 4 + 3] = 255;
    shut.data[(60 * width + m - 50) * 4 + 3] = 5;
    const hole = cutHole(shut, filled(200));
    expect(at(hole, m - 50, 60)).toBeCloseTo(5);
    expect([at(hole, m, 60), at(hole, m, 40), at(hole, m - 70, 60), at(hole, m - 40, 20)]).toEqual([200, 200, 0, 0]);
  });

  it('gives a lid as wide as the hole, with its thickness and shadow under it', () => {
    const lid = cutLid(filled(200));
    expect([at(lid, m, 58), at(lid, m, 71), at(lid, m, 73), at(lid, m, 78), at(lid, m - 60, 58)]).toEqual([200, 255, 110, 0, 0]);
  });
});

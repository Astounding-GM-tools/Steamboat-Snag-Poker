import { describe, expect, it } from 'vitest';
import { townRoute, type Berth, type Town } from './crossing';
import type { Pt } from './route';

// A straight river along y = 0, upstream to the right; berths on the bank (y = 100), one on the far side.
const course: Pt[] = Array.from({ length: 301 }, (_, i): Pt => [i * 10, 0]);
const town: Town = { nodes: { low: ['a', 'b', 'ferry'], mid: ['c'], high: ['d'] }, links: [['ferry', 'far']] };
const berth = (x: number, y = 100): Berth => ({ moored: [x, y], out: [0, -Math.sign(y)] });
const berths: Record<string, Berth> = { a: berth(400), b: berth(700), ferry: berth(300), far: berth(300, -100), c: berth(1550), d: berth(2450) };
const near = (line: Pt[], q: Pt, r = 60) => line.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r);
const route = (from: string, to: string) => townRoute(town, from, to, berths, course, [-1, 0])!;

/** The sharpest turn along a line, walked at an even 20 px (degrees). */
function sharpest(line: Pt[]): number {
  const even: Pt[] = [line[0]];
  for (const p of line) if (Math.hypot(p[0] - even.at(-1)![0], p[1] - even.at(-1)![1]) >= 20) even.push(p);
  let worst = 0;
  for (let i = 2; i < even.length; i++) {
    const h1 = Math.atan2(even[i - 1][1] - even[i - 2][1], even[i - 1][0] - even[i - 2][0]);
    const h2 = Math.atan2(even[i][1] - even[i - 1][1], even[i][0] - even[i - 1][0]);
    worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1))));
  }
  return (worst * 180) / Math.PI;
}

describe('a way across town', () => {
  it('runs from berth to berth, along the river between', () => {
    const r = route('a', 'd');
    expect(r[0]).toEqual(berths.a.moored);
    expect(r.at(-1)).toEqual(berths.d.moored);
    expect(near(r, [1500, 0])).toBe(true);
  });

  it('never turns back on herself, up the river or down', () => {
    for (const [from, to] of [['a', 'd'], ['d', 'a'], ['c', 'b'], ['b', 'c']]) expect(sharpest(route(from, to)), `${from} to ${to}`).toBeLessThan(35);
  });

  it('keeps a short trip short', () => {
    expect(near(route('a', 'b'), [1500, 0])).toBe(false);
  });

  it('reaches a far landing only by its ferry', () => {
    const r = route('far', 'c');
    expect(r[0]).toEqual(berths.far.moored);
    expect(near(r, berths.ferry.moored)).toBe(true);
    expect(r.at(-1)).toEqual(berths.c.moored);
  });

  it('has no way for a place outside the town', () => {
    expect(townRoute(town, 'a', 'elsewhere', berths, course, [-1, 0])).toBeNull();
  });
});

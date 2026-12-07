import { describe, expect, it } from 'vitest';
import { townRoute, type Berth, type Town } from './crossing';
import type { Pt } from './route';

// A straight river along y = 0, upstream to the right; three nodes on it, berths on the bank (y = 100).
const course: Pt[] = Array.from({ length: 301 }, (_, i): Pt => [i * 10, 0]);
const town: Town = { nodes: { low: ['a', 'b', 'ferry'], mid: ['c'], high: ['d'] }, links: [['ferry', 'far']] };
const nodes: Record<string, Pt> = { low: [500, 0], mid: [1500, 0], high: [2500, 0] };
const berth = (x: number, y = 100): Berth => ({ moored: [x, y], out: [0, -Math.sign(y)] });
const berths: Record<string, Berth> = { a: berth(400), b: berth(650), ferry: berth(300), far: berth(300, -100), c: berth(1550), d: berth(2450) };
const near = (line: Pt[], q: Pt, r = 60) => line.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r);
const route = (from: string, to: string) => townRoute(town, from, to, berths, nodes, course, [-1, 0])!;

describe('a way across town, by its nodes', () => {
  it('runs from berth to berth, along the river through the nodes between', () => {
    const r = route('a', 'd');
    expect(r[0]).toEqual(berths.a.moored);
    expect(r.at(-1)).toEqual(berths.d.moored);
    for (const n of ['low', 'mid', 'high']) expect(near(r, nodes[n]), n).toBe(true);
  });

  it('keeps a trip between two places of one node to that node', () => {
    const r = route('a', 'b');
    expect(near(r, nodes.low)).toBe(true);
    expect(near(r, nodes.mid)).toBe(false);
  });

  it('reaches a far landing only by its ferry', () => {
    const r = route('far', 'c');
    expect(r[0]).toEqual(berths.far.moored);
    expect(near(r, berths.ferry.moored)).toBe(true);
    expect(r.at(-1)).toEqual(berths.c.moored);
  });

  it('has no way for a place outside the town', () => {
    expect(townRoute(town, 'a', 'elsewhere', berths, nodes, course, [-1, 0])).toBeNull();
  });
});

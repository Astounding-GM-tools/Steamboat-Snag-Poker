import { describe, expect, it } from 'vitest';
import { townRoute, type Berth, type Town } from './crossing';
import { steer, STEER, turnsBetween, type Frame, type Pose } from './steer';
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

// The same town, berths lying as they do (bow on the bank, angled down the river), and an anchorage out in the stream.
const lying = (x: number, y = 100): Berth => ({ moored: [x, y], out: [-Math.sin(0.35), -Math.sign(y) * Math.cos(0.35)] });
const moorings: Record<string, Berth> = { a: lying(400), b: lying(700), ferry: lying(300), far: lying(300, -100), c: lying(1550), d: lying(2450), anchorage: { moored: [1000, 30], out: [0, -1] } };
const harbour: Town = { ...town, nodes: { ...town.nodes, low: [...town.nodes.low, 'anchorage'] }, anchored: ['anchorage'] };
const lies = (name: string): Pose => (name === 'anchorage' ? { p: moorings[name].moored, heading: 0 } : { p: moorings[name].moored, heading: Math.atan2(-moorings[name].out[1], -moorings[name].out[0]) });
const sail = (from: string, to: string) => steer(townRoute(harbour, from, to, moorings, course, [-1, 0])!, lies(from), lies(to), [-1, 0], from === 'anchorage' ? 'anchor' : 'berth');
const pairs = Object.keys(moorings).flatMap((from) => Object.keys(moorings).filter((to) => to !== from).map((to) => [from, to]));
const settled = Math.round(STEER.settle / STEER.dt);

/** Her way over the ground between frames (px/s): how fast, how much of it across her heading, and how much along it. */
function motion(frames: Frame[]) {
  return frames.slice(1).map((f, i) => {
    const vx = (f.p[0] - frames[i].p[0]) / STEER.dt, vy = (f.p[1] - frames[i].p[1]) / STEER.dt;
    const [hx, hy] = [Math.cos(f.heading), Math.sin(f.heading)];
    return { speed: Math.hypot(vx, vy), across: Math.abs(-hy * vx + hx * vy), along: hx * vx + hy * vy };
  });
}

describe('her crossing, steered', () => {
  it('never slides sideways: she goes the way her bow or stern points, set down only by the current', () => {
    for (const [from, to] of pairs) {
      for (const m of motion(sail(from, to))) {
        expect(m.across, `${from} to ${to}`).toBeLessThanOrEqual(STEER.current + 0.5);
        if (m.speed > 30) expect((Math.asin(Math.min(1, m.across / m.speed)) * 180) / Math.PI, `${from} to ${to}`).toBeLessThan(12);
      }
    }
  });

  it('turns only as she can, with way on her', () => {
    for (const [from, to] of pairs) {
      const frames = sail(from, to).slice(0, -settled);
      for (let i = 1; i < frames.length; i++) {
        const swing = Math.abs(Math.atan2(Math.sin(frames[i].heading - frames[i - 1].heading), Math.cos(frames[i].heading - frames[i - 1].heading)));
        expect(swing, `${from} to ${to}`).toBeLessThanOrEqual(STEER.maxTurn * STEER.dt + 1e-9);
      }
    }
  });

  it('backs off a berth stern first, then goes ahead and never astern again', () => {
    for (const [from, to] of pairs.filter(([f]) => f !== 'anchorage')) {
      const m = motion(sail(from, to));
      const first = m.findIndex((x) => x.speed > 5);
      expect(m[first].along, `${from} to ${to}`).toBeLessThan(0);
      const ahead = m.findIndex((x) => x.along > 20);
      expect(m.slice(ahead).every((x) => x.along > -STEER.current), `${from} to ${to}`).toBe(true);
    }
  });

  it('steams away from an anchorage bow first', () => {
    for (const to of Object.keys(moorings).filter((n) => n !== 'anchorage')) expect(motion(sail('anchorage', to)).every((x) => x.along > -STEER.current)).toBe(true);
  });

  it('comes in bow first and lies as she lies there, with only the last of it taken up making fast', () => {
    for (const [from, to] of pairs) {
      const frames = sail(from, to);
      const end = lies(to), last = frames.at(-1)!, before = frames.at(-1 - settled)!;
      expect(last.p).toEqual(end.p);
      expect(last.heading).toBe(end.heading);
      expect(Math.hypot(before.p[0] - end.p[0], before.p[1] - end.p[1]), `${from} to ${to}`).toBeLessThan(3);
      expect(Math.abs(Math.atan2(Math.sin(before.heading - end.heading), Math.cos(before.heading - end.heading))), `${from} to ${to}`).toBeLessThan(0.1);
    }
  });

  it('keeps her pace: the long way takes longer, at about her cruising speed', () => {
    const [short, long] = [sail('a', 'b').length, sail('a', 'd').length].map((n) => n * STEER.dt);
    expect(long).toBeGreaterThan(short);
    expect(long).toBeLessThan((2050 / STEER.cruise) * 1.6);
    expect(long).toBeGreaterThan(2050 / STEER.cruise);
  });

  it('is the same crossing every time', () => {
    expect(sail('d', 'anchorage')).toEqual(sail('d', 'anchorage'));
  });

  it('plans her turns on circles that come out where they should, however the two poses lie', () => {
    for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const line = turnsBetween({ p: [0, 0], heading: 0 }, { p: [50, 20], heading }, 70);
      const [a, b] = [line.at(-2)!, line.at(-1)!];
      expect(b).toEqual([50, 20]);
      expect(Math.abs(Math.atan2(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) - heading), Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - heading)))).toBeLessThan(0.15);
    }
  });
});

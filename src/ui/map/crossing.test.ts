import { describe, expect, it } from 'vitest';
import { streamRoute, townRoute, type Berth, type Town } from './crossing';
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
const sail = (from: string, to: string) =>
  steer(townRoute(harbour, from, to, moorings, course, [-1, 0])!, lies(from), lies(to), [-1, 0], { start: from === 'anchorage' ? 'anchor' : 'berth', anchorAt: to === 'anchorage' });
const pairs = Object.keys(moorings).flatMap((from) => Object.keys(moorings).filter((to) => to !== from).map((to) => [from, to]));
const settled = Math.round(STEER.settle / STEER.dt);
const L = STEER.length;

/** Her way over the ground between frames (px/s): how fast, how much of it across her heading and along it, and how fast she turns. */
function motion(frames: Frame[]) {
  return frames.slice(1).map((f, i) => {
    const vx = (f.p[0] - frames[i].p[0]) / STEER.dt, vy = (f.p[1] - frames[i].p[1]) / STEER.dt;
    const [hx, hy] = [Math.cos(f.heading), Math.sin(f.heading)];
    const turn = Math.abs(Math.atan2(Math.sin(f.heading - frames[i].heading), Math.cos(f.heading - frames[i].heading))) / STEER.dt;
    return { speed: Math.hypot(vx, vy), across: Math.abs(-hy * vx + hx * vy), along: hx * vx + hy * vy, turn, anchored: !!f.anchor };
  });
}

describe('her crossing, steered', () => {
  it('never slides sideways: only the current sets her across her length, and her stern swinging round her pivot', () => {
    for (const [from, to] of pairs) {
      const m = motion(sail(from, to)).slice(0, -settled).filter((x) => !x.anchored);
      for (const x of m) expect(x.across, `${from} to ${to}`).toBeLessThanOrEqual(STEER.current + x.turn * STEER.pivot * L + 0.5);
    }
  });

  it('turns only as she can, with way on her', () => {
    for (const [from, to] of pairs) for (const x of motion(sail(from, to)).slice(0, -settled)) expect(x.turn, `${from} to ${to}`).toBeLessThanOrEqual(STEER.maxTurn + 1e-6);
  });

  it('backs off a berth stern first, set down the river by the current, then goes ahead and never astern again', () => {
    for (const [from, to] of pairs.filter(([f]) => f !== 'anchorage')) {
      const frames = sail(from, to), m = motion(frames);
      const first = m.findIndex((x) => x.speed > 5);
      expect(m[first].along, `${from} to ${to}`).toBeLessThan(0);
      const ahead = m.findIndex((x) => x.along > 20);
      expect(m.slice(ahead).every((x) => x.along > -STEER.current), `${from} to ${to}`).toBe(true);
      // (The river runs down to the left: backing out, she's carried further that way than she'd go in still water.)
      const still = steer(townRoute(harbour, from, to, moorings, course, [-1, 0])!, lies(from), lies(to), [0, 0], { anchorAt: to === 'anchorage' });
      const backed = Math.min(...[frames, still].map((fs) => fs.findIndex((f) => f.wheel === 'ahead')));
      expect(frames[backed].p[0], `${from} to ${to}`).toBeLessThan(still[backed].p[0] - 2);
    }
  });

  it('steams away from an anchorage bow first', () => {
    for (const to of Object.keys(moorings).filter((n) => n !== 'anchorage')) expect(motion(sail('anchorage', to)).every((x) => x.along > -STEER.current)).toBe(true);
  });

  it('comes in to a landing bow first and lies as she lies there, with only the last of it taken up making fast', () => {
    for (const [from, to] of pairs.filter(([, t]) => t !== 'anchorage')) {
      const frames = sail(from, to);
      const end = lies(to), last = frames.at(-1)!, before = frames.at(-1 - settled)!;
      expect(last.p).toEqual(end.p);
      expect(last.heading).toBe(end.heading);
      expect(Math.hypot(before.p[0] - end.p[0], before.p[1] - end.p[1]), `${from} to ${to}`).toBeLessThan(3);
      expect(Math.abs(Math.atan2(Math.sin(before.heading - end.heading), Math.cos(before.heading - end.heading))), `${from} to ${to}`).toBeLessThan(0.1);
    }
  });

  it('at an anchorage, lets go her anchor and the current swings her round it, about her bow, to ride bow upstream', () => {
    for (const from of Object.keys(moorings).filter((n) => n !== 'anchorage')) {
      const frames = sail(from, 'anchorage');
      const riding = frames.filter((f) => f.anchor);
      const bow = (f: Frame): Pt => [f.p[0] + (Math.cos(f.heading) * L) / 2, f.p[1] + (Math.sin(f.heading) * L) / 2];
      // She swings a good way round, her bow held at her anchor all the while, and comes to lie as she lies there.
      expect(Math.abs(riding[0].heading - lies('anchorage').heading), from).toBeGreaterThan(0.2);
      for (const f of riding) expect(Math.hypot(bow(f)[0] - f.anchor![0], bow(f)[1] - f.anchor![1]), from).toBeLessThan(1e-6);
      // (Her cable paid out a little as she swings, no more.)
      expect(Math.hypot(riding[0].anchor![0] - riding.at(-1)!.anchor![0], riding[0].anchor![1] - riding.at(-1)!.anchor![1]), from).toBeLessThan(8);
      expect(Math.abs(Math.atan2(Math.sin(riding.at(-1)!.heading), Math.cos(riding.at(-1)!.heading))), from).toBeLessThan(0.01);
      const before = frames.at(-1 - settled)!;
      expect(Math.hypot(before.p[0] - lies('anchorage').p[0], before.p[1] - lies('anchorage').p[1]), from).toBeLessThan(0.5);
      expect(frames.at(-1)!.p).toEqual(lies('anchorage').p);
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

describe('the way in from the stream', () => {
  // A river with a bend: east along y = 0, then north (up the chart) from x = 1500.
  const bent: Pt[] = [...Array.from({ length: 151 }, (_, i): Pt => [i * 10, 0]), ...Array.from({ length: 150 }, (_, i): Pt => [1500, -(i + 1) * 10])];
  const offCourse = (line: Pt[]) => Math.max(...line.map((q) => Math.min(...bent.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1])))));

  it('follows the river round its bend, never across the land inside it', () => {
    const r = streamRoute(bent, [300, 0], { moored: [1600, -1200], out: [-1, 0] });
    expect(r[0]).toEqual([300, 0]);
    expect(r.at(-1)).toEqual([1600, -1200]);
    // (A straight line from there would pass some 750 px inside the bend.)
    expect(offCourse(r)).toBeLessThanOrEqual(100);
  });

  it('goes straight over to a berth that lies abreast of her, lined up off it to come in bow first', () => {
    const r = streamRoute(bent, [700, -300], { moored: [700, 100], out: [0, -1] });
    expect(r[0]).toEqual([700, -300]);
    expect(r.at(-1)).toEqual([700, 100]);
    // (The last of the way runs square in to the bank: no loop round to come at it.)
    const [a, b] = [r.at(-2)!, r.at(-1)!];
    expect(Math.abs(b[0] - a[0])).toBeLessThan(1);
    expect(r.length).toBeLessThanOrEqual(3);
  });
});

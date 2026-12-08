/**
 * Sailing across a town as a boat does (the Tri-Cities' landings): not slid along her way, but steered along it.
 * She has a heading she can only change while she has way on her (on a circle no tighter than `radius`), and her
 * wheel drives her ahead or astern along that heading, never sideways; the current sets her down the river,
 * slack by the banks. A pilot follows the way: off a berth stern first (her bow coming round to her way), ahead
 * along it bow first, and slowing in to the next berth bow first, where she's made fast as she lies there.
 * Worked out ahead, a frame at a time at a fixed step: the same way, the same motion.
 */
import type { Pt } from './route';

/** How she lies: where, and her bow's heading (radians). */
export interface Pose {
  p: Pt;
  heading: number;
}

/** A frame of her crossing: where she is, her heading, and what her wheel is doing (and how hard). */
export interface Frame extends Pose {
  wheel: 'ahead' | 'astern' | 'still';
  effort: number;
}

export const STEER = {
  /** Seconds a frame. */
  dt: 1 / 60,
  /** Her pace under way, and backing (map px a second): a steady paddle, unhurried, as seen in close. */
  cruise: 100,
  astern: 32,
  /** How quickly her wheel gets way on her, and takes it off (px/s²). */
  accel: 55,
  brake: 55,
  /** The tightest circle she turns on (map px: a little over a length), and her quickest swing (rad/s). */
  radius: 45,
  maxTurn: 1.6,
  /** The current out in the stream (px/s), and how far out from a berth it's slack. */
  current: 10,
  slack: 200,
  /** How far she backs off a berth before she goes ahead, and how far out she lines up to come in. */
  backOut: 80,
  leadIn: 75,
  /** The circles the pilot plans her turns on (map px): a little wider than her tightest at full pace. */
  turns: 70,
  /** How far ahead along the way the pilot looks. */
  look: 60,
  /** The longest she takes under way (s): on a longer way she steams harder, the town's length in no more than this. */
  longest: 34,
  /** Seconds she's given at most, and to make fast at the end. */
  maxSeconds: 120,
  settle: 0.5,
};

const short = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** A line resampled at an even step, with the distance along it at each point. */
function evenly(line: readonly Pt[], step = 4): { pts: Pt[]; cum: number[] } {
  const pts: Pt[] = [line[0]];
  let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let at = step - carry;
    while (at <= d) {
      pts.push([a[0] + ((b[0] - a[0]) * at) / d, a[1] + ((b[1] - a[1]) * at) / d]);
      at += step;
    }
    carry = d - (at - step);
  }
  const end = line[line.length - 1];
  const last = pts[pts.length - 1];
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 0.01) pts.push(end);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum };
}

/** A pose on the way: a point and the heading there. */
type Way = { p: Pt; heading: number };

const TAU = 2 * Math.PI;
const mod = (x: number) => ((x % TAU) + TAU) % TAU;

/**
 * The shortest way from one pose to another on circles no tighter than `r` and straights between (Dubins' curves):
 * a way she can steer, however the two lie. Sampled every few px. (Each candidate is walked, and kept only if it
 * comes out where it should.)
 */
export function turnsBetween(a: Way, b: Way, r: number): Pt[] {
  const dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1];
  const d = Math.hypot(dx, dy) / r, phi = Math.atan2(dy, dx);
  const al = mod(a.heading - phi), be = mod(b.heading - phi);
  const [sa, sb, ca, cb, cab] = [Math.sin(al), Math.sin(be), Math.cos(al), Math.cos(be), Math.cos(al - be)];
  const words: [number[], number[]][] = [];
  const add = (turns: number[], lengths: number[]) => lengths.every((x) => Number.isFinite(x) && x >= 0) && words.push([turns, lengths]);
  let p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb);
  if (p2 >= 0) {
    const t = Math.atan2(cb - ca, d + sa - sb);
    add([1, 0, 1], [mod(-al + t), Math.sqrt(p2), mod(be - t)]);
  }
  p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
  if (p2 >= 0) {
    const t = Math.atan2(ca - cb, d - sa + sb);
    add([-1, 0, -1], [mod(al - t), Math.sqrt(p2), mod(-be + t)]);
  }
  p2 = -2 + d * d + 2 * cab + 2 * d * (sa + sb);
  if (p2 >= 0) {
    const p = Math.sqrt(p2), t = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
    add([1, 0, -1], [mod(-al + t), p, mod(-be + t)]);
  }
  p2 = -2 + d * d + 2 * cab - 2 * d * (sa + sb);
  if (p2 >= 0) {
    const p = Math.sqrt(p2), t = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
    add([-1, 0, 1], [mod(al - t), p, mod(be - t)]);
  }
  let c = (6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8;
  if (Math.abs(c) <= 1) {
    const p = mod(TAU - Math.acos(c)), t = mod(al - Math.atan2(ca - cb, d - sa + sb) + p / 2);
    add([-1, 1, -1], [t, p, mod(al - be - t + p)]);
  }
  c = (6 - d * d + 2 * cab + 2 * d * (sb - sa)) / 8;
  if (Math.abs(c) <= 1) {
    const p = mod(TAU - Math.acos(c)), t = mod(-al - Math.atan2(ca - cb, d + sa - sb) + p / 2);
    add([1, -1, 1], [t, p, mod(be - al + 2 * p)]);
  }
  let best: Pt[] | null = null, bestLength = Infinity;
  for (const [turns, lengths] of words) {
    const length = lengths.reduce((x, y) => x + y, 0) * r;
    if (length >= bestLength) continue;
    const line = walk(a, turns, lengths.map((x) => x * r), r);
    const e = line[line.length - 1];
    if (Math.hypot(e[0] - b.p[0], e[1] - b.p[1]) > 1) continue;
    line[line.length - 1] = [b.p[0], b.p[1]];
    (best = line), (bestLength = length);
  }
  return best ?? [a.p, b.p];
}

/** Walked from a pose: each piece a turn (+1 one way, -1 the other, 0 straight on) for a length, every few px. */
function walk(a: Way, turns: number[], lengths: number[], r: number, step = 4): Pt[] {
  let [x, y] = a.p, h = a.heading;
  const out: Pt[] = [[x, y]];
  turns.forEach((s, i) => {
    const n = Math.max(1, Math.ceil(lengths[i] / step)), l = lengths[i] / n;
    for (let j = 0; j < n; j++) {
      if (s) {
        const dh = (s * l) / r;
        x += s * r * (Math.sin(h + dh) - Math.sin(h));
        y += s * r * (Math.cos(h) - Math.cos(h + dh));
        h += dh;
      } else (x += Math.cos(h) * l), (y += Math.sin(h) * l);
      out.push([x, y]);
    }
  });
  return out;
}

/**
 * The way she steers by, from where she's lying under way (`at`): onto the way across a little along it, on circles
 * she can turn; along it; and off it again, round onto a straight run in along the berth's heading (so she comes in
 * bow first, lying as she'll lie there). Two berths too close for any of the way between: round from one to the other.
 */
function wayOn(route: readonly Pt[], at: Way, to: Pose, r: number): Pt[] {
  const clear = 3 * r;
  const hx = Math.cos(to.heading), hy = Math.sin(to.heading);
  const lead: Way = { p: [to.p[0] - hx * STEER.leadIn, to.p[1] - hy * STEER.leadIn], heading: to.heading };
  const far = (q: Pt, o: Pt) => Math.hypot(q[0] - o[0], q[1] - o[1]) >= clear;
  // On: the first of the way clear of where she is, after the nearest of it. Off: the last of it clear of the run in.
  let near = 0;
  for (let i = 0, d = Infinity; i < route.length; i++) {
    const e = Math.hypot(route[i][0] - at.p[0], route[i][1] - at.p[1]);
    if (e < d) (d = e), (near = i);
  }
  let on = near;
  while (on < route.length - 1 && !far(route[on], at.p)) on++;
  let off = route.length - 1;
  while (off > on && !(far(route[off], lead.p) && far(route[off], to.p))) off--;
  const tangent = (i: number) => {
    const [a, b] = [route[Math.max(0, i - 2)], route[Math.min(route.length - 1, i + 2)]];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const runIn: Pt[] = [lead.p, to.p];
  if (off <= on || !far(route[on], lead.p)) return [...turnsBetween(at, lead, r), ...runIn];
  return [...turnsBetween(at, { p: route[on], heading: tangent(on) }, r), ...route.slice(on + 1, off), ...turnsBetween({ p: route[off], heading: tangent(off) }, lead, r), ...runIn];
}

/**
 * Her crossing, frame by frame (`STEER.dt` apart), from `from` along `route` to `to`; `down` is down the river (a
 * unit vector). Off a berth she backs out first; from an anchorage she simply steams away; and coming in off the
 * river (`under way`) she has way on her already.
 */
export function steer(route: readonly Pt[], from: Pose, to: Pose, down: Pt, start: 'berth' | 'anchor' | 'under way' = 'berth'): Frame[] {
  const S = STEER, dt = S.dt;
  const way = route.length > 1 ? route : [from.p, to.p];
  // Backing off a berth: out along the way, her bow coming round to the way it takes beyond.
  const backOut = start === 'berth' ? S.backOut : 0;
  const beyond = evenly(way);
  // Her pace (a long way, steamed harder), and the circles her turns are planned on at it.
  const cruise = Math.max(S.cruise, beyond.cum[beyond.cum.length - 1] / S.longest);
  const turns = Math.max(S.turns, (cruise / S.maxTurn) * 1.1);
  const backAim = (() => {
    const { pts, cum } = beyond;
    let i = 0;
    while (i < pts.length - 2 && cum[i] < S.backOut + turns) i++;
    const [a, b] = [pts[Math.max(0, i - 3)], pts[Math.min(pts.length - 1, i + 3)]];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  })();
  let p: Pt = [from.p[0], from.p[1]], h = from.heading, v = start === 'under way' ? cruise : 0;
  const frames: Frame[] = [{ p: [p[0], p[1]], heading: h, wheel: 'still', effort: 0 }];
  /** She goes the way her bow (or stern) points, and the current sets her down, slack by the banks. */
  const move = (aim: number, want: number) => {
    const rate = want > v ? S.accel : S.brake;
    v += Math.max(-rate * dt, Math.min(rate * dt, want - v));
    const swing = Math.min(S.maxTurn, Math.abs(v) / S.radius) * dt;
    h += Math.max(-swing, Math.min(swing, short(aim - h)));
    const slack = smooth(Math.min(Math.hypot(p[0] - from.p[0], p[1] - from.p[1]), Math.hypot(p[0] - to.p[0], p[1] - to.p[1])) / S.slack);
    p = [p[0] + (Math.cos(h) * v + down[0] * S.current * slack) * dt, p[1] + (Math.sin(h) * v + down[1] * S.current * slack) * dt];
    const wheel = Math.abs(want) < 0.5 ? 'still' : want > 0 ? 'ahead' : 'astern';
    frames.push({ p: [p[0], p[1]], heading: h, wheel, effort: 0.15 + (0.55 * Math.min(Math.abs(want), S.cruise)) / S.cruise });
  };
  while (backOut && Math.hypot(p[0] - from.p[0], p[1] - from.p[1]) < backOut && frames.length * dt < S.maxSeconds / 4) move(backAim, -S.astern);
  // Clear of the berth: the way from here, on circles she can turn, and the pilot keeping her to it.
  const { pts, cum } = evenly(wayOn(way, { p, heading: h }, to, turns));
  const n = pts.length, total = cum[n - 1];
  const pointAt = (s: number): Pt => {
    s = Math.max(0, Math.min(total, s));
    let i = 1;
    while (i < n - 1 && cum[i] < s) i++;
    const f = cum[i] - cum[i - 1] ? (s - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  };
  const end = to.p;
  let k = 0;
  while (frames.length * dt < S.maxSeconds) {
    // Where she's got to along the way: the nearest point a little ahead of where she last was (never back).
    let best = k, bd = Infinity;
    for (let i = k; i < Math.min(n, k + 30); i++) {
      const d = Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]);
      if (d < bd) (bd = d), (best = i);
    }
    k = best;
    const toEnd = Math.hypot(end[0] - p[0], end[1] - p[1]);
    const left = Math.max(total - cum[k], k === n - 1 ? toEnd : 0);
    if (toEnd < 1.5 || (left <= 1 && Math.abs(v) < 2)) break;
    // Ahead, easing as the berth comes up, to stop at it; the helm laid on the way a little ahead.
    const want = Math.max(Math.min(cruise, Math.sqrt(2 * S.brake * Math.max(0, left - 1))), 6);
    const t = pointAt(cum[k] + Math.min(S.look, Math.max(12, left)));
    move(toEnd < 10 ? to.heading : Math.atan2(t[1] - p[1], t[0] - p[0]), want);
  }
  // Made fast: the last of the way taken up as she lies there.
  const last = frames[frames.length - 1];
  const turn = short(to.heading - last.heading);
  const m = Math.round(S.settle / dt);
  for (let i = 1; i <= m; i++) {
    const e = smooth(i / m);
    frames.push({ p: [last.p[0] + (end[0] - last.p[0]) * e, last.p[1] + (end[1] - last.p[1]) * e], heading: last.heading + turn * e, wheel: 'still', effort: 0 });
  }
  frames[frames.length - 1] = { p: [end[0], end[1]], heading: to.heading, wheel: 'still', effort: 0 };
  return frames;
}

/**
 * Sailing across a town as a boat does (the Tri-Cities' landings): not slid along her way, but steered along it.
 * She has a heading she can only change while she has way on her (on a circle no tighter than `radius`), and her
 * wheel, at her stern, drives her ahead or astern along that heading, never sideways, and turning she swings about a
 * pivot ahead of her middle (going astern, behind it). The current runs down the river's centreline and sets the
 * whole of her down, the same out in the stream, slack only right in by a landing. A pilot follows the way: off a
 * berth stern first (set down by the current as she backs out, her bow coming round to her way), ahead along it bow
 * first, her bow laid into the current to make her way good, and slowing in to the next berth bow first, where she's
 * made fast as she lies there; or up to an anchorage, where she lets go her anchor and the current swings her round
 * it, about her bow, until she rides bow upstream.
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
  /** Riding to her anchor: where it holds her bow. */
  anchor?: Pt;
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
  /** Her length on the map (px), if she isn't told it; and her pivot, ahead of her middle going ahead (in lengths). */
  length: 37,
  pivot: 0.25,
  /**
   * The current (px/s): the same everywhere out in the stream, along the river, setting the whole of her down; slack
   * only right in by a bank's landing (within `slack` px). How far she lays her bow into it to make good her way (sine).
   */
  current: 10,
  slack: 45,
  crab: 0.6,
  /**
   * To an anchorage: how far off lying bow upstream she comes up to it at most, at what pace (steerage way, to lay her
   * bow into the current), and the least of her swing round her anchor (rad/s).
   */
  across: (70 * Math.PI) / 180,
  approach: 18,
  swingMin: 0.04,
  /** How far she backs off a berth before she goes ahead (and for how long at most, s), and how far out she lines up to come in. */
  backOut: 80,
  backMax: 6,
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

/** Where she's bound and how she lies there, as the crossing needs it. */
export interface Steering {
  /** Off a berth (she backs out), from an anchorage (she weighs anchor and steams away), or in off the river. */
  start?: 'berth' | 'anchor' | 'under way';
  /** Bound for an anchorage: she drops anchor and the current swings her round it. */
  anchorAt?: boolean;
  /** Her length on the map (px). */
  length?: number;
  /** At work (a job worked under way): this pace (map px a second), however long the way, and as long as it takes. */
  pace?: number;
}

/**
 * Her crossing, frame by frame (`STEER.dt` apart), from `from` along `route` to `to`. `flow` is the way the current
 * runs (a unit vector, down the river), or the way it runs at a spot (along the river's centreline there).
 */
export function steer(route: readonly Pt[], from: Pose, to: Pose, flow: Pt | ((p: Pt) => Pt), opts: Steering = {}): Frame[] {
  const S = STEER, dt = S.dt;
  const start = opts.start ?? 'berth', L = opts.length ?? S.length;
  const flowAt = typeof flow === 'function' ? flow : () => flow;
  const way = route.length > 1 ? route : [from.p, to.p];
  const beyond = evenly(way);
  // Her pace (a long way, steamed harder), and the circles her turns are planned on at it.
  const cruise = opts.pace ?? Math.max(S.cruise, beyond.cum[beyond.cum.length - 1] / S.longest);
  const maxSeconds = opts.pace ? S.maxSeconds + (2 * beyond.cum[beyond.cum.length - 1]) / opts.pace : S.maxSeconds;
  const turns = Math.max(S.turns, (cruise / S.maxTurn) * 1.1);
  const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const dir = (h: number): Pt => [Math.cos(h), Math.sin(h)];
  /** The current at a spot (px/s): along the river, the same out in the stream; slack only right in by a bank's landing. */
  const current = (q: Pt): Pt => {
    const banks = [...(start === 'berth' ? [dist(q, from.p)] : []), ...(opts.anchorAt ? [] : [dist(q, to.p)])];
    const k = S.current * smooth(Math.min(Infinity, ...banks) / S.slack);
    const f = flowAt(q);
    return [f[0] * k, f[1] * k];
  };
  /** Across a direction (positive to its left): how much of a push lies across it. */
  const across = (d: Pt, c: Pt) => d[0] * c[1] - d[1] * c[0];
  /** The heading that makes good a way over the ground at a pace, the current set across it: her bow laid a little into it. */
  const crab = (bearing: number, c: Pt, speed: number) => bearing - Math.asin(Math.max(-S.crab, Math.min(S.crab, across(dir(bearing), c) / Math.max(speed, 1))));

  // Bound for an anchorage: she comes up to it across the stream as her way in lies (no more than `across` off
  // lying bow upstream), her bow laid into the current, and lets go her anchor where her bow will ride.
  let end = to.p, track = to.heading, rides: Pt | null = null;
  if (opts.anchorAt) {
    const [a, b] = [way[Math.max(0, way.length - 6)], way[way.length - 1]];
    const coming = Math.atan2(b[1] - a[1], b[0] - a[0]);
    track = to.heading + Math.max(-S.across, Math.min(S.across, short(coming - to.heading)));
    rides = [to.p[0] + (dir(to.heading)[0] * L) / 2, to.p[1] + (dir(to.heading)[1] * L) / 2];
    const lies = crab(track, current(to.p), S.approach);
    end = [rides[0] - (dir(lies)[0] * L) / 2, rides[1] - (dir(lies)[1] * L) / 2];
  }

  // Backing off a berth: out along the way, her bow coming round to the way it takes beyond.
  const backOut = start === 'berth' ? S.backOut : 0;
  const backAim = (() => {
    const { pts, cum } = beyond;
    let i = 0;
    while (i < pts.length - 2 && cum[i] < S.backOut + turns) i++;
    const [a, b] = [pts[Math.max(0, i - 3)], pts[Math.min(pts.length - 1, i + 3)]];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  })();
  let p: Pt = [from.p[0], from.p[1]], h = from.heading, v = start === 'under way' ? cruise : 0;
  const frames: Frame[] = [{ p: [p[0], p[1]], heading: h, wheel: 'still', effort: 0 }];
  /** Where she turns about, ahead of her middle (px): her wheel's at the stern, so going ahead her stern swings out, and astern her bow does. */
  const pivot = (speed: number) => S.pivot * L * Math.max(-1, Math.min(1, speed / 8));
  /**
   * A step: her wheel drives her along her length (from the stern), the current sets the whole of her down, and her
   * helm turns her about her pivot, as fast as the way on her lets it.
   */
  const move = (aim: number, want: number) => {
    const rate = want > v ? S.accel : S.brake;
    const h0 = h, c = current(p);
    v += Math.max(-rate * dt, Math.min(rate * dt, want - v));
    const swing = Math.min(S.maxTurn, Math.abs(v) / S.radius) * dt;
    h += Math.max(-swing, Math.min(swing, short(aim - h)));
    // (Turned about her pivot, `d` ahead of her middle; then carried along her length, and down with the current.)
    const d = pivot(v), [a, b] = [dir(h0), dir(h)];
    p = [p[0] + d * (a[0] - b[0]) + (b[0] * v + c[0]) * dt, p[1] + d * (a[1] - b[1]) + (b[1] * v + c[1]) * dt];
    const wheel = Math.abs(want) < 0.5 ? 'still' : want > 0 ? 'ahead' : 'astern';
    frames.push({ p: [p[0], p[1]], heading: h, wheel, effort: 0.15 + (0.55 * Math.min(Math.abs(want), S.cruise)) / S.cruise });
  };
  // (Till she's clear, or near enough clear and come round to her way; never long.)
  const clear = () => dist(p, from.p) >= backOut || (dist(p, from.p) >= backOut / 2 && Math.abs(short(backAim - h)) < 0.2);
  while (backOut && !clear() && frames.length * dt < S.backMax) move(backAim, -S.astern);
  // Clear of the berth: the way from here, on circles she can turn, and the pilot keeping her to it.
  const { pts, cum } = evenly(wayOn(way, { p, heading: h }, { p: end, heading: track }, turns));
  const n = pts.length, total = cum[n - 1];
  const pointAt = (s: number): Pt => {
    s = Math.max(0, Math.min(total, s));
    let i = 1;
    while (i < n - 1 && cum[i] < s) i++;
    const f = cum[i] - cum[i - 1] ? (s - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  };
  const floor = opts.anchorAt ? S.approach : 6;
  let k = 0;
  while (frames.length * dt < maxSeconds) {
    // Where she's got to along the way: the nearest point a little ahead of where she last was (never back).
    let best = k, bd = Infinity;
    for (let i = k; i < Math.min(n, k + 30); i++) {
      const d = dist(pts[i], p);
      if (d < bd) (bd = d), (best = i);
    }
    k = best;
    const toEnd = dist(end, p);
    const left = Math.max(total - cum[k], k === n - 1 ? toEnd : 0);
    if (toEnd < 1.5 || (left <= 1 && Math.abs(v) < 2)) break;
    // (To an anchorage: she lets go as her bow comes up to where it'll ride.)
    if (rides) {
      const bow: Pt = [p[0] + (dir(h)[0] * L) / 2, p[1] + (dir(h)[1] * L) / 2];
      if (dist(bow, rides) < 1.5 || (left < L && (rides[0] - bow[0]) * dir(h)[0] + (rides[1] - bow[1]) * dir(h)[1] <= 0)) break;
    }
    // Ahead, easing as the berth comes up (to an anchorage, keeping steerage way); the helm laid on the way a little
    // ahead, her bow into the current as much as it takes to make that good.
    const want = Math.max(Math.min(cruise, Math.sqrt(2 * S.brake * Math.max(0, left - 1))), floor);
    const t = pointAt(cum[k] + Math.min(S.look, Math.max(12, left)));
    move(toEnd < 10 ? crab(track, current(p), Math.max(v, 1)) : crab(Math.atan2(t[1] - p[1], t[0] - p[0]), current(p), v), want);
  }
  if (rides) {
    // Anchor down: her bow held where it bit, and the current takes her stern down the river, swinging her round
    // her bow until she rides to it bow upstream (quickly across the stream, slowly as she comes round). As she
    // swings, her cable's paid out to lie her where she lies there.
    const bit: Pt = [p[0] + (dir(h)[0] * L) / 2, p[1] + (dir(h)[1] * L) / 2];
    const swung: number[] = [];
    for (let i = 0; i < S.maxSeconds / dt; i++) {
      const err = short(to.heading - h);
      if (Math.abs(err) < 0.002) break;
      const rate = (S.current / (L / 2)) * Math.sin(err) + Math.sign(err) * S.swingMin;
      h += Math.sign(err) * Math.min(Math.abs(err), Math.abs(rate) * dt);
      swung.push(h);
    }
    swung.push(to.heading);
    swung.forEach((hh, i) => {
      const e = smooth((i + 1) / swung.length);
      const bow: Pt = [bit[0] + (rides![0] - bit[0]) * e, bit[1] + (rides![1] - bit[1]) * e];
      p = [bow[0] - (dir(hh)[0] * L) / 2, bow[1] - (dir(hh)[1] * L) / 2];
      frames.push({ p: [p[0], p[1]], heading: hh, wheel: 'still', effort: 0, anchor: bow });
    });
  }
  // Made fast: the last of the way taken up as she lies there.
  const last = frames[frames.length - 1];
  const turn = short(to.heading - last.heading);
  const m = Math.round(S.settle / dt);
  for (let i = 1; i <= m; i++) {
    const e = smooth(i / m);
    frames.push({ p: [last.p[0] + (to.p[0] - last.p[0]) * e, last.p[1] + (to.p[1] - last.p[1]) * e], heading: last.heading + turn * e, wheel: 'still', effort: 0 });
  }
  frames[frames.length - 1] = { p: [to.p[0], to.p[1]], heading: to.heading, wheel: 'still', effort: 0 };
  return frames;
}

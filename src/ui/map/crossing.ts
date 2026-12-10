/**
 * Crossing a town by water, from one berth to another (the Tri-Cities' landings): how she lies at a berth, and
 * the way across. She backs off the bank, the current takes her down a way, and she curves back up along the
 * bank into her new berth: a Bézier through her way out from each berth, both drawn down the river, then bent
 * by the crossings' own nudges (where the reckoned curve would cut over land: by the bridge, say). Plain
 * functions, so the game and the nudge bench draw the very same crossing.
 */
import { bend, type Nudge } from './nudges';
import type { Pt } from './route';

/** The top view's units to the screen, at her usual size; and how much bigger she's drawn in close. */
export const TOP_SCALE = 0.16;
export const GROWTH = 0.15;
/** How far off square to the river she lies at a landing: the current drags her stern downstream. */
export const MOORED_ANGLE = (20 * Math.PI) / 180;

/** Her length on the map at a landing (in close, she's shorter on the map than at the river's height). */
export function dockLength(boatSize: number, steamZoom: number, dockZoom: number): number {
  const onScreen = 260 * boatSize * TOP_SCALE;
  return (onScreen * Math.max(1, 2 ** ((dockZoom - steamZoom) * GROWTH))) / 2 ** dockZoom;
}

/** Which way is up the river, from a line's first point to the point `length` along it (radians). */
export function upAlong(line: readonly Pt[], length: number): number {
  const start = line[0];
  let left = length;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d >= left) {
      const f = d ? left / d : 0;
      return Math.atan2(a[1] + (b[1] - a[1]) * f - start[1], a[0] + (b[0] - a[0]) * f - start[0]);
    }
    left -= d;
  }
  const end = line[line.length - 1];
  return Math.atan2(end[1] - start[1], end[0] - start[0]);
}

/** How she lies at a berth: where (moored), her heading (into the bank), and her way out from it (a unit vector). */
export interface BerthPose {
  landing: Pt;
  moored: Pt;
  into: number;
  /** Square off the river on the channel's side, turned down the river: the way she backs out. */
  out: Pt;
}

/**
 * Her berth at a landing: bow on the bank, lying out towards the channel, angled down the river; turned and
 * shifted as set by eye (`berth`). `up` is up the river; `channel` a point out in it (which side the bank is), or her
 * course, the nearest of it to the landing taken (a point far off, the leg's start, said the wrong side for half the
 * town's landings: the Iowa bank's had her looping round over the land to come in), and the river's way there for `up`
 * (the leg's way at its start had her lying at a slant to the coal depot's bank, backing up onto it).
 */
export function berthPose(landing: Pt, up: number, channel: Pt | readonly Pt[], length: number, berth?: { turn?: number; shift?: Pt } | null): BerthPose {
  // (Given her course: the river's own way beside the landing, not the leg's way at its start, far off.)
  if (typeof channel[0] !== 'number') {
    up = upstreamAt(channel as readonly Pt[], landing);
    channel = nearestOn(channel as readonly Pt[], landing);
  }
  channel = channel as Pt;
  const ux = Math.cos(up), uy = Math.sin(up);
  const side = Math.sign(-uy * (channel[0] - landing[0]) + ux * (channel[1] - landing[1])) || 1;
  const px = -uy * side, py = ux * side;
  const nx = px * Math.cos(MOORED_ANGLE) - ux * Math.sin(MOORED_ANGLE), ny = py * Math.cos(MOORED_ANGLE) - uy * Math.sin(MOORED_ANGLE);
  const shift = berth?.shift ?? [0, 0];
  const moored: Pt = [landing[0] + nx * 0.5 * length + shift[0], landing[1] + ny * 0.5 * length + shift[1]];
  return { landing, moored, into: Math.atan2(-ny, -nx) + (berth?.turn ?? 0), out: [nx, ny] };
}

/** The nearest point of a line to a spot. */
export function nearestOn(line: readonly Pt[], q: Pt): Pt {
  let best = line[0], d = Infinity;
  for (const p of line) {
    const e = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (e < d) (d = e), (best = p);
  }
  return best;
}

/** Points along the way across: enough that its bends (and the nudges' bends) come out as curves. */
const SAMPLES = 120;

/**
 * The way across from `a` to `b`: out from each berth (`aOut`, `bOut`), drifting `down` the river between them,
 * then bent by the crossings' nudges. The same both ways round (reversed).
 */
export function crossing(a: Pt, aOut: Pt, b: Pt, bOut: Pt, down: Pt, nudges: readonly Nudge[] = []): Pt[] {
  const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const drift = Math.max(120, Math.min(900, span * 0.35)), out = Math.max(60, Math.min(250, span * 0.12));
  const p1: Pt = [a[0] + aOut[0] * out + down[0] * drift, a[1] + aOut[1] * out + down[1] * drift];
  const p2: Pt = [b[0] + bOut[0] * out + down[0] * drift, b[1] + bOut[1] * out + down[1] * drift];
  const line = Array.from({ length: SAMPLES + 1 }, (_, i): Pt => {
    const t = i / SAMPLES, u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * b[1]];
  });
  return bend(line, nudges);
}

/** A line walked by distance: its length, and the point and heading at a share of the way along. */
export function walker(line: readonly Pt[]) {
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = cum[cum.length - 1] || 1;
  const at = (share: number): Pt => {
    const d = Math.max(0, Math.min(1, share)) * total;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const f = cum[i] - cum[i - 1] ? (d - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
    return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f];
  };
  return { total, at };
}

/**
 * A town's ways by water. Its places are grouped by the part of town they're in (its nodes: lower, central,
 * upper), and a few are joined directly (a ferry and its far landing). How she sails between two of them: off her
 * berth and onto her course a little ahead, in the way she's going; along her course; and off it again a little
 * before the other berth lies abeam, curving in. So every place has, in effect, an upper and a lower entry, and
 * which she takes is the way she's going: never a turn back on herself.
 */
export interface Town {
  /** Each part of town (a node: a place on her course, for the bench and the story) and the places in it. */
  nodes: Record<string, string[]>;
  /** Places joined to each other directly: the first is on her course's ways, the second reached only from it. */
  links?: [string, string][];
  /** Places she lies at anchor, out in the stream, not alongside a bank: there she lies bow upstream, into the current. */
  anchored?: string[];
}

/** The Tri-Cities: the lower town (the Mercantile, the anchorage), the middle (the landing, the depot, the bridge), the upper (Bettendorf, and the way out). */
export const TRI_CITIES: Town = {
  nodes: {
    'lower tri-cities': ['anchorage', 'derry belle', 'mercantile', 'cattle ferry', 'rock river'],
    'central tri-cities': ['coal depot', 'bridge piers', 'davenport landing'],
    'upper tri-cities': ['bettendorf saloon', 'salvage camp', 'moline chain foot'],
  },
  links: [['cattle ferry', 'iowa bank']],
  anchored: ['anchorage', 'derry belle'],
};

/** Up the river at a spot (radians): her course's heading at its nearest point there (the current runs the other way). */
export function upstreamAt(course: readonly Pt[], q: Pt): number {
  let best = 0, d = Infinity;
  for (let i = 0; i < course.length; i++) {
    const e = Math.hypot(course[i][0] - q[0], course[i][1] - q[1]);
    if (e < d) (d = e), (best = i);
  }
  const a = course[Math.max(0, best - 5)], b = course[Math.min(course.length - 1, best + 5)];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/**
 * The way the current runs at a spot (a unit vector, down the river): along her course's nearest point there, the
 * other way. Only the course round `around` (within `margin` px of it) is looked at: quick enough to ask often.
 */
export function flowAlong(course: readonly Pt[], around: readonly Pt[], margin = 600): (q: Pt) => Pt {
  const xs = around.map((p) => p[0]), ys = around.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs) - margin, Math.max(...xs) + margin, Math.min(...ys) - margin, Math.max(...ys) + margin];
  const near = course.flatMap((p, i) => (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 ? [i] : []));
  return (q: Pt): Pt => {
    let best = 0, d = Infinity;
    for (const i of near) {
      const e = Math.hypot(course[i][0] - q[0], course[i][1] - q[1]);
      if (e < d) (d = e), (best = i);
    }
    const a = course[Math.min(course.length - 1, best + 3)], b = course[Math.max(0, best - 3)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
}

/** A berth, as the way across needs it: where she lies, and her way out from it (and into it, arriving). */
export interface Berth {
  moored: Pt;
  out: Pt;
}

const sampled = (a: Pt, p1: Pt, p2: Pt, b: Pt, n = 60): Pt[] =>
  Array.from({ length: n + 1 }, (_, i): Pt => {
    const t = i / n, u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * b[1]];
  });

/** Her course walked by distance: where a point lies along it, the point and the way up at a distance. */
function along(course: readonly Pt[]) {
  const cum = [0];
  for (let i = 1; i < course.length; i++) cum.push(cum[i - 1] + Math.hypot(course[i][0] - course[i - 1][0], course[i][1] - course[i - 1][1]));
  const total = cum[cum.length - 1];
  const nearest = (q: Pt) => {
    let best = 0, d = Infinity;
    for (let i = 0; i < course.length; i++) {
      const e = Math.hypot(course[i][0] - q[0], course[i][1] - q[1]);
      if (e < d) (d = e), (best = i);
    }
    return best;
  };
  const index = (s: number) => {
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < s) lo = mid;
      else hi = mid;
    }
    return hi;
  };
  const point = (s: number): Pt => course[index(Math.max(0, Math.min(total, s)))];
  /** The way up her course at a distance (a unit vector). */
  const up = (s: number): Pt => {
    const a = point(s - 30), b = point(s + 30);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  /** Her course from one distance to another, in that order. */
  const between = (s0: number, s1: number): Pt[] => {
    const [i, j] = [index(Math.min(s0, s1)), index(Math.max(s0, s1))];
    const part = course.slice(i, j + 1);
    return s0 <= s1 ? part : part.reverse();
  };
  return { at: (q: Pt) => cum[nearest(q)], point, up, between, total };
}

/** How far ahead of a berth (along the river) she joins her course, and leaves it: by how far out the berth lies, within bounds. */
const lead = (berth: Berth, course: ReturnType<typeof along>) => {
  const off = Math.hypot(berth.moored[0] - course.point(course.at(berth.moored))[0], berth.moored[1] - course.point(course.at(berth.moored))[1]);
  return Math.max(150, Math.min(450, off * 1.4));
};

/**
 * The curve between a berth and her course, joining it at distance `s` going `dir` (+1 up the river, -1 down):
 * off the berth from the channel's side, and onto the course along it, in the way she's going (arriving: reversed).
 */
function entry(course: ReturnType<typeof along>, berth: Berth, s: number, dir: number): Pt[] {
  const j = course.point(s), u = course.up(s);
  const t: Pt = [u[0] * dir, u[1] * dir];
  const k = Math.hypot(j[0] - berth.moored[0], j[1] - berth.moored[1]);
  // (Off the berth towards the nearest of her course: the channel's side, whichever bank it's on.)
  const off = channelward(course, berth);
  const reach = Math.min(250, k * 0.35);
  const p1: Pt = [berth.moored[0] + off[0] * reach, berth.moored[1] + off[1] * reach];
  const p2: Pt = [j[0] - t[0] * k * 0.4, j[1] - t[1] * k * 0.4];
  return sampled(berth.moored, p1, p2, j);
}

/** Off a berth from the channel's side (a unit vector): towards the nearest of her course. */
function channelward(course: ReturnType<typeof along>, berth: Berth): Pt {
  const c = course.point(course.at(berth.moored));
  const cl = Math.hypot(c[0] - berth.moored[0], c[1] - berth.moored[1]);
  return cl > 1 ? [(c[0] - berth.moored[0]) / cl, (c[1] - berth.moored[1]) / cl] : berth.out;
}

/** A short hop between neighbouring berths: out into the water a little, and in. */
function hop(course: ReturnType<typeof along>, a: Berth, b: Berth): Pt[] {
  const k = Math.hypot(b.moored[0] - a.moored[0], b.moored[1] - a.moored[1]);
  const [oa, ob] = [channelward(course, a), channelward(course, b)];
  const r = Math.max(60, k * 0.45);
  return sampled(a.moored, [a.moored[0] + oa[0] * r, a.moored[1] + oa[1] * r], [b.moored[0] + ob[0] * r, b.moored[1] + ob[1] * r], b.moored);
}

/**
 * The way from one of a town's places to another: null if either isn't in the town (the reckoned crossing does
 * then). `berths` says where she lies at each; `course` is her course through the town; `down`, down the river.
 */
export function townRoute(town: Town, from: string, to: string, berths: Record<string, Berth>, course: readonly Pt[], down: Pt, nudges: readonly Nudge[] = []): Pt[] | null {
  if (from === to) return null;
  const inTown = (place: string) => Object.values(town.nodes).some((served) => served.includes(place));
  /** A place reached only by a link: the place it hangs off. */
  const via = (place: string) => (inTown(place) ? null : (town.links ?? []).find(([, far]) => far === place)?.[0] ?? null);
  const direct = (town.links ?? []).some(([a, b]) => (a === from && b === to) || (a === to && b === from));
  const across = (a: string, b: string) => {
    const [p, q] = [berths[a], berths[b]];
    return p && q ? crossing(p.moored, p.out, q.moored, q.out, down) : null;
  };
  if (direct) return bend(across(from, to) ?? [], nudges);
  const [start, end] = [via(from) ?? from, via(to) ?? to];
  if (!inTown(start) || !inTown(end) || !berths[start] || !berths[end]) return null;
  const first = via(from) ? (across(from, start) ?? []) : [];
  const last = via(to) ? (across(end, to) ?? []) : [];
  let middle: Pt[] = [];
  if (start !== end) {
    const c = along(course);
    const [a, b] = [berths[start], berths[end]];
    const [sa, sb] = [c.at(a.moored), c.at(b.moored)];
    const dir = sb >= sa ? 1 : -1;
    // On a little ahead of where she lies, off a little before the other lies abeam: in the way she's going.
    const [on, off] = [sa + dir * lead(a, c), sb - dir * lead(b, c)];
    // Two places too close for that (abreast, or nearly): a short hop, off from the channel's side and in from it.
    middle = (off - on) * dir > 0 ? [...entry(c, a, on, dir), ...c.between(on, off), ...entry(c, b, off, -dir).reverse()] : hop(c, a, b);
  }
  const path = [...first, ...middle, ...last];
  return path.length > 1 ? bend(path, nudges) : null;
}

/**
 * The way to a berth from out in the stream (where she lay as she came in, or where her work left her): onto her
 * course where she is, along it, and off it a little before the berth lies abeam, curving in. Never straight across:
 * the river bends, and a straight line would cut over the land.
 */
/** How far off a berth she lines up to come straight in to it (map px). */
const LINE_UP = 80;

export function streamRoute(course: readonly Pt[], from: Pt, to: Berth, nudges: readonly Nudge[] = []): Pt[] {
  const c = along(course);
  const [sa, sb] = [c.at(from), c.at(to.moored)];
  const dir = sb >= sa ? 1 : -1;
  const off = sb - dir * lead(to, c);
  // (Near enough abreast already: straight over, lined up a little off the berth to come in bow first, not round in a loop.)
  if ((off - sa) * dir <= 0) {
    const reach = Math.min(LINE_UP, Math.hypot(to.moored[0] - from[0], to.moored[1] - from[1]) / 2);
    const lineUp: Pt = [to.moored[0] + to.out[0] * reach, to.moored[1] + to.out[1] * reach];
    return reach > 1 && (to.out[0] || to.out[1]) ? [from, lineUp, to.moored] : [from, to.moored];
  }
  return bend([from, ...c.between(sa, off), ...entry(c, to, off, -dir).reverse()], nudges);
}

/** A town's ways drawn piece by piece (the nudge bench): her course through it, each place's two entries (from up the river and from down), its links. */
export function townLines(town: Town, berths: Record<string, Berth>, course: readonly Pt[], down: Pt, nudges: readonly Nudge[] = []): Pt[][] {
  const c = along(course);
  const out: Pt[][] = [];
  const places = Object.values(town.nodes).flat().filter((p) => berths[p]);
  const spots = places.map((p) => c.at(berths[p].moored));
  if (spots.length) out.push(c.between(Math.min(...spots) - 500, Math.max(...spots) + 500));
  for (const p of places) {
    const s = c.at(berths[p].moored), l = lead(berths[p], c);
    out.push(entry(c, berths[p], s - l, 1), entry(c, berths[p], s + l, -1));
  }
  for (const [a, b] of town.links ?? []) if (berths[a] && berths[b]) out.push(crossing(berths[a].moored, berths[a].out, berths[b].moored, berths[b].out, down));
  return out.map((l) => bend(l, nudges));
}

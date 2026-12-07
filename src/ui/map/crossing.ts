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
 * shifted as set by eye (`berth`). `up` is up the river; `channel` a point out in it (which side the bank is).
 */
export function berthPose(landing: Pt, up: number, channel: Pt, length: number, berth?: { turn?: number; shift?: Pt } | null): BerthPose {
  const ux = Math.cos(up), uy = Math.sin(up);
  const side = Math.sign(-uy * (channel[0] - landing[0]) + ux * (channel[1] - landing[1])) || 1;
  const px = -uy * side, py = ux * side;
  const nx = px * Math.cos(MOORED_ANGLE) - ux * Math.sin(MOORED_ANGLE), ny = py * Math.cos(MOORED_ANGLE) - uy * Math.sin(MOORED_ANGLE);
  const shift = berth?.shift ?? [0, 0];
  const moored: Pt = [landing[0] + nx * 0.5 * length + shift[0], landing[1] + ny * 0.5 * length + shift[1]];
  return { landing, moored, into: Math.atan2(-ny, -nx) + (berth?.turn ?? 0), out: [nx, ny] };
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
 * A town's ways by water, as nodes on her course (the river's centreline): each place served by one node, and a
 * few places joined directly (a ferry and its far landing). She sails out from her berth along a gentle spur to
 * its node, along her course to the other place's node, and in along that node's spur.
 */
export interface Town {
  /** Each node (a place on her course) and the places it serves. */
  nodes: Record<string, string[]>;
  /** Places joined to each other directly, not by a node: the first is served by a node, the second only by it. */
  links?: [string, string][];
}

/** The Tri-Cities: the lower town (the Mercantile, the anchorage), the middle (the landing, the depot, the bridge), the upper (Bettendorf, and the way out). */
export const TRI_CITIES: Town = {
  nodes: {
    'lower tri-cities': ['anchorage', 'derry belle', 'mercantile', 'cattle ferry', 'rock river'],
    'central tri-cities': ['coal depot', 'bridge piers', 'davenport landing'],
    'upper tri-cities': ['bettendorf saloon', 'salvage camp', 'moline chain foot'],
  },
  links: [['cattle ferry', 'iowa bank']],
};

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

/** The point of her course nearest `q` (its index). */
function nearestOn(course: readonly Pt[], q: Pt): number {
  let best = 0, d = Infinity;
  for (let i = 0; i < course.length; i++) {
    const e = Math.hypot(course[i][0] - q[0], course[i][1] - q[1]);
    if (e < d) (d = e), (best = i);
  }
  return best;
}

/** A node's spur to a berth: off along the river towards the berth's side, curving in to lie alongside it. */
function spur(course: readonly Pt[], node: Pt, berth: Berth): Pt[] {
  const i = nearestOn(course, node);
  const a = course[Math.max(0, i - 3)], b = course[Math.min(course.length - 1, i + 3)];
  const tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let t: Pt = [(b[0] - a[0]) / tl, (b[1] - a[1]) / tl];
  const ahead = (berth.moored[0] - node[0]) * t[0] + (berth.moored[1] - node[1]) * t[1];
  if (ahead < 0) t = [-t[0], -t[1]];
  const k = Math.hypot(berth.moored[0] - node[0], berth.moored[1] - node[1]);
  // Along the river only as far as the berth lies along it: one just across from its node isn't overshot and hooked back to.
  const pull = Math.max(k * 0.1, Math.min(k * 0.4, Math.abs(ahead) * 0.7));
  const p1: Pt = [node[0] + t[0] * pull, node[1] + t[1] * pull];
  const reach = Math.min(250, k * 0.3);
  // In from the channel: from the nearest of her course to the berth (how she lies there is reckoned for the whole
  // leg, and at a berth across the river from it, like the Derry Belle's, comes in from the wrong side and curls).
  const c = course[nearestOn(course, berth.moored)];
  const cl = Math.hypot(c[0] - berth.moored[0], c[1] - berth.moored[1]);
  const from: Pt = cl > 1 ? [(c[0] - berth.moored[0]) / cl, (c[1] - berth.moored[1]) / cl] : berth.out;
  const p2: Pt = [berth.moored[0] + from[0] * reach, berth.moored[1] + from[1] * reach];
  return sampled(node, p1, p2, berth.moored);
}

/**
 * The way from one of a town's places to another, by its nodes: null if either isn't in the town (the
 * reckoned crossing does then). `berths` and `nodes` say where each lies; `course` is her course through it.
 */
export function townRoute(town: Town, from: string, to: string, berths: Record<string, Berth>, nodes: Record<string, Pt>, course: readonly Pt[], down: Pt, nudges: readonly Nudge[] = []): Pt[] | null {
  if (from === to) return null;
  const nodeOf = (place: string) => Object.keys(town.nodes).find((n) => town.nodes[n].includes(place));
  /** A place reached only by a link: the place it hangs off. */
  const via = (place: string) => (nodeOf(place) ? null : (town.links ?? []).find(([, far]) => far === place)?.[0] ?? null);
  const direct = (town.links ?? []).some(([a, b]) => (a === from && b === to) || (a === to && b === from));
  const across = (a: string, b: string) => {
    const [p, q] = [berths[a], berths[b]];
    return p && q ? crossing(p.moored, p.out, q.moored, q.out, down) : null;
  };
  if (direct) return bend(across(from, to) ?? [], nudges);
  // Out of a place reached by a link: across to where it hangs off first (and in, the other way, last).
  const [start, end] = [via(from) ?? from, via(to) ?? to];
  const [na, nb] = [nodeOf(start), nodeOf(end)];
  if (!na || !nb || !berths[start] || !berths[end] || !nodes[na] || !nodes[nb]) return null;
  const out = spur(course, nodes[na], berths[start]).reverse();
  let trunk: Pt[] = [];
  if (na !== nb) {
    const [i, j] = [nearestOn(course, nodes[na]), nearestOn(course, nodes[nb])];
    trunk = i <= j ? course.slice(i, j + 1) : course.slice(j, i + 1).reverse();
  }
  const inn = start === end ? [] : spur(course, nodes[nb], berths[end]);
  const first = via(from) ? (across(from, start) ?? []) : [];
  const last = via(to) ? (across(end, to) ?? []) : [];
  const path = [...first, ...(start === end ? [] : [...out, ...trunk, ...inn]), ...last];
  return path.length > 1 ? bend(path, nudges) : null;
}

/** A town's ways drawn piece by piece (the nudge bench): its trunk between the nodes, each node's spurs, its links. */
export function townLines(town: Town, berths: Record<string, Berth>, nodes: Record<string, Pt>, course: readonly Pt[], down: Pt, nudges: readonly Nudge[] = []): Pt[][] {
  const out: Pt[][] = [];
  const at = Object.keys(town.nodes)
    .filter((n) => nodes[n])
    .map((n) => ({ n, i: nearestOn(course, nodes[n]) }))
    .sort((a, b) => a.i - b.i);
  for (let k = 1; k < at.length; k++) out.push(course.slice(at[k - 1].i, at[k].i + 1));
  for (const [n, served] of Object.entries(town.nodes)) for (const place of served) if (nodes[n] && berths[place]) out.push(spur(course, nodes[n], berths[place]));
  for (const [a, b] of town.links ?? []) if (berths[a] && berths[b]) out.push(crossing(berths[a].moored, berths[a].out, berths[b].moored, berths[b].out, down));
  return out.map((l) => bend(l, nudges));
}

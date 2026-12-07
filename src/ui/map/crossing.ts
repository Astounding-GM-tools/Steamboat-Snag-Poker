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

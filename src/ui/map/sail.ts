/**
 * The line she sails, from a leg's course: its doublings-back taken out, the stretches nudged by hand at many
 * close spots smoothed (up the rapids; and wherever small nudges cluster, each a little off its neighbours: the
 * line through them came out squiggled, her heading swinging, the view jumping ahead of her), and its corners
 * rounded. The same in the game and on the nudge bench.
 */
import { rounded, smoothedBetween, untangled, type Pt } from './route';
import { placeOf } from './placeStore.svelte';
import { nudges } from './nudgeStore.svelte';
import type { PlaceName } from '../../story/map/places';

/** Stretches smoothed, by the places at their ends. */
const SMOOTHED: [PlaceName, PlaceName][] = [['moline chain foot', 'long reach head']];
/** Wobbles shorter than this (map px: about two boat lengths on the chart, at the river's height) are ironed out. */
const SMOOTH_PX = 600;
/** A nudge this small is one of a row set close by hand: the line round it is smoothed. */
const SMALL_REACH = 150;
/** How far either side of such a nudge (map px) the smoothing reaches. */
const AROUND = 500;

/** The stretches round the small nudges, by index on the line, run together where they meet. */
function nudgedStretches(line: readonly Pt[]): [number, number][] {
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const spans: [number, number][] = [];
  for (const n of nudges.list) {
    if (n.reach > SMALL_REACH) continue;
    let best = 0, d = Infinity;
    for (let i = 0; i < line.length; i++) {
      const e = Math.hypot(line[i][0] - n.at[0], line[i][1] - n.at[1]);
      if (e < d) (d = e), (best = i);
    }
    // (Not near the line at all: nothing of it to smooth.)
    if (d > n.reach * 4) continue;
    let a = best, b = best;
    while (a > 0 && cum[best] - cum[a] < AROUND) a--;
    while (b < line.length - 1 && cum[b] - cum[best] < AROUND) b++;
    spans.push([a, b]);
  }
  spans.sort((x, y) => x[0] - y[0]);
  const merged: [number, number][] = [];
  for (const s of spans) {
    const last = merged.at(-1);
    if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
    else merged.push([...s]);
  }
  return merged;
}

export function sailLine(raw: readonly Pt[]): Pt[] {
  let line = untangled(raw);
  for (const [a, b] of SMOOTHED) {
    const from = placeOf(a)?.at as Pt | undefined, to = placeOf(b)?.at as Pt | undefined;
    if (from && to) line = smoothedBetween(line, from, to, SMOOTH_PX);
  }
  // (Last first: smoothing one stretch changes the line's indices after it, not before.)
  for (const [i, j] of nudgedStretches(line).reverse()) line = smoothedBetween(line, line[i], line[j], SMOOTH_PX);
  return rounded(line, 3);
}

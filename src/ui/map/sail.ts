/**
 * The line she sails, from a leg's course: its doublings-back taken out, the stretches nudged at many close spots
 * smoothed (up the rapids, from the Moline chain's foot to the head of the Long Reach), and its corners rounded.
 * The same in the game and on the nudge bench.
 */
import { rounded, smoothedBetween, untangled, type Pt } from './route';
import { placeOf } from './placeStore.svelte';
import type { PlaceName } from '../../story/map/places';

/** Stretches smoothed, by the places at their ends. */
const SMOOTHED: [PlaceName, PlaceName][] = [['moline chain foot', 'long reach head']];
/** Wobbles shorter than this (map px: about two boat lengths on the chart, at the river's height) are ironed out. */
const SMOOTH_PX = 600;

export function sailLine(raw: readonly Pt[]): Pt[] {
  let line = untangled(raw);
  for (const [a, b] of SMOOTHED) {
    const from = placeOf(a)?.at as Pt | undefined, to = placeOf(b)?.at as Pt | undefined;
    if (from && to) line = smoothedBetween(line, from, to, SMOOTH_PX);
  }
  return rounded(line, 3);
}

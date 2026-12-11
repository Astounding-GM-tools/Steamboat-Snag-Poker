/**
 * Where what's said at a table goes. Nothing in here knows the game: a line is one of a few kinds, by
 * who says it and what it asks of you, and each kind has its place, pinned to a few things the table
 * measures for it (the anchors). Another table, another game, measures its own and gets the same.
 *
 * - `quip`: a rival's short remark, nothing to answer. Under their face and their cards, down to just
 *   over the board, which stays untouched; at a table of several, over the speaker's own seat.
 * - `long`: anything else a rival says (longer, or to be answered). From the same top down to under the board.
 * - `centre`: anyone not at the table (a crew member with news, a tip). From over the heading down to
 *   under your purse; your cards stay in view. Their portrait sits in its corner.
 * - `ours`: your own lines. At the buttons: from under your hand's name down to them, the "You" circle
 *   dipping into the button below.
 * - `full`: everything but the buttons.
 *
 * An edge always lands in a gap, never across something halfway.
 */
import type { SpeechLine } from './Speech.svelte';

export type CaptionKind = 'quip' | 'long' | 'centre' | 'ours' | 'full';

/** A rectangle in the page, as `getBoundingClientRect` gives it. */
export interface Edges {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** What a caption's place is pinned to, measured by the table (page px). */
export interface Anchors {
  /** The caption's own layer: the box is placed within it. */
  layer: Edges;
  /** The top of the table's content, and of the buttons. */
  top: number;
  buttons: number;
  /** The speaker, when they're at the table. */
  speaker?: {
    /** Their face (or their name, with no face): the notch points up at its middle. */
    face?: Edges;
    /** The foot of what's theirs that stays in view (their cards, their portrait, their seat). */
    below: number;
    /** Their seat, when they share the row with others; and the foot of the name over it. */
    seat?: Edges;
    named?: number;
  };
  /** The shared cards in the middle. */
  board: { top: number; bottom: number };
  /** The top of the heading over the board (which hand, which street). */
  heading: number;
  /** Your side: the foot of your hand's name, and of your purse. */
  yourName: number;
  yourPurse: number;
  /**
   * Something the line points at, to stay in view (How it works's "?", in the heading): the caption goes under it, down
   * over the board to your purse (above it, between the speaker's cards and the heading, there's no room for a sentence).
   */
  keep?: { top: number; bottom: number };
}

/** A caption's place, in px from its layer's edges (sides only when narrower than the layer); and the notch's x from its left. */
export interface CaptionBox {
  top: number;
  bottom: number;
  left?: number;
  right?: number;
  notch?: number;
}

/** What kind of caption a line is: by who says it (a rival at the table, you, anyone else) and what it asks. */
export function captionKind(line: SpeechLine, who: { rival: boolean; you: boolean }, beforeDeal = false): CaptionKind {
  if (line.size === 'full') return 'full';
  if (who.you) return 'ours';
  // (Before the deal the board's away: a quip there would have nothing under it. Unless it's said as the cards go out:
  // then it's a quip, over the board, so the deal is seen coming in beneath it.)
  // (And a line the script says is one, answers and all, when what it's about is on the board.)
  if (who.rival) return line.quip || (line.size === 'aside' && !line.replies && !line.names && (!beforeDeal || line.dealing)) ? 'quip' : 'long';
  return 'centre';
}

/** The caption's outer line, this far out from its box; and the clearance past what it mustn't touch. */
const OUTLINE = 5;
const CLEAR = 5;
/** Over the board, clear of the marks above its cards. */
const OVER_BOARD = 20;

/** Where a caption of this kind goes. */
export function placeCaption(kind: CaptionKind, a: Anchors): CaptionBox {
  const { layer } = a;
  const box = (from: number, to: number): CaptionBox => ({ top: from - layer.top, bottom: layer.bottom - to });
  const out = OUTLINE + CLEAR;
  const face = a.speaker?.face;
  const notch = face ? { notch: (face.left + face.right) / 2 - layer.left } : {};
  // (Never over what the line points at: under it, whatever its kind but the whole screen's.)
  if (a.keep && kind !== 'full') return box(a.keep.bottom + out, Math.max(a.yourPurse, a.keep.bottom + 120) + out);
  switch (kind) {
    case 'full':
      return box(a.top, a.buttons - out);
    case 'ours':
      return box(a.yourName + 8, a.buttons - out);
    case 'centre':
      return box(a.heading - out, a.yourPurse + out);
    case 'quip': {
      const seat = a.speaker?.seat;
      // Over the speaker's own seat, from just under their name: one thin line round it, so no room kept for an outer one.
      if (seat) return { top: (a.speaker?.named ?? seat.top) + 2 - layer.top, bottom: layer.bottom - seat.bottom, left: seat.left - layer.left, right: layer.right - seat.right };
      return { ...box((a.speaker?.below ?? a.top) + out, a.board.top - OVER_BOARD), ...notch };
    }
    case 'long':
      return { ...box((a.speaker?.below ?? a.top) + out, a.board.bottom + 8), ...notch };
  }
}

import type { Action, ArrangedHand } from '../../../engine';

/**
 * Morag's lesson on the hands: one round of the tutorial (offered after round
 * two, skippable), the deck openly rigged, her cards face up, climbing the
 * ladder street by street. The Flop shows the weak hands (high card, a pair,
 * her two pair); she rifles the deck for cards that suit you, and herself;
 * the Turn pairs the board and shows the middling ones (your flush over her
 * straight, her three twos); you give up the flush to hunt the house; the
 * River shows the big ones (your full house and four of a kind over her full
 * house). See docs/tutorial.md; what she says is in tutorial.cue.
 *
 *   The Flop 2♥ 3♣ 4♥. You A♥ 7♠ 4♣; Morag 2♠ 4♦ K♣.
 *   Swaps: you 7♠ 4♣ for 5♥ 6♥; she 4♦ K♣ for 5♠ 6♣.
 *   The Turn 2♦. You swap 5♥ 6♥ for 3♦ 3♠.
 *   The River 3♥. You lay 3♦ 3♠ (four threes); she lays 2♠ (twos full of threes).
 */
const STAND_PAT: Action = { type: 'draw', cardIds: [] };

/** The rigged deal, in the order the cards come off the deck: the Flop, the hole cards (you first), the Flop's swaps (yours, then hers), the Turn, your Turn swap, the River. */
export const handsDeal: ArrangedHand = {
  deck: ['2h', '3c', '4h', 'Ah', '2s', '7s', '4d', '4c', 'Kc', '5h', '6h', '5s', '6c', '2d', '3d', '3s', '3h'],
  opponent: [{ type: 'draw', cardIds: ['4d', 'Kc'] }, STAND_PAT, { type: 'compose', cardIds: ['2s'], jokers: 0 }],
};

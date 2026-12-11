import { HUMAN_ID, PRESETS, ROSTER, jokerCard, newGame, nextMonth, submitAction, type Action, type ArrangedHand, type GameState, type RulesConfig } from '../../../engine';
import type { RoundScript, Script } from '../../mechanics/script';
import { placeRound, readPlace } from '../../cue';
import { CUES, OATH, RESPECT } from '../../cues';
import { handsDeal } from './hands';

/**
 * Morag's lessons: the First Mate meets Morag and learns Snag Poker
 * from the one person on the river who disapproves of it. The script and its
 * reasoning are in docs/tutorial.md; what she says is in tutorial.cue.
 */
export const TUTORIAL = 'tutorial';

/** Snag Poker without the pot or the snags: those come later in the lessons. Her Oath lies dormant till then (no upkeep). */
const config: RulesConfig = {
  ...PRESETS.kansasDraw,
  preset: TUTORIAL,
  pot: false,
  totalJokers: 0,
};

const STAND_PAT: Action = { type: 'draw', cardIds: [] };

/**
 * Round one, Ducks full of Ladies. You: J♣ Q♥ K♦; Morag: A♣ 9♠ 5♥; the Flop
 * A♠ 2♣ Q♠ (you keep: a pair of queens and a straight draw). The Turn pairs
 * the deuces (2♦): you hold queens and deuces, she holds aces and deuces, and
 * she shows it. Swapping the jack and the king to fish for a deuce or a queen
 * is the best chance (about 21%, against 14% keeping all three, 13% swapping
 * the jack alone). You draw 2♥ 8♦; the River is 6♣. Your deuces full of
 * queens beat her two pair; holding one ace, she can't make aces full.
 */
const roundOne: ArrangedHand = {
  deck: ['As', '2c', 'Qs', 'Jc', 'Ac', 'Qh', '9s', 'Kd', '5h', '2d', '2h', '8d', '6c'],
  opponent: [STAND_PAT, STAND_PAT, { type: 'compose', cardIds: ['Ac', '9s'], jokers: 0 }],
};

/**
 * Round two, the wise fold. You: J♠ J♦ 3♣, a pair; Morag: Q♥ 10♥ 5♣, a flush
 * on the Flop (A♥ K♥ 9♥), the best there is. She stands pat twice; the Turn
 * brings a fourth heart, you have none, and her untouched hand says the rest.
 * (The J♥ would have made her a royal flush.)
 */
const roundTwo: ArrangedHand = {
  deck: ['Ah', 'Kh', '9h', 'Js', 'Qh', 'Jd', 'Th', '3c', '5c', '4h'],
  opponent: [STAND_PAT, STAND_PAT],
};

/** Round three, if you don't know your hands: Morag's lesson on them (src/story/hands.ts). Skipped if you do. */
export const HANDS_ROUND = 3;

/**
 * Round four, room for a snag: the first hand for buttons, both snags in
 * play. You: 8♠ 8♦ K♣ and Grudging Respect; Morag: A♣ K♦ 6♥ and the Solemn
 * Oath. The Flop 8♥ A♦ 4♣, the Turn 4♠, the River J♥. You call twice (no
 * swaps: the deck is arranged). On the River your eights make a full house,
 * which has no room for a snag; three eights with Respect riding still beat
 * her two pair (aces and fours, the Oath riding), and hand her your Respect.
 */
const roundFour: ArrangedHand = {
  deck: ['8h', 'Ad', '4c', '8s', 'Ac', '8d', 'Kd', 'Kc', '6h', '4s', 'Jh'],
  opponent: [STAND_PAT, STAND_PAT, { type: 'compose', cardIds: ['Ac'], jokers: 1 }],
};

/** The snags the lessons hand out: yours to pawn off on her, hers to pawn off on you (numbered in cues.ts, where her lines turn on them). */
export { RESPECT, OATH };

/**
 * The buttons come out: from the next round it's a real game, shuffled, for a
 * pot, a knockout until one side has all the buttons. 20 each; the ante counts
 * up from 3 (the lesson on the hands doesn't count), a button to see the Turn
 * and one for the River; each snag adds a button of upkeep to the ante, and a
 * lost snag costs 2. Coming straight from round two, the lesson on the hands
 * is passed by.
 */
export function giveButtons(prev: GameState): GameState {
  const state = structuredClone(prev);
  state.config = {
    ...state.config,
    pot: true,
    anteEvery: 1,
    antePast: 1,
  };
  state.currency = 'buttons';
  state.month = Math.max(state.month, HANDS_ROUND);
  for (const p of state.players) {
    p.money = 20;
    p.jokers = [jokerCard(p.id === HUMAN_ID ? RESPECT : OATH)];
  }
  return state;
}

/** The first two arranged rounds played as the script asks. */
function playTwoRounds(seed: number): GameState {
  let g = newTutorial(seed);
  g = submitAction(g, STAND_PAT);
  g = submitAction(g, { type: 'draw', cardIds: ['Jc', 'Kd'] });
  g = submitAction(g, { type: 'compose', cardIds: ['Qh', '2h'], jokers: 0 });
  g = nextMonth(g);
  g = submitAction(g, STAND_PAT);
  return submitAction(g, { type: 'fold' });
}

/** Straight on to the first hand for buttons, knowing your hands (tests, and trying it out). */
export function skipToButtons(seed: number): GameState {
  return nextMonth(giveButtons(playTwoRounds(seed)));
}

/** On to the lesson on the hands (trying it out). */
export function skipToHands(seed: number): GameState {
  return nextMonth(playTwoRounds(seed));
}

/** Another knockout after the last: 20 buttons each again, Respect back with you and the Oath with her. */
export function rematch(prev: GameState): GameState {
  const state = giveButtons(prev);
  for (const p of state.players) p.status = 'active';
  state.phase = 'monthEnd';
  return nextMonth(state);
}

export function newTutorial(seed: number): GameState {
  const morag = ROSTER.find((c) => c.id === 'morag')!;
  const game = newGame(seed, config, [{ def: morag, joins: 'start' }], {
    story: TUTORIAL,
    arranged: [roundOne, roundTwo, handsDeal, roundFour],
  });
  // Her Solemn Oath is hers from the first frame: her burden, part of who she is, long before it comes into play.
  game.players[1].jokers = [jokerCard(OATH)];
  game.round!.seats[1].jokers = [jokerCard(OATH)];
  return game;
}

/** What Morag says (tutorial.cue), lesson by lesson; and the knockout after. */
const LESSONS = readPlace(CUES.tutorial);
const NONE = { 'first lesson': false, 'second lesson': false, 'the hands': false, 'snag lesson': false, 'on to the snags': false, knockout: false };
// (Her quiz's `{guess}` goes through as written: the table draws it as the line comes up. Table.svelte.)
const lesson = (now: Partial<typeof NONE>): RoundScript => placeRound(LESSONS, { ...NONE, ...now }, { values: { guess: '{guess}' } });

export const tutorialScript: Script = {
  rounds: [
    lesson({ 'first lesson': true }),
    lesson({ 'second lesson': true, 'on to the snags': true }),
    // Round three, only if you don't know your hands: the lesson on them, and on to the snags.
    lesson({ 'the hands': true, 'on to the snags': true }),
    // Round four, for buttons with both snags in play, is still arranged: the snag lesson. From round five, the knockout.
    lesson({ 'snag lesson': true, knockout: true }),
  ],
  later: lesson({ knockout: true }),
};

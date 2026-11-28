/**
 * The coal depot at Rock Island: friendly, on strike, and the union's chest on
 * the table.
 */
import { PAMPHLETS, Rng, STRIKE_BUTTON, type RoundScript, type Step, type Talk, type TalkContext } from '../../mechanics';
import { t } from '../../../i18n';
import type { SpeechLine } from '../../../ui/Speech.svelte';
import { cueRound, readCue } from '../../cue';
import DEPOT_CUE from './depot.cue?raw';
import { DEPOT_COAL, DEPOT_HANDS, DEPOT_LOSS, DEPOT_PURSE } from '../../numbers';

/** The coal depot at Rock Island: friendly, and on strike. */
export const depot: Step[] = [
  {
    type: 'encounter',
    // Only talk (RIVER_TALK.depotTalk): nothing's staked or dealt until it's agreed.
    encounter: { id: 'depotTalk', stake: 'purse', rivals: [{ id: 'foreman', ai: 'careful', money: 25 }], goal: { type: 'evening' }, hands: 1, rules: { pot: false } },
    solved: [],
    choices: { leave: { end: true }, snag: {} },
  },
  {
    type: 'encounter',
    encounter: {
      id: 'depot',
      stake: 'purse',
      rivals: [
        { id: 'foreman', ai: 'careful', money: DEPOT_PURSE, jokers: [PAMPHLETS] },
        { id: 'rourke', ai: 'loose', money: DEPOT_PURSE, jokers: [STRIKE_BUTTON] },
      ],
      goal: { type: 'lose', min: DEPOT_LOSS, max: 25 },
      hands: DEPOT_HANDS,
      // (Counted: enough has to go to the strike chest before the last hand.)
      counted: true,
    },
    solved: [],
    failed: [],
    // Paid enough into the chest, the spill at the tipple: take it (the coal), or leave it.
    choices: {
      take: { effects: { coal: DEPOT_COAL }, then: [{ type: 'caption', lines: [], log: [{ text: 'Helped the depot crew clean up a coal spill. Bunker full.', kind: 'record' }] }] },
      leave: {},
    },
  },
  { type: 'slot' },
];

/** What's said at the depot (depot.cue), and what it turns on. */
export const DEPOT_CONDITIONS = ['at the gate', 'first visit', 'even hand', 'paid', 'last hand', 'folded'] as const;
const DEPOT_TALK = readCue(DEPOT_CUE, 'depot', DEPOT_CONDITIONS);

/** A friendly game with the strike chest on the table. The foreman never says what he wants, and the coal turns up all the same. */
function depotTalk({ hand, lost, foldedOut, fixed, met, seed }: TalkContext, gate = false): RoundScript {
  const round = cueRound(
    DEPOT_TALK,
    'depot',
    { 'at the gate': gate, 'first visit': !met, 'even hand': hand % 2 === 0, paid: lost >= DEPOT_LOSS, 'last hand': hand === DEPOT_HANDS, folded: foldedOut },
    { pick: (n) => new Rng(seed + hand).shuffle([...Array(n).keys()])[hand % n] },
  );
  if (gate) return round;
  // Whoever fixed a snag says so first (by its name: it's the game's, not the file's).
  const sorted = fixed.map(({ id, snag }): SpeechLine => ({ size: 'scene', who: id, text: `I’ll sort out ${t(`joker.${snag}`)}, Captain. Got nothing better to do.` }));
  return { ...round, verdict: [...sorted, ...(round.verdict ?? [])] };
}

export const depotTalks: Record<string, Talk> = {
  depotTalk: ((ctx: TalkContext) => depotTalk(ctx, true)) as Talk,
  depot: ((ctx: TalkContext) => depotTalk(ctx)) as Talk,
};

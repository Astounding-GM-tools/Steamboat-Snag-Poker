/**
 * The Derry Belle, of an evening (docs/bingo.md): Captain Jack Voss and his in-laws, Finlay and Morag,
 * bound for Dubuque and the President's rally, at Snag for buttons. Open once Gaylord's let slip why Voss
 * holds him to his contract. The Captain's dealt Trust and Charm (this table's own): both on the in-laws,
 * and they'll listen. Take them up to Dubuque, and Voss has no need of Gaylord: noon is Snag again.
 * Finlay sneaks off to Bettendorf now and then. What's said is in derryBelle.cue.
 */
import { BELLE_SNAGS, type EncounterDef, type JourneyState, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import { FLAG } from '../../flags';
import { cueRound, readCue } from '../../cue';
import BELLE_CUE from './derryBelle.cue?raw';

/** The in-laws, at the table. */
const IN_LAWS = ['finlay', 'morag'];
/** How long the evening's game goes on, and what each brings to it. */
const BELLE_HANDS = 6;
const BELLE_STACK = 12;

/** Finlay's at the table, or at Bettendorf again (he slips off every third evening). */
const finlayAboard = (state: JourneyState) => state.mornings % 3 !== 0;

export const belleGame = (state: JourneyState): EncounterDef => ({
  id: 'derryBelle',
  stake: 'strength',
  rivals: [
    { id: 'voss', ai: 'careful', money: BELLE_STACK },
    { id: 'morag', ai: 'careful', money: BELLE_STACK },
    ...(finlayAboard(state) ? [{ id: 'finlay', ai: 'loose' as const, money: BELLE_STACK }] : []),
  ],
  goal: { type: 'evening' },
  hands: BELLE_HANDS,
  stack: BELLE_STACK,
  dealt: [BELLE_SNAGS.trust, BELLE_SNAGS.charm],
});

export const derryBelle = (state: JourneyState): Step[] => [
  { type: 'caption', lines: [], log: [{ text: 'Rowed across to the Derry Belle, for cards with Captain Voss and his in-laws.', kind: 'record' }] },
  {
    type: 'encounter',
    encounter: belleGame(state),
    solved: [],
    choices: {
      // "Yes": the in-laws come aboard, and Gaylord's free (the flag is both).
      passengers: {
        effects: { flag: FLAG.inLaws },
        then: [
          {
            type: 'caption',
            lines: [{ who: 'you', text: 'I would be honored to take you up. No charge.' }],
            log: [{ text: 'Captain Voss’s in-laws, Finlay and Morag, came aboard, bound for Dubuque and the President’s rally.', kind: 'record' }],
          },
        ],
      },
    },
  },
  { type: 'dawn' },
];

/** Who holds the table's own snags now. */
function holders(journey: JourneyState): Record<number, string | undefined> {
  const seats = journey.encounter?.session.seats ?? [];
  const at = (snag: number) => seats.find((p) => p.jokers.some((j) => j.index === snag))?.id;
  return { [BELLE_SNAGS.trust]: at(BELLE_SNAGS.trust), [BELLE_SNAGS.charm]: at(BELLE_SNAGS.charm) };
}

/** Both on the in-laws: they've warmed to the Captain. */
export function inLawsWon(journey: JourneyState): boolean {
  const h = holders(journey);
  return [BELLE_SNAGS.trust, BELLE_SNAGS.charm].every((snag) => IN_LAWS.includes(h[snag] ?? ''));
}

/** What's said aboard (derryBelle.cue), and what it turns on. */
export const BELLE_CONDITIONS = ['first hand', 'first visit', 'finlay aboard', 'in-laws won', 'last hand'] as const;
const BELLE_TALK = readCue(BELLE_CUE, 'derryBelle', BELLE_CONDITIONS);

export function belleTalk({ hand, met, day, journey }: TalkContext): RoundScript {
  return cueRound(BELLE_TALK, 'derryBelle', {
    'first hand': hand === 1,
    'first visit': !met,
    'finlay aboard': !!journey.encounter?.session.seats.some((p) => p.id === 'finlay'),
    // Both of the table's snags on the in-laws: they've warmed to the Captain, and the question can be put.
    'in-laws won': inLawsWon(journey),
    // The last hand, and they haven't warmed: a good night all the same; there's always tomorrow.
    'last hand': hand === BELLE_HANDS,
  }, { day });
}

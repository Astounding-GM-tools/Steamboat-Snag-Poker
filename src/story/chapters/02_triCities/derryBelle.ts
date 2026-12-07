/**
 * The Derry Belle, of an evening (docs/bingo.md): Captain Jack Voss and his in-laws, Finlay and Morag,
 * bound for Dubuque and the President's rally, at Snag for buttons. Open once Gaylord's let slip why Voss
 * holds him to his contract. The Captain's dealt Trust and Charm (this table's own): both on the in-laws,
 * and they'll listen. Take them up to Dubuque, and Voss has no need of Gaylord: noon is Snag again.
 * What's said is in derryBelle.cue.
 */
import { BELLE_SNAGS, type EncounterDef, type JourneyState, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import { FLAG } from '../../flags';
import { mapLines, placeRound, readPlace } from '../../cue';
import { CUES } from '../../cues';

/** The in-laws, at the table. */
const IN_LAWS = ['finlay', 'morag'];
/** How long the evening's game goes on, and what each brings to it. */
const BELLE_HANDS = 6;
const BELLE_STACK = 12;

export const belleGame = (_state?: JourneyState): EncounterDef => ({
  id: 'derryBelle',
  stake: 'strength',
  rivals: [
    { id: 'voss', ai: 'careful', money: BELLE_STACK },
    { id: 'morag', ai: 'careful', money: BELLE_STACK },
    { id: 'finlay', ai: 'loose', money: BELLE_STACK },
  ],
  goal: { type: 'evening' },
  hands: BELLE_HANDS,
  stack: BELLE_STACK,
  dealt: [BELLE_SNAGS.trust, BELLE_SNAGS.charm],
});

export const derryBelle = (state: JourneyState): Step[] => [
  { type: 'caption', lines: [], log: [{ text: 'The Captain rowed across to the Derry Belle, for cards with Captain Voss.', kind: 'record' }] },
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
            lines: mapLines(BELLE_TALK, 'passengers'),
            log: [{ text: 'Finlay, a gentleman of leisure, and his wife Morag came aboard, bound for Dubuque. I think they are the in-laws of someone important. They are going to see the President!', kind: 'record' }],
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

/** What's said aboard (derryBelle.cue; what it turns on, in cues.ts). */
const BELLE_TALK = readPlace(CUES.derryBelle);

export function belleTalk({ hand, met, day, journey }: TalkContext): RoundScript {
  // Who holds the table's own snags: each in-law, and Voss, has a word as one comes to them (once an evening).
  const h = holders(journey);
  const has = (id: string, snag: number) => h[snag] === id;
  return placeRound(BELLE_TALK, {
    'morag trusts': has('morag', BELLE_SNAGS.trust),
    'morag charmed': has('morag', BELLE_SNAGS.charm),
    'finlay trusts': has('finlay', BELLE_SNAGS.trust),
    'finlay charmed': has('finlay', BELLE_SNAGS.charm),
    'voss charmed': has('voss', BELLE_SNAGS.charm),
    'first hand': hand === 1,
    'first visit': !met,
    // Both of the table's snags on the in-laws: they've warmed to the Captain, and the question can be put.
    'in-laws won': inLawsWon(journey),
    // The last hand, and they haven't warmed: a good night all the same; there's always tomorrow.
    'last hand': hand === BELLE_HANDS,
  }, { day });
}

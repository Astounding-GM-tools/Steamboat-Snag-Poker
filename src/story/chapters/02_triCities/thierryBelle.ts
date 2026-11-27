/**
 * The Thierry Belle, of an evening (docs/bingo.md): Captain Jack Voss and his in-laws, Finlay and Morag,
 * bound for Dubuque and the President's rally, at Snag for buttons. Open once Gaylord's let slip why Voss
 * holds him to his contract. The Captain's dealt Trust and Charm (this table's own): both on the in-laws,
 * and they'll listen. Take them up to Dubuque, and Voss has no need of Gaylord: noon is Snag again.
 * Finlay sneaks off to Bettendorf now and then. The Captain's lines are the author's; the rest are drafts.
 */
import { BELLE_SNAGS, type EncounterDef, type JourneyState, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import type { SpeechLine } from '../../../ui/Speech.svelte';
import { FLAG } from '../../flags';
import { say, you } from '../../lines';

/** The in-laws, at the table. */
const IN_LAWS = ['finlay', 'morag'];
/** How long the evening's game goes on, and what each brings to it. */
const BELLE_HANDS = 6;
const BELLE_STACK = 12;

/** Finlay's at the table, or at Bettendorf again (he slips off every third evening). */
const finlayAboard = (state: JourneyState) => state.mornings % 3 !== 0;

export const belleGame = (state: JourneyState): EncounterDef => ({
  id: 'thierryBelle',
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

export const thierryBelle = (state: JourneyState): Step[] => [
  { type: 'caption', lines: [], log: [{ text: 'Rowed across to the Thierry Belle, for cards with Captain Voss and his in-laws.', kind: 'record' }] },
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

export function belleTalk({ hand, met, day, journey }: TalkContext): RoundScript {
  const finlay = journey.encounter?.session.seats.some((p) => p.id === 'finlay');
  const deal: SpeechLine[] =
    hand !== 1
      ? []
      : !met
        ? [
            say('voss', ['Captain! Jack Voss, of the Belle. Come aboard.', 'These are my wife’s people, Finlay and Morag. Bound for Dubuque, for the President’s rally.']),
            ...(finlay ? [say('morag', 'Finlay is staying in tonight.'), say('finlay', 'I am staying in tonight.')] : [say('morag', 'Finlay has gone to bed early. He tells me.')]),
          ]
        : [finlay ? say('voss', 'Back again, Captain? Deal her in, Morag.') : say('morag', 'Finlay has gone to bed early. Again.')];
  // Both of the table's snags on the in-laws: they've warmed to the Captain, and the question can be put.
  if (inLawsWon(journey)) {
    const asked = `belle:${day}`;
    return {
      ...(deal.length ? { deal } : {}),
      verdict: [
        { ...say('morag', 'You’re good company, Captain. Better than some.'), once: asked, replies: [{ label: 'Good night', end: true }, { label: 'Passengers', go: 'offer' }] },
        {
          ...you('Matter of fact, I am going up to Dubuque myself. I can’t offer the outstanding amenities of this fine ship, but if you would like to travel up with me, my best room is at your disposal.'),
          id: 'offer',
          branch: true,
          next: 'really',
        },
        { ...say('morag', 'Do you really mean that, Captain?'), id: 'really', branch: true, replies: [{ label: 'No', go: 'no' }, { label: 'Yes', effect: 'passengers', end: true }] },
        { ...you('Forget I said anything. I would not dream to come between you lovely folks and your son-in-law.'), id: 'no', branch: true },
      ],
    };
  }
  // The last hand, and they haven't warmed: a good night all the same; there's always tomorrow.
  const last = hand === BELLE_HANDS;
  return {
    ...(deal.length ? { deal } : {}),
    ...(last ? { verdict: [{ ...say('voss', 'That’s the evening, Captain.'), replies: [{ label: 'Good night', end: true }, { label: 'Well played', end: true }] }] } : {}),
  };
}

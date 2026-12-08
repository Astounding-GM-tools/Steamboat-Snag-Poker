/**
 * The Derry Belle, of an evening (docs/bingo.md): Captain Jack Voss and his in-laws, Finlay and Morag,
 * bound for Dubuque and the President's rally, at Snag for buttons. Open once Gaylord's let slip why Voss
 * holds him to his contract. The Captain's dealt Trust and Charm (this table's own): both on the in-laws,
 * and they'll listen. Take them up to Dubuque, and Voss has no need of Gaylord: noon is Snag again.
 * What's said is in derryBelle.cue.
 */
import { BELLE_SNAGS, PLAYER_ID, morningStrength, type EncounterDef, type JourneyState, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import { FLAG } from '../../flags';
import { mapLines, placeRound, readPlace } from '../../cue';
import { CUES } from '../../cues';

/** How long the evening's game goes on. */
const BELLE_HANDS = 6;
/**
 * What each brings to it. You, the morning's Power (the boat as she is: her boiler, her engine, her crew fed or
 * not); Voss, his own boat's (the Belle's a fine boat: a scrappy upstart comes aboard with half as much, and
 * upgrades and hard work are the remedy), but he'd as soon not win, and plays stubborn. Finlay, the rich fool, a
 * tall stack he throws about. Morag, the best player at the table and the slimmest purse: the clever wife.
 */
const VOSS_STACK = 34;
const FINLAY_STACK = 45;
const MORAG_STACK = 15;

export const belleGame = (state?: JourneyState): EncounterDef => {
  const power = state ? morningStrength(state) : 18;
  return {
    id: 'derryBelle',
    stake: 'strength',
    rivals: [
      { id: 'voss', ai: 'stubborn', money: VOSS_STACK },
      { id: 'morag', ai: 'careful', money: MORAG_STACK },
      // The way to Morag is through Finlay: Trust that comes to him while he's charmed, he hands to her (even out of the game).
      { id: 'finlay', ai: 'anarchist', money: FINLAY_STACK, passes: [{ snag: BELLE_SNAGS.trust, while: BELLE_SNAGS.charm, to: 'morag' }] },
    ],
    goal: { type: 'evening' },
    hands: BELLE_HANDS,
    stack: power,
    dealt: [BELLE_SNAGS.trust, BELLE_SNAGS.charm],
    // None left with the Captain, when it's over: Charm suits Finlay, and Trust is Morag's.
    sortsOut: { [BELLE_SNAGS.charm]: 'finlay', [BELLE_SNAGS.trust]: 'morag' },
  };
};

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

/**
 * The game's ending with neither of the table's snags on the Captain's side (played to them, tonight or an evening
 * before): they've warmed to the Captain, and the question can be put. (Its last hand, or the Captain's out, or
 * everyone else is.)
 */
export function inLawsWon(journey: JourneyState, hand: number): boolean {
  const s = journey.encounter?.session;
  const me = s?.seats.find((p) => p.id === PLAYER_ID);
  if (!s || !me) return false;
  const ending = hand >= BELLE_HANDS || s.phase === 'over' || me.out;
  return ending && !me.jokers.some((j) => j.index === BELLE_SNAGS.trust || j.index === BELLE_SNAGS.charm);
}

/** What's said aboard (derryBelle.cue; what it turns on, in cues.ts). */
const BELLE_TALK = readPlace(CUES.derryBelle);

export function belleTalk({ hand, met, day, journey }: TalkContext): RoundScript {
  // Who holds the table's own snags: each in-law, and Voss, has a word as one comes to them (once an evening).
  const h = holders(journey);
  const has = (id: string, snag: number) => h[snag] === id;
  // Trust Morag has from Finlay (this hand, or earlier tonight), not from the Captain's cards.
  const e = journey.encounter;
  const handed = [...(e?.handedOn ?? []), ...(e?.session.settled?.passed ?? [])].some((p) => p.to === 'morag' && p.snag === BELLE_SNAGS.trust);
  return placeRound(BELLE_TALK, {
    'morag trusts': has('morag', BELLE_SNAGS.trust) && !handed,
    'finlay hands trust': has('morag', BELLE_SNAGS.trust) && handed,
    'morag charmed': has('morag', BELLE_SNAGS.charm),
    'finlay trusts': has('finlay', BELLE_SNAGS.trust),
    'finlay charmed': has('finlay', BELLE_SNAGS.charm),
    'voss charmed': has('voss', BELLE_SNAGS.charm),
    'first hand': hand === 1,
    'first visit': !met,
    // Both of the table's snags on the in-laws: they've warmed to the Captain, and the question can be put.
    'in-laws won': inLawsWon(journey, hand),
    // The last hand, and they haven't warmed: a good night all the same; there's always tomorrow.
    'last hand': hand === BELLE_HANDS,
    // Out before the last hand, a snag of the table's still on the Captain's side: Finlay sees the Captain off.
    busted: hand < BELLE_HANDS && !!journey.encounter?.session.seats.find((p) => p.id === PLAYER_ID)?.out && !inLawsWon(journey, hand),
  }, { day });
}

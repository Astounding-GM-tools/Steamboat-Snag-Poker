/**
 * Bettendorf: batty about betting. The saloon's table, played till someone
 * wins with three of a kind; and breakfast, where Gaylord is staying.
 */
import { Rng, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import { GAYLORD_STAY, gaylordInTown } from '../../characters/gaylord';
import { FLAG, isGaylordFree } from '../../flags';
import { placeRound, readPlace } from '../../cue';
import { CUES } from '../../cues';
import { BREAKFAST_STRENGTH, GAYLORD_PURSE, LOAN, TRI_CITIES_HANDS, TRI_CITIES_PURSE } from '../../numbers';

export const saloon: Step[] = [
  {
    type: 'encounter',
    encounter: {
      id: 'triCities',
      stake: 'purse',
      rivals: [
        { id: 'odds', ai: 'loose', money: TRI_CITIES_PURSE },
        { id: 'finlay', ai: 'loose', money: TRI_CITIES_PURSE },
      ],
      guests: [
        // Gaylord in his ten days in town (from the Captain's first noon at the Pilot Games); Tripp the rest of the time.
        { rival: { id: 'gaylord', ai: 'gambler', money: GAYLORD_PURSE }, during: GAYLORD_STAY },
        { rival: { id: 'tripp', ai: 'careful', money: TRI_CITIES_PURSE }, outside: GAYLORD_STAY },
      ],
      marks: { rival: 'gaylord', flag: FLAG.beatGaylord },
      goal: { type: 'trips' },
      hands: TRI_CITIES_HANDS,
    },
    solved: [],
  },
  { type: 'caption', lines: [], log: [{ text: 'The crew stayed aboard, playing Snag for buttons. Lars sang.', kind: 'record' }] },
  { type: 'dawn' },
];

/** Treating the crew at the saloon. And look, there's Gaylord, what a coincidence. He only brings up what he'd offer you. */
export const breakfast: Step[] = [
  { type: 'caption', lines: [], log: [{ text: 'Captain treated the crew to breakfast at the Bettendorf saloon.', kind: 'record' }], effects: { tomorrow: BREAKFAST_STRENGTH } },
  {
    type: 'encounter',
    // Only talk (RIVER_TALK.breakfast): what he brings up depends on who you are to him.
    encounter: { id: 'breakfast', stake: 'purse', rivals: [{ id: 'gaylord', ai: 'gambler', money: 40 }], goal: { type: 'evening' }, hands: 1, rules: { pot: false } },
    solved: [],
    choices: {
      take: { effects: { purse: LOAN, flag: FLAG.owesGaylord } },
      pass: {},
    },
  },
  { type: 'slot' },
];

/** What's said at the saloon's table (bettendorf.cue; what it turns on, in cues.ts). */
const TRI_CITIES_TALK = readPlace(CUES.bettendorf);

/** The Tri-Cities: how many cities there are is a matter of opinion, and so is what settles a game. */
export function triCitiesTalk({ hand, seed, trips, met, journey }: TalkContext): RoundScript {
  return placeRound(
    TRI_CITIES_TALK,
    {
      introductions: hand === 1 && !met,
      'first hand': hand === 1,
      'first visit': !met,
      'gaylord in town': gaylordInTown(journey),
      'third hand': hand === 3,
      trips,
      'last hand': hand === TRI_CITIES_HANDS,
      // Gaylord, at the first hand, by how things stand at noon.
      'gaylord free': isGaylordFree(journey.flags),
      thanked: journey.flags.includes('said:gaylordThanks'),
      'bingo days': journey.flags.includes(FLAG.bingo),
      'in-laws tip': journey.flags.includes(FLAG.inLawsTip),
      'known gaylord': met && journey.flags.includes('met:gaylord'),
    },
    // Odds's bets, a different one each hand.
    { pick: (n) => new Rng(seed).shuffle([...Array(n).keys()])[hand % n] },
  );
}

/** Over breakfast (breakfast.cue): he only brings up what he'd offer you. */
const BREAKFAST_TALK = readPlace(CUES.breakfast);
export function breakfastTalk({ journey }: TalkContext): RoundScript {
  const { flags } = journey;
  return placeRound(BREAKFAST_TALK, { 'a loan on offer': flags.includes(FLAG.beatGaylord) && !flags.includes(FLAG.owesGaylord) }, { values: { loan: LOAN } });
}

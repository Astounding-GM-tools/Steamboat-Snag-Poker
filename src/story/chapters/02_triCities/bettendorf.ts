/**
 * Bettendorf: batty about betting. The saloon's table, played till someone
 * wins with three of a kind; and breakfast, where Gaylord is staying.
 */
import { Rng, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import { GAYLORD_STAY, breakfastTalk, gaylordAtTheSaloon, gaylordInTown } from '../../characters/gaylord';
import { FLAG } from '../../flags';
import { cueRound, readCue } from '../../cue';
import TRI_CITIES_CUE from './bettendorf.cue?raw';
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

/** What's said at the saloon's table (bettendorf.cue), and what it turns on. */
export const TRI_CITIES_CONDITIONS = ['introductions', 'first hand', 'first visit', 'gaylord in town', 'third hand', 'trips', 'last hand'] as const;
const TRI_CITIES_TALK = readCue(TRI_CITIES_CUE, 'bettendorf', TRI_CITIES_CONDITIONS);

/** The Tri-Cities: how many cities there are is a matter of opinion, and so is what settles a game. */
export function triCitiesTalk({ hand, seed, trips, met, journey }: TalkContext): RoundScript {
  const round = cueRound(
    TRI_CITIES_TALK,
    'bettendorf',
    {
      introductions: hand === 1 && !met,
      'first hand': hand === 1,
      'first visit': !met,
      'gaylord in town': gaylordInTown(journey),
      'third hand': hand === 3,
      trips,
      'last hand': hand === TRI_CITIES_HANDS,
    },
    // Odds's bets, a different one each hand.
    { pick: (n) => new Rng(seed).shuffle([...Array(n).keys()])[hand % n] },
  );
  // Gaylord's own lines at the saloon, after the house's (he needn't introduce himself twice).
  if (hand !== 1) return round;
  return { ...round, deal: [...(round.deal ?? []), ...gaylordAtTheSaloon(journey, met ? journey.flags.includes('met:gaylord') : undefined)] };
}

export { breakfastTalk };

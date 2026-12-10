/**
 * Bettendorf: batty about betting. The saloon's table, played till someone
 * wins with three of a kind.
 */
import { Rng, type RoundScript, type Step, type TalkContext } from '../../mechanics';
import { GAYLORD_STAY, gaylordInTown } from '../../characters/gaylord';
import { FLAG, isGaylordFree } from '../../flags';
import { placeRound, readPlace } from '../../cue';
import { CUES } from '../../cues';
import { GAYLORD_PURSE, TRI_CITIES_HANDS, TRI_CITIES_PURSE } from '../../numbers';

export const saloon: Step[] = [
  {
    type: 'encounter',
    encounter: {
      id: 'triCities',
      stake: 'purse',
      // Gaylord always: the saloon's his den (his lines start with the first noon, when the story finds him).
      rivals: [
        { id: 'odds', ai: 'loose', money: TRI_CITIES_PURSE },
        { id: 'gaylord', ai: 'gambler', money: GAYLORD_PURSE },
      ],
      guests: [
        // Tripp, but not in Gaylord's ten days of bingo at noon (from the Captain's first noon at the Pilot Games): Finlay sits in then.
        { rival: { id: 'tripp', ai: 'careful', money: TRI_CITIES_PURSE }, outside: GAYLORD_STAY },
        { rival: { id: 'finlay', ai: 'loose', money: TRI_CITIES_PURSE }, during: GAYLORD_STAY },
      ],
      marks: { rival: 'gaylord', flag: FLAG.beatGaylord },
      goal: { type: 'trips' },
      hands: TRI_CITIES_HANDS,
      // The Highrollers: a high rollers' table, a raise on the River (as at the League's final table).
      rules: { raising: true },
    },
    solved: [],
  },
  { type: 'dawn' },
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
      trips,
      'last hand': hand === TRI_CITIES_HANDS,
      // Gaylord, at the first hand, by how things stand at noon.
      'gaylord free': isGaylordFree(journey.flags),
      thanked: journey.flags.includes('said:gaylordThanks'),
      'bingo days': journey.flags.includes(FLAG.bingo),
      'in-laws tip': journey.flags.includes(FLAG.inLawsTip),
    },
    // Odds's bets, a different one each hand.
    { pick: (n) => new Rng(seed).shuffle([...Array(n).keys()])[hand % n] },
  );
}

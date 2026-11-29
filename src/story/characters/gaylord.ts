/**
 * Gaylord Montague, Esquire. At Davenport's noon for the Derry Belle's captain, bound by his word and
 * stuck at bingo till someone gets him out of it (docs/bingo.md); Bettendorf of an evening.
 * What he says is in the files of those tables: noon.cue, bettendorf.cue.
 */
import { staying, type JourneyState, type Stay } from '../mechanics';
import { GAYLORD_BINGO_DAYS } from '../numbers';

/** His ten days in the Tri-Cities: from the Captain's first noon at the Pilot Games (bingo at noon, Bettendorf of an evening). */
export const GAYLORD_STAY: Stay = { since: 'bingoFrom', days: GAYLORD_BINGO_DAYS };
/** He's in town (at the saloon's table). */
export const gaylordInTown = (state: JourneyState) => staying(state, GAYLORD_STAY);

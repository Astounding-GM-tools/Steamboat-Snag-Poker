/** Every tuning number of the story, in one place. Guesses until played; change them here. */

/** Muscatine. */
export const START_PURSE = 50;
export const START_COAL = 2;
export const DOCK_FEE_AMOUNT = 37;
export const HARBOUR_MASTER_PURSE = 40;
export const HARBOUR_HANDS = 5;

/** The Sandbar: big enough, and late enough in the day, that the boat usually spends the night on it. */
export const SANDBAR_PILE = 20;
export const SANDBAR_HANDS = 4;
/** Each new morning on it. */
export const SANDBAR_MORNING_HANDS = 8;

/** The Tri-Cities. */
export const TRI_CITIES_HANDS = 6;
export const TRI_CITIES_PURSE = 30;
export const DEPOT_HANDS = 6;
/** Lost at showdowns: what the strike chest wants before the coal turns up. */
export const DEPOT_LOSS = 12;
export const DEPOT_PURSE = 30;
/** Some sacks fall off the heap: a bunker's worth. */
export const DEPOT_COAL = 6;
export const DOCKING_FEE = 3;
export const JOB_COAL = 1;
/** What the odd jobs pay (cattle freight little, but it burns no coal: the way out when broke and out of it). */
export const JOB_PAY = { timber: 10, cattle: 4, mail: 9 };
/** Salvage camping below the rapids: no coal burned, this many crates fished out (a hand each, for the crew's strength), each worth this much won. */
export const SALVAGE_CRATES = 4;
export const SALVAGE_ANTE = 3;

/** The Pilot Games. */
export const MORNING_ENTRY = 5;
export const NOON_ENTRY = 20;
/** A table goes on till one has it all; this is only so it can't go on for ever. */
export const TOURNAMENT_HANDS = 40;

/** The rapids: a full bunker to try them, each push a load. */
export const CLIMB_COAL = 6;
/**
 * The rapids' chains, each as deep as a crew of about 35 (a boiler overhauled): Molly alone, then Campbell and
 * Duckie together, then Louie and Smith on the Long Reach, with Ellie sitting in on the Captain's side.
 */
export const CHAIN_STRENGTH = 35;
/** Campbell and Duckie: deeper than Molly, since two chains at one table wear each other down too. */
export const CAMPBELL_STRENGTH = 60;
/**
 * The Long Reach's two, Louie and Smith: far deeper, all power and fury (with Ellie on your side, 35 each was a
 * pushover). 80 since the Captain's side shares its pots (2026-12-12): a plain boat clears it about as often as before
 * (about a third of pushes), a boat set up for Callie about twice as often.
 */
export const LONG_REACH_STRENGTH = 80;
/**
 * Callie (Ellie) at the wheel on the Long Reach (pilotStack), filled again for every push: she comes in with `base` (a
 * stock boat's crew, as she always did), `perTier` more for each tier of helm above stock (the Hydraulic Control
 * System), and `reads` for every point the hands on deck give the boat's Control: a pilot reads a well-run deck as no
 * deckhand can (Willie out of the galley onto the deck); the rest of it (a supper, the deck game's buttons) once.
 * Nothing done, she's as she was; everything done, she's worth twice that or more. Found out, never told.
 */
export const ELLIE_PILOT = { base: 18, perTier: 25, reads: 3 };
/** A push goes on till one side has nothing left; this is only so it can't go on for ever. (What a failed push wore off the river stays worn off.) */
export const CLIMB_HANDS = 60;
/** The strength Gus would call ready. */
export const READY_STRENGTH = 34;

/** Gaylord in the Tri-Cities: his purse at the saloon, the loan he offers. */
/** Days Gaylord's at bingo, from the Captain's first noon at the Pilot Games: on the last, he wins at last (unless the Captain does). */
export const GAYLORD_BINGO_DAYS = 10;
export const GAYLORD_PURSE = 60;

/** Lars has a few words after this many days. */
export const A_WEEK = 7;

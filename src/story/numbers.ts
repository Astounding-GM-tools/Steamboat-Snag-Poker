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
export const BREAKFAST_COST = 4;
export const BREAKFAST_STRENGTH = 4;
export const JOB_COAL = 1;
export const JOB_PAY = { timber: 10, cattle: 14, mail: 9 };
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
/** The rapids' stacks, against a crew of about 35 (a boiler overhauled): even, then twice theirs, then three times. */
export const STAGE_STRENGTH = { molineChain: 35, campbellsChain: 70, longReach: 105 };
/** A push goes on till one side has nothing left; this is only so it can't go on for ever. (What a failed push wore off the river stays worn off.) */
export const CLIMB_HANDS = 60;
/** The strength Gus would call ready. */
export const READY_STRENGTH = 34;

/** Gaylord's week, by Days gone, whatever you do. */
export const GAYLORD_FIRST_HIRE = 3;
/** Days Gaylord's at bingo, from the Captain's first noon at the Pilot Games: on the last, he wins at last (unless the Captain does). */
export const GAYLORD_BINGO_DAYS = 10;
export const GAYLORD_LEAVES = 21;
export const GAYLORD_PURSE = 60;
export const LOAN = 50;

/** Lars has a few words after this many days. */
export const A_WEEK = 7;

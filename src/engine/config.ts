export type Schedule = [number, number, number];

export interface RulesConfig {
  /** Display name of the preset this config came from (informational). */
  preset: string;
  /** Community cards revealed on Flop, Turn, River. */
  communitySchedule: Schedule;
  /** Cards in each player's hand, dealt with the Flop. */
  handSize: number;
  /** Snags in the game; unowned ones are shuffled into the deck. */
  totalJokers: number;
  /** One more unowned snag goes into the deck every N crossings. */
  shuffledJokerEveryMonths: number;
  /** Dollars the loser pays the winner for every snag they put in their losing hand. */
  jokerForfeit: number;
  /** Play for a pot (antes, street fees, discard fees); without one (a lesson), no money changes hands. */
  pot: boolean;
  /**
   * A table's side rule, an attrition game: each pot goes down the river. Whoever wins it takes back only their own
   * stake; what the losers put in is gone. Nobody comes out ahead: the last with anything left wins. (The river's
   * tables in the story: The Sandbar, debris, the rapids. Never the League.) With an ally at the table (a seat on
   * the Captain's side), when one of that side wins, the whole side takes back its own stakes.
   */
  attrition?: boolean;
  /**
   * A table's side rule, a high rollers' table: one raise on the River (three times the table ante), the rest matching it or
   * folding (the League's final table, and in the story the Bettendorf Highrollers).
   */
  raising?: boolean;
  /** The ante is ceil(crossing / anteEvery). */
  anteEvery: number;
  /** Crossings played before the pot came in (a lesson's), not counted towards the ante. */
  antePast?: number;
  /** The Turn and River fees are floor(ante / divisor). */
  streetFeeDivisors: [number, number];
  startMoney: number;
}

/** Named rule sets for play-testing and simulation. */
export const PRESETS: Record<string, RulesConfig> = {
  /**
   * Snag Poker, the game: three cards, discard any on the Flop and Turn,
   * compose your hand on the River, play for the pot. Free snags are
   * shuffled into the deck after the Flop.
   */
  draw: {
    preset: 'draw',
    communitySchedule: [3, 1, 1],
    handSize: 3,
    totalJokers: 10,
    shuffledJokerEveryMonths: 2,
    jokerForfeit: 5,
    pot: true,
    anteEvery: 3,
    streetFeeDivisors: [3, 2],
    startMoney: 50,
  },
};
/** Kansas Draw: the same game with a plain deck, no snags at all. */
PRESETS.kansasDraw = { ...PRESETS.draw, preset: 'kansasDraw', totalJokers: 0 };

export const DEFAULT_CONFIG: RulesConfig = PRESETS.draw;

/**
 * The Rock Island Rapids: the Pilot Games at Davenport, Ellie Sawyer, and the
 * climb to LeClaire. See docs/story.md, "The Pilot's Tournament".
 */
import { TROUBLE, type Rival, type RoundScript, type Step, type StoryLine, type Talk, type TalkContext } from '../../mechanics';
import { AT_LECLAIRE } from '../../log';
import { FLAG } from '../../flags';
import { CHAPTER_1, TRI_CITIES_AT } from '../01_muscatine';
import type { PlaceName } from '../../map/places';
import { mapLines, mapSay, placeRound, readPlace } from '../../cue';
import { CUES } from '../../cues';

/** What's said at noon (noon.cue) and on the climb (climb.cue), at the tables and over the map. */
const NOON = readPlace(CUES.noon);
const CLIMB = readPlace(CUES.climb);
import { CLIMB_HANDS, GAYLORD_BINGO_DAYS, MORNING_ENTRY, NOON_ENTRY, CAMPBELL_STRENGTH, CHAIN_STRENGTH, ELLIE_PILOT, LONG_REACH_STRENGTH, TOURNAMENT_HANDS } from '../../numbers';

/** Where a day lost at the Games goes on from. */
const DAY_OVER = 'dayOver';

const ENTRANTS = [
  { id: 'konrad', ai: 'bully' as const },
  { id: 'maxMoritz', ai: 'griefer' as const },
  { id: 'ignatz', ai: 'anarchist' as const },
  { id: 'nemo', ai: 'dreamer' as const },
  { id: 'walrus', ai: 'shark' as const },
  { id: 'lenny', ai: 'defeatist' as const },
  // Plain captains off the packet lines: dour, careful with their money, no gamblers. (No Eliza: a high
  // roller from the grand steamers has no business at a pilots' match.)
  { id: 'pruitt', ai: 'stubborn' as const },
  { id: 'lund', ai: 'defeatist' as const },
  { id: 'crabb', ai: 'stubborn' as const },
  { id: 'quist', ai: 'stubborn' as const },
  { id: 'dunn', ai: 'defeatist' as const },
];

/**
 * Where the climb is on the chart (chapter one's leg, Muscatine 0, LeClaire 1), placed from the 1904
 * chart's landmarks: the Moline chain off the Moline waterfront, Campbell's chain at Campbell's Island,
 * Hampton, then the Long Reach up to LeClaire.
 */
const RAPIDS_AT = { molineChain: 0.7, campbellsChain: 0.82, hampton: 0.88, leClaire: 1 };

/** Off to the Pilot Games: made fast at the Davenport landing already (off screen), the tables played with the town behind. */
const toDavenport: Step = {
  type: 'steam',
  leg: CHAPTER_1,
  from: TRI_CITIES_AT,
  to: TRI_CITIES_AT,
  // The ferry landing on the Iowa bank, the view resting on a house on the waterfront (places.json).
  moor: 'davenport landing',
};

/** Won, and away: she backs out of the Davenport landing and heads up for the Moline chain, Willie at his log. */
const UNDER_STEAM = [
  'Captain won out, at the Pilot Games.',
  'Pilot boarded and took the helm.',
  'We are under steam, headed up.',
  'Mr. Klemm says this will be a hard day.',
  'The hardest day yet.',
  'And that I should prepare myself.',
  'But I do not know how, or for what.',
].join('\n');
const awayFromDavenport: Step = {
  type: 'steam',
  leg: CHAPTER_1,
  from: TRI_CITIES_AT,
  to: RAPIDS_AT.molineChain,
  calm: true,
  rapids: true,
  landing: 'davenport landing',
  musings: [{ at: 0, text: UNDER_STEAM, record: true }],
};
/** A stretch of the climb on the map: from where the last left her, up to the next; calm (the chains are the trouble). */
const upTo = (from: number, to: number): Step => ({ type: 'steam', leg: CHAPTER_1, from, to, calm: true, rapids: true });

/** Back at Davenport, off the map: where a climb called off (or swept back) leaves her. */
const backAtDavenport: Step = { type: 'travel', coal: 0, to: 'triCities', moor: 'davenport landing' };

/** Out of coal on the rapids: back where you started, and the queue again. */
const sweptBack: Step[] = [
  backAtDavenport,
  {
    type: 'caption',
    lines: mapLines(CLIMB, 'swept back'),
    log: [{ text: 'Bunker empty. The river took us back down to Davenport.', kind: 'record' }],
  },
  { type: 'nightfall' },
];

/** Calling it off: the same way down, with the coal you saved, and no shame in it. */
const turnedBack: Step[] = [
  backAtDavenport,
  {
    type: 'caption',
    lines: mapLines(CLIMB, 'turned back'),
    log: [{ text: 'Turned back down for Tri-Cities. Current’s too strong today, climb too steep.', kind: 'record' }],
  },
  { type: 'nightfall' },
];

/** A chain at the table: an obstacle, as deep as the crew, with the troubles it brings. */
// (The rapids play like Max Moritz: all force, forever trying to pass their snags on. That's what makes them dangerous, and beatable.)
const chain = (id: string, jokers: number[], money = CHAIN_STRENGTH): Rival => ({ id, ai: 'griefer', money, jokers, obstacle: true });

/** Who sits at each stage: Molly, alone; Campbell and Duckie together; Louie and Smith, with Ellie in on your side (when either of you wins, you both keep your stakes). */
const CASTS = {
  molineChain: [chain('molineChain', [TROUBLE.bustedBoiler])],
  campbellsChain: [chain('campbell', [TROUBLE.bustedBoiler, TROUBLE.brokenPaddle], CAMPBELL_STRENGTH), chain('duckie', [TROUBLE.fatigue], CAMPBELL_STRENGTH)],
  longReach: [
    chain('louie', [TROUBLE.bustedBoiler, TROUBLE.fatigue, TROUBLE.brokenPaddle], LONG_REACH_STRENGTH),
    chain('smith', [TROUBLE.twistedCrankshaft, TROUBLE.brokenPole, TROUBLE.brokenHeart], LONG_REACH_STRENGTH),
    { id: 'ellie', ai: 'swashbuckler', money: 0, pilot: ELLIE_PILOT, ally: true },
  ] as Rival[],
};

/**
 * The stages on the chart: each chain's foot and head (places.json, set by eye in the place editor), the stretch of
 * the leg they're reckoned on till they're set (`span`), and how deep its chains are all told. At a stage, the boat
 * sits between foot and head as far up as the chains are worn down: up as they go, and back if they gain.
 */
export const CLIMB_STAGES: Record<keyof typeof CASTS, { foot: PlaceName; head: PlaceName; span: [number, number]; depth: number }> = {
  molineChain: { foot: 'moline chain foot', head: 'moline chain head', span: [RAPIDS_AT.molineChain, 0.75], depth: depthOf(CASTS.molineChain) },
  campbellsChain: { foot: 'campbells chain foot', head: 'campbells chain head', span: [RAPIDS_AT.campbellsChain, 0.86], depth: depthOf(CASTS.campbellsChain) },
  longReach: { foot: 'long reach foot', head: 'long reach head', span: [RAPIDS_AT.hampton, 0.96], depth: depthOf(CASTS.longReach) },
};
function depthOf(cast: Rival[]): number {
  return cast.reduce((a, r) => a + (r.obstacle ? r.money : 0), 0);
}

/**
 * A stage of the climb: as many pushes as the coal allows, the crew fresh for each, and it can only be worn down
 * (every chain at it). `raising`: a high rollers' table (the Long Reach, the pilot in on your side).
 */
const stage = (id: string, rivals: Rival[], raising = false): Step => ({
  type: 'encounter',
  encounter: {
    id,
    stake: 'strength',
    rivals,
    goal: { type: 'clear' },
    hands: CLIMB_HANDS,
    // (Not counted on the board: a push goes on till the river or the crew is spent; its hands are only a ceiling.)
    push: true,
    // (An attrition game, the river's: each pot goes down the river.)
    rules: { attrition: true, ...(raising ? { raising: true } : {}) },
    // (Played by the rules of Snag Poker, as every table: the river pays for every snag it holds, so wearing it down means not taking them.)
  },
  jolt: true,
  solved: [],
  failed: [],
  sweptBack,
  turnedBack,
});

/** The Pilot Tournament, at Davenport. Lost at either table, the day's done. */
/** Made fast at Davenport: the map fades in on her at the landing, the view coming down to her as Willie writes; Next, and the tables. */
const atDavenport: Step = {
  type: 'shot',
  log: { text: ['Entering the Davenport Pilot Games.', 'Winner gets the pilot, to go up the rapids.'].join('\n'), kind: 'record' },
  say: mapSay(NOON, 'at the landing'),
  hold: true,
  next: 'Enter Pilot Games',
};

export const tournament: Step[] = [
  toDavenport,
  atDavenport,
  // Gaylord at noon besides the two winners, every day he's bound to the Derry Belle's captain (docs/bingo.md).
  { type: 'draw', entrants: ENTRANTS, tableSize: 4, finalists: 2, regular: { id: 'gaylord', ai: 'gambler', unless: [FLAG.gaylordFree, FLAG.inLaws] } },
  {
    type: 'encounter',
    encounter: {
      id: 'morning',
      stake: 'purse',
      rivals: [],
      joined: 'mates',
      entry: MORNING_ENTRY,
      neat: true,
      goal: { type: 'lastStanding' },
      hands: TOURNAMENT_HANDS,
    },
    solved: [],
    failed: [],
    onFail: DAY_OVER,
  },
  {
    type: 'encounter',
    encounter: {
      id: 'noon',
      stake: 'purse',
      rivals: [{ id: 'ellie', ai: 'swashbuckler', money: NOON_ENTRY }],
      joined: 'finalists',
      entry: NOON_ENTRY,
      neat: true,
      marks: { rival: 'gaylord', flag: FLAG.beatGaylord },
      goal: { type: 'lastStanding', host: 'ellie' },
      hands: TOURNAMENT_HANDS,
      // The Games' final, the winners and the pilot: a high rollers' table, the raise on the River.
      rules: { raising: true },
    },
    solved: mapLines(NOON, 'won'),
    failed: mapLines(NOON, 'lost'),
    onFail: DAY_OVER,
    // Gaylord at the table: the talk ends in Ellie's other game, and the Snag table is snatched away for it.
    choices: { bingo: { then: [{ type: 'bingo', entry: NOON_ENTRY, onFail: DAY_OVER, regular: { id: 'gaylord', days: GAYLORD_BINGO_DAYS, frees: FLAG.gaylordFree } }] } },
  },
  // The climb, on the map: off the Davenport landing to the foot of the Moline chain; a breather on the
  // way to Campbell's chain, another up to Hampton; the Long Reach; and the last of it, up to LeClaire.
  awayFromDavenport,
  stage('molineChain', CASTS.molineChain),
  upTo(RAPIDS_AT.molineChain, RAPIDS_AT.campbellsChain),
  stage('campbellsChain', CASTS.campbellsChain),
  upTo(RAPIDS_AT.campbellsChain, RAPIDS_AT.hampton),
  { type: 'caption', lines: mapLines(CLIMB, 'hampton'), log: [{ text: 'Hampton. Deep water close in to the shore, and the only breather on the way up.', kind: 'record' }] },
  stage('longReach', CASTS.longReach, true),
  upTo(RAPIDS_AT.hampton, RAPIDS_AT.leClaire),
  { type: 'travel', coal: 0, to: 'leClaire' },
  { type: 'leave' },
  // Lost at either table: back off the map to the anchorage, and the day's done.
  { ...backAtDavenport, label: DAY_OVER } as Step,
  { type: 'nightfall' },
];

/** The queue at Davenport. */
// (Each said before the first hand only: the deal comes every hand, and so would they.)
// (Willie's said his piece at the landing, before the tables: the Games begin with the deal.)
function morningTalk(_: TalkContext): RoundScript {
  return {};
}

/** The stages as the climb's file names them. */
const STAGE_NAMES = { molineChain: 'moline chain', campbellsChain: 'campbell’s chain', longReach: 'long reach' } as const;

function noonTalk({ met, hand, journey }: TalkContext): RoundScript {
  if (hand > 1) return {};
  const gaylord = journey.finalists.some((f) => f.id === 'gaylord');
  const played = journey.flags.includes(FLAG.bingo);
  return placeRound(NOON, { 'first hand': true, 'first visit': !met, 'gaylord at the table': gaylord, 'bingo before': played });
}

function climbTalk(id: string) {
  return ({ hand, attempt, journey }: TalkContext): RoundScript => {
    const stages = { 'moline chain': id === 'molineChain', 'campbell’s chain': id === 'campbellsChain', 'long reach': id === 'longReach' } satisfies Record<(typeof STAGE_NAMES)[keyof typeof STAGE_NAMES], boolean>;
    return placeRound(
      CLIMB,
      { ...stages, 'first push': hand === 1 && attempt === 1, 'out of coal': journey.coal <= 0, 'stock helm': journey.parts.rudder < 2 },
      { values: { coal: journey.coal } },
    );
  };
}

/** Gus, after a failed push: how much of it you took. */
export function pushReading(taken: number): StoryLine {
  const [said] = mapLines(CLIMB, taken < 0.25 ? 'barely felt' : taken < 0.5 ? 'a dent' : taken < 0.75 ? 'halfway' : 'nearly there');
  return said;
}

export const rapidsTalk: Record<string, Talk> = {
  morning: morningTalk,
  noon: noonTalk,
  molineChain: climbTalk('molineChain'),
  campbellsChain: climbTalk('campbellsChain'),
  longReach: climbTalk('longReach'),
};

/** Above the rapids, at LeClaire: the end of chapter one. Willie's last word, then the caption; on from it, the credits. */
export const leClaire: Step[] = [
  {
    type: 'caption',
    title: 'The Best Intentions will return',
    lines: [],
    log: [{ text: AT_LECLAIRE.arrived, kind: 'record' }, { text: AT_LECLAIRE.musing }],
  },
];

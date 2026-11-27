/**
 * The Rock Island Rapids: the Pilot Games at Davenport, Ellie Sawyer, and the
 * climb to LeClaire. See docs/story.md, "The Pilot's Tournament".
 */
import { Rng, TROUBLE, type RoundScript, type Step, type StoryLine, type Talk, type TalkContext } from '../../mechanics';
import { AT_LECLAIRE } from '../../log';
import { bingoTalk } from '../../characters/gaylord';
import { FLAG } from '../../flags';
import { CHAPTER_1, TRI_CITIES_AT } from '../01_muscatine';
import { say, you } from '../../lines';
import { CLIMB_HANDS, GAYLORD_BINGO_DAYS, MORNING_ENTRY, NOON_ENTRY, STAGE_STRENGTH, TOURNAMENT_HANDS } from '../../numbers';
import type { SpeechLine } from '../../../ui/Speech.svelte';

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
/**
 * The Davenport landing on the Commission’s chart (global pixels): the ferry landing on the Iowa bank, north of the channel off
 * the town, where the Pilot Games are and the climb sets out from.
 */
const DAVENPORT_LANDING: [number, number] = [46218, 70410];
/** What the view rests on while the Pilot Games are played: a house on the Davenport waterfront, up from the landing. */
const DAVENPORT_WATERFRONT: [number, number] = [46200, 70290];

/** Off to the Pilot Games: made fast at the Davenport landing already (off screen), the tables played with the town behind. */
const toDavenport: Step = {
  type: 'steam',
  leg: CHAPTER_1,
  from: TRI_CITIES_AT,
  to: TRI_CITIES_AT,
  moor: { landing: DAVENPORT_LANDING, look: DAVENPORT_WATERFRONT, turn: -Math.PI / 2, shift: [20, -20] },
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
  landing: DAVENPORT_LANDING,
  musings: [{ at: 0, text: UNDER_STEAM, record: true }],
};
/** A stretch of the climb on the map: from where the last left her, up to the next; calm (the chains are the trouble). */
const upTo = (from: number, to: number): Step => ({ type: 'steam', leg: CHAPTER_1, from, to, calm: true, rapids: true });

/** Back at Davenport, off the map: where a climb called off (or swept back) leaves her. */
const backAtDavenport: Step = { type: 'travel', coal: 0, to: 'triCities' };

/** Out of coal on the rapids: back where you started, and the queue again. */
const sweptBack: Step[] = [
  backAtDavenport,
  {
    type: 'caption',
    lines: [
      { who: 'ellie', text: 'Nobody gets it every time, Captain. Same time tomorrow.' },
      { who: 'gus', text: 'You’ll make it up next time, Captain. If you have more power.' },
    ],
    log: [{ text: 'Bunker empty. The river took us back down to Davenport.', kind: 'record' }],
  },
  { type: 'nightfall' },
];

/** Calling it off: the same way down, with the coal you saved, and no shame in it. */
const turnedBack: Step[] = [
  backAtDavenport,
  {
    type: 'caption',
    lines: [
      { who: 'ellie', text: 'Good. That’s the right call. You know where to find me.' },
      { who: 'gus', text: 'We kept the coal, Captain. And the boat. We’ll try again.' },
    ],
  },
  { type: 'nightfall' },
];

/** A stage of the climb: as many pushes as the coal allows, the crew fresh for each, and it can only be worn down. */
const stage = (id: string, strength: number, jokers: number[]): Step => ({
  type: 'encounter',
  encounter: {
    id,
    stake: 'strength',
    // (The rapids play like Max Moritz: all force, forever trying to pass their snags on. That's what makes them dangerous, and beatable.)
    rivals: [{ id, ai: 'griefer', money: strength, jokers, obstacle: true }],
    goal: { type: 'clear' },
    hands: CLIMB_HANDS,
    // (Not counted on the board: a push goes on till the river or the crew is spent; its hands are only a ceiling.)
    push: true,
    // (An attrition game, the river's: each pot goes down the river.)
    rules: { attrition: true },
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
  say: {
    who: 'willie',
    text: [
      'Good luck in the Pilot Games, Captain.',
      'Remember: Three tables, four players each. Five dollar stacks, winner takes all and sits down with the pilot and the other winners at noon.',
    ],
  },
  hold: true,
  next: 'Enter Pilot Games',
};

export const tournament: Step[] = [
  toDavenport,
  atDavenport,
  // Gaylord at noon besides the two winners, every day he's bound to the Thierry Belle's captain (docs/bingo.md).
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
    },
    solved: [{ who: 'ellie', text: 'That’s you, Captain. Get your hat.' }],
    failed: [{ who: 'ellie', text: 'Not today, Captain. Same time tomorrow.' }],
    onFail: DAY_OVER,
    // Gaylord at the table: the talk ends in Ellie's other game, and the Snag table is snatched away for it.
    choices: { bingo: { then: [{ type: 'bingo', entry: NOON_ENTRY, onFail: DAY_OVER, regular: { id: 'gaylord', days: GAYLORD_BINGO_DAYS, frees: FLAG.gaylordFree } }] } },
  },
  // The climb, on the map: off the Davenport landing to the foot of the Moline chain; a breather on the
  // way to Campbell's chain, another up to Hampton; the Long Reach; and the last of it, up to LeClaire.
  awayFromDavenport,
  stage('molineChain', STAGE_STRENGTH.molineChain, [TROUBLE.bustedBoiler]),
  upTo(RAPIDS_AT.molineChain, RAPIDS_AT.campbellsChain),
  stage('campbellsChain', STAGE_STRENGTH.campbellsChain, [TROUBLE.bustedBoiler, TROUBLE.fatigue, TROUBLE.brokenPaddle]),
  upTo(RAPIDS_AT.campbellsChain, RAPIDS_AT.hampton),
  { type: 'caption', lines: [{ who: 'ellie', text: 'St. Louis chain, Cabin chain, Sycamore, Smith’s. They don’t stop, Captain, so don’t you.' }], log: [{ text: 'Hampton. Deep water close in to the shore, and the only breather on the way up.', kind: 'record' }] },
  stage('longReach', STAGE_STRENGTH.longReach, [TROUBLE.bustedBoiler, TROUBLE.fatigue, TROUBLE.brokenPaddle, TROUBLE.twistedCrankshaft, TROUBLE.brokenPole, TROUBLE.brokenHeart]),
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

function noonTalk(context: TalkContext): RoundScript {
  const { met, hand, journey } = context;
  if (hand > 1) return {};
  const intro = [say('ellie', ['Ellie Sawyer, out of Cordova. I take one boat up the rapids today.', 'Whoever wins this table. Or if I win it myself, the runner-up.']), say('willie', 'They say you’re crazy, taking boats up on the thaw.'), say('ellie', 'Crazy is going up without me.')];
  const gaylord = journey.finalists.some((f) => f.id === 'gaylord');
  const bingo = gaylord ? bingoTalk(journey.flags.includes(FLAG.bingo)) : {};
  // Gaylord out of it: Snag again, and Ellie glad of it (the once: a draft).
  const snagAgain = !gaylord && journey.flags.includes(FLAG.bingo) ? [{ ...say('ellie', 'Captains only, today. Just how I like it. Anyone for bingo? No? Good. Snag, then.'), once: 'snagAgain' }] : [];
  return { ...bingo, deal: [...(met ? [] : intro), ...snagAgain, ...(bingo.deal ?? [])] };
}

/** The climb: Ellie calling the marks, the chains named for what they sank, and nobody joking. */
const climbLines = (): Record<string, { first: SpeechLine[]; marks: string[]; cleared: string }> => ({
  molineChain: {
    first: [say('ellie', 'Mr. Klemm, every pound of steam you have, if you please.'), say('gus', 'Every push burns a load, Captain. We’ve got six, and far to go to get more.')],
    marks: ['Jackstaff on the white house. Hold the line.', 'See that rock? We call it Brazil Rock, now. She was a good boat, the Brazil.', 'Mason’s Rock to port. Steady, now.', 'Duck Creek chain. The War Eagle sat here a week, once.'],
    cleared: 'And that’s the Moline chain passed. That was the easy one.',
  },
  campbellsChain: {
    first: [say('ellie', 'Campbell’s chain coming up. The Louisville and the Little Eagle, they both broke up on the standing wave there, off the head of that island.')],
    marks: ['Take the wave on the bow. On the bow!', 'Hold... Hold... Now! Full steam!', 'The Danube ended her journey right here.', 'Next mark’s the church. Steady on.'],
    cleared: 'Campbell’s is behind us. Tell your man to breathe.',
  },
  longReach: {
    first: [say('ellie', 'Get a line ashore to the ring. Capstan, every hand. We’ll haul her up if we can’t steam her.')],
    marks: ['St. Louis chain. The St. Louis was the dearest loss on the river.', 'Cabin chain! Mind the Mary C.!', 'Sycamore. Limestone. It doesn’t give.', 'Smith’s. Nearly. Don’t you dare.'],
    cleared: 'That’s the top. That’s LeClaire. You can breathe, Captain. We made it.',
  },
});

function climbTalk(id: string) {
  return ({ hand, seed, attempt, journey }: TalkContext): RoundScript => {
    const { coal } = journey;
    // (No warning: Gus doesn't press the Captain. The river tells her soon enough.)
    const warned: SpeechLine[] = [];
    const { first, marks, cleared } = climbLines()[id];
    // Each mark once a push, in the order she passes them going up (every other hand); then quiet.
    const mark = hand % 2 === 0 ? marks[hand / 2 - 1] : undefined;
    const spent = coal > 0 ? `That’s a load gone, Captain. ${coal} left.` : 'That’s the last of the coal, Captain.';
    return {
      ...(hand === 1 && attempt === 1 ? { deal: [...warned, ...first] } : {}),
      ...(mark ? { flop: [{ size: 'aside' as const, who: 'ellie', text: mark }] } : {}),
      verdict: [
        { ...say('ellie', cleared), when: 'wonAll' },
        { ...say('gus', spent), when: 'lostAll' },
      ],
    };
  };
}

/** Gus, after a failed push: how much of it you took. */
export function pushReading(taken: number): StoryLine {
  return {
    who: 'gus',
    text:
      taken < 0.25
        ? 'She barely felt that, Captain.'
        : taken < 0.5
          ? 'We made a dent, Captain, but no more.'
          : taken < 0.75
            ? 'Halfway up, Captain.'
            : 'Nearly there, Captain. Another push like that, and we have it.',
  };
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

/**
 * Muscatine: Bill's handover, the Dock Fee, and not a single sn— on the way
 * up to the Tri-Cities.
 */
import { DOCK_FEE, type Rival, type Step, type Talk, type TalkContext } from '../../mechanics';
import { sandbar, sandbarTalk } from '../../characters/sandy';
import { cueRound, readCue } from '../../cue';
import BILL_CUE from './bill.cue?raw';
import HARBOUR_CUE from './harbour.cue?raw';
import UNDERWAY_CUE from './underway.cue?raw';
import { DOCK_FEE_AMOUNT, HARBOUR_HANDS, HARBOUR_MASTER_PURSE } from '../../numbers';
import { AGROUND_NIGHT, LEAVING_MUSCATINE, STRUCK_SANDBAR } from '../../log';

/** The river map's leg (public/maptiles/river-1904/chapter-1/travel), and where on it things happen: Muscatine is 0, LeClaire 1. */
/** Chapter one's leg on the chart: Muscatine up to the rapids and LeClaire. */
export const CHAPTER_1 = 'chapter-1-upbound';
/** Where the dev jumps put her for The Sandbar (in play the event stream picks the spot, in the middle of the way to the Tri-Cities). */
export const SANDBAR_AT = 0.3;
/** The Tri-Cities landing, as the map's sidecar has it. */
export const TRI_CITIES_AT = 0.6429;

/** Willie, as the Captain walks over to the harbour master's: the chain of command, and what he hopes of the run. */
const NEW_FIRST_MATE = 'First Mate made Captain, and I am the new First Mate now.';

const harbourMaster: Rival = { id: 'harbourMaster', ai: 'stubborn', money: HARBOUR_MASTER_PURSE };

/** The harbour master's office, on Front Street up from the levee (on the Commission's chart, global pixels). */
const HARBOUR_OFFICE: [number, number] = [26420, 76300];

/**
 * One morning at Muscatine, all of it on the chart: the view comes in to her at the levee as Willie
 * types the day; Bill's hands aboard; the Captain's walk to the harbour master's (the view pans into town,
 * Willie writing who's captain now); the dock fee played for there; then back to her, and she casts off.
 */
export const muscatine: Step[] = [
  { type: 'dawn' },
  { type: 'shot', opening: true, log: { text: LEAVING_MUSCATINE.opening }, seconds: 16, wait: true },
  {
    type: 'encounter',
    // A few friendly hands on deck, for nothing: the talk is the point (RIVER_TALK.bill).
      encounter: {
          id: 'bill', stake: 'purse', rivals: [{ id: 'steamboatBill', ai: 'stubborn', money: 50 }], goal: {
              type: 'evening'
          }, hands: 3, rules: { pot: false }
      },
    solved: [],
    effects: { snag: DOCK_FEE },
  },
  // Over to the harbour master's office: Willie on the new captain as the view walks into town (he types on through the game there).
  // (It waits for him: the harbour master's table would hide what he's writing.)
  { type: 'shot', look: HARBOUR_OFFICE, log: { text: NEW_FIRST_MATE }, seconds: 12, wait: true },
  {
    type: 'scene',
    steps: [
      {
        type: 'encounter',
        // Only talk (RIVER_TALK.harbourTalk): nothing's staked or dealt until it's agreed.
        encounter: { id: 'harbourTalk', stake: 'purse', rivals: [harbourMaster], goal: { type: 'evening' }, hands: 1, rules: { pot: false } },
        solved: [],
        choices: {
          pay: { effects: { settle: { snag: DOCK_FEE, amount: DOCK_FEE_AMOUNT } }, end: true },
          snag: {},
        },
      },
      {
        type: 'encounter',
        // (Counted: whoever holds the bill after the last hand pays it.)
        encounter: { id: 'harbourMaster', stake: 'purse', rivals: [harbourMaster], goal: { type: 'evening' }, hands: HARBOUR_HANDS, counted: true },
        solved: [],
        // Whoever holds the bill after five hands settles it.
        effects: { settle: { snag: DOCK_FEE, amount: DOCK_FEE_AMOUNT } },
      },
    ],
  },
  // The felt lifts: the map beneath it, and the Best Intentions steaming up from Muscatine to the Tri-Cities.
  {
    type: 'steam',
    leg: CHAPTER_1,
    to: TRI_CITIES_AT,
    // Made fast bow-first at the Muscatine levee, below the town and the bridge, where the river opens out, on the Commission's chart (global pixels).
    landing: [26639, 76467],
    // Out of Muscatine, a crate first, always: the new Captain's first salvage (then the river's own coin flips).
    fills: ['crate'],
    // The Sandbar, around two thirds of the way (sandbars shift from season to season), after Willie's had his say: the event stream picks the moment.
    main: {
      window: [0.55, 0.75],
      steps: [
        {
          type: 'encounter',
          // Under way, Willie talking (RIVER_TALK.underway), and then not.
          encounter: { id: 'underway', stake: 'purse', rivals: [{ id: 'willie', ai: 'loose', money: 50 }], goal: { type: 'evening' }, hands: 1, rules: { pot: false } },
          solved: [],
          choices: { aground: {} },
        },
        // A moment on the map, aground: Willie writes it before the table comes up over the header.
        { type: 'shot', log: { text: STRUCK_SANDBAR, kind: 'record' }, seconds: 6, wait: true },
        {
          type: 'encounter',
          encounter: sandbar,
          solved: [],
          failed: [],
          // Off the bar at last, the engine's the worse for it: nothing to give till it's mended (docs/crew_questions.md).
          effects: { damage: 'engine' },
          stuck: true,
          stuckLog: AGROUND_NIGHT,
        },
      ],
    },
  },
  { type: 'travel', coal: 2, to: 'triCities' },
  { type: 'nightfall' },
  { type: 'hub', hub: 'triCities' },
];

/** What's said at Muscatine's tables, a file each (bill.cue, harbour.cue, underway.cue), and what it turns on. */
const BILL = readCue(BILL_CUE, 'bill', ['first hand', 'second hand', 'third hand']);
const HARBOUR = readCue(HARBOUR_CUE, 'harbour', ['at the door', 'last hand']);
const UNDERWAY = readCue(UNDERWAY_CUE, 'underway', []);

const harbour = (door: boolean): Talk => (({ hand }: TalkContext) =>
  cueRound(HARBOUR, 'harbour', { 'at the door': door, 'last hand': hand === HARBOUR_HANDS }, { snags: { 'dock fee': DOCK_FEE } })) as Talk;

export const muscatineTalk: Record<string, Talk> = {
  bill: (({ hand }: TalkContext) => cueRound(BILL, 'bill', { 'first hand': hand === 1, 'second hand': hand === 2, 'third hand': hand === 3 })) as Talk,
  harbourTalk: harbour(true),
  underway: (() => cueRound(UNDERWAY, 'underway', {})) as Talk,
  sandbar: sandbarTalk,
  harbourMaster: harbour(false),
};

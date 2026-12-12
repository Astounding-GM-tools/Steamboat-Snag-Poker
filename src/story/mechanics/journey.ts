/**
 * The story's voyage (Steamboat to St. Louis): the boat, her purse and her
 * crew's strength, day after day, step after step (docs/story.md). The days
 * themselves are content (src/story/chapters): a list of steps, which this
 * plays through generically. Each step is a caption to read, the morning
 * council (buy, hire, cast off), a run up or down the river (it burns coal),
 * or an encounter played at the table: a duel or a table at a landing for the
 * purse, an obstacle on the river for the crew's strength, the deck game
 * after supper for buttons. Plain, serializable data, and every function
 * pure, like the rest of the engine.
 */
import { anteFor } from '../../engine/pot';
import { type JokerCard, distinctSnags, jokerCard } from '../../engine/cards';
import type { AiId } from '../../engine/characters';
import { chooseAction, viewFor } from '../../engine/ai';
import { DEFAULT_CONFIG, type RulesConfig } from '../../engine/config';
import { buyPrice, holdSize, sellPrice, type Crate, type GoodId } from './cargo';
import { BOAT, CREW, GIVE_UP_CHAIR, HELM_STEADY, HIRE_DAYS, ITEMS, STARTING_CREW, shipControl, shipStrength, type BoatParts, type Station, type Stations } from './boat';
import { Rng } from '../../engine/rng';
import type { PlaceName } from '../map/places';
import type { Action, RoundResult, RoundState } from '../../engine/round';
import { newSession, nextSessionHand, playOn, seatOf, submit, waitingFor, type Pass, type TableSession } from '../../engine/session';
import { FIXABLE, REPAIRABLE, SNAGS, coveredHands, snagDef } from './snags';

/** A line said in a caption: by someone (a character's id, `willie`, `you`), or the intertitle's own words (no `who`). */
export interface StoryLine {
  who?: string;
  text: string;
}

/** How an encounter is won. */
export type Goal =
  /** Take one pot, within the hands (a piece of debris: the one hand). */
  | { type: 'winPot' }
  /** The obstacles' piles gone, every one, before the day's hands run out. */
  | { type: 'clear' }
  /** Until someone wins a hand with three of a kind (the Tri-Cities' rule; a better hand doesn't end it): it simply ends. */
  | { type: 'trips' }
  /** Lose between `min` and `max` at showdowns, never by folding (the foreman's game). */
  | { type: 'lose'; min: number; max: number }
  /** The evening's game aboard: played till the hands run out, or you turn in. */
  | { type: 'evening' }
  /** The last at the table with money; or, if `host` is, the last to go out before her (the pilot takes the winner, or if she wins it herself, the runner-up). */
  | { type: 'lastStanding'; host?: string };

export interface Rival {
  id: string;
  ai: AiId;
  money: number;
  /** Snags they sit down with (indices). */
  jokers?: number[];
  obstacle?: boolean;
  /** On the Captain's side, against the obstacles (Ellie on the Long Reach): a pot it wins isn't lost to the river. */
  ally?: boolean;
  /** A pilot at your wheel (Ellie): her stack is reckoned from the boat's helm and Control (`pilotStack`), not `money`. */
  pilot?: Pilot;
  /** Snags they hand on to someone else at the table (engine `passes`). */
  passes?: Pass[];
}

export interface EncounterDef {
  id: string;
  /** What you play with: the purse (coins), or the crew's strength (buttons). */
  stake: 'purse' | 'strength';
  /** Who you play: rivals, an obstacle, or (`crew`) everyone aboard. */
  rivals: Rival[] | 'crew';
  goal: Goal;
  /** Hands at most (the day's hours, against an obstacle). */
  hands: number;
  /** A crate's: what its salvage fetches at the Mercantile, won (its ante is only the price of playing for it). */
  worth?: number;
  /** Debris: the helm counts here (HELM_STEADY more strength to the table for an overhauled rudder, the table's only). */
  helm?: boolean;
  /** A formal table: the money laid out in neat stacks, however little (the Pilot Games). */
  neat?: boolean;
  /**
   * The count of hands matters here (who holds the bill at the end, the daylight left, the pushes the coal
   * allows): the table shows which hand it is, of how many. (Where it doesn't, Bill's say, nothing.)
   */
  counted?: boolean;
  /** One push: it burns a load of coal, and the crew come to it fresh. */
  push?: boolean;
  /**
   * Snags of this table only (the Derry Belle's Trust and Charm): dealt to the Captain the first time; whoever holds
   * them when it's over keeps them here, and has them again next time (`JourneyState.tableSnags`).
   */
  dealt?: number[];
  /** Once none of the table's own snags is left with the Captain, when it's over they sort them out among themselves: each to its seat. */
  sortsOut?: Record<number, string>;
  /** The Captain's buttons for this table, not the day's Power (and it leaves the Power as it was): an evening's game aboard someone else's boat. */
  stack?: number;
  /** Who else may be here, by the day of the voyage (they keep to their calendar, whatever you do). */
  guests?: { rival: Rival; from?: number; to?: number; during?: Stay; outside?: Stay }[];
  /** Finish this table ahead of this rival, and this flag goes up. */
  marks?: { rival: string; flag: string };
  /** Someone else plays your seat, this way; you pay no entry and take no winnings. */
  proxy?: AiId;
  /** A tournament table: this much to sit down (and it's everyone's stack), and the table takes it all. */
  entry?: number;
  /**
   * A job at the table (the cattle freight): the Captain sits down with this, not the purse (nothing of the Captain's
   * at stake), and whatever's in front of the Captain when it's over is the pay.
   */
  wage?: number;
  /** Who else sits down, besides `rivals`: your table in the morning, or the morning's winners at noon. */
  joined?: 'mates' | 'finalists';
  /** The story's rules, changed for this encounter (an obstacle forfeits nothing for its snags). */
  rules?: Partial<RulesConfig>;
}

/** What a step does when it's done (an encounter solved, a caption read). */
export interface Effects {
  coal?: number;
  purse?: number;
  flag?: string;
  /** Strength added to tomorrow morning's only. */
  tomorrow?: number;
  /** A snag handed to you. */
  snag?: number;
  /** A flag taken down. */
  clear?: string;
  /** A bill settled: if you hold this snag, you pay (as far as the purse goes) and it's gone. */
  settle?: { snag: number; amount: number };
  /** A crate fished out of the river: into the hold (if there's room). */
  crate?: GoodId;
  /** A part knocked back to nothing (tier 0), unless it's been overhauled: tier 2 stands up to it. */
  damage?: keyof BoatParts;
}

/** An answer in the talk at the table that decides what happens: these effects, and `end` ends the scene there. */
export interface Choice {
  effects?: Effects;
  end?: boolean;
  /** Steps of its own, before the rest goes on (Take: the clean-up at the tipple). */
  then?: Step[];
}

export type Step =
  /**
   * Words on the page. `log`: Willie's entries, written as it comes up (each once), and the page's
   * Continue waits till he's typed them.
   */
  | { type: 'caption'; title?: string; lines: StoryLine[]; effects?: Effects; log?: { text: string; kind?: 'record' | 'musing' }[] }
  /**
   * A moment on the map, at a landing, before she casts off: the view on her (or on `look`, a spot on
   * the chart: the harbour master's office), Willie typing `log` in the header (written as it comes up).
   * On when `seconds` have passed (the view's pan with them), and, with `wait`, he's typed it; or the
   * player skips. (Without `wait` he types on through what follows.) `opening`: the voyage's first shot
   * (out of the black, the view pans and zooms in to her).
   */
  // (`hold`: it waits for the player to go on, Willie's lines typed, instead of going on by itself; `next`, the button's
  // word for it; `say`, a line said over the map meanwhile; `berth`: sailing to a landing in town, it goes on once she's
  // made fast there, as the chart says, not after `seconds`.)
  | {
      type: 'shot';
      /** Where the view looks meanwhile (a place on the chart, by name). */
      look?: PlaceName;
      log?: { text: string; kind?: 'record' | 'musing' };
      seconds?: number;
      wait?: boolean;
      opening?: boolean;
      hold?: boolean;
      berth?: boolean;
      next?: string;
      say?: { who: string; text: string | string[] };
    }
  /** A new day: the crew's strength made, wages paid, yesterday's hired hands paid off. */
  | { type: 'dawn' }
  /** The morning council: the crew's advice, the landing's trader, and casting off (with `coal` loads aboard at least). */
  | {
      type: 'council';
      advice: StoryLine[];
      trader: string[];
      coal: number;
      /** Its heading, as a menu opened from a hub (the default: the morning council). */
      title?: string;
      /** What leaving the council is called (default: casting off). */
      leave?: string;
      /** The trader's wares by shop (the Mercantile's Exchange, Lunch Room and Chandlery), each a page of its own. */
      shops?: Shop[];
      /** Goods bought and sold here, at this market's prices (MARKETS). */
      market?: string;
    }
  /** A push failed, with coal left: go again, or call it off. */
  | { type: 'fork'; lines: StoryLine[]; stage: Step; turnedBack: Step[] }
  /** Steps that belong together: a choice in them can end the lot (a hub's option is a scene too). */
  | { type: 'scene'; steps: Step[] }
  /** Evening comes, whatever slot it was (a day spent). A label: somewhere to go on from (`onFail`). */
  | { type: 'nightfall'; label?: string }
  /** That took the slot: on to the next. */
  | { type: 'slot' }
  /**
   * A conversation, no game: the lines of a talk (the story's talk by its name, its lines on the deal), said
   * over the chart where she is, the Captain answering. An answer with an effect that's one of its `choices`
   * goes that way (as at a table: pay and be done, or snag and play); otherwise, once it's said, on.
   */
  | { type: 'talk'; talk: string; choices?: Record<string, Choice> }
  /** A place with things to do: its options (`StoryDef.hubs`) are offered, and we come back here after each. */
  | { type: 'hub'; hub: string }
  /** On from the hub: whatever was going on there is done with. */
  | { type: 'leave' }
  /** The day's draw: tables of `entrants`, yours filled first; the others are played out unseen, and we meet whoever won. */
  | {
      type: 'draw';
      entrants: { id: string; ai: AiId }[];
      tableSize: number;
      /** Your own table's size, if not the others' (the Pilot Games' morning: you and three). */
      ownTable?: number;
      finalists: number;
      /** Someone at noon every day, besides the tables' winners, until the flag's up (Gaylord, bound to the Derry Belle). */
      regular?: { id: string; ai: AiId; unless: string[] };
    }
  /**
   * Bingo, at the Pilot Games' noon (docs/bingo.md): the Captain and the noon's finalists, Ellie calling. The
   * entry's paid already (at the Snag table it was switched from); the winner takes them all. Lost, on from `onFail`.
   */
  | {
      type: 'bingo';
      entry: number;
      onFail?: string;
      /** The noon's regular (Gaylord): hopeless, till his last day (`days` from the first bingo noon), when he wins at last unless the Captain does; and his win raises `frees`. */
      regular?: { id: string; days: number; frees: string };
    }
  /** Under way: it burns the coal, and you arrive. */
  // (To a hub on the map, she stays on it, made fast at `moor`, or where she last lay there, or the hub's home berth.)
  // (`adrift`: she's left out in the stream wherever her work took her, tied up nowhere.)
  | { type: 'travel'; coal: number; to: string; label?: string; moor?: PlaceName; adrift?: boolean; effects?: Effects }
  /** Steaming up a leg of the river on the map (`leg`), to `to` (0 the leg's start, 1 its end): the felt lifts and the boat goes on until she gets there, or something stops her. The crew's `chatter` comes up along the way, evenly spaced, each line closing a little before the next. */
  | {
      type: 'steam';
      leg: string;
      to: number;
      chatter?: StoryLine[];
      /** Willie's musings on the way, written into the log as she gets `at` that far along the stretch (0 to 1); `record`: an entry, not a musing. */
      musings?: { at: number; text: string; thought?: boolean; record?: boolean }[];
      /**
       * She sets out from a landing, made fast bow-first at this spot on the map (px): the stretch opens
       * with her backing out, swinging round and getting up steam before she's under way.
       */
      landing?: PlaceName;
      /**
       * The stretch's main event (The Sandbar): never skipped, met somewhere in `window` (shares of the
       * stretch, 0 to 1), where the event stream finds the right moment (stream.ts). Its steps play
       * there, and the stretch goes on after them.
       */
      main?: { window: [number, number]; steps: Step[] };
      /** On again after a piece of debris: nothing worth Willie writing her under way again. */
      quiet?: boolean;
      /**
       * Where she sets out from on the leg (0 to 1), if she isn't somewhere on this stretch already: off a
       * landing she'd left the map at (Davenport, for the rapids).
       */
      from?: number;
      /** Nothing in the water: a breather (between the rapids' chains). */
      calm?: boolean;
      /** A stretch of the rapids (the heading says so). */
      rapids?: boolean;
      /** Pottering along under a little steam (a short way, to a landing): slower, and the engine barely working. */
      gentle?: boolean;
      /** At the end, she ties up here, bow to the bank (and the view, at the table, rests on `look`). */
      moor?: PlaceName;
      /**
       * Set pieces: what the stretch's first fills are, in order, before the river's own coin flips
       * (out of Muscatine, a crate, always). Each one met is gone from what's left of the stretch.
       */
      fills?: 'crate'[];
      /**
       * Round each island on the stretch, a crate in this passage (port or starboard, as she heads),
       * there to be spotted: steer that way and she fishes it out. With `afterMain`, only once the
       * stretch's main event is behind her.
       */
      laneCrates?: { side: 'port' | 'starboard'; afterMain?: boolean };
      /** Seconds the whole leg takes at her pace, if not the usual (a longer leg: development's whole river). */
      seconds?: number;
    }
  | {
      type: 'encounter';
      encounter: EncounterDef;
      /** Said when it's over, by how it went. */
      solved: StoryLine[];
      failed?: StoryLine[];
      effects?: Effects;
      /** Failing an obstacle: stuck for the night (the deck game aboard), and at it again in the morning. */
      stuck?: boolean;
      /** Stuck: what Willie writes, on a moment on the map before the night (the table's over: the header's back). */
      stuckLog?: string;
      /**
       * What Willie writes of how it began, once the first day's at an end (cleared, or stuck for the night),
       * before what came of it: not on a moment between tables, which pulled the view out and back in.
       */
      firstLog?: string;
      /** It hits you: the picture lurches as the table comes up. */
      jolt?: boolean;
      /** In place of `solved`: closing lines taken in turn, a different set each day (the evenings' endings). */
      closers?: StoryLine[][];
      /** Failing it, you may push again while the coal lasts; when it's gone, these steps, and all the rest are off. */
      sweptBack?: Step[];
      /** Calling it off instead: these steps, and all the rest are off. */
      turnedBack?: Step[];
      /** Failing it, on from the step with this label: what's between is passed by (a tournament lost is a day done). */
      onFail?: string;
      /** Which try this is (the first, or again after a night stuck). */
      attempt?: number;
      /** What a reply in the talk can decide, by its effect (see `choose`): the encounter ends there. */
      choices?: Record<string, Choice>;
      /** Willie's entry when it's over, one a day in turn (null: none that day). */
      log?: (string | null)[];
    };

/** The day's three slots: everything at a landing fills one. */
export type Slot = 'morning' | 'afternoon' | 'evening';

/** Something to do at a hub. */
export interface HubOption {
  id: string;
  /** When it can be done (the default: any time). */
  times?: Slot[];
  /** It opens a list of its own, free to look at. */
  menu?: HubOption[];
  /** What it costs to do at all. */
  cost?: number;
  /** Only with this flag up. */
  flag?: string;
  /** Only with one of these up (in place of `flag`); one ending in `:` stands for any flag that begins so (`cattleRun:` for a run on any day). */
  anyFlag?: string[];
  /** Not with any of these flags up. */
  notFlag?: string[];
  /** Only from this day of the voyage, and until this one. */
  from?: number;
  to?: number;
  /** Only for these days, counted from a day the voyage remembers (Gaylord's ten at bingo). */
  during?: Stay;
  /** Not for these days, counted from the last time the voyage remembers (a job done: it rests a while). */
  notDuring?: Stay;
  /** Only with this much coal aboard. */
  coal?: number;
  /**
   * What it costs to sit down there, paid at the table (the Pilot Games' entry): shown on the menu as coins, and
   * closed unless the strongbox holds it (no house loan for an entry: an empty strongbox doesn't get in).
   */
  stake?: number;
  /** Open whatever's aboard, but this much coal is wise (the climb: a full bunker); short of it, the menu says so. */
  recommendCoal?: number;
  /** Only while you hold this snag (the strikers' pamphlets, to hand out). */
  holding?: number;
  /** What it plays: set steps, or steps drawn as it's taken (from the voyage's seed and the day, say). */
  steps: Step[] | ((state: JourneyState) => Step[]);
  /** Where it's done, on the hub's map: she sails there first (from where she lies), and ties up for it. */
  place?: PlaceName;
  /** The job worked under way, on the hub's map (the river kept moving behind it): see `Work`. */
  work?: Work;
}

/**
 * A job worked under way: she goes slowly, at a working boat's pace, by these places in turn (landings, or a part of
 * town out in the stream), from where she lies (or from `place`, once she's there), and stops at the last, out in the
 * stream. Held at `hold.at` (an index into `way`) till the job is `hold.until` of the way through (a share of its steps).
 * On the chart only: the story's own course is unchanged by it, and she's tied up nowhere after.
 */
export interface Work {
  way: PlaceName[];
  /** Seconds she lies where she is before she sets off (loading the stock, say). */
  pause?: number;
  hold?: { at: number; until: number };
}

/** A hub option's steps, as taken now. */
export const optionSteps = (option: HubOption, state: JourneyState): Step[] => (typeof option.steps === 'function' ? option.steps(state) : option.steps);

export interface Hub {
  options: HubOption[];
  /**
   * The town on the chart: a spot on a leg. With it she stays on the map at the hub: arriving, she lies in the
   * stream where she came in (the boat never moves unless the Captain orders it), and sails from there, and from
   * landing to landing, as its options are taken.
   */
  map?: { leg: string; t: number };
  /** Someone aboard says what's on their mind. */
  advice: (state: JourneyState) => StoryLine | null;
}

export interface DayDef {
  day: number;
  /** Where the day begins. */
  place: string;
  steps: Step[];
}

export interface StoryDef {
  days: DayDef[];
  /** Willie calls each island ahead, and the Captain picks the passage (off in chapter one: not engaging; maybe later). Off, she keeps her course. */
  laneCalls?: boolean;
  /** The deck game aboard, played when you're stuck for the night. */
  stuckNight: Step[];
  hubs?: Record<string, Hub>;
  /** What's said after a failed push, by how much of the stage it took (0 to 1). */
  pushReading?: (taken: number) => StoryLine;
}

export interface Encounter {
  def: EncounterDef;
  session: TableSession;
  /** Lost at showdowns so far (the foreman's game), and the times you folded. */
  lostAtShowdown: number;
  folds: number;
  /** Over, and how it went (the step's lines are shown; then on). */
  outcome: 'solved' | 'failed' | null;
  /** The table's money and the player's, when each hand began (for the table's coins). */
  start: number[];
  /** Seats gone from a tournament table, hand by hand (the last of them are the runners-up). */
  busted: string[][];
  /** You came to it nearly broke, and Willie found an odd job (this much) to stake you. */
  /** "I'm good for it": what the house lent you to be dealt in, repaid from your purse when the table's done. */
  iou?: number;
  /** The helm's steadiness brought to a debris table: given back when it's done (only the crew's strength goes home). */
  helm?: number;
  /** The snags the Captain sat down with (their card ids): what's new at the end is what this table gave. */
  brought?: string[];
  /** Troubles fixed along the way (snag indices): bestowed on whoever fixes them. */
  fixed: number[];
  /** Snags handed on at this table so far (a seat's `passes`): from whom, to whom. */
  handedOn?: { from: string; to: string; snag: number }[];
}

export interface JourneyState {
  /** The voyage's own seed: what's said can be drawn from it without repeating. */
  seed: number;
  rngState: number;
  /** The slot of the day, for a hub's options. */
  time: Slot;
  /** A hub's option with a list of its own, open. */
  submenu: string | null;
  day: number;
  place: string;
  /** Where we are in the day: its steps, then whatever was slipped in before them (`pending`, first first). */
  step: number;
  pending: Step[];
  purse: number;
  /** The crew's strength (buttons), made each morning. */
  strength: number;
  /** Strength added to tomorrow morning's only (a good supper). */
  tomorrow: number;
  /** Last night's supper, today: in today's Control as it was in this morning's power. */
  fed?: number;
  /** A stage of the climb just cleared: the next push goes on with what the crew had left (and the snags taken), not fresh. */
  pressedOn?: boolean;
  coal: number;
  crew: string[];
  /** Who stands where. */
  stations: Stations;
  /** Hands hired by the day: days left, and whether to sign them on again. */
  hires: { id: string; days: number; rehire: boolean }[];
  /** The boat's own features. */
  parts: BoatParts;
  /** Upgrades bought (items kept). */
  upgrades: string[];
  comfort: number;
  /** Snags carried: cargo, duties, troubles. */
  snags: JokerCard[];
  /** Who holds a table's own snags (`EncounterDef.dealt`), by table and snag, since it was last played: absent, the Captain. */
  tableSnags?: Record<string, Record<number, string>>;
  flags: string[];
  encounter: Encounter | null;
  /** Today's draw: who's at your table, and who came through the other tables. */
  mates: { id: string; ai: AiId }[];
  finalists: { id: string; ai: AiId }[];
  /** Mornings so far (the boat's figures mean something once the first has dawned). */
  mornings: number;
  /** Nights spent stuck along the way (the calendar runs on: the day shown is `day + nights`). */
  nights: number;
  /** The voyage so far is played out (the slice's end). */
  done: boolean;
  /** Out on the river: the leg of the map we're on and where along it (0 to 1). None: at a landing, or not yet cast off. */
  river?: { leg: string; t: number };
  /** Round each island passed or coming up, the passage chosen (by the map's island key): `left` keeps the Illinois bank, `right` the Iowa. */
  lanes?: Record<string, 'left' | 'right'>;
  /** Islands passed (by key): what was in the water there has been picked up, or missed. */
  passed?: string[];
  /** The hold: crates salvaged or bought (as many as the hold's tier takes). */
  cargo?: Crate[];
  /** Tied up at a landing on the map (Davenport, for the Pilot Games), till she casts off or leaves the map. */
  moored?: PlaceName;
  /** At that landing because the story took her there from afar (a climb called off): on the chart she's simply there, not sailed in. */
  placed?: boolean;
  /** A job being worked under way (`HubOption.work`): which (`key`, once a slot), and how many steps it began with. */
  work?: Work & { key: string; steps: number };
  /** Crates fished out on this leg of the river so far (counted; the ante no longer climbs with them). */
  cratesMet?: { leg: string; n: number };
  /** Pieces of debris met on this leg so far, of any kind (what Willie writes goes by it). */
  fillsMet?: { leg: string; n: number };
  /** The First Mate's Log: Willie's record of the voyage, a line at a time (docs/log.md). */
  log?: LogEntry[];
  /** X marks the spot: what's been scrawled on the chart, where (the leg and its t), after the fact. */
  marks?: ChartMark[];
  /** Titles lettered on the chart (the story's, the chapter's), where the view came to rest as she steamed: there for good. */
  lettered?: { key: string; leg: string; p: [number, number] }[];
}

/** A mark on the river chart: an X where something happened, and a word or two by it. */
export interface ChartMark {
  leg: string;
  t: number;
  label: string;
}

/** Willie marks the chart where she is on the river (off it, nothing; the same mark there already, nothing). */
export function markChart(prev: JourneyState, label: string): JourneyState {
  const at = prev.river;
  if (!at || prev.marks?.some((m) => m.leg === at.leg && m.label === label && Math.abs(m.t - at.t) < 0.002)) return prev;
  return { ...prev, marks: [...(prev.marks ?? []), { leg: at.leg, t: at.t, label }] };
}

/**
 * The story's rules: Snag Poker without snags shuffled into the deck (every
 * snag here is somebody's), and lighter on them: a dollar's upkeep for each
 * one carried, a dollar's forfeit for each played in a losing hand.
 */
export const STORY_CONFIG: RulesConfig = { ...DEFAULT_CONFIG, preset: 'story', totalJokers: 0, jokerForfeit: 1 };

const clone = <T>(x: T): T => structuredClone(x);
export const PLAYER_ID = 'captain';

export function newJourney(seed: number, story: StoryDef, start: { purse: number; coal: number }): JourneyState {
  const state: JourneyState = {
    seed: seed >>> 0,
    time: 'morning',
    submenu: null,
    rngState: new Rng(seed >>> 0).state,
    day: story.days[0].day,
    place: story.days[0].place,
    step: 0,
    pending: [],
    purse: start.purse,
    strength: 0,
    tomorrow: 0,
    coal: start.coal,
    crew: STARTING_CREW.slice(),
    upgrades: [],
    comfort: BOAT.comfort,
    stations: Object.fromEntries(STARTING_CREW.map((id) => [id, CREW[id].home])),
    hires: [],
    parts: { ...BOAT.parts },
    snags: [],
    flags: [],
    encounter: null,
    mates: [],
    finalists: [],
    mornings: 0,
    nights: 0,
    done: false,
  };
  return arrive(state, story);
}

/** The step we're at (null: the voyage so far is done). */
export function currentStep(state: JourneyState, story: StoryDef): Step | null {
  if (state.pending.length) return state.pending[0];
  const day = story.days.find((d) => d.day === state.day);
  return day?.steps[state.step] ?? null;
}

/** What strength the crew would make this morning. */
export function morningStrength(state: JourneyState): number {
  return shipStrength(state.crew, state.stations, state.parts) + state.comfort + state.tomorrow;
}

/** Today's Control: the deck and the rudder, and a good night's sleep and last night's supper, as for power. */
export function controlToday(state: JourneyState): number {
  return shipControl(state.crew, state.stations, state.parts) + state.comfort + (state.fed ?? 0);
}

/** How a pilot at the wheel is reckoned (`pilotStack`): what she comes in with, her helm's worth by the tier, and her read of the deck. */
export interface Pilot {
  base: number;
  perTier: number;
  reads: number;
}

/**
 * A pilot at the Captain's wheel (Ellie on the Long Reach): she comes in with her `base`, a better helm makes her more
 * (`perTier` for each tier above stock: the Hydraulic Control System, and later Cybernetic Fine-Tuning), and she makes
 * the most of a well-run deck: `reads` for each point the hands on deck give it, and the rest of today's Control (rest,
 * last night's supper, the buttons won off the crew at the deck game) counted once, as anyone would (tripled, a deck
 * game cleaned out the night before made her twice the pilot she is). The boiler and the engine are nothing to her.
 * Never useless; only better on a better-run boat.
 */
export function pilotStack(state: JourneyState, pilot: Pilot): number {
  const deck = shipControl(state.crew, state.stations, state.parts);
  return pilot.base + pilot.perTier * Math.max(0, state.parts.rudder - 1) + pilot.reads * deck + (controlToday(state) - deck);
}

/** Tomorrow morning's Control: who'll stand at the deck, and tonight's supper. */
export function morningControl(state: JourneyState): number {
  return shipControl(state.crew, state.stations, state.parts) + state.comfort + state.tomorrow;
}

/**
 * Past the step she's stuck on, whatever it is (an encounter that won't be left, a step the screen
 * doesn't know): on to the next. A way out for a voyage that's gone wrong, not part of the story.
 */
export function skipStep(prev: JourneyState, story: StoryDef): JourneyState {
  const state = clone(prev);
  state.encounter = null;
  return advance(state, story);
}

/** On to the next step (the pending ones first), then through any that play themselves. */
function advance(state: JourneyState, story: StoryDef): JourneyState {
  if (state.pending.length) state.pending.shift();
  else state.step++;
  const day = story.days.find((d) => d.day === state.day);
  if (!state.pending.length && day && state.step >= day.steps.length) {
    const next = story.days.find((d) => d.day === state.day + 1);
    if (next) {
      state.day = next.day;
      state.step = 0;
    } else state.done = true;
  }
  return arrive(state, story);
}

/** Steps that play themselves (a new day, a run up the river) are played; an encounter is seated. */
function arrive(state: JourneyState, story: StoryDef): JourneyState {
  const step = currentStep(state, story);
  if (!step || state.done) return state;
  // Already made fast at a landing (off screen: the map fades in on her there), and on.
  if (step.type === 'steam' && step.moor && step.from === step.to) {
    state.river = { leg: step.leg, t: step.to };
    state.moored = step.moor;
    return advance(state, story);
  }
  // Setting out from where the stretch says, unless she's on it already.
  if (step.type === 'steam' && step.from !== undefined) {
    const r = state.river;
    if (!r || r.leg !== step.leg || r.t < step.from || r.t >= step.to) state.river = { leg: step.leg, t: step.from };
  }
  if (step.type === 'dawn') {
    tickHires(state);
    state.strength = morningStrength(state);
    state.fed = state.tomorrow;
    state.tomorrow = 0;
    state.time = 'morning';
    state.mornings++;
    // The first morning's wages were settled by the captain before you.
    if (state.mornings > 1) state.purse = Math.max(0, state.purse - state.crew.reduce((a, id) => a + (CREW[id]?.temporary ? 0 : (CREW[id]?.wage ?? 0)), 0));
    return advance(state, story);
  }
  if (step.type === 'scene') {
    if (state.pending.length) state.pending.shift();
    else state.step++;
    state.pending = [...clone(step.steps), ...state.pending];
    return arrive(state, story);
  }
  if (step.type === 'nightfall') {
    state.time = 'evening';
    return advance(state, story);
  }
  if (step.type === 'slot') {
    state.time = state.time === 'morning' ? 'afternoon' : 'evening';
    // (The job's done: whatever's left of her work goes on on the chart, as it was going.)
    delete state.work;
    return advance(state, story);
  }
  if (step.type === 'caption' && step.log) {
    // Willie writes as the page comes up, each time it does (another breakfast, another evening aboard); not
    // twice running, though (the page come up again, by a reload or a jump).
    for (const e of step.log) if (state.log?.at(-1)?.text !== e.text) state.log = writeLog(state, e.text, e.kind ?? 'musing').log;
    return state;
  }
  if (step.type === 'shot') {
    // Willie writes as the shot comes up (once: a reload doesn't write it again).
    if (step.log && !state.log?.some((e) => e.text === step.log!.text)) state.log = writeLog(state, step.log.text, step.log.kind ?? 'musing').log;
    return state;
  }
  if (step.type === 'leave') {
    state.pending = [];
    return advance(state, story);
  }
  if (step.type === 'draw') {
    drawTables(state, step);
    return advance(state, story);
  }
  if (step.type === 'travel') {
    state.coal = Math.max(0, state.coal - step.coal);
    applyEffects(state, step.effects);
    state.place = step.to;
    const hub = story.hubs?.[step.to];
    if (hub?.map) {
      // A town on the chart: she stays on it, made fast where the step says, or where she last lay there; else
      // (in off the river) she lies in the stream where she came in, till the Captain orders her somewhere.
      const far = !state.river || state.river.leg !== hub.map.leg || Math.abs(state.river.t - hub.map.t) > 0.01;
      const moor = step.adrift ? undefined : (step.moor ?? (state.moored && hubPlaces(hub).includes(state.moored) ? state.moored : undefined));
      state.river = { leg: hub.map.leg, t: hub.map.t };
      if (moor) state.moored = moor;
      else delete state.moored;
      // (Back from afar to a landing the story names: there, not sailed in.)
      if (step.moor && far) state.placed = true;
      else delete state.placed;
    } else {
      // Tied up at the landing: off the river map.
      delete state.river;
      delete state.moored;
    }
    return advance(state, story);
  }
  if (step.type === 'encounter' && !state.encounter) seat(state, step.encounter);
  return state;
}

/** The hold with a salvaged crate of it stowed, if there's room (if not, it stays in the river). */
export function stow(state: JourneyState, good: GoodId): Crate[] {
  const cargo = state.cargo ?? [];
  return cargo.length < holdSize(state.parts) ? [...cargo, { good, salvaged: true }] : cargo;
}

function applyEffects(state: JourneyState, effects: Effects | undefined) {
  if (!effects) return;
  if (effects.coal) state.coal = Math.max(0, Math.min(BOAT.bunker, state.coal + effects.coal));
  if (effects.purse) state.purse = Math.max(0, state.purse + effects.purse);
  if (effects.flag && !state.flags.includes(effects.flag)) state.flags.push(effects.flag);
  if (effects.tomorrow) state.tomorrow += effects.tomorrow;
  if (effects.clear) state.flags = state.flags.filter((f) => f !== effects.clear);
  // (A second of a snag already aboard is a card of its own.)
  if (effects.snag !== undefined) state.snags = distinctSnags([...state.snags, jokerCard(effects.snag)]);
  if (effects.crate) state.cargo = stow(state, effects.crate);
  if (effects.damage && state.parts[effects.damage] === 1) state.parts = { ...state.parts, [effects.damage]: 0 };
  if (effects.settle) {
    const { snag, amount } = effects.settle;
    const k = state.snags.findIndex((j) => j.index === snag);
    if (k >= 0) {
      state.snags.splice(k, 1);
      state.purse = Math.max(0, state.purse - amount);
    }
  }
}

/**
 * The stretch's main event, met where she is (`t`): she stops there, its steps play, and the rest of
 * the stretch follows them (with the musings still to come on it).
 */
export function meetOnRiver(prev: JourneyState, story: StoryDef, t: number): JourneyState {
  const step = currentStep(prev, story);
  if (step?.type !== 'steam' || !step.main) throw new Error('No main event on this stretch');
  return stopOnRiver(prev, story, t, step.main.steps, false);
}

/**
 * A piece of debris met where she is (`t`): she stops for its hand (`step`), and the rest of the stretch
 * follows, its main event still to come if it hasn't yet. A crate counts towards the next one's ante.
 */
export function meetDebris(prev: JourneyState, story: StoryDef, t: number, step: Step, crate: boolean): JourneyState {
  const steam = currentStep(prev, story);
  if (steam?.type !== 'steam') throw new Error('Not out on the river');
  const state = stopOnRiver(prev, story, t, [step], true);
  if (crate) state.cratesMet = { leg: steam.leg, n: (prev.cratesMet?.leg === steam.leg ? prev.cratesMet.n : 0) + 1 };
  state.fillsMet = { leg: steam.leg, n: (prev.fillsMet?.leg === steam.leg ? prev.fillsMet.n : 0) + 1 };
  return state;
}

/** She stops at `t` for these steps; the rest of the stretch follows them (with its musings, and its main event if `keepMain`). */
function stopOnRiver(prev: JourneyState, story: StoryDef, t: number, steps: Step[], keepMain: boolean): JourneyState {
  const step = currentStep(prev, story);
  if (step?.type !== 'steam') throw new Error('Not out on the river');
  const state = clone(prev);
  const from = prev.river?.t ?? 0;
  const at = (share: number) => from + share * (step.to - from);
  /** A spot on the stretch, as a share of what's left of it from `t`. */
  const share = (x: number) => (x - t) / (step.to - t || 1);
  const rest: Step = {
    type: 'steam',
    leg: step.leg,
    to: step.to,
    ...(step.musings ? { musings: step.musings.filter((m) => at(m.at) > t).map((m) => ({ ...m, at: share(at(m.at)) })) } : {}),
    ...(keepMain ? { quiet: true } : {}),
    // A piece met: the set pieces still owed are the rest of them.
    ...(step.fills?.length ? { fills: keepMain ? step.fills.slice(1) : step.fills } : {}),
    ...(step.laneCrates ? { laneCrates: step.laneCrates } : {}),
    ...(keepMain && step.main ? { main: { window: [share(at(step.main.window[0])), share(at(step.main.window[1]))] as [number, number], steps: step.main.steps } } : {}),
  };
  state.river = { leg: step.leg, t };
  if (state.pending.length) state.pending.shift();
  else state.step++;
  state.pending = [...clone(steps), rest, ...state.pending];
  return arrive(state, story);
}

/**
 * She crept on during a hand (at her real pace, seen from her deck), and is now at `t`: the rest of the
 * stretch starts from there. Its musings and main event stay where they were on the river (as shares
 * of what's left of it from `t`); she never goes back, nor past the stretch's end. Off the river, or
 * with no stretch to follow, nothing changes.
 */
export function driftOnRiver(prev: JourneyState, t: number): JourneyState {
  const river = prev.river;
  const k = prev.pending.findIndex((s) => s.type === 'steam');
  const rest = prev.pending[k];
  if (!river || rest?.type !== 'steam' || rest.leg !== river.leg) return prev;
  const from = river.t, to = rest.to;
  const up = to >= from;
  const next = up ? Math.min(to, Math.max(from, t)) : Math.max(to, Math.min(from, t));
  if (next === from) return prev;
  /** A share of the stretch from `from`, as a share of it from `next`. */
  const again = (share: number) => (from + share * (to - from) - next) / (to - next || 1);
  const step: Step = {
    ...rest,
    ...(rest.musings ? { musings: rest.musings.map((m) => ({ ...m, at: again(m.at) })).filter((m) => m.at > 0) } : {}),
    ...(rest.main ? { main: { ...rest.main, window: [Math.max(0, again(rest.main.window[0])), Math.max(0, again(rest.main.window[1]))] as [number, number] } } : {}),
  };
  const state = clone(prev);
  state.river = { leg: river.leg, t: next };
  state.pending[k] = step;
  return state;
}

/** The flag that says the crate round this island (by its key) has been met. */
export const laneCrateFlag = (islandKey: string) => `lane:${islandKey}`;

/** Round islands on this stretch, is there a crate in a passage now (not before the main event, if it says so)? */
export function laneCratesNow(step: Step | null): 'port' | 'starboard' | null {
  if (step?.type !== 'steam' || !step.laneCrates) return null;
  return step.laneCrates.afterMain && step.main ? null : step.laneCrates.side;
}

/** The set piece owed next on this stretch of river, if any (else the river's own coin flip). */
export function setPieceDue(step: Step | null): 'crate' | null {
  return step?.type === 'steam' ? (step.fills?.[0] ?? null) : null;
}

/** A caption read, a shot seen, or a stretch of river steamed: on. (Steamed without the river shown, she meets its main event at the middle of its window.) */
export function proceed(prev: JourneyState, story: StoryDef): JourneyState {
  const step = currentStep(prev, story);
  if (step?.type === 'shot') return advance(clone(prev), story);
  // A conversation said to its end: met, and on.
  if (step?.type === 'talk') {
    const state = clone(prev);
    if (!state.flags.includes(`met:${step.talk}`)) state.flags.push(`met:${step.talk}`);
    return advance(state, story);
  }
  if (step?.type !== 'caption' && step?.type !== 'steam') throw new Error('Not a caption or a stretch of river');
  if (step.type === 'steam' && step.main) {
    const from = prev.river?.t ?? 0;
    return meetOnRiver(prev, story, from + ((step.main.window[0] + step.main.window[1]) / 2) * (step.to - from));
  }
  const state = clone(prev);
  if (step.type === 'steam') {
    state.river = { leg: step.leg, t: step.to };
    if (step.moor) state.moored = step.moor;
  } else applyEffects(state, step.effects);
  return advance(state, story);
}

/** The hub we're at, and whether each of its options can be taken now: the time's right, and you can pay for it (`shown`: it's on the list at all). */
export function hubOptions(state: JourneyState, story: StoryDef): { option: HubOption; open: boolean }[] {
  const step = currentStep(state, story);
  if (step?.type !== 'hub') return [];
  const top = story.hubs?.[step.hub].options ?? [];
  const list = (state.submenu && top.find((o) => o.id === state.submenu)?.menu) || top;
  return list
    .filter(
      (option) =>
        (!option.times || option.times.includes(state.time)) &&
        (!option.flag || state.flags.includes(option.flag)) &&
        (!option.anyFlag || option.anyFlag.some((f) => (f.endsWith(':') ? state.flags.some((x) => x.startsWith(f)) : state.flags.includes(f)))) &&
        (!option.notDuring || !staying(state, option.notDuring)) &&
        !option.notFlag?.some((f) => state.flags.includes(f)) &&
        state.mornings >= (option.from ?? 0) &&
        state.mornings <= (option.to ?? Infinity) &&
        (!option.during || staying(state, option.during)) &&
        (option.holding === undefined || state.snags.some((j) => j.index === option.holding)),
    )
    .map((option) => ({ option, open: state.purse >= (option.cost ?? 0) && state.purse >= (option.stake ?? 0) && state.coal >= (option.coal ?? 0) }));
}

/** In development: straight to these steps, whatever's going on (the scene list on the title). */
export function jumpTo(prev: JourneyState, story: StoryDef, steps: Step[]): JourneyState {
  const state = clone(prev);
  state.encounter = null;
  state.pending = clone(steps);
  return arrive(state, story);
}

/** One of the hub's options taken: its steps, then back here. */
export function goTo(prev: JourneyState, story: StoryDef, id: string): JourneyState {
  const choice = hubOptions(prev, story).find((o) => o.option.id === id);
  if (!choice?.open) throw new Error(`Can't go to ${id}`);
  const state = clone(prev);
  if (choice.option.menu) {
    state.submenu = id;
    return state;
  }
  state.submenu = null;
  state.purse -= choice.option.cost ?? 0;
  state.pending = clone(optionSteps(choice.option, prev));
  // Done somewhere else in town (or she's out in the stream, as she came in): she sails there first (a moment
  // on the map), and ties up for it. Ordered there, she's sailed, not placed.
  const place = choice.option.place;
  if (place && state.river) delete state.placed;
  if (place && state.river && place !== state.moored) {
    state.moored = place;
    // (A job worked under way from its landing waits till she's there: begun as she sails, the table would come up
    // over a boat still on her way, and look like she'd vanished. The cattle freight.)
    state.pending.unshift({ type: 'shot', seconds: SAIL_SECONDS, ...(choice.option.work ? { berth: true } : {}) });
  }
  // Worked under way: she leaves where she lay (if the job has no landing of its own), slowly, as the job goes on.
  const work = choice.option.work;
  if (work && state.river) {
    state.work = { ...clone(work), key: `${id}:${prev.mornings}:${prev.time}`, steps: state.pending.length };
    if (!place) delete state.moored;
  } else delete state.work;
  return arrive(state, story);
}

/** How long she takes to sail from one landing in town to another (the map's own sail is a little shorter). */
export const SAIL_SECONDS = 6;

/** Every place a hub's options are done at (its lists' too). */
export function hubPlaces(hub: Hub): PlaceName[] {
  const all = (options: HubOption[]): PlaceName[] => options.flatMap((o) => [...(o.place ? [o.place] : []), ...(o.menu ? all(o.menu) : [])]);
  return all(hub.options);
}

/** Out of a hub's list, back to the main one. */
export function closeMenu(prev: JourneyState): JourneyState {
  return { ...prev, submenu: null };
}

/** A new day: a hire's time runs down; at the end of it they're signed on again if you said so and can pay, or they're gone. */
function tickHires(state: JourneyState) {
  for (const hire of state.hires) hire.days--;
  for (const hire of state.hires.filter((h) => h.days <= 0)) {
    const wage = CREW[hire.id]?.wage ?? 0;
    if (hire.rehire && state.purse >= wage) {
      state.purse -= wage;
      hire.days = HIRE_DAYS;
    } else state.crew = state.crew.filter((id) => id !== hire.id);
  }
  state.hires = state.hires.filter((h) => h.days > 0);
}

/** Send a hand to another station (it shows in tomorrow's strength). */
export function setStation(prev: JourneyState, id: string, station: Station): JourneyState {
  return { ...prev, stations: { ...prev.stations, [id]: station } };
}

/** Sign a hire on again when their time is up, or don't. */
export function setRehire(prev: JourneyState, id: string, rehire: boolean): JourneyState {
  return { ...prev, hires: prev.hires.map((h) => (h.id === id ? { ...h, rehire } : h)) };
}

/** Who sits down at the deck game: a hire takes Lars's chair, a second Willie's. */
export function deckCrew(state: JourneyState): string[] {
  const out = GIVE_UP_CHAIR.slice(0, state.hires.length);
  return state.crew.filter((id) => !out.includes(id));
}

/** What it costs now (negative: what it fetches). */
export function itemPrice(_state: JourneyState, itemId: string): number {
  return ITEMS[itemId].price;
}

/** The market at this council (the Tri-Cities' Exchange), if it has one. */
function marketHere(state: JourneyState, story: StoryDef): string | null {
  const step = currentStep(state, story);
  return step?.type === 'council' ? (step.market ?? null) : null;
}

/** Can these crates in the hold (by their place in it) be sold here? */
export function canSellCargo(state: JourneyState, story: StoryDef, picks: number[]): boolean {
  const cargo = state.cargo ?? [];
  const market = marketHere(state, story);
  return !!market && picks.length > 0 && new Set(picks).size === picks.length && picks.every((k) => k >= 0 && k < cargo.length && sellPrice(market, cargo[k].good) > 0);
}

/** What these crates fetch here. */
export function cargoPrice(state: JourneyState, story: StoryDef, picks: number[]): number {
  const cargo = state.cargo ?? [];
  const market = marketHere(state, story);
  return market ? picks.reduce((n, k) => n + (cargo[k] ? sellPrice(market, cargo[k].good) : 0), 0) : 0;
}

/** Sold: the crates picked, out of the hold, for what they fetch here. */
export function sellCargo(prev: JourneyState, story: StoryDef, picks: number[]): JourneyState {
  if (!canSellCargo(prev, story, picks)) throw new Error('Can’t sell those');
  const state = clone(prev);
  state.purse += cargoPrice(prev, story, picks);
  state.cargo = (state.cargo ?? []).filter((_, k) => !picks.includes(k));
  return state;
}

/**
 * A deal at the Exchange, closed in one go: loads of coal bought and sold, crates from the hold sold
 * (by their place in it), goods bought by the crate. What's sold pays for what's bought.
 */
export interface Deal {
  buyCoal: number;
  sellCoal: number;
  sell: number[];
  buy: GoodId[];
}

/** What the deal does to the purse (positive: money in). */
export function dealBalance(state: JourneyState, story: StoryDef, d: Deal): number {
  const market = marketHere(state, story);
  const goods = market ? d.buy.reduce((n, g) => n + (buyPrice(market, g) ?? 0), 0) : 0;
  return -ITEMS.coal.price * d.buyCoal - ITEMS.sellCoal.price * d.sellCoal + cargoPrice(state, story, d.sell) - goods;
}

/** Can it be closed: all of it sold here, the bunker and the hold able to take it, the purse able to pay it? */
export function canDeal(state: JourneyState, story: StoryDef, d: Deal): boolean {
  const step = currentStep(state, story);
  const market = marketHere(state, story);
  if (step?.type !== 'council' || !market) return false;
  if ((d.buyCoal && !step.trader.includes('coal')) || (d.sellCoal && !step.trader.includes('sellCoal'))) return false;
  if (d.buy.some((g) => buyPrice(market, g) === undefined)) return false;
  if (d.sell.length && !canSellCargo(state, story, d.sell)) return false;
  const coal = state.coal + d.buyCoal - d.sellCoal;
  const crates = (state.cargo ?? []).length - d.sell.length + d.buy.length;
  return d.buyCoal >= 0 && d.sellCoal >= 0 && coal >= 0 && coal <= BOAT.bunker && crates <= holdSize(state.parts) && state.purse + dealBalance(state, story, d) >= 0;
}

/** The deal closed: coal in and out of the bunker, crates out of and into the hold, the balance to the purse. */
export function closeDeal(prev: JourneyState, story: StoryDef, d: Deal): JourneyState {
  if (!canDeal(prev, story, d)) throw new Error('No deal');
  const state = clone(prev);
  state.purse += dealBalance(prev, story, d);
  state.coal += d.buyCoal - d.sellCoal;
  state.cargo = [...(state.cargo ?? []).filter((_, k) => !d.sell.includes(k)), ...d.buy.map((good) => ({ good }))];
  return state;
}

/** Can a crate of it be bought here (sold here, affordable, room in the hold)? */
export function canBuyGood(state: JourneyState, story: StoryDef, good: GoodId): boolean {
  const market = marketHere(state, story);
  const price = market ? buyPrice(market, good) : undefined;
  return price !== undefined && state.purse >= price && (state.cargo ?? []).length < holdSize(state.parts);
}

/** A crate of it, into the hold. */
export function buyGood(prev: JourneyState, story: StoryDef, good: GoodId): JourneyState {
  if (!canBuyGood(prev, story, good)) throw new Error(`Can’t buy ${good}`);
  const state = clone(prev);
  state.purse -= buyPrice(marketHere(prev, story)!, good)!;
  state.cargo = [...(state.cargo ?? []), { good }];
  return state;
}

/** Can this be bought now (at this council, affordable, room for it, not already had)? */
export function canBuy(state: JourneyState, story: StoryDef, itemId: string): boolean {
  const step = currentStep(state, story);
  const item = ITEMS[itemId];
  if (step?.type !== 'council' || !item || !step.trader.includes(itemId) || state.purse < itemPrice(state, itemId)) return false;
  if (item.once && state.upgrades.includes(itemId)) return false;
  if (item.effect.coal && (state.coal + item.effect.coal > BOAT.bunker || state.coal + item.effect.coal < 0)) return false;
  if (item.effect.repair && !state.snags.some((j) => REPAIRABLE.includes(j.index))) return false;
  if (item.effect.hire && state.crew.includes(item.effect.hire)) return false;
  if (item.effect.needs && state.parts[item.effect.needs.name] < item.effect.needs.tier) return false;
  return true;
}


/** A shop at a council: its wares (all of them in the council's `trader` too). */
export interface Shop {
  id: string;
  items: string[];
}

/** What's chosen with a purchase: the trouble the yard is to mend (repairs; otherwise the first of them). */
export interface BuyChoice {
  snag?: number;
}

export function buy(prev: JourneyState, story: StoryDef, itemId: string, choice: BuyChoice = {}): JourneyState {
  if (!canBuy(prev, story, itemId)) throw new Error(`Can't buy ${itemId}`);
  const state = clone(prev);
  const item = ITEMS[itemId];
  const e = item.effect;
  state.purse -= item.price;
  if (item.once) state.upgrades.push(itemId);
  if (e.coal) state.coal += e.coal;
  if (e.repair) {
    const chosen = choice.snag !== undefined && REPAIRABLE.includes(choice.snag) ? state.snags.findIndex((j) => j.index === choice.snag) : -1;
    const k = chosen >= 0 ? chosen : state.snags.findIndex((j) => REPAIRABLE.includes(j.index));
    if (k >= 0) state.snags.splice(k, 1);
  }
  if (e.comfort) {
    state.comfort += e.comfort;
    state.strength += e.comfort;
  }
  // A good meal (the author's): the crew are the stronger for it today as well as tomorrow morning, Power and Control
  // both, as a hire lasts the day they sign on and the next; and at tonight's deck game they sit down the richer.
  if (e.tomorrow) {
    state.tomorrow += e.tomorrow;
    state.strength += e.tomorrow;
    state.fed = (state.fed ?? 0) + e.tomorrow;
  }
  // A spare replaces what's broken, if it is already.
  if (e.spare !== undefined) {
    const k = state.snags.findIndex((j) => j.index === e.spare);
    if (k >= 0) state.snags.splice(k, 1);
  }
  const before = shipStrength(state.crew, state.stations, state.parts);
  if (e.part) state.parts[e.part.name] = e.part.tier;
  if (e.hire) {
    state.crew.push(e.hire);
    state.stations[e.hire] = CREW[e.hire].home;
    state.hires.push({ id: e.hire, days: HIRE_DAYS, rehire: true });
  }
  state.strength += shipStrength(state.crew, state.stations, state.parts) - before;
  return state;
}

/** Casting off needs the day's coal aboard. */
export function canCastOff(state: JourneyState, story: StoryDef): boolean {
  const step = currentStep(state, story);
  return step?.type === 'council' && state.coal >= step.coal;
}

export function castOff(prev: JourneyState, story: StoryDef): JourneyState {
  if (!canCastOff(prev, story)) throw new Error('Not enough coal to cast off');
  return advance(clone(prev), story);
}

/** The troubles a spare saves you from (bought upgrades with `spare`). */
function spared(state: JourneyState): number[] {
  return state.upgrades.flatMap((id) => (ITEMS[id]?.effect.spare !== undefined ? [ITEMS[id].effect.spare!] : []));
}

/**
 * A save from before each copy of a snag had an id of its own, put right as it's opened: the Captain's
 * copies told apart; a table with two cards of one id at it is sat down again (as it would be now).
 */
export function mended(prev: JourneyState, story: StoryDef): JourneyState {
  const twice = (lists: JokerCard[][]) => {
    const ids = lists.flat().map((j) => j.id);
    return new Set(ids).size < ids.length;
  };
  const session = prev.encounter?.session;
  const tableTwice = !!session && (twice(session.seats.map((p) => p.jokers)) || (!!session.round && twice(session.round.seats.map((p) => [...p.jokers, ...p.played.filter((c): c is JokerCard => c.id.startsWith('X'))]))));
  if (!twice([prev.snags]) && !tableTwice) return prev;
  const state = clone(prev);
  state.snags = distinctSnags(state.snags);
  const step = currentStep(state, story);
  if (tableTwice && !state.encounter!.outcome && step?.type === 'encounter') {
    state.encounter = null;
    seat(state, step.encounter);
  }
  return state;
}

/** Sits the encounter down: you, and whoever you're playing. */
/** What each at the deck game brings, the Captain too (not the day's Power: what's turned in with goes to tomorrow's). */
const DECK_STACK = 12;
/**
 * What each of the crew brings to the deck game: the same as the Captain, and a fed crew more (a meal bought today
 * is tomorrow's strength too, so what's waiting for tomorrow, before the game's added to it): more to win off them.
 */
export const deckStack = (state: JourneyState): number => DECK_STACK + state.tomorrow;

/** The other tables are played out unseen, for real: AIs against AIs, to the last one with money. */
function drawTables(state: JourneyState, step: Extract<Step, { type: 'draw' }>) {
  const rng = new Rng(state.rngState);
  const entrants = rng.shuffle(step.entrants);
  const own = step.ownTable ?? step.tableSize;
  state.mates = entrants.slice(0, own - 1);
  const rest = entrants.slice(own - 1);
  state.finalists = Array.from({ length: step.finalists }, (_, k) => {
    const table = rest.slice(k * step.tableSize, (k + 1) * step.tableSize);
    let s = newSession(rng.int(2 ** 31), table.map((r) => ({ ...r, money: 5 })), STORY_CONFIG);
    for (let guard = 0; s.phase !== 'over' && guard < 400; guard++) s = s.phase === 'hand' ? playOn(s) : nextSessionHand(s);
    return table.find((r) => !s.seats.find((p) => p.id === r.id)?.out) ?? table[0];
  });
  // (Besides the winners, not in place of one: four at noon's bingo, the Captain and three.)
  if (step.regular && !step.regular.unless.some((f) => state.flags.includes(f))) state.finalists = [{ id: step.regular.id, ai: step.regular.ai }, ...state.finalists];
  state.rngState = rng.state;
}

/**
 * A line in the First Mate's Log: a terse record of what happened, one of Willie's musings, or one of his
 * thoughts (written in the log only, never typed out in the header: there to be found, by whoever reads it).
 */
export interface LogEntry {
  /** The morning it was written on (the day in the heading). */
  day: number;
  text: string;
  kind: 'record' | 'musing' | 'thought';
}

/** Willie writes a line in the log. */
export function writeLog(prev: JourneyState, text: string, kind: LogEntry['kind'] = 'record'): JourneyState {
  // Before the first dawn (Bill's handover) counts as day one.
  return { ...prev, log: [...(prev.log ?? []), { day: Math.max(1, prev.mornings), text, kind }] };
}

/** Round an island ahead, this passage. */
export function chooseLane(prev: JourneyState, key: string, side: 'left' | 'right'): JourneyState {
  return { ...prev, lanes: { ...prev.lanes, [key]: side } };
}

/** An island passed (or its debris met, on the way she went): done with. */
export function passIsland(prev: JourneyState, key: string): JourneyState {
  if (prev.passed?.includes(key)) return prev;
  return { ...prev, passed: [...(prev.passed ?? []), key] };
}

/**
 * "I'm good for it": nobody's turned away from a table for money for want of it. Short of what it takes to be
 * dealt in (the entry, or the first ante, snags and all), the house lends you the difference, and no more: a debt,
 * repaid from your purse when the table's done, as far as it goes (the rest is settled off-screen). In play, short of a
 * price, you go all in, as the rules have it: you're never asked for more than you have, so it's never needed again.
 */
function goodForIt(state: JourneyState, def: EncounterDef): number {
  if (def.stake !== 'purse' || def.proxy || def.wage !== undefined || def.rules?.pot === false) return 0;
  const needed = def.entry ?? anteFor({ ...STORY_CONFIG, ...def.rules }, 1, state.snags.length);
  return Math.max(0, needed - state.purse);
}

function seat(state: JourneyState, def: EncounterDef) {
  if (def.push) {
    state.coal = Math.max(0, state.coal - 1);
    // Fresh for a push, unless it goes straight on from a stage just cleared: then with what was left.
    if (!state.pressedOn) state.strength = morningStrength(state);
  }
  delete state.pressedOn;
  const rng = new Rng(state.rngState);
  const iou = goodForIt(state, def);
  state.purse += iou - (def.proxy ? 0 : (def.entry ?? 0));
  const seed = rng.int(2 ** 31);
  const helm = def.helm ? HELM_STEADY * Math.max(0, state.parts.rudder - 1) : 0;
  const money = (def.wage !== undefined ? def.wage : def.entry ? def.entry : def.stake === 'purse' ? state.purse : def.rivals === 'crew' ? DECK_STACK : (def.stack ?? state.strength)) + helm;
  // What the crew can see to: brought to the deck game (the rest stays aside there).
  const fixable = state.snags.filter((j) => FIXABLE.includes(j.index));
  // Your snags come to the table, obstacles' included: played, passed on and paid for, by the rules of Snag Poker (the
  // volunteers among them also cover their hands against an obstacle).
  const obstacle = def.rivals !== 'crew' && def.rivals.some((r) => r.obstacle);
  // (The table's own snags with whoever held them last time: all yours, the first time.)
  const holder = (snag: number) => state.tableSnags?.[def.id]?.[snag] ?? PLAYER_ID;
  const heldBy = (id: string) => (def.dealt ?? []).filter((i) => holder(i) === id);
  const jokers = distinctSnags([...(def.proxy ? [] : def.rivals === 'crew' ? fixable : state.snags), ...heldBy(PLAYER_ID).map(jokerCard)]);
  const randomHand = 1 + rng.int(def.hands);
  const me = {
    id: PLAYER_ID,
    money,
    jokers,
    ...(obstacle ? { cover: coveredHands(state.snags, def.hands, randomHand) } : {}),
  };
  const joined = (def.joined === 'mates' ? state.mates : def.joined === 'finalists' ? state.finalists : []).map((r) => ({ ...r, money: def.entry ?? 0 }));
  const guests = (def.guests ?? [])
    .filter((g) => state.mornings >= (g.from ?? 0) && state.mornings <= (g.to ?? Infinity) && (!g.during || staying(state, g.during)) && (!g.outside || !staying(state, g.outside)))
    .map((g) => g.rival);
  // (Each copy of a snag at the table its own card: the Captain may hold one the obstacle brings too.)
  const taken = new Set(me.jokers.map((j) => j.id));
  const rivals =
    def.rivals === 'crew'
      ? deckCrew(state).map((id) => ({ id, ai: CREW[id].ai, money: deckStack(state), fixes: FIXABLE }))
      : def.rivals.map((r) => ({
          id: r.id,
          ai: r.ai,
          money: r.pilot !== undefined ? pilotStack(state, r.pilot) : r.money,
          jokers: distinctSnags([...(r.jokers ?? []).filter((i) => !spared(state).includes(i)), ...heldBy(r.id)].map(jokerCard), taken),
          ...(r.obstacle ? { obstacle: true } : {}),
          ...(r.ally ? { ally: true } : {}),
          ...(r.passes ? { passes: r.passes } : {}),
        }));
  const session = newSession(seed, [me, ...rivals, ...guests, ...joined], { ...STORY_CONFIG, ...def.rules });
  state.rngState = rng.state;
  state.encounter = {
    def,
    session,
    lostAtShowdown: 0,
    folds: 0,
    outcome: null,
    fixed: [],
    busted: [],
    start: session.seated.map((i) => session.seats[i].money),
    brought: session.seats[0].jokers.map((j) => j.id),
    ...(iou ? { iou } : {}),
    ...(helm ? { helm } : {}),
  };
}

/** Your seat at the encounter's table this hand. */
export function mySeatAt(enc: Encounter): number {
  return seatOf(enc.session, 0);
}

/** Your move at the encounter's table (null: you're out of the hand; the rest play on). */
export function playEncounter(prev: JourneyState, action: Action | null): JourneyState {
  const enc = prev.encounter;
  if (!enc || enc.outcome) throw new Error('No encounter under way');
  const state = clone(prev);
  const e = state.encounter!;
  const me = mySeatAt(e);
  if (action?.type === 'ride') e.session = submit(e.session, me, action);
  else if (action) {
    let move: Action = action;
    if (e.def.proxy) {
      // Whoever's in your seat decides: you only said when.
      const rng = new Rng(state.rngState);
      move = chooseAction(e.def.proxy, viewFor(e.session.round!, me, e.session.config), e.session.config, rng);
      state.rngState = rng.state;
    }
    if (move.type === 'fold') e.folds++;
    e.session = submit(e.session, me, move);
  } else if (!waitingFor(e.session).length) e.session = playOn(e.session);
  return state;
}

/** Is the encounter waiting for your move? */
export function myMoveOwed(state: JourneyState): boolean {
  const enc = state.encounter;
  return !!enc && !enc.outcome && waitingFor(enc.session).includes(mySeatAt(enc));
}

/** The hand went to three of a kind: that, and nothing better (the house rule says three of a kind, and means it). */
export function wonWithTrips(result: RoundResult): boolean {
  const top = result.winners.map((w) => result.hands[w]).find(Boolean);
  return top?.category === 'threeOfAKind';
}

/** What the hand just played costs you at a showdown (folding doesn't count: see the foreman). */
export function lostAtThisShowdown(round: RoundState, seat: number): number {
  const res = round.result;
  if (!res || seat < 0 || res.byFolds || res.winners.includes(seat)) return 0;
  return round.bets[seat] - res.share[seat];
}

/** After a hand's verdict: the encounter goes on, or it's over (and how). */
export function handDone(prev: JourneyState, story: StoryDef): JourneyState {
  const enc = prev.encounter;
  if (!enc || enc.outcome || enc.session.phase === 'hand') throw new Error('No hand to be done with');
  const state = clone(prev);
  const e = state.encounter!;
  const s = e.session;
  const round = s.round!;
  const res = round.result!;
  const me = mySeatAt(e);
  const mine = s.seats[0];
  const won = me >= 0 && res.winners.includes(me);
  e.fixed.push(...(s.settled?.absorbed.map((a) => a.snag) ?? []));
  if (s.settled?.passed) e.handedOn = [...(e.handedOn ?? []), ...s.settled.passed];
  e.lostAtShowdown += lostAtThisShowdown(round, me);
  const goal = e.def.goal;
  const lastHand = s.hand >= e.def.hands;
  const over = s.phase === 'over';
  let outcome: Encounter['outcome'] = null;
  const gone = s.seats.filter((p) => p.out && !e.busted.flat().includes(p.id)).map((p) => p.id);
  if (gone.length) e.busted.push(gone);
  if (goal.type === 'lastStanding') {
    const left = s.seats.find((p) => !p.out);
    // With a host (Ellie at noon): won once nobody's left in it but you and her; out before that, lost.
    const rivalsIn = s.seats.filter((p) => !p.out && p.id !== PLAYER_ID && p.id !== goal.host).length;
    if (goal.host && !mine.out && rivalsIn === 0) outcome = 'solved';
    else if (over) outcome = left?.id === PLAYER_ID || (left?.id === goal.host && e.busted.at(-1)?.includes(PLAYER_ID)) ? 'solved' : 'failed';
    // Out of the table, there's nothing left for you to watch.
    else if (mine.out) outcome = goal.host && rivalsIn === 0 && e.busted.at(-1)?.includes(PLAYER_ID) ? 'solved' : 'failed';
  } else if (goal.type === 'winPot') outcome = won ? 'solved' : mine.out || lastHand ? 'failed' : null;
  else if (goal.type === 'clear') {
    const cleared = s.seats.filter((p) => p.obstacle).every((p) => p.money <= 0);
    outcome = cleared ? 'solved' : mine.out || lastHand ? 'failed' : null;
  } else if (goal.type === 'trips') {
    outcome = wonWithTrips(res) || lastHand || over ? 'solved' : null;
  } else if (goal.type === 'lose') outcome = e.lostAtShowdown >= goal.min || mine.out ? 'solved' : lastHand ? 'failed' : null;
  // The evening's game ends with your buttons: nobody's left watching from the rail.
  else outcome = lastHand || over || mine.out ? 'solved' : null;
  if (!outcome && over) outcome = mine.out ? 'failed' : 'solved';
  if (outcome) return finish(state, story, outcome);
  e.session = nextSessionHand(s);
  e.start = e.session.seated.map((i) => e.session.seats[i].money);
  return state;
}

/** Turning in from the deck game (or giving up the evening): it ends there, solved. */
export function turnIn(prev: JourneyState, story: StoryDef): JourneyState {
  const enc = prev.encounter;
  if (!enc || enc.outcome || enc.def.goal.type !== 'evening' || enc.session.phase === 'hand') throw new Error('Not now');
  return finish(clone(prev), story, 'solved');
}

/**
 * Passing on the deck game ("Reports, Captain?" … Pass): the evening's over before it's played, and its buttons
 * stay on the table: nothing for tomorrow (what's won off the crew is their confidence, not given away).
 */
export function passEvening(prev: JourneyState, story: StoryDef): JourneyState {
  const enc = prev.encounter;
  if (!enc || enc.outcome || enc.def.goal.type !== 'evening') throw new Error('Not now');
  const state = clone(prev);
  state.encounter!.session.seats[0].money = 0;
  return finish(state, story, 'solved');
}

/** The encounter is over: what you have now goes back to the boat; its lines are shown. */
function finish(state: JourneyState, _story: StoryDef, outcome: 'solved' | 'failed'): JourneyState {
  const e = state.encounter!;
  const mine = e.session.seats[0];
  if (e.def.proxy) {
    e.outcome = outcome;
    return state;
  }
  const marked = e.def.marks && e.session.seats.find((p) => p.id === e.def.marks!.rival);
  if (marked && mine.money > marked.money && !state.flags.includes(e.def.marks!.flag)) state.flags.push(e.def.marks!.flag);
  if (e.def.wage !== undefined || e.def.entry) state.purse += mine.money;
  else if (e.def.stake === 'purse') state.purse = mine.money;
  // (The deck game's buttons are its own: they go to tomorrow, below, and leave the day's Power as it was.)
  else if (e.def.rivals !== 'crew' && e.def.stack === undefined) state.strength = Math.max(0, mine.money - (e.helm ?? 0));
  // The house's loan, repaid as far as the purse goes; the rest is settled off-screen.
  if (e.iou) state.purse -= Math.min(e.iou, Math.max(0, state.purse));
  const obstacle = e.def.rivals !== 'crew' && e.def.rivals.some((r) => r.obstacle);
  // (What you hold when it's over is what you have: yours brought to the table, and whatever came your way.)
  if (e.def.rivals === 'crew') state.snags = distinctSnags([...state.snags.filter((j) => !FIXABLE.includes(j.index)), ...mine.jokers]);
  // The buttons the Captain turns in with go to tomorrow's Power and Control, on top of what the crew and the
  // boat make: a captain who runs the table, the crew trust the orders (docs/playtest_feedback.md).
  if (e.def.rivals === 'crew') state.tomorrow += Math.max(0, mine.money);
  // (The table's own snags stay at the table, whoever has them: and with none left on your side, they sort them out.)
  else {
    state.snags = mine.jokers.filter((j) => !e.def.dealt?.includes(j.index));
    if (e.def.dealt?.length) state.tableSnags = { ...state.tableSnags, [e.def.id]: tableSnagsAfter(e) };
  }
  // (A stage of the climb cleared: the next one starts where this one left the crew.)
  if (e.def.push && outcome === 'solved') state.pressedOn = true;
  e.outcome = outcome;
  return state;
}

/**
 * Who holds a table's own snags as it ends: as they lie; but once none is left with the Captain, sorted out among
 * the rest (`sortsOut`), each to whoever it suits.
 */
export function tableSnagsAfter(e: Encounter): Record<number, string> {
  const dealt = e.def.dealt ?? [];
  const at = (snag: number) => e.session.seats.find((p) => p.jokers.some((j) => j.index === snag))?.id ?? PLAYER_ID;
  const held = Object.fromEntries(dealt.map((i) => [i, at(i)])) as Record<number, string>;
  const mineLeft = dealt.some((i) => held[i] === PLAYER_ID);
  return !mineLeft && e.def.sortsOut ? { ...held, ...e.def.sortsOut } : held;
}

/** What's read after an encounter (nothing: straight on). */
export function closingLines(state: JourneyState, step: Extract<Step, { type: 'encounter' }>, outcome: 'solved' | 'failed'): StoryLine[] {
  if (outcome === 'failed') return step.failed ?? step.solved;
  return step.closers ? step.closers[state.mornings % step.closers.length] : step.solved;
}

/** Go again at the stage. */
export function pushAgain(prev: JourneyState, story: StoryDef): JourneyState {
  const step = currentStep(prev, story);
  if (step?.type !== 'fork') throw new Error('Nothing to push at');
  const state = clone(prev);
  state.pending[0] = step.stage;
  return arrive(state, story);
}

/** Call it off, with the coal that's left. */
export function turnBack(prev: JourneyState, story: StoryDef): JourneyState {
  const step = currentStep(prev, story);
  if (step?.type !== 'fork') throw new Error('Nothing to turn back from');
  const state = clone(prev);
  state.pending = clone(step.turnedBack);
  return arrive(state, story);
}

/** A reply at the table decided it: the encounter ends here, and on. */
export function choose(prev: JourneyState, story: StoryDef, key: string): JourneyState {
  const step = currentStep(prev, story);
  const choice = step?.type === 'encounter' || step?.type === 'talk' ? step.choices?.[key] : undefined;
  if (!choice) throw new Error(`No such choice: ${key}`);
  const state = clone(prev);
  // Answered and gone: met all the same (a choice can end a table before a hand is played, or a talk).
  const met = prev.encounter ? prev.encounter.def.id : step?.type === 'talk' ? step.talk : null;
  if (met && !state.flags.includes(`met:${met}`)) state.flags.push(`met:${met}`);
  state.encounter = null;
  applyEffects(state, choice.effects);
  if (choice.end) {
    state.pending = [];
    return arrive(state, story);
  }
  if (choice.then) {
    if (state.pending.length) state.pending.shift();
    else state.step++;
    state.pending = [...clone(choice.then), ...state.pending];
    return arrive(state, story);
  }
  return advance(state, story);
}

/**
 * A stretch of days, from a day the voyage remembers (a `<since>:<day>` flag): Gaylord's ten at the
 * Pilot Games' bingo, from the Captain's first noon there. Not begun yet, it's not on.
 */
export interface Stay {
  since: string;
  days: number;
}
export function staying(state: JourneyState, stay: Stay): boolean {
  // (The last it was begun: a job done again starts its rest again.)
  const f = [...state.flags].reverse().find((x) => x.startsWith(`${stay.since}:`));
  if (!f) return false;
  const from = Number(f.slice(stay.since.length + 1));
  return state.mornings >= from && state.mornings < from + stay.days;
}

/** The day of the first bingo noon (`bingoFrom:<day>`), if there's been one. */
export function bingoFrom(state: JourneyState): number | null {
  const f = state.flags.find((x) => x.startsWith('bingoFrom:'));
  return f ? Number(f.slice('bingoFrom:'.length)) : null;
}

/** The regular's last day at bingo, today: he wins at last (unless the Captain does). */
const regularsLastDay = (state: JourneyState, step: Extract<Step, { type: 'bingo' }>) =>
  !!step.regular && state.mornings >= (bingoFrom(state) ?? state.mornings) + step.regular.days - 1;

/**
 * Who plays bingo at this noon: the Captain, and the finalists. The regular (Gaylord) hopeless, the others
 * fair to middling; on his last day it's the other way about: he marks every call, and they can't win.
 */
export function bingoTable(state: JourneyState, step?: Step | null): { id: string; human?: boolean; miss?: number; wrong?: number; hopeless?: boolean }[] {
  const bingo = step?.type === 'bingo' ? step : null;
  const regular = bingo?.regular?.id ?? 'gaylord';
  const last = !!bingo && regularsLastDay(state, bingo);
  return [
    { id: PLAYER_ID, human: true },
    ...state.finalists.map((f) =>
      f.id === regular ? (last ? { id: f.id } : { id: f.id, miss: 0.3, wrong: 0.06, hopeless: true }) : last ? { id: f.id, miss: 0.12, hopeless: true } : { id: f.id, miss: 0.12 },
    ),
  ];
}

/** Bingo's over: the Captain's won, the pot's theirs (everyone's entry) and on up the rapids; else the day's done (the regular's win frees him). */
export function bingoOver(prev: JourneyState, story: StoryDef, winner: string): JourneyState {
  const step = currentStep(prev, story);
  if (step?.type !== 'bingo') throw new Error('No bingo to finish');
  const state = clone(prev);
  const won = winner === PLAYER_ID;
  if (!state.flags.includes(FLAG_BINGO)) state.flags.push(FLAG_BINGO);
  if (bingoFrom(state) === null) state.flags.push(`bingoFrom:${state.mornings}`);
  if (step.regular && winner === step.regular.id && !state.flags.includes(step.regular.frees)) state.flags.push(step.regular.frees);
  if (won) state.purse += step.entry * bingoTable(prev, step).length;
  else if (step.onFail) {
    const on = state.pending.findIndex((p) => (p.type === 'nightfall' || p.type === 'travel') && p.label === step.onFail);
    if (on > 1) state.pending.splice(1, on - 1);
  }
  return advance(state, story);
}
/** (The flag's own name, as story/flags.ts has it: mechanics don't import the story.) */
const FLAG_BINGO = 'met:bingo';

/** The encounter's lines read: on (or, stuck, into the night aboard and at it again in the morning). */
export function leaveEncounter(prev: JourneyState, story: StoryDef): JourneyState {
  const step = currentStep(prev, story);
  const enc = prev.encounter;
  if (step?.type !== 'encounter' || !enc?.outcome) throw new Error('No encounter to leave');
  const state = clone(prev);
  state.encounter = null;
  // The table, and everyone at it, met: next time they say so (`met:<id>`).
  for (const id of [enc.def.id, ...enc.session.seats.map((p) => p.id)]) if (!state.flags.includes(`met:${id}`)) state.flags.push(`met:${id}`);
  const attempt = step.attempt ?? 1;
  for (const snag of new Set(enc.fixed)) {
    const said = snagDef(snag).fixedLog;
    if (said && state.log?.at(-1)?.text !== said) state.log = writeLog(state, said, 'record').log;
  }
  const entry = step.log?.[state.mornings % step.log.length];
  if (entry) state.log = writeLog(state, entry, 'record').log;
  if (enc.outcome === 'failed' && step.sweptBack) {
    if (state.coal <= 0) {
      state.pending = clone(step.sweptBack);
      return arrive(state, story);
    }
    // (Against several, how much of them all.)
    const piles = step.encounter.rivals === 'crew' ? [] : step.encounter.rivals.filter((r) => r.obstacle);
    const was = piles.reduce((a, r) => a + r.money, 0);
    const left = piles.reduce((a, r) => a + Math.max(0, enc.session.seats.find((p) => p.id === r.id)?.money ?? 0), 0);
    const taken = was ? 1 - left / was : 0;
    // What's left of the river is what the next push faces: this one's work stays done (and it keeps its snags).
    const rivals = step.encounter.rivals === 'crew' ? 'crew' : step.encounter.rivals.map((r) => {
      const seat = enc.session.seats.find((p) => p.id === r.id);
      return r.obstacle && seat ? { ...r, money: seat.money, jokers: seat.jokers.map((j) => j.index) } : r;
    });
    const fork: Step = {
      type: 'fork',
      lines: story.pushReading ? [story.pushReading(taken)] : [],
      stage: { ...step, attempt: attempt + 1, encounter: { ...step.encounter, rivals } },
      turnedBack: step.turnedBack ?? step.sweptBack,
    };
    state.pending = [fork, ...state.pending.slice(1)];
    return arrive(state, story);
  }
  if (enc.outcome === 'failed' && step.stuck) {
    // The step stays where it is: the night, then the morning, then at it again (with a full day's hands).
    // What's left of the obstacle is what you face: yesterday's digging counts, and it still has whatever snags it kept.
    const rivals = step.encounter.rivals === 'crew' ? 'crew' : step.encounter.rivals.map((r) => {
      const seat = enc.session.seats.find((p) => p.id === r.id);
      return r.obstacle && seat ? { ...r, money: seat.money, jokers: seat.jokers.map((j) => j.index) } : r;
    });
    const again: Step = { ...step, attempt: attempt + 1, encounter: { ...step.encounter, rivals, hands: Math.max(step.encounter.hands, 8) } };
    const night = step.stuckLog && attempt === 1 && step.firstLog ? `${step.firstLog}\n${step.stuckLog}` : step.stuckLog;
    const shot: Step[] = night ? [{ type: 'shot', log: { text: night, kind: 'record' }, seconds: 6, wait: true }] : [];
    state.pending = [...shot, ...story.stuckNight, { type: 'dawn' }, again, ...state.pending.slice(1)];
    if (!prev.pending.length) state.step++;
    state.nights++;
    return arrive(state, story);
  }
  if (enc.outcome === 'solved') applyEffects(state, step.effects);
  else if (step.onFail) {
    const on = state.pending.findIndex((p) => (p.type === 'nightfall' || p.type === 'travel') && p.label === step.onFail);
    if (on > 1) state.pending.splice(1, on - 1);
  }
  return advance(state, story);
}

/**
 * Every cue file in the story, and what its place's code gives it: the conditions it says hold, the
 * effects of its answers it acts on, the snags a line can turn on, the values its words are filled with.
 * The place's code reads its file through this (so it must say each condition, no more and no fewer:
 * the compiler checks), and the walk over every conversation (cueWalk.test.ts) checks the files
 * against it. A cue file not listed here fails that test.
 */
import { DOCK_FEE } from './mechanics';
import { cuePlace } from './cue';
import BILL from './chapters/01_muscatine/bill.cue?raw';
import HARBOUR from './chapters/01_muscatine/harbour.cue?raw';
import UNDERWAY from './chapters/01_muscatine/underway.cue?raw';
import BETTENDORF from './chapters/02_triCities/bettendorf.cue?raw';
import DEPOT from './chapters/02_triCities/depot.cue?raw';
import DERRY_BELLE from './chapters/02_triCities/derryBelle.cue?raw';
import NOON from './chapters/03_rapids/noon.cue?raw';
import CLIMB from './chapters/03_rapids/climb.cue?raw';
import TUTORIAL from './chapters/00_tutorial/tutorial.cue?raw';
import SANDBAR from './characters/sandbar.cue?raw';
import TRI_CITIES from './chapters/02_triCities/triCities.cue?raw';
import CREW from './characters/crew.cue?raw';

/** The tutorial's snags (tutorial.ts): Grudging Respect, yours; the Solemn Oath, hers. */
export const RESPECT = 12;
export const OATH = 13;

export const CUES = {
  // Muscatine.
  bill: cuePlace({ file: 'bill', text: BILL, conditions: ['first hand', 'second hand', 'third hand'], effects: [] }),
  // (Effects: the encounter steps' choices, in 01_muscatine: harbourTalk's pay and snag.)
  harbour: cuePlace({ file: 'harbour', text: HARBOUR, conditions: ['at the door', 'last hand'], effects: ['pay', 'snag'], snags: { 'dock fee': DOCK_FEE } }),
  underway: cuePlace({ file: 'underway', text: UNDERWAY, conditions: [], effects: ['aground'] }),
  sandbar: cuePlace({
    file: 'sandbar',
    text: SANDBAR,
    conditions: ['first day', 'first hand', 'third hand', 'fourth hand', 'last hand', 'still aground', 'quips left'],
    effects: [],
  }),
  // The Tri-Cities.
  bettendorf: cuePlace({
    file: 'bettendorf',
    text: BETTENDORF,
    conditions: [
      'introductions',
      'first hand',
      'first visit',
      'gaylord in town',
      'trips',
      'last hand',
      'gaylord free',
      'thanked',
      'bingo days',
      'in-laws tip',
    ],
    effects: [],
  }),
  // (depotTalk's leave and snag; depot's take and leave.)
  depot: cuePlace({ file: 'depot', text: DEPOT, conditions: ['at the gate', 'first visit', 'even hand', 'paid', 'last hand', 'folded'], effects: ['leave', 'snag', 'take'] }),
  derryBelle: cuePlace({
    file: 'derryBelle',
    text: DERRY_BELLE,
    conditions: ['first hand', 'first visit', 'in-laws won', 'last hand', 'busted', 'morag trusts', 'finlay hands trust', 'morag charmed', 'finlay trusts', 'finlay charmed', 'voss charmed'],
    effects: ['passengers'],
    captions: ['passengers'],
  }),
  // The Tri-Cities between tables: the crew's word at the landing (one of them, the first that fits), the salvage camp.
  triCities: cuePlace({ file: 'triCities', text: TRI_CITIES, conditions: [], effects: [], values: ['snag'], captions: ['salvage camp', 'trouble aboard', 'troubles aboard', 'nearly broke', 'evening bets'] }),
  // The rapids.
  // (The noon step's bingo choice: the bingo table.)
  noon: cuePlace({
    file: 'noon',
    text: NOON,
    conditions: ['first hand', 'first visit', 'gaylord at the table', 'bingo before'],
    effects: ['bingo'],
    captions: ['at the landing', 'won', 'lost'],
  }),
  climb: cuePlace({
    file: 'climb',
    text: CLIMB,
    conditions: ['moline chain', 'campbell’s chain', 'long reach', 'first push', 'out of coal', 'stock helm'],
    effects: [],
    values: ['coal'],
    captions: ['hampton', 'swept back', 'turned back', 'barely felt', 'a dent', 'halfway', 'nearly there'],
  }),
  // The crew, round the lantern: their named lines, the crew's code choosing which (characters/crew.ts).
  crew: cuePlace({
    file: 'crew',
    text: CREW,
    conditions: ['pilot news', 'first hand', 'bingo news'],
    effects: [],
    values: ['snag', 'fixer'],
    lines: [
      'quip engine sand',
      'quip cold beans',
      'quip burnt beans',
      'quip lars sings check',
      'quip lars says check',
      'quip mathilda',
      'quip derry belle',
      'quip too early',
      'quip lars sings fold',
      'quip lars says fold',
      'anything broken',
      'cards',
      'ask helm',
      'ask engine',
      'ask jobs',
      'jobs',
      'ask progress',
      'ask digging',
      'engine',
      'buttons tomorrow',
      'engine aground',
      'progress barely',
      'progress some',
      'progress most',
      'lars aground',
      'lars sings furnace empty',
      'lars says furnace empty',
      'lars sings furnace low',
      'lars says furnace low',
      'lars sings furnace fine',
      'lars says furnace fine',
      'gossip coal price',
      'gossip strike chest',
      'gossip esquire',
      'gossip davenport',
      'gossip salvage',
      'gossip overhaul',
      'gossip helm',
      'gus fixes',
      'lars sings fixing',
      'lars says fixing',
      'willie fixes',
      'anyone fixes',
      'gus passes',
      'lars sings passing',
      'lars says passing',
      'willie passes',
      'flood passes',
      'anyone passes',
    ],
  }),
  // Morag's lessons. (Effects: App.svelte's talkEffect.)
  tutorial: cuePlace({
    file: 'tutorial',
    text: TUTORIAL,
    conditions: ['first lesson', 'second lesson', 'the hands', 'snag lesson', 'on to the snags', 'knockout'],
    effects: ['next', 'buttons', 'rematch'],
    snags: { respect: RESPECT, oath: OATH },
    // (Her quiz's: filled at the table as each line comes up, a number drawn for a wrong answer. Table.svelte.)
    values: ['guess'],
  }),
};

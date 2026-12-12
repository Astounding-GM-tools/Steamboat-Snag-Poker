/**
 * In development: jump straight to a scene (the list on the title), with a
 * plausible boat, instead of playing there.
 */
import { jokerCard } from '../engine';
import { FLAG } from './flags';
import { DOCK_FEE, goTo, jumpTo, newJourney, type HubOption, type JourneyState, type Slot, type Step } from './mechanics';
import { RIVER, RIVER_START } from './river';
import { SANDBAR_AT } from './chapters/01_muscatine';
import { deckLines } from './characters/crew';

const start = () => ({ ...newJourney(Date.now() >>> 0, RIVER, RIVER_START), mornings: 1, strength: 18 });
const isEncounter = (s: Step, id: string) => (s.type === 'encounter' && s.encounter.id === id) || (s.type === 'talk' && s.talk === id);
/** The steps an encounter sits among: a scene's, or a stretch's main event's. */
const inner = (s: Step): Step[] | null => (s.type === 'scene' ? s.steps : s.type === 'steam' && s.main ? s.main.steps : null);
/**
 * Day one from the encounter `id` (inside a scene or a stretch's main event, its steps from there; after
 * a main event, the rest of its stretch), and the day's steps after it to follow.
 */
/** A night aground on The Sandbar: the deck game, and the bar's table waiting in the morning (half its pile gone). */
function aground(): JourneyState {
  const at = RIVER.days[0].steps.findIndex((s) => s.type === 'steam' && !!s.main);
  const stretch = RIVER.days[0].steps[at] as Extract<Step, { type: 'steam' }>;
  const main = stretch.main!.steps;
  const bar = main.find((s): s is Extract<Step, { type: 'encounter' }> => s.type === 'encounter' && s.encounter.id === 'sandbar')!;
  const rivals = bar.encounter.rivals === 'crew' ? 'crew' : bar.encounter.rivals.map((r) => (r.obstacle ? { ...r, money: Math.round(r.money / 2) } : r));
  const morning: Step = { ...bar, attempt: 2, encounter: { ...bar.encounter, rivals } };
  // (Afloat again, on up the stretch and the day from there: not back to Muscatine.)
  const on: Step = { type: 'steam', leg: stretch.leg, to: stretch.to };
  return jumpTo({ ...start(), step: at + 1, river: { leg: 'chapter-1-upbound', t: SANDBAR_AT }, flags: ['said:buttonsTomorrow'] }, RIVER, [deckLines, morning, on]);
}

const dayOne = (id: string, state: JourneyState): JourneyState => {
  const steps = RIVER.days[0].steps;
  const i = steps.findIndex((s) => (inner(s) ?? [s]).some((x) => isEncounter(x, id)));
  const s = steps[i];
  const within = inner(s);
  const from = within ? within.slice(within.findIndex((x) => isEncounter(x, id))) : [s];
  const rest: Step[] = s.type === 'steam' ? [{ type: 'steam', leg: s.leg, to: s.to }] : [];
  return jumpTo({ ...state, step: i + 1 }, RIVER, [...from, ...rest]);
};
const hubIndex = RIVER.days[0].steps.findIndex((s) => s.type === 'hub');
// (In town on the chart, made fast at the Davenport levee: as arriving leaves her.)
const hub = (time: Slot, flags: string[] = [], coal = 2): JourneyState => ({ ...start(), step: hubIndex, pending: [], encounter: null, place: 'triCities', time, flags, coal, purse: 30, mornings: 3, river: { leg: 'chapter-1-upbound', t: 0.6429 }, moored: 'mercantile' });
const option = (id: string): HubOption & { steps: Step[] } => RIVER.hubs!.triCities.options.find((o) => o.id === id)! as HubOption & { steps: Step[] };
/** An option's steps as they'd be taken from this state (some are worked out from it: the anchorage's). */
const stepsOf = (id: string, state: JourneyState): Step[] => {
  const steps = (RIVER.hubs!.triCities.options.find((o) => o.id === id)! as HubOption).steps as Step[] | ((s: JourneyState) => Step[]);
  return typeof steps === 'function' ? steps(state) : steps;
};
/** The Tournament from a later table (the steps before it passed by, the draw kept). */
const tournament = (skip: number, day = 3, boat: (s: JourneyState) => JourneyState = (s) => s): JourneyState => {
  const steps = option('tournament').steps;
  const at = steps.findIndex((s) => s.type === 'draw');
  const [draw, ...rest] = steps.slice(at);
  // Tied up at the Davenport landing, on the map.
  const davenport = { ...hub('morning', [FLAG.heardOfPilot], 6), mornings: day, river: { leg: 'chapter-1-upbound', t: 0.6429 }, moored: 'davenport landing' as const };
  return jumpTo(boat(davenport), RIVER, [draw, ...rest.slice(skip)]);
};

/** A stage of the rapids, as the Pilot Games' steps reach it (the tests climb each, whatever the menu shows). */
export const RAPIDS_STAGES = { molineChain: () => tournament(2), campbellsChain: () => tournament(4), longReach: () => tournament(6) };

/** The boat as a careful captain brings her to the rapids: both overhauls bought, supper the night before. */
const fit = (s: JourneyState): JourneyState => ({ ...s, parts: { ...s.parts, boiler: 2, engine: 2 }, upgrades: ['boilerOverhaul', 'engineOverhaul'], tomorrow: 4, strength: 34 });

export const SCENES: { label: string; state: () => JourneyState }[] = [
  // (Off for now, the playtest from the Pilot Games up: each comes back by taking its `//` away.)
  // { label: 'Harbour master', state: () => dayOne('harbourTalk', { ...start(), snags: [jokerCard(DOCK_FEE)] }) },
  // The river and nothing else, round and round: Muscatine to LeClaire, no islands, no chatter, no encounters.
  // The whole river on the chart, Dubuque down to St. Louis, round and round: for looking the chart over (Skip races).
  // { label: 'Endless amble: the whole river', state: () => jumpTo({ ...start(), flags: ['dev:endless', 'downbound'] }, RIVER, [{ type: 'steam', leg: 'whole-river', to: 1, seconds: 3300 }]) },
  // { label: 'Endless ambling', state: () => jumpTo({ ...start(), flags: ['dev:endless'] }, RIVER, [{ type: 'steam', leg: 'chapter-1-upbound', to: 1 }]) },
  // Out from Muscatine on the river map: the harbour master's done with, the dock fee paid.
  // { label: 'Ambling along', state: () => jumpTo({ ...start(), step: RIVER.days[0].steps.findIndex((s) => s.type === 'steam') }, RIVER, []) },
  // { label: 'Under way', state: () => dayOne('underway', { ...start(), river: { leg: 'chapter-1-upbound', t: SANDBAR_AT } }) },
  // { label: 'Sandbar', state: () => dayOne('sandbar', { ...start(), river: { leg: 'chapter-1-upbound', t: SANDBAR_AT } }) },
  // The deck game a night aground on The Sandbar (half the bar shifted that day): the questions for the bar.
  // { label: 'The Sandbar, a night aground', state: aground },
  // { label: 'Tri-Cities, evening', state: () => hub('evening') },
  // { label: 'Tri-Cities, morning', state: () => hub('morning', [FLAG.heardOfPilot, FLAG.jobFound], 6) },
  // { label: 'Deck game (Willie’s intel)', state: () => { const s = hub('evening'); return jumpTo(s, RIVER, stepsOf('anchor', s).slice(1)); } },
  // { label: 'Bettendorf Saloon', state: () => goTo(hub('evening'), RIVER, 'bettendorf') },
  // { label: 'Coal Depot', state: () => goTo(hub('morning'), RIVER, 'depot') },
  // The Pilot Games' first day: the morning's table, and bingo at noon after it.
  { label: 'Pilot Games, morning (bingo at noon)', state: () => tournament(0) },
  // { label: 'Pilot Games, noon: bingo, the first day', state: () => tournament(1) },
  // { label: 'Pilot Games, noon: bingo again', state: () => tournament(1, 5, (s) => ({ ...s, flags: [...s.flags, FLAG.bingo] })) },
  // The high rollers' tables in bingo mode: Gaylord bound to bingo at Bettendorf, the in-laws' tip at the Derry Belle.
  { label: 'Bettendorf, bingo mode', state: () => goTo(hub('evening', [FLAG.heardOfPilot, FLAG.bingo, 'met:triCities', 'met:gaylord'], 6), RIVER, 'bettendorf') },
  { label: 'The Derry Belle, bingo mode', state: () => goTo({ ...hub('evening', [FLAG.heardOfPilot, FLAG.bingo, FLAG.inLawsTip], 6), mornings: 4 }, RIVER, 'derryBelle') },
  // { label: 'Pilot Games, noon: Gaylord freed (Snag)', state: () => tournament(1, 9, (s) => ({ ...s, flags: [...s.flags, FLAG.bingo, FLAG.gaylordFree] })) },
  // The rapids' first stage and last, as a crew fit for them comes (boiler and engine overhauled, a good supper last
  // night: Power 34, against Molly's 35 and Louie and Smith's 80 each) and as a regular one does (Power 18: no
  // overhauls, no supper). A full bunker either way.
  { label: 'Rapids start: Moline Chain, fit', state: () => tournament(2, 3, fit) },
  { label: 'Rapids start: Moline Chain, regular', state: () => tournament(2) },
  // { label: 'The Rapids: Campbell’s Chain', state: () => tournament(4, 3, fit) },
  { label: 'Rapids end: the Long Reach, fit', state: () => tournament(6, 3, fit) },
  { label: 'Rapids end: the Long Reach, regular', state: () => tournament(6) },
  // { label: 'Bettendorf, after the week', state: () => goTo({ ...hub('evening', [FLAG.heardOfPilot, 'met:triCities'], 6), mornings: 10 }, RIVER, 'bettendorf') },
];

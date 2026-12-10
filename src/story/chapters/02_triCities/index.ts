/**
 * The Tri-Cities (or four): the first hub. Davenport's queue, Rock Island's
 * coal, Moline's market, Bettendorf's bets.
 */
import { PAMPHLETS, snagDef, type Hub, type HubOption, type JourneyState, type Slot, type Step, type Talk, type Work } from '../../mechanics';
import { t } from '../../../i18n';
import { deckGame, deckLines } from '../../characters/crew';
import { FLAG } from '../../flags';
import { capital, say } from '../../lines';
import { CLIMB_COAL, DOCKING_FEE,  JOB_COAL, JOB_PAY, MORNING_ENTRY, SALVAGE_ANTE, SALVAGE_CRATES } from '../../numbers';
import { debrisAt, debrisStep } from '../../characters/debris';
import { tournament } from '../03_rapids';
import { saloon, triCitiesTalk } from './bettendorf';
import { depot, depotTalks } from './depot';
import { belleTalk, derryBelle } from './derryBelle';
import { mapLines, readPlace } from '../../cue';
import { CUES } from '../../cues';
import { CHAPTER_1, TRI_CITIES_AT } from '../01_muscatine';
import type { PlaceName } from '../../map/places';

/** What the crew say between the tables here (triCities.cue). */
const TRI_CITIES = readPlace(CUES.triCities);

const DAYTIME: Slot[] = ['morning', 'afternoon'];

/** The legend of The River Marshall, as Willie wrote down Mr. Klemm's telling (the author's text). */
const RIVER_MARSHALL = 'I asked Mr. Klemm why we solve everything with poker games, and he told me about The River Marshall. I think it’s best to note down what he told me, in his own words, or as close to them as I can remember.\n\nOnce, not that long ago and pretty close by, violence ruled the river as it did the plains and the cities. Men would shoot each other up over petty squabbles: the price of a horse, some gossip they’d heard. Blood soaked the streets, and those who were fearful drank whisky and bourbon until they were not, and then went out to shoot up their neighbors or get themselves shot. The river didn’t quite run red with blood, but some say it had a tint.\n\nThen came the man they called The River Marshall. He was no lawman, just a steamboat captain who resolved to sort out differences over cards, not bullets. Poker, he said, and Snag Poker in particular were a better measure of a man than guns or knives. Poker requires wit and cunning, to think ahead and keep your temper. No quarrel exists that can’t be solved with cards, and at the end of it, everyone is still alive.\n\nAnd so the River Code was created. Captains up and down the rivers agreed to use cards and chips, not bloodshed, to work out their differences; to settle grievances and prices alike.';

/** Once, the second night at anchor (they've played cards together by then): Willie writes down the tale. */
const riverMarshall = (state: JourneyState): Step[] =>
  state.flags.includes('met:deckIntel') && !state.flags.includes(FLAG.riverMarshall)
    ? [{ type: 'caption', lines: [{ text: 'Willie is intently updating the First Mate’s log.' }], log: [{ text: RIVER_MARSHALL, kind: 'musing' }], effects: { flag: FLAG.riverMarshall } }]
    : [];

/** A job: it fills the slot, burns its coal (if any) and pays. */
const job = (id: string, place: PlaceName, text: string, pays: number, flag?: string, coal = JOB_COAL): HubOption => ({
  id: `job:${id}`,
  place,
  times: DAYTIME,
  ...(coal ? { coal } : {}),
  ...(flag ? { flag } : {}),
  steps: [{ type: 'caption', lines: [], log: [{ text, kind: 'record' }], effects: { purse: pays, ...(coal ? { coal: -coal } : {}), ...(flag ? { clear: flag } : {}) } }, { type: 'slot' }],
});

/**
 * Worked under way, the river kept moving behind the job (the author's): no landing of its own to sail to first; she
 * goes from where she lies, slowly, by `way` (Work).
 */
const underWay = ({ place: _place, ...option }: HubOption, work: Work): HubOption => ({ ...option, work });

/**
 * The cattle freight's hand (the author's: "no ante at all, the captain all in from the first card, so the job only
 * pays if the player wins"): the Captain sits down with the stockman's dollar, not the purse, and it's all in on the
 * ante; the herd stakes the rest. One hand, by the rules of Snag Poker: won, the pot is the pay; lost, nothing.
 */
const cattleHand: Step = {
  type: 'encounter',
  encounter: {
    id: 'cattle',
    stake: 'purse',
    wage: 1,
    rivals: [{ id: 'cattle', ai: 'stubborn', money: 2 * JOB_PAY.cattle }],
    goal: { type: 'winPot' },
    hands: 1,
    // (The ante the job's old pay: a win brings in that, and the dollar back.)
    rules: { antePast: 1 - 3 * JOB_PAY.cattle },
  },
  // (What Willie writes of it, won or lost: log.ts, ENCOUNTER_RECORDS.)
  solved: [],
};

/** Days the cattle freight rests after a run, before the yards have stock again. */
const CATTLE_REST = 3;
const cattleFreight: HubOption = {
  ...job('cattle', 'cattle ferry', 'Ferried cattle across. Cleanup took a while, but we have manure to sell now.', JOB_PAY.cattle, undefined, 0),
  // (Found by Willie ashore the first time; known for good once it's been run.)
  anyFlag: [FLAG.jobFound, 'cattleRun:'],
  notDuring: { since: 'cattleRun', days: CATTLE_REST },
  // Loaded at the ferry (a moment there), then slowly across with them to the Iowa bank as the hand's played (the
  // town's link: crossing.ts), and on, slowly, back up to the lower town, where she stops in the stream.
  work: { way: ['iowa bank', 'lower tri-cities'], pause: 6 },
  steps: (state: JourneyState): Step[] => [
    cattleHand,
    // The day of this run: known from now on, and resting a while from today, won or not. (Out in the stream, wherever
    // her work's taken her.)
    { type: 'travel', coal: 0, to: 'triCities', adrift: true, effects: { flag: `cattleRun:${state.mornings}`, clear: FLAG.jobFound } },
    { type: 'slot' },
  ],
};

/**
 * Salvage camping: tied up below the Moline chain for the slot, no coal burned, fishing out what the
 * rapids took off the boats that tried them that day. A hand a piece, for the crew's strength (idle at
 * the hub otherwise): whatever comes down, crates (salvage for the Mercantile) and wreckage alike, a
 * coin flip each, drawn from the voyage's seed and the day (a reload meets the same). (Draft text, for review.)
 */
const salvageCamp = (state: JourneyState): Step[] => [
  {
    type: 'caption',
    lines: mapLines(TRI_CITIES, 'salvage camp'),
    log: [{ text: 'Tied up below the Moline chain, to fish out what the rapids took off the boats that tried going up.', kind: 'record' }],
  },
  ...Array.from({ length: SALVAGE_CRATES }, (_, i): Step => debrisStep(debrisAt(state.seed, `camp:${state.mornings}:${state.time}:${i}`), SALVAGE_ANTE)),
  { type: 'slot' },
];

export const triCities: Hub = {
  // On the chart: at the Tri-Cities on chapter one's leg, made fast at the Davenport levee on arriving, and
  // sailing from landing to landing as the town's options are taken (places.json).
  map: { leg: CHAPTER_1, t: TRI_CITIES_AT },
  advice: (state) => {
    const troubles = state.snags.filter((j) => snagDef(j.index).kind === 'trouble');
    const troubled = troubles[0];
    // More than one (two the same, or any two): Gus on them all.
    if (troubles.length > 1 && state.time === 'evening') return mapLines(TRI_CITIES, 'troubles aboard')[0];
    // The first that fits (triCities.cue).
    if (troubled && state.time === 'evening') return mapLines(TRI_CITIES, 'trouble aboard', { snag: capital(t(`joker.${troubled.index}`)) })[0];
    if (state.purse < MORNING_ENTRY) return mapLines(TRI_CITIES, 'nearly broke')[0];
    if (state.time === 'evening') return mapLines(TRI_CITIES, 'evening bets')[0];
    return null;
  },
  options: [
    {
      id: 'anchor',
      place: 'anchorage',
      times: ['evening'],
      steps: (state) => [
        { type: 'caption', lines: [], log: [{ text: 'Anchored downstream, to save the docking fee. I waded ashore to look for work and intelligence.', kind: 'record' }], effects: { flag: FLAG.jobFound } },
        ...riverMarshall(state),
        { ...deckLines, encounter: { ...deckGame, id: 'deckIntel' } } as Step,
        { type: 'dawn' },
      ],
    },
    {
      id: 'mercantile',
      place: 'mercantile',
      times: DAYTIME,
      cost: DOCKING_FEE,
      steps: [
        {
          type: 'council',
          title: 'hub.mercantile.name',
          advice: [],
          trader: ['coal', 'sellCoal', 'repair', 'food', 'boilerOverhaul', 'engineOverhaul', 'helmOverhaul'],
          // The Exchange's goods: salvage sold off, farm goods bought (dearer upriver, in chapter two).
          market: 'triCities',
          // Three shops along the levee, each its own page (a newspaper ad).
          shops: [
            { id: 'exchange', items: ['coal', 'sellCoal'] },
            { id: 'diner', items: ['food'] },
            { id: 'chandlery', items: ['repair', 'boilerOverhaul', 'engineOverhaul', 'helmOverhaul'] },
          ],
          coal: 0,
          leave: 'Done',
        },
        { type: 'slot' },
      ],
    },
    { id: 'depot', place: 'coal depot', times: DAYTIME, steps: depot },
    // The strikers' pamphlets, handed out: Willie's afternoon, and they're gone.
    {
      id: 'pamphlets',
      times: DAYTIME,
      holding: PAMPHLETS,
      steps: [
        { type: 'caption', lines: [], log: [{ text: 'Handed out the strikers’ pamphlets all afternoon.', kind: 'record' }], effects: { settle: { snag: PAMPHLETS, amount: 0 } } },
        { type: 'slot' },
      ],
    },
    { id: 'bettendorf', place: 'bettendorf saloon', times: ['evening'], steps: saloon },
    // Once Gaylord's let slip why Voss holds him to his contract; till the in-laws are aboard.
    { id: 'derryBelle', place: 'derry belle', times: ['evening'], flag: FLAG.inLawsTip, notFlag: [FLAG.inLaws], steps: derryBelle },
    { id: 'tournament', place: 'davenport landing', times: ['morning'], flag: FLAG.heardOfPilot, recommendCoal: CLIMB_COAL, stake: MORNING_ENTRY, steps: tournament },
    {
      id: 'jobs',
      times: DAYTIME,
      steps: [],
      menu: [
        // (Under way: slowly up to the piers, and back down to the middle of town.)
        underWay(job('timber', 'bridge piers', 'Herded timber rafts off the bridge piers.', JOB_PAY.timber, FLAG.jobFound), { way: ['bridge piers', 'central tri-cities'] }),
        // (No coal: across the river and back on the current, poled more than steamed. The way out for a captain broke and
        // out of coal, never boxed in: anchor of an evening for Willie to find it, ferry cattle in the morning, a little in hand.
        // Found once, it's known: after a run it rests a few days, the yards gathering more stock, and it's back.)
        cattleFreight,
        // (Under way: slowly down to the Rock River's mouth, and back up to the lower town.)
        underWay(job('mail', 'rock river', 'Mail run, up Rock river. Gus grumbles about the price of coal. Says we’re burning money.', JOB_PAY.mail), { way: ['rock river', 'lower tri-cities'] }),
        // (Under way: slowly up to the camp below the chain, kept there till the job's half done, then back to the
        // middle of town for the last of the crates.)
        { id: 'job:salvage', times: DAYTIME, steps: salvageCamp, work: { way: ['salvage camp', 'central tri-cities'], hold: { at: 0, until: 0.5 } } },
      ],
    },
  ],
};

export const triCitiesTalks: Record<string, Talk> = {
  triCities: triCitiesTalk,
  // The herd, on the deal.
  cattle: () => ({ deal: [say('cattle', 'Mooo.')] }),
  derryBelle: belleTalk,
  ...depotTalks,
};

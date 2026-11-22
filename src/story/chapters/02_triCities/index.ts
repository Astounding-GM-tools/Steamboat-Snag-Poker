/**
 * The Tri-Cities (or four): the first hub. Davenport's queue, Rock Island's
 * coal, Moline's market, Bettendorf's bets.
 */
import { PAMPHLETS, morningStrength, snagDef, type Hub, type HubOption, type JourneyState, type Slot, type Step, type Talk } from '../../mechanics';
import { t } from '../../../i18n';
import { deckGame, deckLines, nagsFor } from '../../characters/crew';
import { FLAG } from '../../flags';
import { capital } from '../../lines';
import { BREAKFAST_COST, CLIMB_COAL, DOCKING_FEE, GAYLORD_FIRST_HIRE, GAYLORD_LAST_DAY, GAYLORD_LEAVES, JOB_COAL, JOB_PAY, MORNING_ENTRY, READY_STRENGTH, SALVAGE_ANTE, SALVAGE_CRATES } from '../../numbers';
import { debrisAt, debrisStep } from '../../characters/debris';
import { gaylordPlaysYourSeat, tournament } from '../03_rapids';
import { breakfast, breakfastTalk, saloon, triCitiesTalk } from './bettendorf';
import { depot, depotTalks } from './depot';

const DAYTIME: Slot[] = ['morning', 'afternoon'];

/** A job: it fills the slot, burns its coal and pays. */
const job = (id: string, text: string, pays: number, flag?: string): HubOption => ({
  id: `job:${id}`,
  times: DAYTIME,
  coal: JOB_COAL,
  ...(flag ? { flag } : {}),
  steps: [{ type: 'caption', lines: [], log: [{ text, kind: 'record' }], effects: { purse: pays, coal: -JOB_COAL, ...(flag ? { clear: flag } : {}) } }, { type: 'slot' }],
});

/**
 * Salvage camping: tied up below the Moline chain for the slot, no coal burned, fishing out what the
 * rapids took off the boats that tried them that day. A hand a piece, for the crew's strength (idle at
 * the hub otherwise): whatever comes down, crates (salvage for the Mercantile) and wreckage alike, a
 * coin flip each, drawn from the voyage's seed and the day (a reload meets the same). (Draft text, for review.)
 */
const salvageCamp = (state: JourneyState): Step[] => [
  {
    type: 'caption',
    lines: [{ who: 'gus', text: 'Not a shovel of coal, Captain. Just patience and a boat hook.' }],
    log: [{ text: 'Tied up below the Moline chain, to fish out what the rapids took off the boats that tried them.', kind: 'record' }],
  },
  ...Array.from({ length: SALVAGE_CRATES }, (_, i): Step => debrisStep(debrisAt(state.seed, `camp:${state.mornings}:${state.time}:${i}`), SALVAGE_ANTE)),
  { type: 'slot' },
];

export const triCities: Hub = {
  advice: (state) => {
    if (state.submenu === 'jobs') return { who: 'willie', text: 'At these coal prices the mail runs don’t pay, Captain.' };
    const nags = nagsFor(state.upgrades);
    if (state.flags.includes(FLAG.heardOfPilot) && morningStrength(state) < READY_STRENGTH && nags.length) return nags[state.mornings % nags.length];
    const troubled = state.snags.find((j) => snagDef(j.index).kind === 'trouble');
    if (troubled && state.time === 'evening') return { who: 'gus', text: `${capital(t(`joker.${troubled.index}`))} wants seeing to, Captain. A night at anchor would do it.` };
    if (state.purse < MORNING_ENTRY) return { who: 'willie', text: 'We’re near broke, Captain. I could wade ashore and ask around.' };
    if (state.flags.includes(FLAG.heardOfPilot) && state.coal < CLIMB_COAL) return { who: 'gus', text: 'She’ll want a full bunker for the rapids, Captain.' };
    if (state.time === 'evening') return { who: 'willie', text: 'They’ll bet on anything in Bettendorf, Captain. Even on which it’ll be, three or four.' };
    return null;
  },
  options: [
    {
      id: 'anchor',
      times: ['evening'],
      steps: [
        { type: 'caption', lines: [], log: [{ text: 'Anchored downstream of the dock, where it’s free. I waded ashore to look for work and gossip.', kind: 'record' }], effects: { flag: FLAG.jobFound } },
        { ...deckLines, encounter: { ...deckGame, id: 'deckIntel' } } as Step,
        { type: 'dawn' },
      ],
    },
    {
      id: 'mercantile',
      times: DAYTIME,
      cost: DOCKING_FEE,
      steps: [
        {
          type: 'council',
          title: 'hub.mercantile.name',
          advice: [{ who: 'gus', text: 'An overhaul gets twice the work from the same coal, Captain.' }],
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
    { id: 'depot', times: DAYTIME, steps: depot },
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
    { id: 'bettendorf', times: ['evening'], steps: saloon },
    { id: 'tournament', times: ['morning'], flag: FLAG.heardOfPilot, coal: CLIMB_COAL, steps: tournament },
    { id: 'seat', times: ['morning'], flag: FLAG.gaylordsClient, from: GAYLORD_LAST_DAY, to: GAYLORD_LAST_DAY, coal: CLIMB_COAL, steps: gaylordPlaysYourSeat },
    { id: 'breakfast', times: ['morning'], cost: BREAKFAST_COST, from: GAYLORD_FIRST_HIRE, to: GAYLORD_LEAVES, steps: breakfast },
    {
      id: 'jobs',
      times: DAYTIME,
      steps: [],
      menu: [
        job('timber', 'Herded timber rafts off the bridge piers.', JOB_PAY.timber, FLAG.jobFound),
        job('cattle', 'Ferried cattle across. Cleanup took a while, but we have manure to sell.', JOB_PAY.cattle, FLAG.jobFound),
        job('mail', 'Mail run, up Rock river. Gus grumbles about the price of coal. Says we’re burning money, doing mail runs.', JOB_PAY.mail),
        { id: 'job:salvage', times: DAYTIME, steps: salvageCamp },
      ],
    },
  ],
};

export const triCitiesTalks: Record<string, Talk> = {
  triCities: triCitiesTalk,
  breakfast: breakfastTalk,
  ...depotTalks,
};

/**
 * Debris on the river (docs/map.md, "The syncopated event stream"): what's in the water, met one item
 * at a time and settled with one hand of Snag. A crate is salvage, worth its ante at the Mercantile if
 * the hand is won, soggy cotton if it isn't; anything else is trouble looking for a hull. Each carries one
 * snag it means to leave her with, and plays it, whatever it holds (crates too: salvage is risky). Round an island there's always something in each passage, and no
 * telling which from the wheelhouse: a coin flip, played for either way.
 *
 * Every piece is drawn from the voyage's seed and where it lies, so a reload finds the same thing there.
 */
import { DEBRIS_TROUBLES, SALVAGE_GOODS, sellPrice, type EncounterDef, type GoodId, type JourneyState, type RoundScript, type Step, type TalkContext } from '../mechanics';
import { say } from '../lines';
import { Rng } from '../../engine/rng';
import { t } from '../../i18n';

/** What's in the water: salvage, or trouble with a snag to give. */
export type Debris = { kind: 'crate'; good?: GoodId; worth?: number; snag?: number } | { kind: 'obstacle'; id: Hazard; snag: number };

/** Where a crate's worth is reckoned: the Tri-Cities' Exchange ($8 to $12, whatever the good; its ante is only the price of playing for it). */
const RECKONED_AT = 'triCities';
/** A crate whose good isn't known (an old test's): about what the average one fetches. */
const CRATE_AVERAGE = 10;

/** The river's hazards, as the pilots called them. */
export const HAZARDS = ['sawyer', 'deadhead', 'driftPile'] as const;
export type Hazard = (typeof HAZARDS)[number];

/**
 * A crate's ante, every one: $2 (it climbed a dollar a crate along a leg, till the first stretch's
 * pieces left the crew with nothing: docs/playtest-2026-11-17.md, Update).
 */
export const CRATE_ANTE = 2;
/** No debris is put in the water with the crew's strength at or below this: the river never leaves them with nothing. */
export const DEBRIS_FLOOR = 6;
/** Debris can be met now: the crew have more than the floor to play it with. */
export const debrisAffordable = (state: JourneyState) => state.strength > DEBRIS_FLOOR;
/** What a piece of debris has to play with: enough to see the hand through, never enough to matter. */
const DEBRIS_PILE = 30;

const hash = (seed: number, key: string) => {
  let h = seed >>> 0;
  for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return h;
};

/** A crate at `key`, on this voyage: what's in it, and what it's worth at the Exchange (the same for a reload). */
export function crateAt(seed: number, key: string): Debris {
  const rng = new Rng(hash(seed, `${key}:worth`));
  const good = SALVAGE_GOODS[rng.int(SALVAGE_GOODS.length)];
  // Salvage is a risky business: there's a snag in every crate, and it means to get it aboard.
  const snag = DEBRIS_TROUBLES[rng.int(DEBRIS_TROUBLES.length)];
  return { kind: 'crate', good, worth: sellPrice(RECKONED_AT, good), snag };
}

/** What lies at `key` (a spot on the river, or a passage round an island), on this voyage: a coin flip. */
export function debrisAt(seed: number, key: string): Debris {
  const rng = new Rng(hash(seed, key));
  if (rng.int(2)) return crateAt(seed, key);
  return { kind: 'obstacle', id: HAZARDS[rng.int(HAZARDS.length)], snag: DEBRIS_TROUBLES[rng.int(DEBRIS_TROUBLES.length)] };
}

/** The next crate's ante on this leg: the same for every one (the count of crates met is kept, should it climb again). */
export const crateAnteFor = (_state: JourneyState, _leg: string) => CRATE_ANTE;

/** One hand, from the first: an ante of `ante`, at an attrition table (the river's: each pot goes down it). */
const oneHand = (ante: number) => ({ antePast: 1 - 3 * ante, attrition: true });

/** The crate's ante, read back from its table's rules. */
export const crateAnte = (def: EncounterDef) => Math.ceil((1 - (def.rules?.antePast ?? 0)) / 3);

/** What a crate's salvage is worth, read back from its table. */
export const crateWorth = (def: EncounterDef) => def.worth ?? CRATE_AVERAGE;

/**
 * The encounter for a piece of debris: one hand for the crew's strength against something that can only
 * be worn down (what they lose goes down the river). Won, a crate is salvage worth its ante; an obstacle
 * that wins with its snag played leaves her with it (the loser takes every snag the winner played).
 */
export function debrisStep(debris: Debris, ante: number): Extract<Step, { type: 'encounter' }> {
  const id = debris.kind === 'crate' ? 'crate' : debris.id;
  const good = debris.kind === 'crate' ? (debris.good ?? 'cotton') : null;
  const worth = debris.kind === 'crate' ? (debris.worth ?? sellPrice(RECKONED_AT, good!)) : 0;
  return {
    type: 'encounter',
    encounter: {
      id,
      stake: 'strength',
      // (Whatever it holds, its snag goes in: a high card or a pair will do to carry it.)
      rivals: [{ id, ai: 'snagger', money: DEBRIS_PILE, jokers: debris.snag !== undefined ? [debris.snag] : [], obstacle: true }],
      goal: { type: 'winPot' },
      hands: 1,
      helm: true,
      rules: oneHand(debris.kind === 'crate' ? ante : CRATE_ANTE),
      ...(debris.kind === 'crate' ? { worth } : {}),
    },
    solved: [],
    failed: [],
    ...(good ? { effects: { crate: good } } : {}),
  };
}

// Said in a caption: neither of them is at the table (an aside needs its speaker's chair).
const willie = (text: string | string[]) => say('willie', text);
const gus = (text: string | string[]) => say('gus', text);

/** A snag the river left her with at this table: new to her, not one she sat down with. */
function struckBy(journey: TalkContext['journey']) {
  const brought = journey.encounter?.brought ?? [];
  const left = journey.encounter?.session.seats[0].jokers ?? [];
  return left.filter((j) => !brought.includes(j.id)).at(-1);
}
/** Gus on a snag the river just gave her (after a hazard, or a crate lost). */
const gusOn = (snag: number) => gus(`That’s ${t(`joker.${snag}`)}, Captain. We’ll manage.`);

/** What's said over a crate: Willie spots it; won, what it's worth; lost, what it was, and any snag it left her. */
function crateTalk({ journey }: TalkContext): RoundScript {
  const def = journey.encounter?.def;
  const worth = def ? crateWorth(def) : CRATE_AVERAGE;
  const struck = struckBy(journey);
  return {
    deal: [willie('Crate in the water, Captain! Let’s fish it out.')],
    verdict: [
      { ...willie(`Salvaged goods, worth $${worth} at the Mercantile.`), when: 'won' },
      { ...gus('It’s just soggy cotton, boys.'), when: 'lost', once: 'soggyCotton' },
      ...(struck ? [{ ...gusOn(struck.index), when: 'lost' as const }] : []),
    ],
  };
}

/** How each hazard is called from the bow. */
const SIGHTED: Record<Hazard, string> = {
  sawyer: 'Sawyer off the bow, Captain! She’ll need watching.',
  deadhead: 'Deadhead, Captain! Just under the water, there.',
  driftPile: 'Drift pile, dead ahead! Mind the wheel, Captain.',
};

/** What's said over an obstacle: called from the bow; then clear of it, or what it did to her. */
const hazardTalk = (id: Hazard) =>
  function ({ journey }: TalkContext): RoundScript {
    // (What it left her with: a snag new to her, not one she sat down with.)
    const struck = struckBy(journey);
    return {
      deal: [willie(SIGHTED[id])],
      verdict: [struck ? gusOn(struck.index) : willie('Clear of it, Captain! Not a scratch.')],
    };
  };

/** The table talk for debris, by encounter id. */
export const debrisTalk = {
  crate: crateTalk,
  ...Object.fromEntries(HAZARDS.map((h) => [h, hazardTalk(h)])),
};

/** How the log has it, after the hand. */
export function debrisRecord(id: string, outcome: 'solved' | 'failed', worth: number, struck?: number): string {
  if (id === 'crate') return outcome === 'solved' ? `Salvaged goods, worth $${worth} at the Mercantile.` : 'Fished out a crate. Soggy cotton.';
  const what = t(`character.${id}.called`);
  return struck !== undefined ? `Struck a ${what.toLowerCase()}: ${t(`joker.${struck}`)}.` : `Steered clear of a ${what.toLowerCase()}.`;
}

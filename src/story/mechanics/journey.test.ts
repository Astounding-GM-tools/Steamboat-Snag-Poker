import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { QUIPS, SANDY_TALK } from '../characters/sandy';
import { RIVER, RIVER_START, RIVER_TALK } from '../river';
import { SCENES } from '../dev';
import { inMood, type RoundScript } from './script';
import { chooseAction, viewFor } from '../../engine/ai';
import { jokerCard } from '../../engine/cards';
import {
  wonWithTrips,
  passEvening,
  buy,
  buyGood,
  canBuy,
  canBuyGood,
  canDeal,
  closeDeal,
  dealBalance,
  canSellCargo,
  cargoPrice,
  sellCargo,
  stow,
  itemPrice,
  canCastOff,
  castOff,
  controlToday,
  pilotStack,
  deckStack,
  morningControl,
  morningStrength,
  tableSnagsAfter,
  choose,
  bingoOver,
  bingoTable,
  closingLines,
  currentStep,
  handDone,
  leaveEncounter,
  mySeatAt,
  myMoveOwed,
  newJourney,
  mended,
  playEncounter,
  proceed,
  chooseLane,
  passIsland,
  turnIn,
  goTo,
  hubPlaces,
  SAIL_SECONDS,
  hubOptions,
  closeMenu,
  deckCrew,
  pushAgain,
  turnBack,
  jumpTo,
  meetDebris,
  driftOnRiver,
  setStation,
  setRehire,
  setPieceDue,
  laneCratesNow,
  type Slot,
  type JourneyState,
  type Step,
  optionSteps,
  type StoryDef,
  STORY_CONFIG,
} from './journey';
import { BOAT, shipControl, shipStrength } from './boat';
import { ELLIE_PILOT } from '../numbers';
import { HOLD_SIZES, buyPrice, forSale, holdSize, holdWorth, sellPrice, stockOf, type Crate } from './cargo';
import { Rng } from '../../engine/rng';
import { newSession, nextSessionHand, submit, type TableSession } from '../../engine/session';
import { DOCK_FEE, FIXABLE, PAMPHLETS, STRIKE_BUTTON, TROUBLE, coveredHands, snagDef } from './snags';
import { CRATE_ANTE, HAZARDS, crateAnteFor, debrisAt, debrisStep, debrisTalk } from '../characters/debris';
import { GOSSIP, gossip } from '../characters/crew';
import { mapLines, namedLine, readPlace } from '../cue';
import { CUES } from '../cues';
import { levee } from '../chapters/02_triCities/gazette';
import { JOB_PAY, SALVAGE_ANTE, SALVAGE_CRATES } from '../numbers';

/** The tests' captain: careful, and at a high rollers' table, facing a raise, matches it. */
function captain(view: Parameters<typeof chooseAction>[1], config: Parameters<typeof chooseAction>[2], rng: Rng) {
  return view.street === 3 ? ({ type: 'match' } as const) : chooseAction('careful', view, config, rng);
}

/** Plays the voyage as a careful captain would; returns every state passed through. */
/**
 * A voyage played by the careful AI, every choice the plainest, up to the foot of the rapids (the first push
 * at the Moline chain): every 50th state kept (to check), and the last. (The climb is tested stage by stage,
 * below and in scripts/stages.sim.ts: played through here, a poor player's failed pushes are all the time it takes.)
 */
function autopilot(seed: number, guard = 40000): { kept: JourneyState[]; last: JourneyState; moves: number } {
  let s = newJourney(seed, RIVER, RIVER_START);
  const kept = [s];
  let moves = 0;
  const rng = new Rng(seed);
  for (let i = 0; i < guard && !s.done; i++) {
    const step = currentStep(s, RIVER)!;
    if (step.type === 'caption' || step.type === 'steam' || step.type === 'shot') s = proceed(s, RIVER);
    else if (step.type === 'council') s = castOff(s, RIVER);
    else if (step.type === 'fork') s = pushAgain(s, RIVER);
    // (A conversation: its last answer, or said to its end.)
    else if (step.type === 'talk') s = step.choices ? choose(s, RIVER, Object.keys(step.choices).at(-1)!) : proceed(s, RIVER);
    else if (step.type === 'hub') {
      const can = (id: string) => hubOptions(s, RIVER).some((o) => o.option.id === id && o.open);
      s = goTo(s, RIVER, s.time === 'evening' ? 'anchor' : can('tournament') ? 'tournament' : 'depot');
    } else if (step.type === 'encounter') {
      const e = s.encounter!;
      if (e.def.push) break;
      // (Paid into the strike chest, the spill at the tipple: taken.)
      if (e.outcome) s = e.outcome === 'solved' && step.choices?.take ? choose(s, RIVER, 'take') : leaveEncounter(s, RIVER);
      else if (e.session.phase === 'hand') {
        const me = mySeatAt(e);
        s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(e.session.round!, me, e.session.config), e.session.config, rng) : null);
      } else s = handDone(s, RIVER);
    } else throw new Error(`Stopped at a ${step.type}`);
    if (++moves % 50 === 0) kept.push(s);
  }
  return { kept, last: s, moves };
}

describe('the voyage', () => {
  it('opens on the chart at the levee, Willie typing the day, then a hand with Bill', () => {
    let s = newJourney(1, RIVER, RIVER_START);
    const first = currentStep(s, RIVER);
    expect(first?.type === 'shot' && first.opening).toBe(true);
    // One morning: it has dawned already, and the day's line is written as the shot comes up.
    expect(s.mornings).toBe(1);
    expect(s.log?.[0]?.text).toMatch(/^The first day of spring /);
    s = proceed(s, RIVER);
    expect(s.encounter?.def.id).toBe('bill');
    expect(s.encounter?.session.round?.potMode).toBe(false);
  });

  it('makes the crew\'s strength at dawn, sells at the council what the landing has, and casts off only with the coal for the day', () => {
    const story: StoryDef = {
      days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'council', advice: [], trader: ['coal', 'hammocks'], coal: 2 }, { type: 'caption', lines: [] }] }],
      stuckNight: [],
    };
    let s = newJourney(1, story, RIVER_START);
    expect(s.strength).toBe(18);
    // The first morning's wages are already paid.
    expect(s.purse).toBe(RIVER_START.purse);
    expect(canBuy(s, story, 'whistle')).toBe(false);
    s = buy(s, story, 'hammocks');
    expect(s.strength).toBe(21);
    expect(canBuy(s, story, 'hammocks')).toBe(false);
    s = { ...s, coal: 1 };
    expect(canCastOff(s, story)).toBe(false);
    s = buy(s, story, 'coal');
    expect(canCastOff(s, story)).toBe(true);
    expect(currentStep(castOff(s, story), story)?.type).toBe('caption');
  });

  it('plays the first days through to the foot of the rapids, whatever the cards, and survives a trip through JSON at every step', { timeout: 120000 }, () => {
    for (const seed of [1, 2, 3]) {
      const { kept, last, moves } = autopilot(seed);
      expect(last.encounter?.def.id, `seed ${seed}, ${moves} moves: nights ${last.nights} day ${last.day}, step ${last.step}, ${currentStep(last, RIVER)?.type} ${last.encounter?.def.id} hand ${last.encounter?.session.hand}, pending ${last.pending.length}`).toBe('molineChain');
      for (const s of kept) expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    }
  });

  it('climbs each stage of the rapids, push after push, as a careful captain with a fit boat and coal enough', { timeout: 120000 }, () => {
    const fit = (st: JourneyState): JourneyState => ({ ...st, parts: { ...st.parts, boiler: 2, engine: 2 }, upgrades: ['boilerOverhaul', 'engineOverhaul'], tomorrow: 4, coal: 99 });
    for (const scene of ['The Rapids: Moline Chain', 'The Rapids: Campbell’s Chain', 'The Rapids: the Long Reach']) {
      let s = fit(SCENES.find((x) => x.label === scene)!.state());
      const rng = new Rng(1);
      let stage: string | null = null;
      let pushes = 0;
      let cleared = false;
      for (let n = 0; n < 100000 && !cleared && pushes < 30; n++) {
        const step = currentStep(s, RIVER)!;
        const e = s.encounter;
        if (step.type === 'fork') s = pushAgain(s, RIVER);
        else if (step.type !== 'encounter' || !e) s = proceed(s, RIVER);
        else if (e.outcome) {
          stage ??= e.def.id;
          pushes++;
          cleared = e.outcome === 'solved';
          s = leaveEncounter(s, RIVER);
        } else if (e.session.phase === 'hand') {
          const me = mySeatAt(e);
          s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(e.session.round!, me, e.session.config), e.session.config, rng) : null);
        } else s = handDone(s, RIVER);
      }
      expect(cleared, `${scene}: ${pushes} pushes`).toBe(true);
    }
  });

  it('goes on from a stage of the climb cleared with what the crew had left, and the coal it burned', () => {
    const stage = (id: string, money: number): Step => ({ type: 'encounter', solved: [], failed: [], encounter: { id, stake: 'strength', push: true, rules: { attrition: true }, rivals: [{ id, ai: 'griefer', money, obstacle: true }], goal: { type: 'clear' }, hands: 60 } });
    const story: StoryDef = { days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'caption', lines: [] }] }], stuckNight: [] };
    const start = { ...newJourney(4, story, RIVER_START), coal: 6 };
    const fresh = morningStrength(start);
    let s = jumpTo(start, story, [stage('first', 2), stage('second', 30)]);
    const rng = new Rng(4);
    while (!s.encounter?.outcome) {
      const e = s.encounter!;
      if (e.session.phase !== 'hand') s = handDone(s, story);
      else s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(e.session.round!, mySeatAt(e), e.session.config), e.session.config, rng) : null);
    }
    expect(s.encounter!.outcome).toBe('solved');
    const left = s.encounter!.session.seats[0].money;
    expect(left).not.toBe(fresh);
    s = leaveEncounter(s, story);
    expect(s.encounter?.def.id).toBe('second');
    expect(s.encounter!.session.seats[0].money).toBe(left);
    expect(s.coal).toBe(4);
  });

  it('ends a Tri-Cities game on a hand won with three of a kind, and not on a better one', () => {
    const won = (category: string) => wonWithTrips({ winners: [0], hands: [{ category }] } as unknown as Parameters<typeof wonWithTrips>[0]);
    expect(won('threeOfAKind')).toBe(true);
    expect(won('twoPair')).toBe(false);
    expect(won('straight')).toBe(false);
    expect(won('flush')).toBe(false);
    expect(won('fullHouse')).toBe(false);
  });

  it('passes on the deck game: the evening over, and nothing for tomorrow', () => {
    const story: StoryDef = { days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'encounter', solved: [], encounter: { id: 'deck', stake: 'strength', rivals: 'crew', goal: { type: 'evening' }, hands: 3 } }] }], stuckNight: [] };
    const s = newJourney(3, story, RIVER_START);
    const passed = passEvening(s, story);
    expect(passed.encounter?.outcome).toBe('solved');
    expect(passed.tomorrow).toBe(s.tomorrow);
  });

  it('turns in from the deck game when you like', () => {
    const story: StoryDef = {
      days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'encounter', solved: [], encounter: { id: 'deck', stake: 'strength', rivals: 'crew', goal: { type: 'evening' }, hands: 3 } }] }],
      stuckNight: [],
    };
    let s = newJourney(3, story, RIVER_START);
    const rng = new Rng(3);
    while (s.encounter!.session.phase === 'hand') {
      const c = s.encounter!;
      s = playEncounter(s, captain(viewFor(c.session.round!, mySeatAt(c), c.session.config), c.session.config, rng));
    }
    expect(turnIn(s, story).encounter?.outcome).toBe('solved');
  });

  it('knocks the engine back to nothing off The Sandbar, unless it has been overhauled', () => {
    const story: StoryDef = { days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'caption', lines: [], effects: { damage: 'engine' } }, { type: 'caption', lines: [] }] }], stuckNight: [] };
    const s = newJourney(1, story, RIVER_START);
    expect(s.parts.engine).toBe(1);
    expect(proceed(s, story).parts.engine).toBe(0);
    expect(proceed({ ...s, parts: { ...s.parts, engine: 2 } }, story).parts.engine).toBe(2);
    const sandbarStep = RIVER.days.flatMap((d) => d.steps).flatMap((st) => (st.type === 'steam' && st.main ? st.main.steps : [st])).find((st) => st.type === 'encounter' && st.encounter.id === 'sandbar');
    expect(sandbarStep && 'effects' in sandbarStep ? sandbarStep.effects?.damage : undefined).toBe('engine');
  });

  it('tells two copies of one snag apart, aboard and at the table (their ids are list keys)', () => {
    const story: StoryDef = { days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'caption', lines: [] }] }], stuckNight: [] };
    const rudder = TROUBLE.fouledRudder;
    const aboard = { ...newJourney(1, story, RIVER_START), snags: [jokerCard(rudder), jokerCard(rudder)] };
    const s = jumpTo(aboard, story, [{ type: 'encounter', solved: [], encounter: { id: 'sawyer', stake: 'strength', rivals: [{ id: 'sawyer', ai: 'snagger', money: 30, jokers: [rudder], obstacle: true }], goal: { type: 'winPot' }, hands: 1 } }]);
    const cards = s.encounter!.session.seats.flatMap((p) => p.jokers);
    expect(cards.map((j) => j.index)).toEqual([rudder, rudder, rudder]);
    expect(new Set(cards.map((j) => j.id)).size).toBe(3);
    // An old save with the same id twice aboard, and at its table: told apart, and the table sat down again.
    const old = { ...s, snags: [jokerCard(rudder), jokerCard(rudder)] };
    old.encounter = { ...old.encounter!, session: { ...old.encounter!.session, seats: old.encounter!.session.seats.map((p) => ({ ...p, jokers: p.jokers.map(() => jokerCard(rudder)) })) } };
    const fixed = mended(old, story);
    expect(new Set(fixed.snags.map((j) => j.id)).size).toBe(2);
    const ids = fixed.encounter!.session.seats.flatMap((p) => p.jokers.map((j) => j.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('adds the buttons the Captain turns in with to tomorrow’s Power and Control', () => {
    const story: StoryDef = {
      days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'encounter', solved: [], encounter: { id: 'deck', stake: 'strength', rivals: 'crew', goal: { type: 'evening' }, hands: 3 } }] }],
      stuckNight: [],
    };
    let s = newJourney(3, story, RIVER_START);
    const before = { power: morningStrength(s), control: morningControl(s) };
    const rng = new Rng(3);
    while (s.encounter!.session.phase === 'hand') {
      const c = s.encounter!;
      s = playEncounter(s, captain(viewFor(c.session.round!, mySeatAt(c), c.session.config), c.session.config, rng));
    }
    const buttons = s.encounter!.session.seats[0].money;
    const after = turnIn(s, story);
    expect(buttons).toBeGreaterThan(0);
    expect(after.tomorrow).toBe(s.tomorrow + buttons);
    expect(morningStrength(after)).toBe(before.power + buttons);
    expect(morningControl(after)).toBe(before.control + buttons);
  });
});

describe('a table with an obstacle', () => {
  function play(s: TableSession, rng: Rng): TableSession {
    while (s.phase === 'hand') {
      const me = s.seated.indexOf(0);
      s = submit(s, me, s.round!.result?.rides ? { type: 'ride' } : captain(viewFor(s.round!, me, s.config), s.config, rng));
    }
    return s;
  }
  const config = { ...newSession(1, [{ id: 'a' }, { id: 'b' }]).config, totalJokers: 0 };

  it('plays an attrition game: each pot goes down the river, and nobody comes out ahead', () => {
    const rng = new Rng(2);
    let s = newSession(3, [{ id: 'captain', money: 30 }, { id: 'sandbar', ai: 'stubborn', money: 20, obstacle: true }], { ...config, attrition: true });
    let shrunk = 0;
    for (let h = 0; h < 8 && s.phase !== 'over'; h++) {
      const before = s.seats.map((p) => p.money);
      s = play(s, rng);
      // The winner takes back only their own stake; the loser's is gone.
      s.seats.forEach((p, k) => expect(p.money).toBeLessThanOrEqual(before[k]));
      shrunk += before[1] - s.seats[1].money;
      if (s.phase === 'handEnd') s = nextSessionHand(s);
    }
    expect(shrunk).toBeGreaterThan(0);
  });

  it('gives back a loss in a covered hand', () => {
    const rng = new Rng(5);
    let s = newSession(7, [{ id: 'captain', money: 30, cover: [1, 2, 3, 4, 5, 6] }, { id: 'sandbar', ai: 'stubborn', money: 20, obstacle: true }], { ...config, attrition: true });
    for (let h = 0; h < 6 && s.phase !== 'over'; h++) {
      s = play(s, rng);
      expect(s.seats[0].money).toBe(30);
      if (s.phase === 'handEnd') s = nextSessionHand(s);
    }
  });

  it('has a crew member say so when a trouble they fix comes to them, and hold it like any snag', () => {
    const rng = new Rng(1);
    let absorbed = 0;
    for (let g = 0; g < 200; g++) {
      let s = newSession(g, [{ id: 'captain', money: 20, jokers: [jokerCard(17), jokerCard(17)] }, { id: 'gus', ai: 'defeatist', money: 20, fixes: [17] }], config);
      s = play(s, rng);
      const said = s.settled!.absorbed.length;
      absorbed += said;
      // What's noted is what he holds: kept by the rules, to be seen to after the table.
      expect(s.seats[1].jokers.filter((j) => j.index === 17).length).toBe(said);
    }
    expect(absorbed).toBeGreaterThan(0);
  });
});

describe('the deck game', () => {
  it('gives nothing away: a snag played leaves you only if you win the hand', () => {
    let passed = 0, kept = 0;
    for (let g = 0; g < 20; g++) {
      let s = newSession(g, [{ id: 'captain', money: 20, jokers: [jokerCard(14), jokerCard(17)] }, { id: 'gus', ai: 'careful', money: 20, fixes: [14, 17] }], STORY_CONFIG);
      while (s.phase === 'hand') {
        const round = s.round!;
        const me = s.seated.indexOf(0);
        const hand = round.seats[me].hand.map((c) => c.id);
        s = submit(s, me, round.street === 2 ? { type: 'compose', cardIds: hand.slice(0, 2), jokers: 2 } : { type: 'draw', cardIds: [] });
      }
      const won = s.round!.result!.winners.includes(s.seated.indexOf(0));
      if (won) {
        passed++;
        expect(s.seats[0].jokers).toEqual([]);
      } else {
        kept++;
        expect(s.seats[0].jokers.map((j) => j.index).sort()).toEqual([14, 17]);
      }
    }
    expect(passed + kept).toBe(20);
  });
});

describe('snag tempers', () => {
  it('covers the hands each volunteer works', () => {
    const mule = jokerCard(7);
    const inLaws = jokerCard(1);
    const mail = jokerCard(6);
    expect(coveredHands([mule], 8, 1)).toEqual([6, 7, 8]);
    expect(coveredHands([inLaws, mule], 8, 1)).toEqual([1, 6, 7, 8]);
    expect(coveredHands([mail], 8, 1)).toEqual([]);
    expect(coveredHands([jokerCard(10)], 8, 4)).toEqual([4]);
  });
});

describe('round the islands', () => {
  const out = () => ({ ...newJourney(1, RIVER, RIVER_START), strength: 10 });
  it('remembers the passage chosen', () => {
    expect(chooseLane(out(), 'leg:0.3', 'left').lanes).toEqual({ 'leg:0.3': 'left' });
  });
  it('passes each island once', () => {
    const once = passIsland(out(), 'leg:0.3');
    expect(passIsland(once, 'leg:0.3').passed).toEqual(['leg:0.3']);
    expect(passIsland(once, 'leg:0.4').passed).toEqual(['leg:0.3', 'leg:0.4']);
  });
});

describe('debris on the river', () => {
  it('has Gus name a snag a lost crate left her with, and only a new one', () => {
    const old = jokerCard(TROUBLE.fouledWheel), fresh = jokerCard(DOCK_FEE);
    const at = (brought: string[], jokers: ReturnType<typeof jokerCard>[]) =>
      ({ journey: { encounter: { brought, session: { seats: [{ jokers }] } } } }) as unknown as Parameters<typeof debrisTalk.crate>[0];
    const named = (ctx: Parameters<typeof debrisTalk.crate>[0], snag: number) =>
      (debrisTalk.crate(ctx).verdict ?? []).some((l) => l.when === 'lost' && l.who === 'gus' && String(l.text).includes(t(`joker.${snag}`)));
    expect(named(at([old.id], [old, fresh]), DOCK_FEE)).toBe(true);
    expect(named(at([old.id], [old]), TROUBLE.fouledWheel)).toBe(false);
  });

  /** Under way from Muscatine, a little way out, with buttons to play. */
  const underWay = (): JourneyState => {
    const steps = RIVER.days[0].steps;
    const i = steps.findIndex((s) => s.type === 'steam');
    const j = jumpTo({ ...newJourney(3, RIVER, RIVER_START), step: i + 1 }, RIVER, [steps[i]]);
    return { ...j, strength: 12, river: { leg: 'chapter-1-upbound', t: 0.05 } };
  };
  /** One hand played out, carefully. */
  const playHand = (j: JourneyState) => {
    const rng = new Rng(9);
    for (let guard = 0; j.encounter && !j.encounter.outcome && guard < 40; guard++) {
      const e = j.encounter;
      if (e.session.phase === 'hand') j = playEncounter(j, myMoveOwed(j) ? captain(viewFor(e.session.round!, mySeatAt(e), e.session.config), e.session.config, rng) : null);
      else j = handDone(j, RIVER);
    }
    return j;
  };
  it('is a coin flip, the same each time for the same spot', () => {
    const kinds = Array.from({ length: 200 }, (_, k) => debrisAt(7, `spot:${k}`).kind);
    const crates = kinds.filter((k) => k === 'crate').length;
    expect(crates).toBeGreaterThan(70);
    expect(crates).toBeLessThan(130);
    expect(debrisAt(7, 'spot:3')).toEqual(debrisAt(7, 'spot:3'));
  });
  it('brings the helm\'s steadiness to a debris table, and only the crew\'s strength home', () => {
    const j = underWay();
    const helmed = { ...j, parts: { ...j.parts, rudder: 2 as const } };
    const step = debrisStep({ kind: 'crate' }, crateAnteFor(j, 'chapter-1-upbound'));
    const met = meetDebris(helmed, RIVER, 0.1, step, true);
    expect(met.encounter!.session.seats[0].money).toBe(j.strength + 6);
    const after = playHand(met);
    const mine = after.encounter!.session.seats[0].money;
    expect(leaveEncounter(after, RIVER).strength).toBe(Math.max(0, mine - 6));
    // Without it, the crew's strength as it is.
    expect(meetDebris(j, RIVER, 0.1, step, true).encounter!.session.seats[0].money).toBe(j.strength);
  });
  it('stops her for one hand, and the stretch (and its main event) goes on after', () => {
    const j = underWay();
    const met = meetDebris(j, RIVER, 0.1, debrisStep({ kind: 'crate' }, crateAnteFor(j, 'chapter-1-upbound')), true);
    expect(currentStep(met, RIVER)?.type).toBe('encounter');
    expect(met.cratesMet).toEqual({ leg: 'chapter-1-upbound', n: 1 });
    // Counted, but the next one's ante is the same: it doesn't climb.
    expect(crateAnteFor(met, 'chapter-1-upbound')).toBe(CRATE_ANTE);
    const after = playHand(met);
    expect(after.encounter?.outcome).not.toBeNull();
    const on = leaveEncounter(after, RIVER);
    const rest = currentStep(on, RIVER);
    expect(rest?.type).toBe('steam');
    if (rest?.type === 'steam') {
      // (The main event goes on with it: Willie's word, then The Sandbar's table.)
      expect(rest.main?.steps.map((x) => (x.type === 'encounter' ? x.encounter.id : x.type === 'talk' ? x.talk : x.type))).toEqual(['underway', 'sandbar']);
      // Its window is where it was on the river, as shares of what's left of the stretch.
      const at = (s: number) => 0.1 + s * (rest.to - 0.1);
      // (Her stretch began where she was, 0.05.)
      expect(at(rest.main!.window[0])).toBeCloseTo(0.05 + 0.55 * (0.6429 - 0.05));
      expect(at(rest.main!.window[1])).toBeCloseTo(0.05 + 0.75 * (0.6429 - 0.05));
    }
    // Won, the crate is salvage worth its own worth ($8 to $12, whatever its ante); lost, nothing.
    const worth = after.encounter!.def.worth!;
    expect(worth).toBeGreaterThanOrEqual(8);
    expect(worth).toBeLessThanOrEqual(12);
    expect(holdWorth(on.cargo)).toBe(after.encounter!.outcome === 'solved' ? worth : 0);
  });
  it('starts the rest of the stretch where she crept to during the hand, its main event where it was', () => {
    const j = underWay();
    const met = meetDebris(j, RIVER, 0.1, debrisStep({ kind: 'crate' }, crateAnteFor(j, 'chapter-1-upbound')), true);
    const on = leaveEncounter(playHand(met), RIVER);
    const before = currentStep(on, RIVER);
    const drifted = driftOnRiver(on, 0.102);
    expect(drifted.river?.t).toBeCloseTo(0.102);
    const rest = currentStep(drifted, RIVER);
    expect(rest?.type).toBe('steam');
    if (rest?.type === 'steam' && before?.type === 'steam') {
      const was = (s: number) => 0.1 + s * (before.to - 0.1);
      const now = (s: number) => 0.102 + s * (rest.to - 0.102);
      expect(now(rest.main!.window[0])).toBeCloseTo(was(before.main!.window[0]));
      expect(now(rest.main!.window[1])).toBeCloseTo(was(before.main!.window[1]));
    }
    // Mid-hand too (the rest of the stretch still to come after it), and never back, nor past its end.
    expect(driftOnRiver(met, 0.103).river?.t).toBeCloseTo(0.103);
    expect(driftOnRiver(met, 0.09)).toBe(met);
    expect(driftOnRiver(met, 5).river?.t).toBeCloseTo(0.6429);
    // At a landing, nothing.
    expect(driftOnRiver({ ...met, river: undefined }, 0.2).river).toBeUndefined();
  });
  it('owes a crate first out of Muscatine, then the river’s own: the set piece is gone once met, and every piece is counted', () => {
    const j = underWay();
    expect(setPieceDue(currentStep(j, RIVER))).toBe('crate');
    const met = meetDebris(j, RIVER, 0.1, debrisStep({ kind: 'crate' }, crateAnteFor(j, 'chapter-1-upbound')), true);
    expect(met.fillsMet).toEqual({ leg: 'chapter-1-upbound', n: 1 });
    const on = leaveEncounter(playHand(met), RIVER);
    expect(setPieceDue(currentStep(on, RIVER))).toBeNull();
    const again = meetDebris(on, RIVER, 0.2, debrisStep({ kind: 'obstacle', id: 'sawyer', snag: TROUBLE.fouledWheel }, CRATE_ANTE), false);
    expect(again.fillsMet).toEqual({ leg: 'chapter-1-upbound', n: 2 });
  });
  it('puts crates in the islands’ starboard passages only once The Sandbar is behind her', () => {
    const j = underWay();
    expect(laneCratesNow(currentStep(j, RIVER))).toBeNull();
    // Past The Sandbar: the rest of the stretch keeps its lane crates, and its main event is gone.
    const past = jumpTo(j, RIVER, [{ type: 'steam', leg: 'chapter-1-upbound', to: 0.6429, laneCrates: { side: 'starboard', afterMain: true } }]);
    expect(laneCratesNow(currentStep(past, RIVER))).toBe('starboard');
    // A crate met in a passage doesn't count with the leg's crates: the next one's ante doesn't climb.
    const met = meetDebris({ ...past, river: { leg: 'chapter-1-upbound', t: 0.5 } }, RIVER, 0.505, debrisStep({ kind: 'crate' }, CRATE_ANTE), false);
    expect(crateAnteFor(met, 'chapter-1-upbound')).toBe(CRATE_ANTE);
    const rest = currentStep(leaveEncounter(playHand(met), RIVER), RIVER);
    expect(rest?.type === 'steam' && rest.laneCrates).toEqual({ side: 'starboard', afterMain: true });
  });
  it('leaves her with the obstacle’s snag only if it gets the better of her', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const j = { ...underWay(), rngState: seed };
      const after = playHand(meetDebris(j, RIVER, 0.1, debrisStep({ kind: 'obstacle', id: 'sawyer', snag: TROUBLE.fouledWheel }, CRATE_ANTE), false));
      const on = leaveEncounter(after, RIVER);
      const struck = on.snags.filter((s) => s.index === TROUBLE.fouledWheel).length;
      expect(struck, `seed ${seed}`).toBeLessThanOrEqual(1);
      if (after.encounter!.outcome === 'solved') expect(struck, `seed ${seed}`).toBe(0);
      expect(on.cratesMet).toBeUndefined();
    }
  });
});

describe('the dock fee', () => {
  /** On to the harbour master's talk: Bill's hands played out, the fee in hand. */
  function atTheHarbour(): JourneyState {
    let s = proceed(newJourney(1, RIVER, RIVER_START), RIVER);
    const rng = new Rng(1);
    while (s.encounter?.def.id === 'bill') {
      const e = s.encounter;
      if (e.outcome) s = leaveEncounter(s, RIVER);
      else if (e.session.phase === 'hand') s = playEncounter(s, captain(viewFor(e.session.round!, mySeatAt(e), e.session.config), e.session.config, rng));
      else s = handDone(s, RIVER);
    }
    // The walk over to the harbour master's office (a shot on the map, Willie typing).
    expect(currentStep(s, RIVER)?.type).toBe('shot');
    s = proceed(s, RIVER);
    return s;
  }

  it('is handed over by Bill, and paying it takes most of the purse and skips the game', () => {
    const s = atTheHarbour();
    // (At his door, only talk: no table yet.)
    expect(s.encounter).toBeNull();
    expect(currentStep(s, RIVER)).toMatchObject({ type: 'talk', talk: 'harbourTalk' });
    expect(s.snags.map((j) => j.index)).toEqual([DOCK_FEE]);
    const paid = choose(s, RIVER, 'pay');
    expect(paid.purse).toBe(13);
    expect(paid.snags).toEqual([]);
    // Out onto the river: the boat steams up to the sandbar, and Willie talks.
    expect(currentStep(paid, RIVER)?.type).toBe('steam');
    const out = proceed(paid, RIVER);
    // She meets the stretch's main event (The Sandbar) at the middle of its window, without the river shown.
    expect(out.river?.leg).toBe('chapter-1-upbound');
    expect(out.river!.t).toBeCloseTo(0.6429 * 0.65);
    // (Willie's word first, over the chart: no table till The Sandbar's.)
    expect(currentStep(out, RIVER)).toMatchObject({ type: 'talk', talk: 'underway' });
    expect(choose(out, RIVER, 'aground').encounter?.def.id).toBe('sandbar');
  });

  it('can be played for: five hands, with the bill in your hand', () => {
    const s = choose(atTheHarbour(), RIVER, 'snag');
    expect(s.encounter?.def.id).toBe('harbourMaster');
    expect(s.encounter?.def.hands).toBe(5);
    expect(s.encounter?.session.round?.potMode).toBe(true);
    expect(s.encounter?.session.seats[0].jokers.map((j) => j.index)).toEqual([DOCK_FEE]);
  });

  it('is settled by whoever holds it after the game', () => {
    const s = choose(atTheHarbour(), RIVER, 'snag');
    const end = (holding: boolean): JourneyState => {
      const e = structuredClone(s);
      e.encounter!.outcome = 'solved';
      e.purse = 30;
      e.snags = holding ? [jokerCard(DOCK_FEE)] : [];
      return leaveEncounter(e, RIVER);
    };
    expect(end(true).purse).toBe(0);
    expect(end(true).snags).toEqual([]);
    expect(end(false).purse).toBe(30);
  });
});

describe('table talk', () => {
  const context = { hand: 1, pile: 20, seed: 9, day: 2, trips: false, lost: 0, foldedOut: false, met: false, attempt: 1, journey: newJourney(1, RIVER, RIVER_START), fixed: [] as { id: string; snag: number }[] };
  const sandy = RIVER_TALK.sandbar as unknown as (c: typeof context) => RoundScript;
  const deck = RIVER_TALK.deck as unknown as (c: typeof context) => RoundScript;

  it('never quips over the opening, or the same line twice in a day', () => {
    expect(sandy(context).deal).toHaveLength(1);
    expect(sandy(context).verdict?.some((l) => l.size === 'aside')).toBe(false);
    const seen = [2, 3].map((hand) => String(sandy({ ...context, hand }).verdict?.find((l) => l.size === 'aside')?.text));
    expect(new Set(seen).size).toBe(2);
  });

  it('has whoever takes on a trouble say so at the deck game', () => {
    const lines = deck({ ...context, fixed: [{ id: 'gus', snag: TROUBLE.brokenPaddle }] }).verdict!;
    expect(lines[0].who).toBe('gus');
    expect(lines[0].text).toContain('Broken Paddle');
    expect(deck(context).verdict).toEqual([]);
  });

  it('talks of the bar at the deck game a night aground, not the town ahead', () => {
    const stuck = { ...context.journey, pending: [{ type: 'encounter', stuck: true, solved: [], encounter: { id: 'sandbar', stake: 'strength', rivals: [], goal: { type: 'clear' }, hands: 8 } } as Step] };
    // (The same three topics, asked about the bar: other questions, other answers.)
    const asks = (c: typeof context) => (deck(c).deal ?? []).find((l) => l.replies)?.replies?.map((r) => r.label) ?? [];
    expect(asks({ ...context, journey: stuck })).toEqual(asks(context));
    const questions = (c: typeof context) => (deck(c).deal ?? []).filter((l) => l.branch && l.who === 'you').map((l) => String(l.text)).join(' ');
    expect(questions({ ...context, journey: stuck })).not.toEqual(questions(context));
    // (Asked, each answers for the bar: none of the evening's gossip from ashore.)
    const answers = (c: typeof context) => (deck(c).deal ?? []).filter((l) => l.branch).map((l) => String(l.text)).join(' ');
    expect(answers({ ...context, journey: stuck })).not.toEqual(answers(context));
  });

  it('has whoever takes a trouble that isn\'t theirs hand it to whoever fixes it', () => {
    const lines = deck({ ...context, fixed: [{ id: 'willie', snag: TROUBLE.twistedCrankshaft }] }).verdict!;
    expect(lines.map((l) => l.who)).toEqual(['willie', 'gus']);
    expect(lines[0].text).toContain('Gus');
  });

  it('has the foreman never say what he wants, until he has it', () => {
    const depot = RIVER_TALK.depot as unknown as (c: typeof context) => RoundScript;
    const said = (c: Partial<typeof context>) => depot({ ...context, hand: 3, ...c }).verdict!.map((l) => String(l.text)).join(' ');
    expect(said({ lost: 4 })).not.toContain('tipple');
    expect(said({ lost: 13 })).toContain('tipple');
    expect(said({ foldedOut: true })).toContain('Folding');
    expect(said({ fixed: [{ id: 'rourke', snag: DOCK_FEE }] })).toContain('nothing better to do');
  });

  it('has Willie ask about bingo, once, the evening after the Captain has sat a bingo noon', () => {
    const at = (flags: string[], hand = 1) => deck({ ...context, hand, journey: { ...context.journey, flags } }).flop!;
    // Before any bingo: the usual remark.
    expect(at([])[0].replies).toBeUndefined();
    // After it: Willie's question on the first hand's Flop, both answers leading to the same conclusion, asked once.
    const [asks, ...rest] = at(['met:bingo']);
    expect(asks).toMatchObject({ who: 'willie', once: 'beano' });
    const goes = asks.replies!.map((r) => r.go);
    expect(goes).toHaveLength(2);
    expect(new Set(goes).size).toBe(1);
    expect(rest.find((l) => l.id === goes[0])).toMatchObject({ who: 'willie', branch: true });
    // Not on a later hand, and not again once asked.
    expect(at(['met:bingo'], 2)[0].once).toBeUndefined();
    expect(at(['met:bingo', 'said:beano'])[0].once).toBeUndefined();
  });

  it('has Lars sing until he has a week of words', () => {
    const fixing = (day: number) => deck({ ...context, day, fixed: [{ id: 'lars', snag: TROUBLE.brokenPole }] }).verdict![0].text;
    expect(fixing(2)).toContain('♪');
    expect(fixing(9)).not.toContain('♪');
    expect(fixing(9)).toBe(namedLine(readPlace(CUES.crew), 'lars says fixing').text);
  });
});

describe('the pilot\'s tournament', () => {
  const story: StoryDef = {
    days: [
      {
        day: 1,
        place: 'davenport',
        steps: [
          { type: 'dawn' },
          { type: 'draw', entrants: ['konrad', 'nemo', 'walrus', 'lenny', 'ignatz', 'eliza', 'maxMoritz', 'tripp'].map((id) => ({ id, ai: 'careful' as const })), tableSize: 3, finalists: 2 },
          { type: 'encounter', stuck: true, solved: [], failed: [], encounter: { id: 'noon', stake: 'purse', rivals: [{ id: 'ellie', ai: 'careful', money: 10 }], joined: 'finalists', entry: 10, goal: { type: 'lastStanding', host: 'ellie' }, hands: 40 } },
          { type: 'caption', lines: [] },
        ],
      },
    ],
    stuckNight: [{ type: 'caption', lines: [{ text: 'Supper.' }] }],
  };
  it('takes the entry, seats the morning\'s winners, and pays the table to whoever\'s left', () => {
    const s = newJourney(3, story, RIVER_START);
    expect(s.purse).toBe(RIVER_START.purse - 10);
    expect(s.encounter?.session.seats.map((p) => p.money)).toEqual([10, 10, 10, 10]);
    expect(s.finalists).toHaveLength(2);
    expect(s.mates).toHaveLength(2);
    expect(new Set([...s.mates, ...s.finalists].map((r) => r.id)).size).toBe(4);
  });

  function finish(lastOut: string): JourneyState {
    let s = newJourney(3, story, RIVER_START);
    const rng = new Rng(2);
    while (s.encounter!.session.phase === 'hand') {
      const c = s.encounter!;
      const me = mySeatAt(c);
      s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(c.session.round!, me, c.session.config), c.session.config, rng) : null);
    }
    s = structuredClone(s);
    const session = s.encounter!.session;
    session.phase = 'over';
    for (const p of session.seats) {
      p.out = p.id !== 'ellie';
      p.money = p.id === 'ellie' ? 40 : 0;
    }
    s.encounter!.busted = [session.seats.map((p) => p.id).filter((id) => id !== 'ellie' && id !== lastOut), [lastOut]];
    return handDone(s, story);
  }

  it('lets the runner-up through if the pilot wins it herself, and nobody else', () => {
    expect(finish('captain').encounter?.outcome).toBe('solved');
    const lost = finish(newJourney(3, story, RIVER_START).finalists[0].id);
    expect(lost.encounter?.outcome).toBe('failed');
  });

  it('lets a spare replace what\'s broken', () => {
    const story: StoryDef = { days: [{ day: 1, place: 'triCities', steps: [{ type: 'council', advice: [], trader: ['sparePole'], coal: 0 }, { type: 'caption', lines: [] }] }], stuckNight: [] };
    const s = { ...newJourney(1, story, RIVER_START), snags: [jokerCard(TROUBLE.brokenPole)] };
    expect(buy(s, story, 'sparePole').snags).toEqual([]);
  });
});

describe('the Tri-Cities', () => {
  const at = (time: Slot, flags: string[] = []) => {
    const s = newJourney(1, RIVER, RIVER_START);
    return { ...s, step: RIVER.days[0].steps.findIndex((x) => x.type === 'hub'), encounter: null, time, flags };
  };
  const ids = (s: JourneyState) => hubOptions(s, RIVER).map((o) => o.option.id);

  it('offers what the time of day allows, and what you know about', () => {
    expect(ids(at('evening'))).toEqual(['anchor', 'bettendorf']);
    expect(ids(at('afternoon', ['met:deckIntel']))).toEqual(['mercantile', 'depot', 'jobs']);
    expect(ids(at('morning', ['met:deckIntel']))).toEqual(['mercantile', 'depot', 'tournament', 'jobs']);
  });

  it('won\'t have you at the tournament without its entry in the strongbox, and takes it once', () => {
    const broke = { ...at('morning', ['met:deckIntel']), coal: 6, purse: 0 };
    expect(hubOptions(broke, RIVER).find((o) => o.option.id === 'tournament')?.open).toBe(false);
    expect(() => goTo(broke, RIVER, 'tournament')).toThrow();
    const entry = hubOptions(broke, RIVER).find((o) => o.option.id === 'tournament')!.option.stake!;
    const s = goTo({ ...broke, purse: entry }, RIVER, 'tournament');
    // (The entry's paid at the table, not at the door too: nothing owed to the house.)
    const seated = proceed(s, RIVER);
    expect(seated.encounter?.def.id).toBe('morning');
    expect(seated.encounter?.iou).toBeUndefined();
    expect(seated.purse).toBe(0);
  });

  it('lets you to the tournament short of the coal for the climb (a full bunker only recommended)', () => {
    const s = { ...at('morning', ['met:deckIntel']), coal: 5 };
    const games = hubOptions(s, RIVER).find((o) => o.option.id === 'tournament');
    expect(games?.open).toBe(true);
    expect(games?.option.recommendCoal).toBeGreaterThan(s.coal);
    expect(() => goTo(s, RIVER, 'tournament')).not.toThrow();
  });

  it('opens the jobs for free, and a job fills the slot and burns its coal', () => {
    const open = goTo({ ...at('morning', ['jobFound']), coal: 3 }, RIVER, 'jobs');
    expect(open.time).toBe('morning');
    expect(ids(open)).toEqual(['job:timber', 'job:cattle', 'job:mail', 'job:salvage']);
    let s = goTo(open, RIVER, 'job:timber');
    const purse = s.purse;
    s = proceed(s, RIVER);
    expect(s.purse).toBe(purse + JOB_PAY.timber);
    expect(s.coal).toBe(2);
    expect(s.time).toBe('afternoon');
    expect(s.flags).not.toContain('jobFound');
    expect(currentStep(s, RIVER)?.type).toBe('hub');
  });

  /** The cattle freight, from broke and out of coal: its hand played out carefully, and back to the town. */
  const cattleRun = (seed: number) => {
    const broke = { ...at('morning', ['jobFound']), coal: 0, purse: 0, seed, rngState: seed };
    let s = goTo(goTo(broke, RIVER, 'jobs'), RIVER, 'job:cattle');
    const seated = s;
    const rng = new Rng(seed);
    for (let guard = 0; guard < 60 && currentStep(s, RIVER)?.type !== 'hub'; guard++) {
      const e = s.encounter;
      if (!e) s = proceed(s, RIVER);
      else if (e.outcome) s = leaveEncounter(s, RIVER);
      else if (e.session.phase === 'hand') s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(e.session.round!, mySeatAt(e), e.session.config), e.session.config, rng) : null);
      else s = handDone(s, RIVER);
    }
    return { seated, s };
  };

  it('never boxes a captain in: broke and out of coal, the cattle freight is open, burns none, and risks nothing of the Captain\'s', () => {
    const broke = goTo({ ...at('morning', ['jobFound']), coal: 0, purse: 0 }, RIVER, 'jobs');
    expect(hubOptions(broke, RIVER).find((o) => o.option.id === 'job:cattle')?.open).toBe(true);
    const { seated, s } = cattleRun(1);
    // At the table with the stockman's stake, not the purse, and nothing owed for it.
    expect(seated.encounter?.def.id).toBe('cattle');
    expect(seated.encounter?.iou).toBeUndefined();
    expect(currentStep(s, RIVER)?.type).toBe('hub');
    expect(s.purse).toBeGreaterThanOrEqual(0);
    expect(s.coal).toBe(0);
    expect(s.time).toBe('afternoon');
  });

  it('pays the cattle freight only for a hand won: the pot, and nothing for one lost; and she ends out in the stream, tied up nowhere', () => {
    const runs = Array.from({ length: 30 }, (_, k) => cattleRun(k + 1).s);
    const paid = runs.filter((s) => s.purse > 0);
    expect(paid.length).toBeGreaterThan(0);
    expect(paid.length).toBeLessThan(runs.length);
    for (const s of paid) expect(s.purse).toBeGreaterThanOrEqual(JOB_PAY.cattle);
    for (const s of runs) expect(s.moored).toBeUndefined();
  });

  it('works the odd jobs under way: she goes from where she lay (the cattle from the ferry), held at the salvage camp till half the crates are in, and her work done with the job', () => {
    const lying = { ...at('morning', ['jobFound']), river: { leg: 'chapter-1-upbound', t: 0.6429 }, moored: 'mercantile' as const };
    const menu = goTo(lying, RIVER, 'jobs');
    for (const id of ['job:salvage', 'job:mail', 'job:timber']) {
      const s = goTo(menu, RIVER, id);
      // Off from where she lay, no sailing to a landing first; tied up nowhere while she works.
      expect(s.work?.way.length, id).toBeGreaterThan(1);
      expect(s.moored, id).toBeUndefined();
      expect(currentStep(s, RIVER)?.type, id).not.toBe('shot');
    }
    const salvage = goTo(menu, RIVER, 'job:salvage').work!;
    expect(salvage.hold).toEqual({ at: 0, until: 0.5 });
    expect(salvage.way[0]).toBe('salvage camp');
    // The cattle: sailed to the ferry first, as before, and worked from there.
    const cattle = goTo(menu, RIVER, 'job:cattle');
    expect(cattle.moored).toBe('cattle ferry');
    // (The table waits till she's made fast at the ferry, not the sail's usual moment: else she seems to vanish under it.)
    expect(currentStep(cattle, RIVER)).toMatchObject({ type: 'shot', berth: true });
    const market = goTo(lying, RIVER, 'depot');
    expect(currentStep(market, RIVER)).toMatchObject({ type: 'shot' });
    expect((currentStep(market, RIVER) as { berth?: boolean }).berth).toBeUndefined();
    expect(cattle.work?.way).toContain('iowa bank');
    // Each job's work is its own, once a slot; and it's over with the job.
    expect(goTo(menu, RIVER, 'job:mail').work?.key).not.toBe(cattle.work?.key);
    const mail = goTo(menu, RIVER, 'job:mail');
    let after = mail;
    for (let guard = 0; guard < 10 && currentStep(after, RIVER)?.type !== 'hub'; guard++) after = proceed(after, RIVER);
    expect(after.time).toBe('afternoon');
    expect(after.work).toBeUndefined();
  });

  it('brings the cattle freight back a few days after a run, won or lost, without Willie finding it again', () => {
    for (const seed of [1, 2, 3, 4]) {
      const run = cattleRun(seed).s;
      const cattleOn = (day: number) => ids(goTo({ ...run, mornings: day, time: 'morning', flags: run.flags.filter((f) => f !== 'jobFound') }, RIVER, 'jobs')).includes('job:cattle');
      const day = run.mornings;
      expect([day, day + 1, day + 2].map(cattleOn)).toEqual([false, false, false]);
      expect(cattleOn(day + 3)).toBe(true);
    }
  });

  it('always has the mail and salvage camping, and only the salvage without coal', () => {
    const s = goTo({ ...at('morning'), coal: 0 }, RIVER, 'jobs');
    expect(hubOptions(s, RIVER).map((o) => [o.option.id, o.open])).toEqual([
      ['job:mail', false],
      ['job:salvage', true],
    ]);
    expect(closeMenu(s).submenu).toBeNull();
  });

  it('sells the crates you pick from the hold at the Exchange, each for what its good fetches, and keeps the rest', () => {
    const cargo: Crate[] = [{ good: 'bourbon', salvaged: true }, { good: 'corn', salvaged: true }, { good: 'pearlButtons', salvaged: true }];
    const s = goTo({ ...at('morning'), cargo, purse: 20 }, RIVER, 'mercantile');
    expect(cargoPrice(s, RIVER, [0, 2])).toBe(sellPrice('triCities', 'bourbon') + sellPrice('triCities', 'pearlButtons'));
    const sold = sellCargo(s, RIVER, [0, 2]);
    expect(sold.purse).toBe(s.purse + 23);
    expect(sold.cargo).toEqual([{ good: 'corn', salvaged: true }]);
    expect(canSellCargo(sold, RIVER, [1])).toBe(false);
  });

  it('closes a deal at the Exchange in one go: what\'s sold pays for what\'s bought, the bunker and the hold kept to their size', () => {
    const cargo: Crate[] = [{ good: 'pearlButtons', salvaged: true }, { good: 'corn', salvaged: true }];
    const s = goTo({ ...at('morning'), cargo, coal: 3, purse: 5 }, RIVER, 'mercantile');
    const deal = { buyCoal: 2, sellCoal: 0, sell: [0], buy: ['bourbon' as const] };
    // Coal 2 × $10, bourbon $14, against the buttons' $12: $22 out, more than the $2 left after the dock fee.
    expect(dealBalance(s, RIVER, deal)).toBe(-22);
    expect(canDeal(s, RIVER, deal)).toBe(false);
    const rich = { ...s, purse: 30 };
    const done = closeDeal(rich, RIVER, deal);
    expect(done.purse).toBe(8);
    expect(done.coal).toBe(5);
    expect(done.cargo).toEqual([{ good: 'corn', salvaged: true }, { good: 'bourbon' }]);
    expect(canDeal(rich, RIVER, { ...deal, buyCoal: 4 })).toBe(false);
    expect(stockOf('triCities').filter((g) => g === 'cotton')).toHaveLength(3);
  });

  it('sells farm goods by the crate at the Exchange, dearer than it buys them back, into a hold of six (twelve, then twenty-four, upgraded)', () => {
    const s = goTo({ ...at('morning'), purse: 200 }, RIVER, 'mercantile');
    expect(forSale('triCities')).toEqual(['bourbon', 'corn', 'cotton', 'tobacco']);
    for (const g of forSale('triCities')) expect(buyPrice('triCities', g)!).toBeGreaterThan(sellPrice('triCities', g));
    let h = s;
    const HOLD = holdSize(s.parts);
    expect(HOLD).toBe(6);
    expect(HOLD_SIZES).toEqual([6, 12, 24]);
    for (let k = 0; k < HOLD; k++) h = buyGood(h, RIVER, k % 2 ? 'corn' : 'bourbon');
    expect(canBuyGood(h, RIVER, 'corn')).toBe(false);
    // Salvage too waits for room: a crate the hold can't take stays in the river.
    expect(stow(h, 'cotton')).toHaveLength(HOLD);
  });

  it('camps below the rapids for salvage: whatever comes down a hand a piece, for the crew’s strength, no coal, and the slot’s gone', () => {
    const rng = new Rng(5);
    let s = goTo(goTo({ ...at('morning'), coal: 0, strength: 18 }, RIVER, 'jobs'), RIVER, 'job:salvage');
    s = proceed(s, RIVER);
    let pieces = 0, won = 0;
    for (let guard = 0; guard < 500 && currentStep(s, RIVER)?.type === 'encounter'; guard++) {
      const e = s.encounter!;
      if (e.outcome) {
        expect(['crate', ...HAZARDS]).toContain(e.def.id);
        pieces++;
        if (e.outcome === 'solved' && e.def.id === 'crate') won += e.def.worth!;
        s = leaveEncounter(s, RIVER);
      } else if (e.session.phase === 'hand') s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(e.session.round!, mySeatAt(e), e.session.config), e.session.config, rng) : null);
      else s = handDone(s, RIVER);
    }
    expect(pieces).toBe(SALVAGE_CRATES);
    expect(holdWorth(s.cargo)).toBe(won);
    expect(s.coal).toBe(0);
    expect(s.time).toBe('afternoon');
    expect(currentStep(s, RIVER)?.type).toBe('hub');
  });

  it('brings a mix down the rapids to the camp, crates and wreckage, different day to day', () => {
    const camp = RIVER.hubs!.triCities.options.find((o) => o.id === 'jobs')!.menu!.find((o) => o.id === 'job:salvage')!;
    const ids = (day: number) => optionSteps(camp, { ...at('morning'), mornings: day }).flatMap((x) => (x.type === 'encounter' ? [x.encounter.id] : []));
    const week = Array.from({ length: 7 }, (_, d) => ids(d + 2));
    expect(new Set(week.flat()).has('crate')).toBe(true);
    expect(week.flat().some((id) => id !== 'crate')).toBe(true);
    expect(new Set(week.map((w) => w.join())).size).toBeGreaterThan(1);
    // The same day, the same pieces (a reload).
    expect(ids(3)).toEqual(ids(3));
  });

  it('has Willie write down the tale of The River Marshall once, the second night at anchor', () => {
    const legend = (s: JourneyState) => {
      let st = goTo(s, RIVER, 'anchor');
      st = proceed(st, RIVER);
      const step = currentStep(st, RIVER);
      return step?.type === 'caption' && step.log?.some((e) => e.text.includes('The River Marshall')) ? step : null;
    };
    expect(legend(at('evening'))).toBeNull();
    const told = legend(at('evening', ['met:deckIntel']));
    expect(told?.lines[0].text).toBe('Willie is intently updating the First Mate’s log.');
    expect(legend(at('evening', ['met:deckIntel', 'told:riverMarshall']))).toBeNull();
  });

  it('reports only when asked at the deck game: a topic for each not asked tonight, and Pass or Deal', () => {
    const talk = RIVER_TALK.deckIntel as unknown as (c: object) => RoundScript;
    const ctx = (snags: number[], flags: string[] = []) => ({ hand: 1, pile: 0, seed: 1, fixed: [], day: 4, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey: { ...at('evening', ['met:triCities', ...flags]), snags: snags.map(jokerCard) } });
    // (Lines said once a voyage aside: the first night's word on buttons.)
    // Something broken aboard: Gus says where it goes, first. Then the questions.
    const broken = talk(ctx([TROUBLE.bustedBoiler])).deal!.filter((l) => !l.branch && !l.once);
    expect(broken[0].who).toBe('gus');
    const ask = talk(ctx([])).deal!.filter((l) => !l.branch && !l.once);
    expect(ask).toHaveLength(1);
    // (The topics by their buttons' words: the same three always.)
    const topic = (id: string) => t(`deck.topic.${id}`);
    expect(ask[0].replies?.map((r) => r.label)).toEqual([topic('engine'), topic('helm'), topic('toil'), 'Pass', 'Deal']);
    // Asked about the engine already tonight: that topic's gone.
    const later = talk(ctx([], ['said:ask:engine:4'])).deal!.filter((l) => !l.branch && !l.once);
    expect(later[0].replies?.map((r) => r.label)).not.toContain(topic('engine'));
  });

  it('has Gus answer for the engine in his mood: nervous at nothing, confident overhauled', () => {
    const talk = RIVER_TALK.deckIntel as unknown as (c: object) => RoundScript;
    const gusSays = (engine: 0 | 1 | 2) => {
      const journey = { ...at('evening', ['met:triCities']), parts: { ...at('evening').parts, engine } };
      const script = inMood(talk({ hand: 1, pile: 0, seed: 1, fixed: [], day: 4, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey }), journey.parts);
      return script.deal!.find((l) => l.id?.startsWith('answer:') && l.id.endsWith(':engine'))!;
    };
    // (In the file's words: his plain answer, and the nervous one in its place.)
    const engine = namedLine(readPlace(CUES.crew), 'engine');
    expect(gusSays(0).text).toBe((engine.alt as { nervous: string }).nervous);
    expect(gusSays(0).mood).toBe('nervous');
    expect(gusSays(1).text).toBe(engine.text);
    expect(gusSays(1).mood).toBeUndefined();
    expect(gusSays(2).mood).toBe('confident');
  });

  it('has Willie bring back gossip that’s true just now, a different line each night', () => {
    const ctx = (journey: JourneyState, day: number) => ({ hand: 1, pile: 0, seed: 1, fixed: [], day, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey });
    const broke = { ...at('evening', ['met:triCities', 'met:morning']), purse: 3, coal: 0, mornings: 6 };
    const lines = new Set(Array.from({ length: GOSSIP.length }, (_, day) => gossip(ctx(broke, day))));
    expect(lines.size).toBe(GOSSIP.length);
    // With the boiler and a full bunker, nothing about coal or the boiler.
    const flush = { ...broke, purse: 60, coal: 6, upgrades: ['boilerOverhaul'] };
    // (By its words, as Willie says them.)
    const crew = readPlace(CUES.crew);
    for (let day = 0; day < 6; day++) expect(['gossip coal price', 'gossip strike chest', 'gossip overhaul']).not.toContain(gossip(ctx(flush, day)));
  });

  it('lets you walk away from the depot and stay where you were', () => {
    let s = goTo(at('morning'), RIVER, 'depot');
    expect(currentStep(s, RIVER)).toMatchObject({ type: 'talk', talk: 'depotTalk' });
    s = choose(s, RIVER, 'leave');
    expect(currentStep(s, RIVER)?.type).toBe('hub');
    expect(s.time).toBe('morning');
  });
});

describe('Sandy', () => {
  const context = { hand: 2, pile: 20, seed: 9, day: 2, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey: newJourney(1, RIVER, RIVER_START), fixed: [] as { id: string; snag: number }[] };
  const sandy = RIVER_TALK.sandbar as unknown as (c: typeof context) => RoundScript;

  it('jokes only when you lose or fold a hand, never twice in a day, and says nothing once they run out', () => {
    expect(sandy({ ...context, hand: 2 }).verdict?.filter((l) => l.size === 'aside').every((l) => l.when === 'lost')).toBe(true);
    for (const attempt of [1, 2, 3]) {
      const said = [2, 3, 4, 5, 6, 7, 8].flatMap((hand) => {
        const talk = sandy({ ...context, attempt, hand });
        return (talk.verdict ?? []).filter((l) => l.size === 'aside').map((l) => String(l.text));
      });
      expect(new Set(said).size).toBe(said.length);
      expect(said.length).toBeLessThanOrEqual(QUIPS);
    }
  });

  it('has one-liners to tell', () => {
    // (Some one-liners: how many is the author's; the file says "aim for a dozen".)
    expect(QUIPS).toBeGreaterThan(0);
  });

  it('repeats its last morning once it has no more', () => {
    const open = [2, 3, 4, 5].map((attempt) => String(sandy({ ...context, hand: 1, attempt }).deal?.[0].text));
    // (The last of the file's mornings: there's one today.)
    const mornings = SANDY_TALK.script.sections.find((s) => s.moment === 'on the deal' && s.tags.length)!.lines.map((l) => l.beats.join('\n'));
    expect(open.at(-1)).toBe(mornings.at(-1));
    expect(open.at(-2)).toBe(open.at(-1));
  });

  it('asks a round before the third hand, in rotation, and calls last orders on the last', () => {
    const round = (attempt: number) => sandy({ ...context, hand: 3, attempt }).deal!;
    expect(round(1)[0].replies?.length).toBe(2);
    expect(round(1)[0].text).not.toEqual(round(2)[0].text);
    const lastCall = SANDY_TALK.script.sections.find((s) => s.moment === 'on the deal' && s.conditions.some((c) => c.name === 'last hand'))!.lines[0].beats.join('\n');
    expect(sandy({ ...context, hand: 4, attempt: 1 }).deal?.[0].text).toBe(lastCall);
  });
});

describe('a good supper', () => {
  const story: StoryDef = {
    days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'council', advice: [], trader: ['food'], coal: 0 }, { type: 'dawn' }, { type: 'caption', lines: [] }] }],
    stuckNight: [],
  };
  it('adds to tomorrow\'s Control as to its power, and lasts the day', () => {
    const s = newJourney(1, story, { purse: 100, coal: 2 });
    const before = controlToday(s);
    const fed = buy(s, story, 'food');
    expect(morningControl(fed)).toBe(morningControl(s) + 4);
    const next = castOff(fed, story);
    expect(controlToday(next)).toBe(before + 4);
  });

  it('makes the crew stronger the same day too, Power and Control, as a hire does; and richer at that evening\'s deck game', () => {
    const s = newJourney(1, story, { purse: 100, coal: 2 });
    const fed = buy(s, story, 'food');
    expect(fed.strength).toBeGreaterThan(s.strength);
    expect(controlToday(fed)).toBeGreaterThan(controlToday(s));
    expect(deckStack(fed)).toBeGreaterThan(deckStack(s));
  });
});

describe('hired hands', () => {
  const story: StoryDef = {
    days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'council', advice: [], trader: ['fireman', 'stove', 'cook'], coal: 0 }, { type: 'dawn' }, { type: 'dawn' }, { type: 'caption', lines: [] }] }],
    stuckNight: [],
  };
  const start = () => newJourney(1, story, { purse: 100, coal: 2 });
  const passDays = (s: JourneyState) => castOff(s, story);

  it('lasts the day and the next, then goes, unless re-hired', () => {
    let s = buy(start(), story, 'fireman');
    expect(s.strength).toBe(26);
    expect(deckCrew(s)).toEqual(['gus', 'willie', 'fireman']);
    s = passDays(setRehire(s, 'fireman', false));
    expect(s.crew).not.toContain('fireman');
    expect(s.hires).toEqual([]);
  });

  it('signs on again by default, for the wage', () => {
    const s = buy(start(), story, 'fireman');
    const purse = s.purse;
    const later = passDays(s);
    expect(later.crew).toContain('fireman');
    expect(later.hires[0].days).toBe(2);
    expect(later.purse).toBe(purse - 4 - 6 * 2);
  });

  it('wants a kitchen for the cook, who feeds everyone else', () => {
    let s = start();
    expect(canBuy(s, story, 'cook')).toBe(false);
    s = buy(s, story, 'stove');
    expect(s.parts.kitchen).toBe(1);
    s = buy(s, story, 'cook');
    // Her 2 buttons, and 2 more for each of the other three.
    expect(s.strength).toBe(18 + 2 + 6);
  });
});

describe('the climb', () => {
  const stage = { type: 'encounter', solved: [], failed: [], sweptBack: [{ type: 'caption', lines: [{ text: 'Swept back.' }] }, { type: 'nightfall' }], encounter: { id: 'molineChain', stake: 'strength', push: true, rules: { attrition: true }, rivals: [{ id: 'molineChain', ai: 'stubborn', money: 15, obstacle: true }], goal: { type: 'clear' }, hands: 60 } } as Step;
  const hub = { type: 'hub', hub: 'x' } as Step;
  const story: StoryDef = { days: [{ day: 1, place: 'davenport', steps: [{ type: 'dawn' }, stage, { type: 'caption', lines: [{ text: 'At the top.' }] }, hub] }], stuckNight: [], hubs: { x: { options: [], advice: () => null } } };

  const failPush = (s: JourneyState) => {
    const failed = structuredClone(s);
    failed.encounter!.outcome = 'failed';
    return leaveEncounter(failed, story);
  };

  it('burns a load a push, with the crew fresh each time, until the coal is gone', () => {
    let s = newJourney(1, story, { purse: 50, coal: 3 });
    expect(s.coal).toBe(2);
    expect(s.encounter?.session.seats[0].money).toBe(18);
    for (const left of [1, 0]) {
      s = pushAgain(failPush(s), story);
      expect(s.coal).toBe(left);
      expect(s.encounter?.session.seats[1].money).toBe(15);
    }
    s = failPush(s);
    expect(currentStep(s, story)).toMatchObject({ type: 'caption', lines: [{ text: 'Swept back.' }] });
    expect(proceed(s, story).time).toBe('evening');
  });

  it('lets you turn back with the coal that\'s left', () => {
    let s = failPush(newJourney(1, story, { purse: 50, coal: 3 }));
    expect(currentStep(s, story)?.type).toBe('fork');
    s = turnBack(s, story);
    expect(s.coal).toBe(2);
    expect(currentStep(s, story)).toMatchObject({ type: 'caption', lines: [{ text: 'Swept back.' }] });
  });

  it('has Willie write down a climb called off, as one swept back', () => {
    const tournament = RIVER.hubs!.triCities.options.find((o) => o.id === 'tournament')!;
    const steps = (typeof tournament.steps === 'function' ? tournament.steps(newJourney(1, RIVER, RIVER_START)) : tournament.steps) as Step[];
    const stage = steps.find((x): x is Extract<Step, { type: 'encounter' }> => x.type === 'encounter' && !!x.encounter.push)!;
    const logged = (back: Step[] | undefined) => (back ?? []).some((x) => x.type === 'caption' && x.log?.some((e) => e.kind === 'record'));
    expect(logged(stage.sweptBack)).toBe(true);
    expect(logged(stage.turnedBack)).toBe(true);
  });

  it('has Gus name a trouble aboard of an evening, and speak of them all when there\'s more than one', () => {
    const s = { ...newJourney(1, RIVER, RIVER_START), step: RIVER.days[0].steps.findIndex((x) => x.type === 'hub'), encounter: null, time: 'evening' as const, purse: 30 };
    const plank = TROUBLE.stoveInPlank;
    const one = RIVER.hubs!.triCities.advice({ ...s, snags: [jokerCard(plank)] });
    const two = RIVER.hubs!.triCities.advice({ ...s, snags: [jokerCard(plank), { ...jokerCard(plank), id: 'second' }] });
    const many = mapLines(readPlace(CUES.triCities), 'troubles aboard')[0];
    expect(one?.who).toBe('gus');
    expect(two?.who).toBe('gus');
    expect(two?.text).toEqual(many.text);
    expect(one?.text).not.toEqual(many.text);
  });

  it('doesn\'t nag about her strength (Gus doesn\'t press), and an overhaul doubles the work', () => {
    const s = { ...newJourney(1, RIVER, RIVER_START), step: RIVER.days[0].steps.findIndex((x) => x.type === 'hub'), encounter: null, flags: ['met:deckIntel'], mornings: 2, purse: 30 };
    expect(RIVER.hubs!.triCities.advice(s)?.who).not.toBe('gus');
    expect(shipStrength(['gus', 'lars', 'willie'], s.stations, { ...BOAT.parts, boiler: 2, engine: 2 })).toBe(30);
  });

  it('can only be worn down', () => {
    const rng = new Rng(4);
    let s = newSession(5, [{ id: 'captain', money: 40 }, { id: 'stage', ai: 'stubborn', money: 15, obstacle: true }], { ...STORY_CONFIG, attrition: true });
    for (let h = 0; h < 6 && s.phase !== 'over'; h++) {
      const before = s.seats[1].money;
      while (s.phase === 'hand') s = submit(s, s.seated.indexOf(0), s.round!.result?.rides ? { type: 'ride' } : captain(viewFor(s.round!, s.seated.indexOf(0), s.config), s.config, rng));
      expect(s.seats[1].money).toBeLessThanOrEqual(before);
      if (s.phase === 'handEnd') s = nextSessionHand(s);
    }
  });
});

describe('Gaylord, the Pilot Games and bingo', () => {
  const hub = RIVER.days[0].steps.findIndex((x) => x.type === 'hub');
  const at = (day: number, time: Slot = 'morning', flags = ['met:deckIntel']): JourneyState => ({ ...newJourney(4, RIVER, RIVER_START), step: hub, encounter: null, time, flags, mornings: day, coal: 6, purse: 60 });
  const ids = (s: JourneyState) => hubOptions(s, RIVER).map((o) => o.option.id);

  /** The Pilot Games from the draw, on a given day (the stretch up to the landing passed by). */
  const fromDraw = (s: JourneyState) => {
    const steps = hubOptions(s, RIVER).find((o) => o.option.id === 'tournament')!.option.steps as Step[];
    const [draw, , ...rest] = steps.slice(steps.findIndex((x) => x.type === 'draw'));
    return jumpTo(s, RIVER, [draw, ...rest]);
  };

  it('sits at noon for the Derry Belle every day from the first, besides the two winners, till he’s out of his contract', () => {
    for (const day of [2, 4, 20]) {
      const s = fromDraw(at(day));
      expect(s.finalists.map((f) => f.id)).toContain('gaylord');
      expect(s.finalists).toHaveLength(3);
    }
    const free = fromDraw(at(4, 'morning', ['met:deckIntel', 'passengers:inLaws']));
    expect(free.finalists.map((f) => f.id)).not.toContain('gaylord');
    expect(free.finalists).toHaveLength(2);
  });

  it('switches noon to bingo with Gaylord there: the talk’s answer sets the table, the winner takes the entries', () => {
    const talk = RIVER_TALK.noon as unknown as (c: object) => RoundScript;
    const ctx = (flags: string[]) => ({ hand: 1, pile: 0, seed: 1, fixed: [], day: 4, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey: { ...at(4, 'morning', flags), finalists: [{ id: 'gaylord', ai: 'gambler' }] } });
    // The first day, over the Flop (your hand's dealt, the Turn never comes); after, before the deal.
    const first = talk(ctx(['met:deckIntel']));
    expect(first.flop?.at(-1)?.replies?.[0].effect).toBe('bingo');
    expect(first.flop?.at(-1)?.mood).toBe('nervous');
    const later = talk(ctx(['met:deckIntel', 'met:bingo']));
    expect(later.flop).toBeUndefined();
    expect(later.deal?.at(-1)?.replies?.[0].effect).toBe('bingo');
    // To noon: the morning passed by, at Ellie's table, Gaylord at it; then her other game.
    let s = fromDraw(at(4));
    const steps = s.pending;
    s = jumpTo(s, RIVER, steps.slice(steps.findIndex((x) => x.type === 'encounter' && x.encounter.id === 'noon')));
    expect(s.encounter?.def.id).toBe('noon');
    const paid = s.purse;
    s = choose(s, RIVER, 'bingo');
    expect(currentStep(s, RIVER)?.type).toBe('bingo');
    const step = currentStep(s, RIVER);
    expect(bingoTable(s, step).map((p) => p.id)).toEqual(['captain', ...s.finalists.map((f) => f.id)]);
    expect(bingoTable(s, step).find((p) => p.id === 'gaylord')?.hopeless).toBe(true);
    // Won: everyone's entry (four of them), met at bingo (and the day it began), and on up the rapids.
    const won = bingoOver(s, RIVER, 'captain');
    expect(won.purse).toBe(paid + 4 * 20);
    expect(won.flags).toContain('met:bingo');
    expect(won.flags).toContain('bingoFrom:4');
    expect(currentStep(won, RIVER)?.type).not.toBe('bingo');
    expect(won.pending.some((x) => x.type === 'encounter' && x.encounter.id === 'molineChain')).toBe(true);
    // Lost: the day's over (the climb passed by).
    const other = s.finalists.find((f) => f.id !== 'gaylord')!.id;
    const lost = bingoOver(s, RIVER, other);
    expect(lost.purse).toBe(paid);
    expect(lost.pending.some((x) => x.type === 'encounter' && x.encounter.id === 'molineChain')).toBe(false);
    expect(lost.flags).not.toContain('gaylordFree');
    // His tenth day at it: he marks every call, the others can't win; and when he does, he's free, and noon's Snag again.
    const tenth = { ...s, mornings: 13, flags: [...s.flags, 'met:bingo', 'bingoFrom:4'] };
    const table = bingoTable(tenth, currentStep(tenth, RIVER));
    expect(table.find((p) => p.id === 'gaylord')).toEqual({ id: 'gaylord' });
    expect(table.filter((p) => p.id !== 'gaylord' && p.id !== 'captain').every((p) => p.hopeless)).toBe(true);
    const free = bingoOver(tenth, RIVER, 'gaylord');
    expect(free.flags).toContain('gaylordFree');
    expect(fromDraw(at(14, 'morning', free.flags)).finalists.map((f) => f.id)).not.toContain('gaylord');
    // The first visit, whatever the day: he's there.
    expect(fromDraw(at(15)).finalists.map((f) => f.id)).toContain('gaylord');
  });

  it('opens the Derry Belle of an evening once Gaylord has let slip about the in-laws, till they’re aboard', () => {
    expect(ids(at(4, 'evening', ['met:deckIntel', 'met:bingo']))).not.toContain('derryBelle');
    expect(ids(at(4, 'evening', ['met:deckIntel', 'met:bingo', 'said:inLaws']))).toContain('derryBelle');
    expect(ids(at(4, 'morning', ['met:deckIntel', 'met:bingo', 'said:inLaws']))).not.toContain('derryBelle');
    expect(ids(at(4, 'evening', ['met:deckIntel', 'said:inLaws', 'passengers:inLaws']))).not.toContain('derryBelle');
  });

  it('deals Trust and Charm aboard the Belle, for that table only, on the morning’s Power; none left on your side as it ends, and the question’s put', () => {
    let s = proceed(goTo(at(4, 'evening', ['met:deckIntel', 'met:bingo', 'said:inLaws']), RIVER, 'derryBelle'), RIVER);
    expect(s.encounter?.def.id).toBe('derryBelle');
    const me = s.encounter!.session.seats[0];
    expect(me.money).toBe(morningStrength(s));
    expect(me.jokers.map((j) => j.index).sort()).toEqual([29, 30]);
    const power = s.strength;
    // None left on your side as the game ends (even with Voss holding both): the question comes, Passengers among the answers.
    const talk = RIVER_TALK.derryBelle as unknown as (c: object) => RoundScript;
    const asked = (who: Record<string, number[]>, hand: number) => {
      const seats = s.encounter!.session.seats.map((p) => ({ ...p, jokers: (who[p.id] ?? []).map(jokerCard) }));
      const journey = { ...s, encounter: { ...s.encounter!, session: { ...s.encounter!.session, seats } } };
      return (talk({ hand, pile: 0, seed: 1, fixed: [], day: 4, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey }).verdict ?? []).find((l) => l.replies?.some((r) => r.label === 'Passengers'));
    };
    const verdict = asked({ voss: [29, 30] }, 6)!;
    expect(verdict.replies?.map((r) => r.label)).toEqual(['Good night', 'Passengers']);
    expect(asked({ morag: [29], finlay: [30] }, 6)).toBeDefined();
    // Not as it ends, or one still yours: no question.
    expect(asked({ morag: [29], finlay: [30] }, 2)).toBeUndefined();
    expect(asked({ morag: [29], captain: [30] }, 6)).toBeUndefined();
    // As each comes to someone, whoever has it has a word, each its own once an evening; nothing for Trust on Voss.
    const holding = (who: Record<string, number[]>) => {
      const seats = s.encounter!.session.seats.map((p) => ({ ...p, jokers: (who[p.id] ?? []).map(jokerCard) }));
      const journey = { ...s, encounter: { ...s.encounter!, session: { ...s.encounter!.session, seats } } };
      return talk({ hand: 2, pile: 0, seed: 1, fixed: [], day: 4, trips: false, lost: 0, foldedOut: false, met: true, attempt: 1, journey }).verdict ?? [];
    };
    expect(holding({ morag: [29], captain: [30] }).map((l) => l.who)).toEqual(['morag']);
    expect(holding({ finlay: [30], captain: [29] }).map((l) => l.who)).toEqual(['finlay']);
    expect(holding({ voss: [30], captain: [29] }).map((l) => l.who)).toEqual(['voss']);
    expect(holding({ voss: [29], captain: [30] })).toEqual([]);
    const said = holding({ morag: [29], finlay: [30] }).flatMap((l) => (l.once && l.size === 'aside' ? [l.once] : []));
    expect(said.length).toBe(2);
    expect(new Set(said).size).toBe(said.length);
    // Over with none on your side, they sort them out: Charm to Finlay, Trust to Morag; with one still yours, as they lie.
    const ended = (who: Record<string, number[]>) =>
      tableSnagsAfter({ ...s.encounter!, session: { ...s.encounter!.session, seats: s.encounter!.session.seats.map((p) => ({ ...p, jokers: (who[p.id] ?? []).map(jokerCard) })) } });
    expect(ended({ voss: [29, 30] })).toEqual({ 29: 'morag', 30: 'finlay' });
    expect(ended({ voss: [29], captain: [30] })).toEqual({ 29: 'voss', 30: 'captain' });
    // And kept for next time: another evening, Voss has his again, and you yours.
    const back = proceed(goTo({ ...at(5, 'evening', ['met:deckIntel', 'met:bingo', 'said:inLaws']), tableSnags: { derryBelle: { 29: 'voss' } } }, RIVER, 'derryBelle'), RIVER);
    const holds = (id: string) => back.encounter!.session.seats.find((p) => p.id === id)!.jokers.map((j) => j.index);
    expect(holds('voss')).toEqual([29]);
    expect(holds('captain')).toEqual([30]);
    // "Yes": the in-laws aboard, and Gaylord's free; the table's snags stay there, and the day's Power as it was.
    s = choose(s, RIVER, 'passengers');
    expect(s.flags).toContain('passengers:inLaws');
    expect(s.snags.map((j) => j.index)).not.toContain(29);
    expect(s.strength).toBe(power);
    expect(fromDraw(at(5, 'morning', s.flags)).finalists.map((f) => f.id)).not.toContain('gaylord');
  });

  /** In town: his ten days from the first bingo noon (day 3, here). */
  const inTown = ['met:deckIntel', 'bingoFrom:3'];
  it('has no breakfast with Gaylord: the Lunch Room feeds the crew', () => {
    for (const day of [3, 4, 12]) expect(ids(at(day, 'morning', inTown))).not.toContain('breakfast');
  });

  it('has her made fast at the Davenport landing for the Pilot Games, and still there, on the chart, if the day\'s lost', () => {
    let s = goTo(at(4), RIVER, 'tournament');
    // At noon everyone sits down with what the morning won: four entries, $20 (Ellie too).
    const noon = (hubOptions(at(4), RIVER).find((o) => o.option.id === 'tournament')!.option.steps as Step[]).find((x) => x.type === 'encounter' && x.encounter.id === 'noon');
    expect(noon?.type === 'encounter' && noon.encounter.entry).toBe(20);
    expect(noon?.type === 'encounter' && noon.encounter.rivals !== 'crew' && noon.encounter.rivals[0].money).toBe(20);
    // Moored there already (off screen): a moment on the map first, Willie writing, then the tables.
    expect(s.river?.t).toBe(0.6429);
    expect(s.moored).toBe('davenport landing');
    expect(currentStep(s, RIVER)?.type).toBe('shot');
    s = proceed(s, RIVER);
    expect(s.encounter?.def.id).toBe('morning');
    // Three tables of four: you and three at yours; the other two send their winners to noon (Gaylord besides).
    expect(s.mates).toHaveLength(3);
    expect(s.encounter?.session.seats).toHaveLength(4);
    expect(s.finalists).toHaveLength(3);
    expect(s.finalists.filter((f) => s.mates.some((m) => m.id === f.id))).toEqual([]);
    for (let k = 0; k < 600 && !s.encounter?.outcome; k++) {
      const e = s.encounter!;
      if (e.session.phase === 'hand') s = playEncounter(s, myMoveOwed(s) ? { type: 'fold' } : null);
      else s = handDone(s, RIVER);
    }
    expect(s.encounter?.outcome).toBe('failed');
    s = leaveEncounter(s, RIVER);
    // Back in town: on the chart at the Tri-Cities, made fast at the landing.
    expect(s.river).toEqual({ leg: 'chapter-1-upbound', t: 0.6429 });
    expect(s.moored).toBe('davenport landing');
    expect(s.place).toBe('triCities');
  });

  it('keeps the town on the chart, sailing from landing to landing', () => {
    // (Made fast at the Davenport levee, on the chart: as arriving leaves her.)
    const s = { ...at(4, 'evening', inTown), river: { leg: 'chapter-1-upbound', t: 0.6429 }, moored: 'mercantile' as const };
    expect(hubPlaces(RIVER.hubs!.triCities)).toEqual(expect.arrayContaining(['mercantile', 'bettendorf saloon', 'derry belle', 'coal depot', 'cattle ferry']));
    // Over to Bettendorf: a moment on the map while she sails, then the saloon's table, made fast there.
    const there = goTo(s, RIVER, 'bettendorf');
    expect(there.moored).toBe('bettendorf saloon');
    expect(currentStep(there, RIVER)).toMatchObject({ type: 'shot', seconds: SAIL_SECONDS });
  });

  it('never moves her unless the Captain orders it: in off the river she lies in the stream, berthed nowhere, and sails only when sent', () => {
    // Steamed up to the Tri-Cities: she arrives, and stays where she came in.
    const inStream = jumpTo({ ...at(1, 'evening', inTown), river: { leg: 'chapter-1-upbound', t: 0.6429 }, moored: undefined }, RIVER, [{ type: 'travel', coal: 0, to: 'triCities' }]);
    expect(inStream.place).toBe('triCities');
    expect(inStream.moored).toBeUndefined();
    // Ordered to anchor downstream: she sails there (a moment on the map), and lies there.
    const anchored = goTo(inStream, RIVER, 'anchor');
    expect(anchored.moored).toBe('anchorage');
    expect(currentStep(anchored, RIVER)).toMatchObject({ type: 'shot', seconds: SAIL_SECONDS });
    expect(anchored.placed).toBeUndefined();
  });

  it('puts her at the Davenport landing when the story takes her there from afar (a climb called off), and sails her once she\'s ordered on', () => {
    const back = jumpTo({ ...at(1, 'morning', inTown), river: { leg: 'chapter-1-upbound', t: 0.75 }, moored: undefined }, RIVER, [{ type: 'travel', coal: 0, to: 'triCities', moor: 'davenport landing' }]);
    expect(back.moored).toBe('davenport landing');
    expect(back.placed).toBe(true);
    const on = goTo(back, RIVER, 'depot');
    expect(on.moored).toBe('coal depot');
    expect(on.placed).toBeUndefined();
  });

  it('counts finishing a table ahead of him as beating him', () => {
    const s = goTo(at(4, 'evening', inTown), RIVER, 'bettendorf');
    expect(s.encounter?.session.seats.map((p) => p.id)).toContain('gaylord');
    expect(goTo(at(13, 'evening', inTown), RIVER, 'bettendorf').encounter?.session.seats.map((p) => p.id)).toEqual(expect.arrayContaining(['tripp']));
    const end = (mine: number, his: number) => {
      const rng = new Rng(1);
      let g = s;
      while (g.encounter!.session.phase === 'hand') {
        const c = g.encounter!;
        // (A high rollers' table now: facing a raise, match it.)
        const r = c.session.round!;
        g = playEncounter(g, myMoveOwed(g) ? (r.street === 3 ? { type: 'match' } : captain(viewFor(r, mySeatAt(c), c.session.config), c.session.config, rng)) : null);
      }
      g = structuredClone(g);
      g.encounter!.session.seats[0].money = mine;
      g.encounter!.session.seats.find((p) => p.id === 'gaylord')!.money = his;
      g.encounter!.session.hand = 6;
      return handDone(g, RIVER).flags;
    };
    expect(end(70, 40)).toContain('beatGaylord');
    expect(end(20, 40)).not.toContain('beatGaylord');
  });
});

describe('stations', () => {
  const crew = ['gus', 'lars', 'willie'];
  const home = { gus: 'engine', lars: 'furnace', willie: 'galley' } as const;
  const parts = BOAT.parts;

  it('makes the crew\'s strength from who stands where', () => {
    expect(shipStrength(crew, home, parts)).toBe(18);
    // A better engine doubles Gus's work.
    expect(shipStrength(crew, home, { ...parts, engine: 2 })).toBe(24);
    // Willie in the engine room halves it; Gus at the deck adds nothing.
    expect(shipStrength(crew, { gus: 'deck', lars: 'furnace', willie: 'engine' }, parts)).toBe(15);
    // Lars can't run an engine.
    expect(shipStrength(crew, { gus: 'furnace', lars: 'engine', willie: 'galley' }, parts)).toBe(9);
  });

  it('feeds everyone else as well as the best cook in the galley, once there\'s a kitchen', () => {
    expect(shipStrength(crew, home, { ...parts, kitchen: 1 })).toBe(20);
  });

  it('takes effect the next morning', () => {
    const story: StoryDef = { days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'caption', lines: [] }, { type: 'dawn' }, { type: 'caption', lines: [] }] }], stuckNight: [] };
    const s = setStation(newJourney(1, story, RIVER_START), 'gus', 'deck');
    expect(s.strength).toBe(18);
    expect(proceed(s, story).strength).toBe(12);
  });
});

describe('evenings', () => {
  it('end differently from one day to the next, in Willie\'s log (some days not at all)', () => {
    const step = RIVER.stuckNight.find((x) => x.type === 'encounter');
    if (step?.type !== 'encounter' || !step.log) throw new Error('No deck game, or no entries for it');
    const days = step.log.length;
    const written = (mornings: number) => {
      const s = { ...newJourney(1, RIVER, RIVER_START), mornings, pending: [step], encounter: null };
      const seated = jumpTo(s, RIVER, [step]);
      const done = { ...seated, encounter: { ...seated.encounter!, outcome: 'solved' as const } };
      return leaveEncounter(done, RIVER).log?.at(-1)?.text;
    };
    const entries = Array.from({ length: days }, (_, d) => written(d + 1));
    expect(new Set(entries).size).toBeGreaterThan(2);
    expect(written(1)).toBe(written(1 + days));
  });
});

describe('"I\'m good for it"', () => {
  // A table for money, one hand, a rival with plenty: what the house lends to deal you in, and what comes back.
  const table = (entry?: number): StoryDef => ({
    days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'encounter', solved: [], encounter: { id: 'test', stake: 'purse', rivals: [{ id: 'rival', ai: 'careful', money: 40 }], goal: { type: 'evening' }, hands: 1, ...(entry ? { entry } : {}) } }] }],
    stuckNight: [],
  });
  const seated = (purse: number, story: StoryDef) => jumpTo({ ...newJourney(3, story, RIVER_START), purse, step: 1 }, story, []);

  it('lends exactly what it takes to be dealt in, and nothing to whoever has it', () => {
    expect(seated(0, table(5)).encounter?.iou).toBe(5);
    expect(seated(2, table(5)).encounter?.iou).toBe(3);
    expect(seated(9, table(5)).encounter?.iou).toBeUndefined();
    // No entry: the first ante, and the same again for every snag carried.
    const broke = seated(0, table());
    expect(broke.encounter?.iou).toBe(1);
    expect(broke.encounter?.session.seats[0].money).toBe(1);
  });

  it('is repaid from the purse when the table\'s done, as far as it goes', () => {
    const story = table(5);
    for (let seed = 1; seed <= 12; seed++) {
      let s = jumpTo({ ...newJourney(seed, story, RIVER_START), purse: 0, step: 1 }, story, []);
      const rng = new Rng(seed);
      for (let guard = 0; guard < 200 && s.encounter && !s.encounter.outcome; guard++) {
        const e = s.encounter;
        if (e.session.phase === 'hand') s = playEncounter(s, myMoveOwed(s) ? captain(viewFor(e.session.round!, mySeatAt(e), e.session.config), e.session.config, rng) : null);
        else s = handDone(s, story);
      }
      const won = s.encounter!.session.seats[0].money;
      expect(s.purse, `seed ${seed}`).toBe(Math.max(0, won - 5));
    }
  });
});

describe('ways to be rid of snags at the Tri-Cities', () => {
  const at = (snags: number[], purse = 30) => {
    const s = newJourney(1, RIVER, RIVER_START);
    return { ...s, step: RIVER.days[0].steps.findIndex((x) => x.type === 'hub'), encounter: null, time: 'morning' as Slot, flags: ['met:deckIntel'], purse, snags: snags.map(jokerCard) };
  };

  it('has the yard mend what\'s broken on the boat at the Mercantile, for about a crate\'s worth, and nothing else', () => {
    const shop = (st: JourneyState) => goTo(st, RIVER, 'mercantile');
    expect(canBuy(shop(at([PAMPHLETS])), RIVER, 'repair')).toBe(false);
    // Mechanical and structural: the boat's troubles, not the crew's.
    expect(canBuy(shop(at([18, 19])), RIVER, 'repair')).toBe(false);
    const s = shop(at([PAMPHLETS, 19, TROUBLE.bustedBoiler]));
    const mended = buy(s, RIVER, 'repair');
    expect(mended.snags.map((j) => j.index)).toEqual([PAMPHLETS, 19]);
    expect(s.purse - mended.purse).toBe(10);
  });

  it('sells the engine overhaul at the Mercantile: the engine room\'s work doubled, from that morning on', () => {
    const shop = goTo(at([], 70), RIVER, 'mercantile');
    expect(canBuy(shop, RIVER, 'engineOverhaul')).toBe(true);
    const done = buy(shop, RIVER, 'engineOverhaul');
    expect(done.parts.engine).toBe(2);
    // Gus at the engine (rating 2): 6 more.
    expect(done.strength - shop.strength).toBe(6);
    expect(canBuy(done, RIVER, 'engineOverhaul')).toBe(false);
  });

  it('has the yard mend the trouble you pick, and not one that isn\'t its line', () => {
    const shop = goTo(at([TROUBLE.bustedBoiler, 19, 26]), RIVER, 'mercantile');
    expect(buy(shop, RIVER, 'repair', { snag: 26 }).snags.map((j) => j.index)).toEqual([TROUBLE.bustedBoiler, 19]);
    // The Broken Heart picked: the yard takes the first of its own instead.
    expect(buy(shop, RIVER, 'repair', { snag: 19 }).snags.map((j) => j.index)).toEqual([19, 26]);
  });

  it('lays the Mercantile out in shops, every ware in one of them', () => {
    const step = currentStep(goTo(at([]), RIVER, 'mercantile'), RIVER);
    expect(step?.type).toBe('council');
    if (step?.type !== 'council') return;
    expect(step.shops?.map((x) => x.id)).toEqual(['exchange', 'diner', 'chandlery']);
    expect(step.shops!.flatMap((x) => x.items).sort()).toEqual([...step.trader].sort());
  });

  it('makes Control of whoever stands at the deck, and the rudder: none there, none of it', () => {
    const s = at([]);
    expect(shipControl(s.crew, s.stations, s.parts)).toBe(0);
    const willieOnDeck = { ...s.stations, willie: 'deck' as const };
    expect(shipControl(s.crew, willieOnDeck, s.parts)).toBe(6);
    expect(shipControl(s.crew, willieOnDeck, { ...s.parts, rudder: 2 as const })).toBe(12);
  });

  it('prints the Tri-City Times: a headline a day that fits, the same for a reload, and the rapids report', () => {
    const day = (mornings: number) => levee({ ...at([]), mornings });
    expect(day(4)).toEqual(day(4));
    const heads = new Set(Array.from({ length: 8 }, (_, d) => day(d + 1).lead.head));
    expect(heads.size).toBeGreaterThan(3);
    // News is news: the Pilot Games make the paper whether Willie's told you of them or not.
    expect(Array.from({ length: 12 }, (_, d) => day(d + 1).lead.head)).toContain('Boats Line Up at Davenport');
    expect(day(5).briefs.at(-1)?.head).toBe('Spring Flow Wreckage');
  });

  it('hires no one over the counter: hands come aboard by the story', () => {
    expect(canBuy(goTo(at([], 70), RIVER, 'mercantile'), RIVER, 'fireman')).toBe(false);
  });

  it('lets Willie spend an afternoon handing out the strikers\' pamphlets, while you have them', () => {
    const ids = (st: JourneyState) => hubOptions(st, RIVER).map((o) => o.option.id);
    expect(ids(at([]))).not.toContain('pamphlets');
    const s = goTo(at([PAMPHLETS, STRIKE_BUTTON]), RIVER, 'pamphlets');
    expect(s.log?.at(-1)?.text).toMatch(/pamphlets/);
    // Read, and the afternoon's gone, and so are they.
    const after = proceed(s, RIVER);
    expect(after.snags.map((j) => j.index)).toEqual([STRIKE_BUTTON]);
    expect(after.time).toBe('afternoon');
  });

  it('brings the strike button to the deck game, where Lars sees to it', () => {
    expect(FIXABLE).toContain(STRIKE_BUTTON);
    expect(snagDef(STRIKE_BUTTON).fixer).toBe('lars');
    const deck = RIVER.stuckNight.find((x) => x.type === 'encounter')!;
    const s = jumpTo({ ...at([STRIKE_BUTTON, PAMPHLETS]), time: 'evening' }, RIVER, [deck]);
    // The button comes to the table; the pamphlets (nobody aboard's job) stay aside.
    expect(s.encounter!.session.seats[0].jokers.map((j) => j.index)).toEqual([STRIKE_BUTTON]);
  });
});

describe('nobody stays stuck', () => {
  it('faces what\'s left of the obstacle the next day', () => {
    const story: StoryDef = {
      days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'encounter', stuck: true, solved: [], encounter: { id: 'sandbar', stake: 'strength', rivals: [{ id: 'sandbar', ai: 'stubborn', money: 20, obstacle: true }], goal: { type: 'clear' }, hands: 4 } }] }],
      stuckNight: [{ type: 'caption', lines: [] }],
    };
    const s = structuredClone(newJourney(1, story, RIVER_START));
    s.encounter!.session.seats[1].money = 7;
    s.encounter!.outcome = 'failed';
    const next = proceed(leaveEncounter(s, story), story);
    expect(next.encounter?.session.seats[1].money).toBe(7);
    expect(next.encounter?.def.hands).toBe(8);
  });

  it('never pulls you off: a day stuck is a night aboard and another try, for as long as it takes', () => {
    const story: StoryDef = {
      days: [{ day: 1, place: 'muscatine', steps: [{ type: 'dawn' }, { type: 'encounter', stuck: true, solved: [], encounter: { id: 'sandbar', stake: 'strength', rivals: [{ id: 'sandbar', ai: 'stubborn', money: 20, obstacle: true }], goal: { type: 'clear' }, hands: 4 } }] }],
      stuckNight: [{ type: 'caption', lines: [] }],
    };
    let s = newJourney(1, story, RIVER_START);
    for (let k = 1; k <= 4; k++) {
      const failed = structuredClone(s);
      failed.encounter!.outcome = 'failed';
      s = proceed(leaveEncounter(failed, story), story);
      expect(s.encounter?.def.id).toBe('sandbar');
      expect(s.mornings).toBe(k + 1);
    }
  });
});

describe('a pilot at the wheel (Callie on the Long Reach)', () => {
  const plain = (): JourneyState => newJourney(1, RIVER, RIVER_START);
  const helm = (s: JourneyState): JourneyState => ({ ...s, parts: { ...s.parts, rudder: 2 } });

  it('comes in as she always did with nothing done to the boat', () => {
    expect(controlToday(plain())).toBe(0);
    expect(pilotStack(plain(), ELLIE_PILOT)).toBe(ELLIE_PILOT.base);
  });

  it('is worth more at a better helm, more again with a hand on deck and a supper inside them, and nothing to her the boiler or the engine', () => {
    const helmed = helm(plain());
    const deck = setStation(helmed, 'willie', 'deck');
    const supped = { ...deck, fed: 4 };
    const [a, b, c] = [pilotStack(helmed, ELLIE_PILOT), pilotStack(deck, ELLIE_PILOT), pilotStack(supped, ELLIE_PILOT)];
    expect(a).toBeGreaterThan(pilotStack(plain(), ELLIE_PILOT));
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    // (The deck is hers to read: each point of Control worth more to her than to the boat.)
    expect(b - a).toBeGreaterThan(controlToday(deck) - controlToday(helmed));
    const fitted = { ...supped, parts: { ...supped.parts, boiler: 2 as const, engine: 2 as const } };
    expect(pilotStack(fitted, ELLIE_PILOT)).toBe(c);
    expect(morningStrength(fitted)).toBeGreaterThan(morningStrength(supped));
  });
});

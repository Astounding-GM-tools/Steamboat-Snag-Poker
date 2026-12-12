import { describe, expect, it } from 'vitest';
import { jokerCard } from './cards';
import { chooseAction, viewFor } from './ai';
import { DEFAULT_CONFIG } from './config';
import { Rng } from './rng';
import { baseAnte } from './pot';
import { RAISE_ANTES, canRaise, createRound, feeFor, forfeitFor, roundLeft, isAnswering, resolveStreet, rideOn, type Action, type RoundOptions, type RoundPlayer, type RoundState } from './round';
import { HIGH_ROLLERS_FEES, highRollersResult, mySeat, newHighRollers, nextHighRollersHand, placings, playHighRollers } from './highrollers';

const config = DEFAULT_CONFIG;
const stand: Action = { type: 'draw', cardIds: [] };
const players = (n: number, jokers: number[] = []) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, jokers: Array.from({ length: jokers[i] ?? 0 }, (_, k) => jokerCard(i * 3 + k)) }));
const ids = (round: RoundState) => round.seats.map((s) => s.hand.map((c) => c.id).sort());

/** A hand at a table with High Rollers' fees, the deck arranged (or shuffled). */
const table = (month: number, seated: RoundPlayer[], first: number, arranged?: string[], options: RoundOptions = {}) =>
  createRound(month, seated, [], config, new Rng(1), { first, arranged, feeDivisors: HIGH_ROLLERS_FEES, ...options });

// The Flop, then three rounds of hole cards from the first seat (here seat 1), then the rest.
const order = ['As', 'Kd', '2c', /* hole cards, seats 1 2 3 0 */ 'Qh', 'Jh', 'Th', '9h', 'Qs', 'Js', 'Ts', '9s', 'Qc', 'Jc', 'Tc', '9c', /* draws and streets */ '8h', '8s', '7c', '6d'];

describe('a hand at a table of four', () => {
  it('deals the Flop, then three cards each round the table from the first seat; everyone antes', () => {
    const round = table(1, players(4), 1, order);
    expect(round.community.map((c) => c.id)).toEqual(['As', 'Kd', '2c']);
    expect(ids(round)).toEqual([
      ['9c', '9h', '9s'],
      ['Qc', 'Qh', 'Qs'],
      ['Jc', 'Jh', 'Js'],
      ['Tc', 'Th', 'Ts'],
    ]);
    expect(round.bets).toEqual([1, 1, 1, 1]);
  });

  it('swaps draw their replacements in seat order: who acts first gets the first cards', () => {
    const round = table(1, players(4), 1, order);
    // Seats 0 and 2 each swap one card; seat 2 acts before seat 0 (order 1 2 3 0), so it gets the 8h.
    resolveStreet(round, [{ type: 'draw', cardIds: ['9h'] }, stand, { type: 'draw', cardIds: ['Jh'] }, stand], config);
    expect(round.seats[2].hand.map((c) => c.id)).toContain('8h');
    expect(round.seats[0].hand.map((c) => c.id)).toContain('8s');
    expect(round.community.at(-1)!.id).toBe('7c'); // then the Turn
    // The fee to see the Turn, plus a swap.
    expect(round.bets[2]).toBe(1 + feeFor(round, config, 1) + 1);
  });

  it('a replacement takes the place of the card it replaces', () => {
    const round = table(1, players(4), 0, order.slice(0, 3).concat('9h', 'Qh', 'Jh', 'Th', '9s', 'Qs', 'Js', 'Ts', '9c', 'Qc', 'Jc', 'Tc', '8h', '8s', '7c', '6d'));
    resolveStreet(round, [{ type: 'draw', cardIds: ['9c', '9h'] }, stand, stand, stand], config);
    expect(round.seats[0].hand.map((c) => c.id)).toEqual(['8h', '9s', '8s']);
  });

  it('a dead-level showdown lets the pot ride: nothing settled, the snags staked, the antes in again', () => {
    const snagged = players(2, [1, 1]);
    // Both play the same pair of aces with the same kickers: one of them a snag each, so both stake it.
    const round = createRound(1, snagged, [], config, new Rng(1), { arranged: ['As', 'Kd', 'Qc', '2h', '2s', '3h', '3s', '4h', '4s', '8h', '9h'] });
    round.bets = [5, 5];
    const hand = (s: number) => round.seats[s].hand.map((c) => c.id);
    resolveStreet(round, [stand, stand], config);
    resolveStreet(round, [stand, stand], config);
    resolveStreet(round, [{ type: 'compose', cardIds: [hand(0)[0]], jokers: 1 }, { type: 'compose', cardIds: [hand(1)[0]], jokers: 1 }], config);
    expect(round.result?.rides).toBe(true);
    const pot = round.bets[0] + round.bets[1];
    expect(round.result?.share).toEqual([0, 0]);
    rideOn(round, config);
    expect(round.result).toBeNull();
    expect(round.part).toBe(1);
    expect(round.staked?.length).toBe(2);
    expect(round.seats.map((s) => s.jokers.length)).toEqual([0, 0]);
    expect(round.seats.map((s) => s.hand.length)).toEqual([3, 3]);
    expect(round.community.length).toBe(3);
    expect(round.bets[0] + round.bets[1]).toBeGreaterThan(pot);
  });

  it('folding from a riding pot is losing: the pot to the other, the snags to the one who folded', () => {
    const round = createRound(1, players(2, [1, 1]), [], config, new Rng(2), { arranged: ['As', 'Kd', 'Qc', '2h', '2s', '3h', '3s', '4h', '4s', '8h', '9h'] });
    const hand = (s: number) => round.seats[s].hand.map((c) => c.id);
    resolveStreet(round, [stand, stand], config);
    resolveStreet(round, [stand, stand], config);
    resolveStreet(round, [{ type: 'compose', cardIds: [hand(0)[0]], jokers: 1 }, { type: 'compose', cardIds: [hand(1)[0]], jokers: 1 }], config);
    rideOn(round, config);
    resolveStreet(round, [{ type: 'fold' }, stand], config);
    expect(round.result?.winners).toEqual([1]);
    expect(round.result?.byFolds).toBe(true);
    expect(round.result?.weakest).toBe(0);
    expect(round.seats[0].jokers.length).toBe(2);
    expect(round.seats[1].jokers.length).toBe(0);
  });

  it('folded seats stay out of the hand; the last one in takes the pot', () => {
    const round = table(3, players(4), 0, order);
    resolveStreet(round, [{ type: 'fold' }, stand, { type: 'fold' }, stand], config);
    expect(round.seats.map((s) => s.folded)).toEqual([true, false, true, false]);
    expect(round.result).toBeNull();
    resolveStreet(round, [null, { type: 'fold' }, null, stand], config);
    const res = round.result!;
    expect(res.byFolds).toBe(true);
    expect(res.winners).toEqual([3]);
    expect(res.share[3]).toBe(res.pot);
  });

  it('when the folds leave one seat in, the hand ends there: nobody else\'s swap is made or paid for', () => {
    const round = table(3, players(4), 0, order);
    const before = [...round.bets];
    resolveStreet(round, [{ type: 'fold' }, { type: 'draw', cardIds: ['Jh'] }, { type: 'fold' }, { type: 'fold' }], config);
    expect(round.result!.winners).toEqual([1]);
    expect(round.bets).toEqual(before);
    expect(round.seats[1].hand.map((c) => c.id)).toContain('Jh'); // (seat 1: the jacks)
  });

  it('everyone still in folding at once: moves go in seat order, so the last had only to stay', () => {
    const round = table(4, players(3), 1, order);
    resolveStreet(round, [{ type: 'fold' }, { type: 'fold' }, { type: 'fold' }], config);
    const res = round.result!;
    expect(res.byFolds).toBe(true);
    expect(res.winners).toEqual([0]);
    expect(round.seats[0].folded).toBe(false);
    expect(res.share[0]).toBe(res.pot);
  });

  it('at the showdown the best hand takes the pot, and the snags go to the weakest hand still in', () => {
    // Three of a kind in every hand (queens, jacks, tens, nines); a board that never pairs (7c, then 6d).
    const unpaired = [...order.slice(0, 15), '7c', '6d'];
    const round = table(1, players(4, [0, 1, 0, 1]), 1, unpaired);
    resolveStreet(round, [stand, stand, stand, stand], config);
    resolveStreet(round, [stand, stand, stand, stand], config);
    const before = [...round.bets];
    // The River: the queens play a snag with their trips; the tens play theirs too; the nines are weakest.
    resolveStreet(
      round,
      [
        { type: 'compose', cardIds: ['9h', '9s', '9c'], jokers: 0 },
        { type: 'compose', cardIds: ['Qh', 'Qs', 'Qc'], jokers: 1 },
        { type: 'compose', cardIds: ['Jh', 'Js', 'Jc'], jokers: 0 },
        { type: 'compose', cardIds: ['Th', 'Ts', 'Tc'], jokers: 1 },
      ],
      config,
    );
    const res = round.result!;
    expect(res.winners).toEqual([1]);
    expect(res.weakest).toBe(0);
    expect(res.dumped.map((j) => j.id)).toEqual([jokerCard(3).id]); // the winner's snag
    expect(round.seats[0].jokers.map((j) => j.id)).toEqual([jokerCard(3).id]);
    expect(round.seats[3].jokers).toHaveLength(1); // a loser keeps its own…
    expect(round.bets[3] - before[3]).toBe(config.jokerForfeit); // …and has paid for it, into the pot
    expect(round.bets[1] - before[1]).toBe(config.jokerForfeit); // (as the winner did, and takes back)
    expect(res.share[1]).toBe(res.pot);
  });
});

describe('the forfeit of the snags in a hand', () => {
  const unpaired = [...order.slice(0, 15), '7c', '6d'];
  const toRiver = (seated: RoundPlayer[], cfg = config, options: RoundOptions = {}) => {
    const round = createRound(1, seated, [], cfg, new Rng(1), { first: 1, arranged: unpaired, feeDivisors: HIGH_ROLLERS_FEES, ...options });
    resolveStreet(round, [stand, stand, stand, stand], cfg);
    resolveStreet(round, [stand, stand, stand, stand], cfg);
    return round;
  };
  const river = (snags: number[], raise: boolean[] = []) =>
    (['9', 'Q', 'J', 'T'] as const).map((r, seat) => ({ type: 'compose' as const, cardIds: [`${r}h`, `${r}s`, `${r}c`], jokers: snags[seat], raise: raise[seat] ?? false }));

  it('staked with the hand: it goes into the pot as the hand is laid, so much a snag', () => {
    const round = toRiver(players(4, [0, 0, 0, 2]));
    const staged = forfeitFor(round, 3, 2, config);
    expect(staged).toBeGreaterThan(0);
    expect(forfeitFor(round, 3, 1, config)).toBeLessThan(staged); // a snag fewer, less at stake
    expect(forfeitFor(round, 3, 0, config)).toBe(0); // none, nothing
    const before = [...round.bets];
    resolveStreet(round, river([0, 0, 0, 2]), config);
    expect(round.bets[3] - before[3]).toBe(staged);
    expect(round.result!.winners).not.toContain(3);
    expect(round.result!.share[3]).toBe(0); // lost
  });

  it('a snag that costs nothing stakes nothing', () => {
    const free = { ...config, jokerForfeit: 0 };
    const round = toRiver(players(4, [0, 0, 0, 2]), free);
    expect(forfeitFor(round, 3, 2, free)).toBe(0);
  });

  it('no more than is left in the purse', () => {
    const round = toRiver(players(4, [0, 0, 0, 2]).map((p, i) => ({ ...p, money: i === 3 ? 6 : 100 })));
    const staged = forfeitFor(round, 3, 2, config);
    expect(staged).toBe(roundLeft(round, 3));
    expect(staged).toBeLessThan(2 * config.jokerForfeit);
    resolveStreet(round, river([0, 0, 0, 2]), config);
    expect(roundLeft(round, 3)).toBe(0);
  });

  it('the bet stands: folding to a raise after laying a hand with snags, the stake stays in the pot', () => {
    const round = toRiver(players(4, [0, 0, 0, 1]), config, { raising: true });
    const before = [...round.bets];
    resolveStreet(round, river([0, 0, 0, 1], [true]), config);
    resolveStreet(round, [null, { type: 'match' }, { type: 'match' }, { type: 'fold' }], config);
    expect(round.bets[3] - before[3]).toBe(config.jokerForfeit);
    expect(round.result!.share[3]).toBe(0);
    expect(round.result!.share.reduce((a, b) => a + b, 0)).toBe(round.result!.pot);
  });

  it('no raising on credit: with nothing of your own left (all in, or the snags\' stake took the last of it), match a raise but start none', () => {
    const purses = (left: number) => players(4, [0, 0, 0, 1]).map((p, i) => ({ ...p, money: i === 3 ? left : 100 }));
    // What seat 3 has put in by the River, so its purse can be cut to just that.
    const spent = toRiver(purses(100), config, { raising: true }).bets[3];
    const broke = toRiver(purses(spent), config, { raising: true });
    expect(roundLeft(broke, 3)).toBe(0);
    expect(canRaise(broke, 3, 0, config)).toBe(false);
    expect(() => resolveStreet(broke, river([0, 0, 0, 0], [false, false, false, true]), config)).toThrow();
    const staked = toRiver(purses(spent + config.jokerForfeit), config, { raising: true });
    expect(canRaise(staked, 3, 0, config)).toBe(true);
    expect(canRaise(staked, 3, 1, config)).toBe(false); // the snag's stake takes the last of it
    // All in, still in: a raise from someone else is matched for nothing more.
    resolveStreet(broke, river([0, 0, 0, 0], [true]), config);
    const before = broke.bets[3];
    resolveStreet(broke, [null, { type: 'match' }, { type: 'match' }, { type: 'match' }], config);
    expect(broke.bets[3]).toBe(before);
    expect(broke.seats[3].folded).toBe(false);
  });

  it('a dead-level showdown: the riders\' stakes ride with the pot', () => {
    const round = createRound(1, players(2, [1, 1]), [], config, new Rng(1), { arranged: ['As', 'Kd', 'Qc', '2h', '2s', '3h', '3s', '4h', '4s', '8h', '9h'] });
    const hand = (s: number) => round.seats[s].hand.map((c) => c.id);
    resolveStreet(round, [stand, stand], config);
    resolveStreet(round, [stand, stand], config);
    const before = round.bets[0] + round.bets[1];
    resolveStreet(round, [{ type: 'compose', cardIds: [hand(0)[0]], jokers: 1 }, { type: 'compose', cardIds: [hand(1)[0]], jokers: 1 }], config);
    expect(round.result?.rides).toBe(true);
    expect(round.bets[0] + round.bets[1]).toBe(before + 2 * config.jokerForfeit);
    const riding = round.bets[0] + round.bets[1];
    rideOn(round, config);
    expect(round.bets[0] + round.bets[1]).toBeGreaterThanOrEqual(riding);
  });
});

describe('the River raise', () => {
  const unpaired = [...order.slice(0, 15), '7c', '6d'];
  const trips = (seat: number, raise = false) => {
    const ranks = ['9', 'Q', 'J', 'T'][seat];
    return { type: 'compose' as const, cardIds: [`${ranks}h`, `${ranks}s`, `${ranks}c`], jokers: 0, raise };
  };
  /** To the River, everyone standing pat. */
  const toRiver = (stakes = 1) => {
    const round = table(1, players(4), 1, unpaired, { raising: true, stakes });
    resolveStreet(round, [stand, stand, stand, stand], config);
    resolveStreet(round, [stand, stand, stand, stand], config);
    return round;
  };

  it('a raise is answered before the showdown: the rest match it or fold', () => {
    const round = toRiver();
    const before = [...round.bets];
    resolveStreet(round, [trips(0), trips(1, true), trips(2), trips(3)], config);
    expect(round.result).toBeNull();
    expect(round.street).toBe(3);
    expect(round.bets[1]).toBe(before[1] + round.raise);
    expect([0, 1, 2, 3].map((i) => isAnswering(round, i))).toEqual([true, false, true, true]);
    resolveStreet(round, [{ type: 'match' }, null, { type: 'fold' }, { type: 'match' }], config);
    const res = round.result!;
    expect(round.seats[2].folded).toBe(true);
    expect(round.bets[0]).toBe(before[0] + round.raise);
    expect(round.bets[2]).toBe(before[2]);
    expect(res.winners).toEqual([1]); // the queens
    expect(res.pot).toBe(before.reduce((a, b) => a + b, 0) + 3 * round.raise);
  });

  it('raises made at the same moment do not stack: each raiser is in once, and the rest owe one raise', () => {
    const round = toRiver();
    const before = [...round.bets];
    resolveStreet(round, [trips(0, true), trips(1, true), trips(2), trips(3)], config);
    expect([0, 1, 2, 3].map((i) => isAnswering(round, i))).toEqual([false, false, true, true]);
    resolveStreet(round, [null, null, { type: 'match' }, { type: 'match' }], config);
    expect(round.bets.map((b, i) => b - before[i])).toEqual([round.raise, round.raise, round.raise, round.raise]);
  });

  it('when everyone else folds to a raise, the raiser takes the pot unseen', () => {
    const round = toRiver();
    resolveStreet(round, [trips(0, true), trips(1), trips(2), trips(3)], config);
    resolveStreet(round, [null, { type: 'fold' }, { type: 'fold' }, { type: 'fold' }], config);
    expect(round.result!.byFolds).toBe(true);
    expect(round.result!.winners).toEqual([0]); // the nines, never shown
  });

  it('with no raise, the River goes straight to the showdown', () => {
    const round = toRiver();
    resolveStreet(round, [trips(0), trips(1), trips(2), trips(3)], config);
    expect(round.result!.winners).toEqual([1]);
  });

  it('nobody pays more than they have: short of the price, a captain is all in and stays in the hand', () => {
    // Hand 30: the ante is 10, the Turn 5 more, the River 20, the raise 30; the queens have 12.
    const purses = [100, 12, 100, 100];
    const round = table(30, players(4).map((p, i) => ({ ...p, money: purses[i] })), 1, unpaired, { raising: true });
    resolveStreet(round, [stand, stand, stand, stand], config);
    resolveStreet(round, [stand, stand, stand, stand], config);
    resolveStreet(round, [trips(0, true), trips(1), trips(2), trips(3)], config);
    resolveStreet(round, [null, { type: 'match' }, { type: 'match' }, { type: 'match' }], config);
    expect(round.bets[1]).toBe(12); // everything, and no more
    expect(round.seats[1].folded).toBe(false);
    const res = round.result!;
    expect(res.winners).toEqual([1]); // the queens, all in, take the pot
    // The pot holds only real money: what everyone actually put in.
    expect(res.pot).toBe(round.bets.reduce((a, b) => a + b, 0));
    expect(res.share[1]).toBe(res.pot);
  });

  it('the stakes multiply the ante, the fees and the raise, and so the snags\' upkeep (the ante again, each)', () => {
    const plain = table(30, players(4, [1]), 0, undefined, { raising: true });
    const doubled = table(30, players(4, [1]), 0, undefined, { raising: true, stakes: 2 });
    const ante = baseAnte(config, 30);
    expect(doubled.bets[1] - plain.bets[1]).toBe(ante); // no snags: twice the ante
    expect(doubled.bets[0] - plain.bets[0]).toBe(2 * ante); // one snag: its upkeep, the ante again, doubled with it
    expect(doubled.raise).toBe(2 * plain.raise);
    expect(feeFor(doubled, config, 2)).toBe(2 * feeFor(plain, config, 2));
  });
});

describe('High Rollers', () => {
  /** Plays a table through, you as a careful captain (who never raises, and matches a raise). */
  const playThrough = (seed: number) => {
    let g = newHighRollers(seed);
    const rng = new Rng(seed * 7);
    const total = g.players.reduce((a, p) => a + p.money, 0);
    let firstOut = -1;
    let hands = 0;
    for (let guard = 0; g.phase !== 'over' && guard < 600; guard++) {
      if (g.phase === 'handEnd') {
        g = nextHighRollersHand(g);
        continue;
      }
      if (g.round!.result?.rides) {
        g = playHighRollers(g, { type: 'ride' });
        continue;
      }
      const round = g.round!;
      const seat = mySeat(g);
      const out = seat < 0 || round.seats[seat].folded || (round.street === 3 && !isAnswering(round, seat));
      const mine = out ? null : round.street === 3 ? ({ type: 'match' } as const) : chooseAction('careful', viewFor(round, seat, g.config), g.config, rng);
      g = playHighRollers(g, mine);
      if (g.round!.result && !g.round!.result.rides) {
        hands++;
        if (firstOut < 0 && g.players.some((p) => p.out)) firstOut = hands;
      }
    }
    return { g, total, firstOut, hands };
  };

  it('plays until the first captain is broke, then The Last Hand, and no money is made or lost along the way', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const { g, total, firstOut, hands } = playThrough(seed);
      expect(g.phase).toBe('over');
      // One hand can clear the table: then there's nobody left for The Last Hand.
      if (g.players.filter((p) => !p.out).length > 1) expect(g.lastHand).toBe(true);
      // The Last Hand is the one after the first knockout (unless that left one captain alone).
      if (g.players.filter((p) => !p.out).length > 0 && firstOut < hands) expect(hands).toBe(firstOut + 1);
      expect(g.players.reduce((a, p) => a + p.money, 0)).toBe(total);
      expect(placings(g)).toHaveLength(4);
    }
  });

  it('places those standing by purse, then the broke, latest out first; your score is what you walk away with', () => {
    const { g } = playThrough(3);
    const order = placings(g);
    const standing = order.filter((p) => !p.out);
    expect(standing.map((p) => p.money)).toEqual([...standing.map((p) => p.money)].sort((a, b) => b - a));
    expect(order.slice(standing.length).every((p) => p.out)).toBe(true);
    const res = highRollersResult(g);
    const you = g.players.find((p) => p.ai === null)!;
    expect(res.placings[res.place].id).toBe(you.id);
    expect(res.score).toBe(you.out ? 0 : you.money);
  });

  it('The Last Hand plays for double stakes', () => {
    let { g } = { g: newHighRollers(2) };
    g.lastHand = true;
    g.phase = 'handEnd';
    g = nextHighRollersHand(g);
    expect(g.round!.stakes).toBe(2);
    expect(g.round!.raise).toBe(2 * RAISE_ANTES * baseAnte(g.config, g.hand));
  });
});

import { describe, expect, it } from 'vitest';
import { legalActions } from './round';
import { Rng } from './rng';
import { DEFAULT_CONFIG } from './config';
import { jokerCard } from './cards';
import { newSession, nextSessionHand, playOn, submit, waitingFor, type TableSession } from './session';

const players = [
  { id: 'captain' },
  { id: 'ellie' },
  { id: 'walrus', ai: 'shark' as const },
];

/** Every person owed a move makes a random legal one, until the hand is over. */
function playHand(s: TableSession, rng: Rng): TableSession {
  while (s.phase === 'hand') {
    const owed = waitingFor(s);
    if (!owed.length) throw new Error('Nobody to move, and the hand not over');
    s = submit(s, owed[0], rng.pick(legalActions(s.round!, owed[0])));
  }
  return s;
}

describe('a table session of people and AIs', () => {
  it('collects every person\'s move before the street resolves; the AIs move as it does', () => {
    let s = newSession(5, players);
    expect(waitingFor(s).sort()).toEqual([0, 1].map((i) => s.seated.indexOf(i)).sort());
    const first = waitingFor(s)[0];
    s = submit(s, first, { type: 'draw', cardIds: [] });
    // Still waiting for the other person: nothing has resolved.
    expect(s.round!.history).toHaveLength(0);
    expect(waitingFor(s)).toHaveLength(1);
    s = submit(s, waitingFor(s)[0], { type: 'draw', cardIds: [] });
    expect(s.round!.history).toHaveLength(1);
    // Every seat moved, the AI's included.
    expect(s.round!.history[0].actions.every((a) => a !== null)).toBe(true);
  });

  it('refuses a move from a seat that owes none, or an illegal one', () => {
    const s = newSession(5, players);
    const ai = s.seated.indexOf(2);
    expect(() => submit(s, ai, { type: 'draw', cardIds: [] })).toThrow();
    expect(() => submit(s, waitingFor(s)[0], { type: 'compose', cardIds: [], jokers: 0 })).toThrow();
  });

  it('plays hand after hand, no money made or lost, until one captain is left with money', () => {
    let s = newSession(9, players, undefined, 20);
    const rng = new Rng(4);
    const total = s.seats.reduce((a, p) => a + p.money, 0);
    for (let guard = 0; s.phase !== 'over' && guard < 200; guard++) {
      s = playHand(s, rng);
      expect(s.seats.reduce((a, p) => a + p.money, 0)).toBe(total);
      if (s.phase === 'handEnd') s = nextSessionHand(s);
    }
    expect(s.phase).toBe('over');
    expect(s.seats.filter((p) => !p.out)).toHaveLength(1);
  });

  it('is plain data: a session survives a trip through JSON', () => {
    const s = newSession(5, players);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
});

describe('an ally at an attrition table', () => {
  it('when either of the Captain\'s side wins, the winner takes the other\'s stake as well as their own; only the obstacle\'s go down the river', () => {
    const config = { ...DEFAULT_CONFIG, attrition: true };
    let sideWon = 0;
    let chainWon = 0;
    let carried = 0;
    for (let seed = 1; seed <= 40 && (sideWon < 3 || !chainWon || !carried); seed++) {
      const rng = new Rng(seed);
      let s = newSession(seed, [{ id: 'captain', money: 40 }, { id: 'ellie', ai: 'swashbuckler', money: 40, ally: true }, { id: 'chain', ai: 'griefer', money: 40, obstacle: true }], config);
      for (let hand = 0; hand < 6 && s.phase !== 'over'; hand++) {
        const before = s.seats.map((p) => p.money);
        while (s.phase === 'hand') {
          const owed = waitingFor(s);
          s = owed.length ? submit(s, owed[0], rng.pick(legalActions(s.round!, owed[0]))) : playOn(s);
        }
        const [captain, ellie, chain] = s.seats.map((p, i) => p.money - before[i]);
        const winners = s.round!.result!.winners.map((k) => s.seats[s.seated[k]].id);
        if (winners.includes('captain') || winners.includes('ellie')) {
          // (The side loses nothing between them, and whoever of it won is the richer by the other's stake; the chain's is gone.)
          expect(captain + ellie).toBe(0);
          if (!winners.includes('ellie')) expect(captain).toBeGreaterThanOrEqual(0);
          // (Won with Callie's stake in the pot: the Captain comes away the richer, as no one could at the river before.)
          if (!winners.includes('ellie') && captain > 0) carried++;
          if (!winners.includes('captain')) expect(ellie).toBeGreaterThanOrEqual(0);
          expect(chain).toBeLessThanOrEqual(0);
          sideWon++;
        } else {
          expect(captain).toBeLessThanOrEqual(0);
          expect(ellie).toBeLessThanOrEqual(0);
          expect(chain).toBe(0);
          chainWon++;
        }
        if (s.phase === 'handEnd') s = nextSessionHand(s);
      }
    }
    expect(sideWon).toBeGreaterThan(0);
    expect(chainWon).toBeGreaterThan(0);
    expect(carried).toBeGreaterThan(0);
  });
});

describe('an ally at a raising table (Callie on the Long Reach)', () => {
  it('takes her own side\'s raise as the signal: never raises over it, and folds to it', () => {
    const config = { ...DEFAULT_CONFIG, attrition: true, raising: true };
    let raised = 0;
    for (let seed = 1; seed <= 60 && raised < 5; seed++) {
      const rng = new Rng(seed);
      let s = newSession(seed, [{ id: 'captain', money: 60 }, { id: 'ellie', ai: 'swashbuckler', money: 200, ally: true }, { id: 'chain', ai: 'griefer', money: 200, obstacle: true }], config);
      const ellie = s.seated.indexOf(1);
      for (let hand = 0; hand < 6 && s.phase !== 'over'; hand++) {
        let captainRaised = false;
        while (s.phase === 'hand') {
          const owed = waitingFor(s);
          if (!owed.length) {
            s = playOn(s);
            continue;
          }
          const legal = legalActions(s.round!, owed[0]);
          // (The Captain raises on the River whenever the rules let them: a hand laid, the raise on it.)
          const compose = legal.find((a) => a.type === 'compose' && a.jokers === 0 && a.cardIds.length > 0);
          if (compose && s.round!.street === 2) {
            captainRaised = true;
            s = submit(s, owed[0], { ...compose, raise: true } as typeof compose);
          } else s = submit(s, owed[0], rng.pick(legal));
        }
        if (captainRaised && ellie >= 0 && s.round!.raisers.length) {
          raised++;
          expect(s.round!.raisers).not.toContain(ellie);
          expect(s.round!.seats[ellie].folded).toBe(true);
        }
        if (s.phase === 'handEnd') s = nextSessionHand(s);
      }
    }
    expect(raised).toBeGreaterThan(0);
  });
});

describe('a seat that hands a snag on', () => {
  it('never ends a hand holding both: the one goes to whoever it is meant for, even out of the game', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let s = newSession(seed, [
        { id: 'a', ai: 'careful', money: 20 },
        { id: 'b', ai: 'careful', money: 1, jokers: [] },
        { id: 'c', ai: 'stubborn', money: 40, jokers: [jokerCard(29), jokerCard(30)], passes: [{ snag: 29, while: 30, to: 'b' }] },
      ], { ...DEFAULT_CONFIG, totalJokers: 0, jokerForfeit: 1 });
      while (s.phase === 'hand') s = playOn(s);
      const c = s.seats.find((p) => p.id === 'c')!;
      const both = [29, 30].every((i) => c.jokers.some((j) => j.index === i));
      expect(both, `seed ${seed}`).toBe(false);
      // (Wherever Trust went, it's still at the table: handed on, not lost.)
      expect(s.seats.some((p) => p.jokers.some((j) => j.index === 29)), `seed ${seed}`).toBe(true);
    }
  });
});

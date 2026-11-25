import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/rng';
import { FALSE_CALL_LOCK, FREE, LINES, callNext, calledNumbers, canClaim, claim, dealSheet, hasLine, letterOf, mark, newBingo, squaresToGo, type BingoGame } from './bingo';

const table = (seed = 1) =>
  newBingo(seed, [{ id: 'you', human: true }, { id: 'ellie', delay: 1 }, { id: 'gaylord', delay: 3 }, { id: 'quist', delay: 2 }]);

/** Calls until someone wins (the Captain never claiming). */
const playOut = (g: BingoGame) => {
  for (let guard = 0; !g.winner && guard < 200; guard++) g = callNext(g);
  return g;
};

describe('bingo', () => {
  it('deals a proper sheet: five from each column’s fifteen, the free square in the middle', () => {
    const sheet = dealSheet(new Rng(7));
    expect(sheet).toHaveLength(25);
    expect(sheet[FREE]).toBe(0);
    for (let c = 0; c < 5; c++) {
      const column = [0, 1, 2, 3, 4].map((r) => sheet[r * 5 + c]).filter((n) => n !== 0);
      expect(new Set(column).size).toBe(column.length);
      for (const n of column) expect(letterOf(n)).toBe('BINGO'[c]);
    }
  });

  it('calls every number once, in an order the seed fixes', () => {
    expect([...table(3).order].sort((a, b) => a - b)).toEqual(Array.from({ length: 75 }, (_, k) => k + 1));
    expect(table(3).order).toEqual(table(3).order);
    expect(table(3).order).not.toEqual(table(4).order);
  });

  it('knows a line: twelve of them, the free square counting', () => {
    expect(LINES).toHaveLength(12);
    expect(hasLine([10, 11, 12, 13, 14])).toBe(true);
    expect(hasLine([10, 11, 13, 14])).toBe(false);
  });

  it('lets the Captain mark only what’s been called, and unmark it again', () => {
    let g = callNext(table());
    const you = g.players[0];
    const called = calledNumbers(g)[0];
    const uncalled = you.sheet.findIndex((n, sq) => sq !== FREE && !calledNumbers(g).includes(n));
    expect(mark(g, 'you', uncalled).players[0].marks).toEqual([FREE]);
    const at = you.sheet.indexOf(called);
    if (at >= 0) {
      g = mark(g, 'you', at);
      expect(g.players[0].marks).toContain(at);
      expect(mark(g, 'you', at).players[0].marks).not.toContain(at);
    }
  });

  it('locks the Captain’s Bingo! for a few calls after a false one', () => {
    let g = claim(callNext(table()), 'you');
    expect(g.winner).toBeNull();
    expect(g.players[0].falseCalls).toBe(1);
    expect(canClaim(g, 'you')).toBe(false);
    for (let k = 0; k < FALSE_CALL_LOCK; k++) g = callNext(g);
    expect(canClaim(g, 'you')).toBe(true);
  });

  it('gives the Captain the win on a true line', () => {
    let g = table(5);
    // Call until the Captain's sheet has a line among the called numbers, marking as they come.
    for (let guard = 0; guard < 75 && !hasLine(g.players[0].marks); guard++) {
      g = callNext({ ...g, players: g.players.map((p) => (p.human ? p : { ...p, delay: 99 })) });
      const at = g.players[0].sheet.indexOf(g.order[g.calls - 1]);
      if (at >= 0) g = mark(g, 'you', at);
    }
    expect(claim(g, 'you').winner).toBe('you');
  });

  it('has the rivals mark as the numbers come, and claim their bingo a call or more after it’s complete', () => {
    const g = playOut(table(9));
    expect(g.winner).not.toBeNull();
    expect(g.winner).not.toBe('you');
    const winner = g.players.find((p) => p.id === g.winner)!;
    expect(hasLine(winner.marks)).toBe(true);
    expect(g.calls - winner.since!).toBeGreaterThanOrEqual(winner.delay);
    expect(squaresToGo(winner)).toBe(0);
  });

  it('has Gaylord miss calls and mark the wrong square, and shout a false Bingo! now and then', () => {
    const clumsy = (seed: number) => newBingo(seed, [{ id: 'you', human: true }, { id: 'gaylord', delay: 2, miss: 0.25, wrong: 0.06 }, { id: 'crabb', delay: 1 }, { id: 'dunn', delay: 2 }]);
    let falseCalls = 0;
    let gaylordWins = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const g = playOut(clumsy(seed));
      falseCalls += g.players[1].falseCalls;
      if (g.winner === 'gaylord') gaylordWins++;
      // Whoever wins, wins true: every square of a line marked, and called.
      const w = g.players.find((p) => p.id === g.winner)!;
      const called = new Set(calledNumbers(g));
      expect(LINES.some((line) => line.every((sq) => sq === FREE || (w.marks.includes(sq) && called.has(w.sheet[sq]))))).toBe(true);
    }
    expect(falseCalls).toBeGreaterThan(0);
    expect(gaylordWins).toBeGreaterThan(0);
    expect(gaylordWins).toBeLessThan(200 / 3);
  });

  it('lets a slow rival lose to a quick one: Gaylord, at three calls, wins less than his share', () => {
    const wins: Record<string, number> = {};
    for (let seed = 1; seed <= 400; seed++) {
      const w = playOut(table(seed)).winner!;
      wins[w] = (wins[w] ?? 0) + 1;
    }
    expect(wins.gaylord ?? 0).toBeLessThan(wins.ellie ?? 0);
    expect(wins.gaylord ?? 0).toBeGreaterThan(0);
  });
});

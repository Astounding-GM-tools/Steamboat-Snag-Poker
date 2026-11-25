/**
 * Bingo, at the Pilot Games' noon whenever Gaylord sits in (docs/bingo.md). Classic numbered bingo: 75
 * numbers, a sheet of 5 × 5 under B I N G O with a free square in the middle, the auntie calling them
 * one at a time. The Captain marks their own sheet and claims Bingo! themselves; the rivals mark theirs
 * as the numbers come, and claim theirs when they notice, each in their own time.
 *
 * Plain, serializable data, and every function returns a new game: seeded, so a game replays the same.
 */
import { Rng } from '../../engine/rng';

export const COLUMNS = ['B', 'I', 'N', 'G', 'O'] as const;
/** The free square, in the middle of the sheet (its number is 0). */
export const FREE = 12;
/** How many calls a false Bingo! locks the claim for: the auntie wags a finger. */
export const FALSE_CALL_LOCK = 3;

/** A sheet: 25 numbers, row by row; the middle one (FREE) is 0. */
export type Sheet = number[];

/** The rows, the columns and the two diagonals, as squares. */
export const LINES: number[][] = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c)),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

/** The letter a number's called under: B 1–15, I 16–30, N 31–45, G 46–60, O 61–75. */
export const letterOf = (n: number) => COLUMNS[Math.floor((n - 1) / 15)];

export interface BingoPlayer {
  id: string;
  sheet: Sheet;
  /** The squares marked (the free one always is). */
  marks: number[];
  /** The Captain: marks and claims by hand. The rest mark as numbers come and claim on their own. */
  human?: boolean;
  /** Calls a rival takes to notice their own bingo (at least 1: the Captain always has a call's time). */
  delay: number;
  /** The call a rival's line was complete at (they claim `delay` calls later). */
  since?: number;
}

export interface BingoGame {
  /** The numbers, in the order the auntie draws them. */
  order: number[];
  /** How many have been called. */
  calls: number;
  players: BingoPlayer[];
  winner: string | null;
  /** The Captain may not claim until this many calls have been made (after a false Bingo!). */
  lockedUntil: number;
  falseCalls: number;
}

/** A sheet: five numbers from each column's fifteen, the free square in the middle. */
export function dealSheet(rng: Rng): Sheet {
  const sheet: Sheet = new Array(25).fill(0);
  COLUMNS.forEach((_, c) => {
    const numbers = rng.shuffle(Array.from({ length: 15 }, (_, k) => c * 15 + k + 1)).slice(0, 5);
    numbers.forEach((n, r) => (sheet[r * 5 + c] = n));
  });
  sheet[FREE] = 0;
  return sheet;
}

/** A game: a sheet each, the numbers shuffled. */
export function newBingo(seed: number, players: { id: string; human?: boolean; delay?: number }[]): BingoGame {
  const rng = new Rng(seed >>> 0);
  return {
    order: rng.shuffle(Array.from({ length: 75 }, (_, k) => k + 1)),
    calls: 0,
    players: players.map((p) => ({ id: p.id, sheet: dealSheet(rng), marks: [FREE], ...(p.human ? { human: true } : {}), delay: Math.max(1, p.delay ?? 1) })),
    winner: null,
    lockedUntil: 0,
    falseCalls: 0,
  };
}

/** The numbers called so far. */
export const calledNumbers = (game: BingoGame) => game.order.slice(0, game.calls);
/** The number just called. */
export const lastCall = (game: BingoGame): number | null => (game.calls ? game.order[game.calls - 1] : null);

/** A line of marked squares on this sheet. */
export const hasLine = (marks: number[]) => LINES.some((line) => line.every((sq) => marks.includes(sq)));

/** The fewest squares still wanted for a line, counting only what's been called (for the rivals' faces). */
export function squaresToGo(game: BingoGame, player: BingoPlayer): number {
  const called = new Set(calledNumbers(game));
  return Math.min(...LINES.map((line) => line.filter((sq) => sq !== FREE && !called.has(player.sheet[sq])).length));
}

/**
 * The next number: first, any rival who's sat on their bingo long enough claims it (the first in their
 * seat order, should two); else the auntie calls, and the rivals mark it.
 */
export function callNext(prev: BingoGame): BingoGame {
  if (prev.winner || prev.calls >= prev.order.length) return prev;
  const claimant = prev.players.find((p) => !p.human && p.since !== undefined && prev.calls - p.since >= p.delay);
  if (claimant) return { ...prev, winner: claimant.id };
  const calls = prev.calls + 1;
  const n = prev.order[calls - 1];
  const players = prev.players.map((p) => {
    if (p.human) return p;
    const at = p.sheet.indexOf(n);
    const marks = at >= 0 ? [...p.marks, at] : p.marks;
    return { ...p, marks, ...(p.since === undefined && hasLine(marks) ? { since: calls } : {}) };
  });
  return { ...prev, calls, players };
}

/** The Captain marks a square: only one whose number has been called (tapped again, it's unmarked). */
export function mark(prev: BingoGame, id: string, square: number): BingoGame {
  if (prev.winner || square === FREE) return prev;
  const p = prev.players.find((x) => x.id === id);
  if (!p || !calledNumbers(prev).includes(p.sheet[square])) return prev;
  const marks = p.marks.includes(square) ? p.marks.filter((s) => s !== square) : [...p.marks, square];
  return { ...prev, players: prev.players.map((x) => (x === p ? { ...x, marks } : x)) };
}

/** Bingo!: a line of marked squares wins it; without one, the claim's locked for a few calls. */
export function claim(prev: BingoGame, id: string): BingoGame {
  if (prev.winner || prev.calls < prev.lockedUntil) return prev;
  const p = prev.players.find((x) => x.id === id);
  if (!p) return prev;
  if (hasLine(p.marks)) return { ...prev, winner: id };
  return { ...prev, lockedUntil: prev.calls + FALSE_CALL_LOCK, falseCalls: prev.falseCalls + 1 };
}

/** The Captain can claim now (not locked by a false call, the game not over). */
export const canClaim = (game: BingoGame) => !game.winner && game.calls >= game.lockedUntil;

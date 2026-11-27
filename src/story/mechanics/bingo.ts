/**
 * Bingo, at the Pilot Games' noon whenever Gaylord sits in (docs/bingo.md). Classic numbered bingo: 75
 * numbers, a sheet of 5 × 5 under B I N G O with a free square in the middle, the auntie calling them
 * one at a time. The Captain marks their own sheet and claims Bingo! themselves; the rivals mark theirs
 * as the numbers come, some better than others, and shout the moment their marks make a line.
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
  /** A rival's chance of missing a call altogether (it's never marked). */
  miss?: number;
  /** A rival's chance, each call, of marking a square that wasn't called (Gaylord, who hates the game). */
  wrong?: number;
  /** Never wins: whatever would make him a true line, he misses (Gaylord, all season). His false ones he cries. */
  hopeless?: boolean;
  /** The call a rival's marks made a line at: they shout before the next is called (the Captain has the same time). */
  since?: number;
  /** May not claim until this many calls have been made (after a false Bingo!). */
  lockedUntil: number;
  falseCalls: number;
}

export interface BingoGame {
  /** The numbers, in the order the auntie draws them. */
  order: number[];
  /** How many have been called. */
  calls: number;
  players: BingoPlayer[];
  winner: string | null;
  /** The game's own dice (who misses a call, who marks the wrong square), as the seed left them. */
  rng: number;
  /** The last false Bingo! (who, at which call): the table hears it. */
  falseCall?: { id: string; at: number };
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
export function newBingo(seed: number, players: { id: string; human?: boolean; miss?: number; wrong?: number; hopeless?: boolean }[]): BingoGame {
  const rng = new Rng(seed >>> 0);
  return {
    order: rng.shuffle(Array.from({ length: 75 }, (_, k) => k + 1)),
    calls: 0,
    players: players.map((p) => ({
      id: p.id,
      sheet: dealSheet(rng),
      marks: [FREE],
      ...(p.human ? { human: true } : {}),
      ...(p.miss ? { miss: p.miss } : {}),
      ...(p.wrong ? { wrong: p.wrong } : {}),
      ...(p.hopeless ? { hopeless: true } : {}),
      lockedUntil: 0,
      falseCalls: 0,
    })),
    winner: null,
    rng: rng.state,
  };
}

/** The numbers called so far. */
export const calledNumbers = (game: BingoGame) => game.order.slice(0, game.calls);
/** The number just called. */
export const lastCall = (game: BingoGame): number | null => (game.calls ? game.order[game.calls - 1] : null);

/** A line of marked squares on this sheet. */
export const hasLine = (marks: number[]) => LINES.some((line) => line.every((sq) => marks.includes(sq)));

/** A true bingo: a line of marked squares whose numbers have all been called. */
const trueLine = (game: BingoGame, p: BingoPlayer) => {
  const called = new Set(calledNumbers(game));
  return LINES.some((line) => line.every((sq) => sq === FREE || (p.marks.includes(sq) && called.has(p.sheet[sq]))));
};

/** A false Bingo!: locked for a few calls; a rival rubs out what they marked wrong. */
function falseCall(game: BingoGame, p: BingoPlayer): BingoGame {
  const called = new Set(calledNumbers(game));
  const fixed: BingoPlayer = {
    ...p,
    lockedUntil: game.calls + FALSE_CALL_LOCK,
    falseCalls: p.falseCalls + 1,
    ...(p.human ? {} : { marks: p.marks.filter((sq) => sq === FREE || called.has(p.sheet[sq])), since: undefined }),
  };
  return { ...game, players: game.players.map((x) => (x === p ? fixed : x)), falseCall: { id: p.id, at: game.calls } };
}

/** The fewest squares a player still wants for a line, by what they've marked (right or wrong): their pips. */
export function squaresToGo(player: BingoPlayer): number {
  return Math.min(...LINES.map((line) => line.filter((sq) => !player.marks.includes(sq)).length));
}

/**
 * The next number: first, any rival who's sat on their bingo long enough claims it (the first in their
 * seat order, should two); else the auntie calls, and the rivals mark it.
 */
export function callNext(prev: BingoGame): BingoGame {
  if (prev.winner || prev.calls >= prev.order.length) return prev;
  // A rival who's seen a line (true or not) shouts: a true one wins; a false one is locked out, and rubs out.
  const claimant = prev.players.find((p) => !p.human && p.since !== undefined && prev.calls >= p.lockedUntil);
  if (claimant) return trueLine(prev, claimant) ? { ...prev, winner: claimant.id } : falseCall(prev, claimant);
  const rng = new Rng(prev.rng);
  const calls = prev.calls + 1;
  const n = prev.order[calls - 1];
  const players = prev.players.map((p) => {
    if (p.human) return p;
    const at = p.sheet.indexOf(n);
    let marks = at >= 0 && !(p.miss && rng.next() < p.miss) ? [...p.marks, at] : p.marks;
    // The hopeless miss exactly the one that would have won it.
    if (p.hopeless && marks !== p.marks && trueLine({ ...prev, calls }, { ...p, marks })) marks = p.marks;
    // Now and then, a square marked that wasn't called at all.
    if (p.wrong && rng.next() < p.wrong) {
      const open = p.sheet.map((_, sq) => sq).filter((sq) => !marks.includes(sq));
      if (open.length) marks = [...marks, rng.pick(open)];
    }
    return { ...p, marks, ...(p.since === undefined && hasLine(marks) ? { since: calls } : {}) };
  });
  return { ...prev, calls, players, rng: rng.state };
}

/** The Captain marks a square, called or not (a wrong mark is theirs to make; Bingo! checks); tapped again, it's unmarked. */
export function mark(prev: BingoGame, id: string, square: number): BingoGame {
  if (prev.winner || square === FREE) return prev;
  const p = prev.players.find((x) => x.id === id);
  if (!p) return prev;
  const marks = p.marks.includes(square) ? p.marks.filter((s) => s !== square) : [...p.marks, square];
  return { ...prev, players: prev.players.map((x) => (x === p ? { ...x, marks } : x)) };
}

/** Bingo!: a line of marked squares wins it; without one, the claim's locked for a few calls. */
export function claim(prev: BingoGame, id: string): BingoGame {
  const p = prev.players.find((x) => x.id === id);
  if (!p || prev.winner || prev.calls < p.lockedUntil) return prev;
  return trueLine(prev, p) ? { ...prev, winner: id } : falseCall(prev, p);
}

/** This player can claim now (not locked by a false call, the game not over). */
export const canClaim = (game: BingoGame, id: string) => {
  const p = game.players.find((x) => x.id === id);
  return !!p && !game.winner && game.calls >= p.lockedUntil;
};

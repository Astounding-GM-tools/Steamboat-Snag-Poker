/**
 * A table of people and AIs, ready to be played over anything: one device
 * passed round (pass-and-play), or later a server holding the session while
 * each person moves from their own. Every seat moves at once, in secret: a
 * person's move is collected (`submit`), and when the last one owed is in,
 * the AIs choose theirs and the street resolves. Hand after hand, until one
 * captain is left with money. Plain, serializable data, and every function
 * pure (it clones what it's given), so whoever holds the session can store
 * it, send it, or show each person only their own seat.
 *
 * The story seats three kinds of seat beside the usual (all generic: what a
 * snag or a crew member is comes from snags.ts and boat.ts):
 * - **an obstacle** (the Sandbar): its purse is the obstacle, worn down at an
 *   attrition table (RulesConfig `attrition`: each pot goes down the river).
 * - **an ally** (Ellie on the Long Reach): an AI on the Captain's side against
 *   the obstacles. At an attrition table, when one of that side wins, the whole
 *   side takes back its own stakes: only the obstacles' go down the river.
 * - **cover**: the hands in which a seat's losses are given back (the
 *   volunteers among its snags).
 * - **fixes**: snags a seat will see to (a crew member who fixes them): when
 *   one comes to it, it says so (`settled.absorbed`), and holds it like any
 *   snag till the table's done. What happens to it then is the story's.
 * - **passes**: a snag that comes to a seat while it holds another goes on to
 *   someone else at the table, as the hand settles (the Derry Belle: Trust on
 *   a charmed Finlay is Morag's).
 */
import { chooseAction, viewFor } from './ai';
import { isJoker, jokerCard, type JokerCard } from './cards';
import type { AiId } from './characters';
import { DEFAULT_CONFIG, type RulesConfig } from './config';
import { Rng } from './rng';
import { HIGH_ROLLERS_FEES, canRaise, createRound, isLegal, movers, resolveStreet, rideOn, type Action, type RoundState } from './round';
import { raiseChance, wantsMatch, wantsRaise } from './raise';

export interface SessionSeat {
  /** A captain's id (a person may play any captain). */
  id: string;
  /** null for a person; otherwise the AI that plays the seat. */
  ai: AiId | null;
  money: number;
  jokers: JokerCard[];
  /** Out of money: off the table. */
  out: boolean;
  /** An obstacle, not a player: see above. */
  obstacle?: boolean;
  /** On the Captain's side, against the obstacles: see above. */
  ally?: boolean;
  /** Hands (1, 2, 3…) in which this seat's losses are given back (at an attrition table: the volunteers among its snags). */
  cover?: number[];
  /** Snag indices this seat fixes: noted when they come to it, held like any snag till the table's done. */
  fixes?: number[];
  /** Snags this seat hands on: `snag`, held while it holds `while`, goes to the seat `to` (by id) as a hand settles. */
  passes?: Pass[];
}

/** A snag a seat hands on: see `passes`. */
export interface Pass {
  snag: number;
  while: number;
  to: string;
}

export interface TableSession {
  config: RulesConfig;
  rngState: number;
  /** The hand being played (it sets the ante). */
  hand: number;
  seats: SessionSeat[];
  /** Who acts first: it moves on each hand, like a dealer's button. */
  button: number;
  pool: JokerCard[];
  /** Seats at this hand's table, in order (indices into `seats`): those still in money. */
  seated: number[];
  round: RoundState | null;
  /** This street's moves collected so far, by seat at this hand's table (people's; the AIs move as it resolves). */
  pending: (Action | null)[];
  /** 'hand' while it's played, 'handEnd' when it's done, 'over' when one captain is left with money. */
  phase: 'hand' | 'handEnd' | 'over';
  /** What the last hand's end did beyond the pot: losses given back (seats at its table), snags absorbed. */
  settled?: { covered: number[]; absorbed: { seat: number; snag: number }[]; passed?: { from: string; to: string; snag: number }[] };
}

const clone = <T>(x: T): T => structuredClone(x);

export interface SessionPlayer {
  id: string;
  ai?: AiId | null;
  money?: number;
  /** Snags they sit down with. */
  jokers?: JokerCard[];
  obstacle?: boolean;
  ally?: boolean;
  cover?: number[];
  fixes?: number[];
  passes?: Pass[];
}

/** A new table: the players in their seats, everyone with the same purse unless given one, and the first hand dealt. */
export function newSession(seed: number, players: SessionPlayer[], config: RulesConfig = DEFAULT_CONFIG, startHand = 1): TableSession {
  if (players.length < 2) throw new Error('A table needs two at least');
  const rng = new Rng(seed >>> 0);
  const session: TableSession = {
    config: clone(config),
    rngState: rng.state,
    hand: startHand,
    seats: players.map((p) => ({
      id: p.id,
      ai: p.ai ?? null,
      money: p.money ?? config.startMoney,
      jokers: p.jokers?.slice() ?? [],
      out: false,
      ...(p.obstacle ? { obstacle: true } : {}),
      ...(p.ally ? { ally: true } : {}),
      ...(p.cover ? { cover: p.cover } : {}),
      ...(p.fixes ? { fixes: p.fixes } : {}),
      ...(p.passes ? { passes: p.passes } : {}),
    })),
    button: rng.int(players.length),
    pool: Array.from({ length: config.totalJokers }, (_, i) => jokerCard(i)),
    seated: [],
    round: null,
    pending: [],
    phase: 'hand',
  };
  return deal(session);
}

function deal(session: TableSession): TableSession {
  const rng = new Rng(session.rngState);
  session.seated = session.seats.map((_, i) => i).filter((i) => !session.seats[i].out);
  session.button %= session.seated.length;
  session.round = createRound(
    session.hand,
    session.seated.map((i) => session.seats[i]),
    session.pool,
    session.config,
    rng,
    // (A high rollers' table, Bettendorf's: its fees too, as the League's final table's.)
    { first: session.button, raising: !!session.config.raising, ...(session.config.raising ? { feeDivisors: HIGH_ROLLERS_FEES } : {}) },
  );
  session.pending = session.seated.map(() => null);
  session.phase = 'hand';
  session.rngState = rng.state;
  return session;
}

/** A person's seat at this hand's table (-1: out of money, or not at the table). */
export function seatOf(session: TableSession, index: number): number {
  return session.seated.indexOf(index);
}

/** The people (by seat at this hand's table) whose move this street is still owed. */
export function waitingFor(session: TableSession): number[] {
  if (session.phase !== 'hand' || !session.round || session.round.result) return [];
  return movers(session.round).filter((s) => session.seats[session.seated[s]].ai === null && !session.pending[s]);
}

/**
 * A person's move for this street (by seat at this hand's table). Kept until
 * the last person owed has moved; then the AIs move, and the street resolves
 * (and the hand, if it's over: money settled, the broke off the table).
 */
export function submit(prev: TableSession, seat: number, action: Action): TableSession {
  if (action.type === 'ride') {
    const session = clone(prev);
    rideOn(session.round!, session.config);
    return session;
  }
  if (!waitingFor(prev).includes(seat)) throw new Error(`Seat ${seat} has no move owed`);
  if (!isLegal(prev.round!, seat, action, prev.config)) throw new Error(`Illegal move for seat ${seat}: ${JSON.stringify(action)}`);
  const session = clone(prev);
  session.pending[seat] = action;
  if (waitingFor(session).length) return session;
  return resolve(session);
}

/** Nobody's move is owed (no person in the hand: they folded, or are out of money): the AIs play the street. */
export function playOn(prev: TableSession): TableSession {
  if (prev.phase !== 'hand' || waitingFor(prev).length) throw new Error('Not the AIs\' street to play');
  const session = clone(prev);
  if (session.round?.result?.rides) {
    rideOn(session.round, session.config);
    return session;
  }
  return resolve(session);
}

/** The street resolves: the people's moves as collected, the AIs' chosen now. */
function resolve(session: TableSession): TableSession {
  const rng = new Rng(session.rngState);
  const round = session.round!;
  const moving = movers(round);
  const pot = round.bets.reduce((a, b) => a + b, 0);
  // The Captain's side, with an ally (Callie on the Long Reach): a raise from your own side says "I've got this", and
  // an ally takes the hint.
  const side = friends(session);
  const raisedBySide = (s: number) => side.some((k) => k !== s && (round.raisers.includes(k) || (session.pending[k]?.type === 'compose' && !!(session.pending[k] as { raise?: boolean }).raise)));
  const actions = round.seats.map((seat, s): Action | null => {
    if (!moving.includes(s)) return null;
    const ai = session.seats[session.seated[s]].ai;
    if (ai === null) return session.pending[s];
    const ally = !!session.seats[session.seated[s]].ally;
    // At a high rollers' table (`raising`), as at the League's final one: facing a raise, match it or fold; laying a
    // hand on the River, raise on it or not. An ally facing her own side's raise leaves the pot to them: she folds (and
    // her stake isn't lost to the river when they win).
    if (round.raise && round.street === 3) {
      if (ally && raisedBySide(s)) return { type: 'fold' };
      return wantsMatch(ai, raiseChance(round, s, seat.played, rng), round.raise, pot) ? { type: 'match' } : { type: 'fold' };
    }
    const action = chooseAction(ai, viewFor(round, s, session.config), session.config, rng);
    if (action.type === 'compose' && round.raise) {
      const laid = [...action.cardIds.map((id) => seat.hand.find((c) => c.id === id)!), ...Array.from({ length: action.jokers }, () => null)];
      // (An ally never raises over her own side's raise.)
      return { ...action, raise: !(ally && raisedBySide(s)) && canRaise(round, s, action.jokers, session.config) && wantsRaise(ai, raiseChance(round, s, laid, rng), rng) };
    }
    return action;
  });
  resolveStreet(round, actions, session.config);
  session.pending = session.seated.map(() => null);
  if (round.result && !round.result.rides) settle(session);
  session.rngState = rng.state;
  return session;
}

/** The Captain's side, at a table with an ally (seats at this hand's table): everyone there who isn't an obstacle. */
export function friends(session: TableSession): number[] {
  const seats = session.seated.map((i) => session.seats[i]);
  return seats.some((p) => p.ally) ? seats.flatMap((p, k) => (p.obstacle ? [] : [k])) : [];
}


function settle(session: TableSession) {
  const round = session.round!;
  const res = round.result!;
  const at = (k: number) => session.seats[session.seated[k]];
  const covered: number[] = [];
  const absorbed: { seat: number; snag: number }[] = [];
  if (session.config.attrition) {
    // An attrition game: the pot goes down the river. A winner takes back only their own stake; the losers' is gone.
    // With an ally (Callie on the Long Reach, the one such table): when one of the Captain's side wins, the rest of the
    // side's stake goes to them, not down the river (you win, you take hers as well as yours, folded or beaten; she
    // wins, she takes yours). The table's own nudge to the rules, for the chapter's finale: she can carry you.
    const side = friends(session);
    const sideWon = res.winners.filter((k) => side.includes(k));
    const handed = sideWon.length ? side.filter((k) => !res.winners.includes(k)).reduce((a, k) => a + round.bets[k], 0) : 0;
    round.seats.forEach((_, k) => {
      const own = round.bets[k];
      const i = sideWon.indexOf(k);
      // (Shared among the side's winners, the odd coins to the earliest.)
      const passed = i < 0 ? 0 : Math.floor(handed / sideWon.length) + (i < handed % sideWon.length ? 1 : 0);
      res.share[k] = res.winners.includes(k) ? Math.min(res.share[k], own) + passed : 0;
      // (The story's volunteers: a loss in a covered hand is given back.)
      const lost = round.bets[k] - res.share[k];
      if (lost > 0 && at(k).cover?.includes(session.hand)) {
        res.share[k] += lost;
        covered.push(k);
      }
    });
  }
  round.seats.forEach((seat, k) => {
    const p = at(k);
    p.money += res.share[k] - round.bets[k];
    // A fixer says so when one of theirs comes to them (new this hand), and holds it like any snag, by the rules.
    const fixes = p.fixes ?? [];
    const had = p.jokers.filter((j) => fixes.includes(j.index)).length;
    const now = seat.jokers.filter((j) => fixes.includes(j.index));
    for (const j of now.slice(had)) absorbed.push({ seat: k, snag: j.index });
    p.jokers = seat.jokers;
  });
  // Snags handed on: one that's come to a seat while it holds another goes on to whoever it's meant for.
  const passed: { from: string; to: string; snag: number }[] = [];
  for (const p of session.seats)
    for (const pass of p.passes ?? []) {
      const to = session.seats.find((q) => q.id === pass.to);
      const k = p.jokers.findIndex((j) => j.index === pass.snag);
      // (Even to someone gone from the table: it's freely given, not won.)
      if (!to || k < 0 || !p.jokers.some((j) => j.index === pass.while)) continue;
      to.jokers.push(...p.jokers.splice(k, 1));
      passed.push({ from: p.id, to: to.id, snag: pass.snag });
    }
  session.settled = { covered, absorbed, ...(passed.length ? { passed } : {}) };
  session.pool.push(...res.returnedToPool);
  for (const p of session.seats) if (!p.out && p.money <= 0) p.out = true;
  session.phase = session.seats.filter((p) => !p.out).length <= 1 ? 'over' : 'handEnd';
}

/** The next hand: the ante goes up, and the button moves on. */
export function nextSessionHand(prev: TableSession): TableSession {
  if (prev.phase !== 'handEnd') throw new Error('The hand is not over');
  const session = clone(prev);
  session.hand++;
  session.button++;
  return deal(session);
}

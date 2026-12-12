<script lang="ts">
  import {
    STREETS,
    bestHand,
    discardCost,
    isJoker,
    isAnswering,
    roundLeft,
    forfeitFor,
    canRaise,
    canFold,
    isComposing,
    feeFor,
    type Action,
    type Card,
    type RoundState,
    type RulesConfig,
  } from '../engine';
  import { t } from '../i18n';
  import ActionBar from './ActionBar.svelte';
  import Board from './Board.svelte';
  import MyCards from './MyCards.svelte';
  import OpponentSeat, { type SeatCard } from './OpponentSeat.svelte';
  import PotBand from './PotBand.svelte';
  import Purse from './Purse.svelte';
  import Countdown from './Countdown.svelte';
  import DeckSnags from './DeckSnags.svelte';
  import HowTo from './HowTo.svelte';
  import Speech, { autoMs, beats, BEAT_MS, type Reply, type SpeechLine } from './Speech.svelte';
  import Replies from './Replies.svelte';
  import { beatsToCome, nextIndex } from './talk';
  import { captionKind, placeCaption, type CaptionBox } from './captions';
  import { called, cardLabel, jokerList, name, tagName } from './format';
  import { flight } from './flight.svelte';
  import { flyFromRect } from './coins';
  import { fly } from 'svelte/transition';
  import { rankLabel, winnerOf } from '../engine';
  import type { MoodBlend } from './portrait/faces';
  import type { RoundScript, Trigger } from '../story/mechanics/script';
  import { handLabel, shortCall, twoLines } from './handNames';
  import { cardPrefs } from './cards.svelte';
  import { CoinFlow, FACE_DOWN_MS, FACE_UP_MS, FLOP_MS, thrownCard } from './coinflow.svelte';
  import { moveLabel, type Currency } from './prices';
  import { tick, untrack, type Snippet } from 'svelte';

  /**
   * The table, for every game: you at the bottom, your opponents across the
   * top (one across the whole width, two or three sharing it), the river
   * between, with the street, the pot and the board. Everyone moves at once,
   * in secret; then the moves are replayed one at a time, in seat order, and
   * you take each in (Skip for the rest). On the River only a raise is
   * replayed, then how the rest answered it. At the showdown your hand comes
   * first, then theirs, left to right, turning over a card at a time.
   *
   * Whoever runs the game (the League's crossings, the High Rollers table)
   * keeps it, and shows it here as a `table`: the hand, the seats and their
   * money. The table sends back your moves (`onplay`) and, after the
   * verdict, Next (`onnext`); what comes between hands is theirs to show
   * (`cover`, over the board) and to offer (`buttons`).
   */
  export interface TableView {
    round: RoundState;
    config: RulesConfig;
    /** Counts up hand by hand: a new one brings the antes and the deal. */
    hand: number;
    /** The captain in each seat. */
    ids: string[];
    /** Your seat (-1: out of money, watching). */
    me: number;
    /** The chairs across the top, left to right, for the whole table: each rival's seat this hand, or -1 (broke, watching from the rail). */
    chairs: { id: string; seat: number }[];
    /** Each seat's money when the hand began, and now (settled once it's over). */
    start: number[];
    money: number[];
    /** The hand being played, the hand over, or the table over. */
    phase: 'hand' | 'handEnd' | 'over';
    /** Said with the verdict, after who won: who went broke, that the next hand is the last. */
    aftermath?: string;
    /** Your side, at a table with an ally (Ellie on the Long Reach): when one of it wins, each takes back their own stake. */
    side?: number[];
    /** Said in place of "You take the pot!" (against an obstacle, there's no pot to take). */
    winLine?: string;
    /** Someone plays your seat: you only say when to go on, on this button. */
    proxy?: string;
    /** What the money is: dollars, or in Morag's lessons, buttons. */
    currency?: Currency;
    /** Money laid out in neat stacks, however little (the Pilot Games). */
    neat?: boolean;
    /** Beside the street's name: which crossing this is. */
    label?: string;
    /** Or, where the count of hands matters (a timed table): which hand of how many, as dots, not figures. */
    rounds?: { at: number; of: number };
    /** In place of the street's name (what covers the board: the standings). */
    heading?: string;
    /** The game is over with this hand: all the money yours, or all of it theirs (for what's said after it). */
    ending?: 'wonAll' | 'lostAll';
    /** A hand already under way, shown as it stands to someone taking their seat: no antes poured, no deal. */
    asItStands?: boolean;
  }

  let {
    table,
    onplay,
    onnext,
    onmenu,
    onseat,
    cover,
    buttons,
    script,
    said = [],
    onsaid,
    ontalk,
    onjolt,
    moods = {},
    arriving = false,
    leaving = false,
  }: {
    table: TableView;
    /** Your move for the street (null: you're out of the hand, and it plays on without you). */
    onplay: (action: Action | null) => void;
    /** After the verdict: on (the next hand, or whatever comes between). */
    onnext: () => void;
    onmenu: () => void;
    /** A rival's name or portrait tapped. */
    onseat?: (seat: number) => void;
    /** Shown over the board in its place (it stays, hidden, so nothing moves): standings, a captain's details. */
    cover?: Snippet;
    /** In place of the table's own two buttons. */
    buttons?: Snippet;
    /** This hand's lines, spoken as it reaches each trigger (a lesson, a story's encounter). */
    script?: RoundScript;
    /** Lines said once a voyage that have been (their `once` keys): passed by. */
    said?: readonly string[];
    /** A line said once a voyage is said now. */
    onsaid?: (key: string) => void;
    /** An answer in a conversation set something going (`buttons`, `snag:hides`…): whoever runs the game handles it. */
    ontalk?: (effect: string) => void;
    /** A line that hits as it's said came up: the picture lurches. */
    onjolt?: () => void;
    /** How someone at the table is, before the game says otherwise (the crew, by their part of the boat). */
    moods?: Record<string, 'nervous' | 'confident'>;
    /** The table's still sliding in over the chart: the antes wait for it, or they'd fly off the screen. */
    arriving?: boolean;
    /**
     * The table's on its way out (an answer ended it: Willie's run aground, the dock fee paid): nothing more
     * dealt, or its board would slide in just as it's taken away (the false start before The Sandbar).
     */
    leaving?: boolean;
  } = $props();
  /** How long the table's things take to slide in over the chart (Journey's arrival: the last in by 1.8 s). */
  const ARRIVAL_MS = 1800;
  const upAt = performance.now();
  /** Once the table's come to rest (at once, if it has, or wasn't arriving). */
  function arrived(): Promise<void> {
    const wait = arriving ? Math.max(0, upAt + ARRIVAL_MS - performance.now()) : 0;
    return new Promise((done) => setTimeout(done, wait));
  }

  let tapped = $state<string[]>([]);

  const round = $derived(table.round);
  /** This hand, or this part of it: when the pot rides, it's dealt afresh. */
  const part = $derived(table.hand * 100 + (round.part ?? 0));
  const me = $derived(table.me);
  const mine = $derived(me >= 0 ? round.seats[me] : null);
  const meIn = $derived(!!mine && !mine.folded);
  const composing = $derived(isComposing(round));
  /** Facing a raise on the River: match it or fold. */
  const answering = $derived(me >= 0 && isAnswering(round, me));
  /** You have a move to make this street. */
  const myTurn = $derived(meIn && (round.street !== 3 || answering));

  // --- What's being shown -------------------------------------------------
  /**
   * 'choose': your move. 'replay': the rivals' moves, one at a time (`queue`,
   * `at`). 'reveal': the showdown, one hand at a time. 'verdict': who won, and
   * where the snags went (then Next is theirs: `onnext`).
   */
  let view = $state<'choose' | 'replay' | 'reveal' | 'verdict'>('choose');
  let queue = $state<{ seat: number; action: Action }[]>([]);
  let at = $state(0);
  /** The table as it stood before the street: a rival's seat is shown from it until its move comes up in the replay. */
  let before = $state.raw<RoundState | null>(null);
  /** A seat's place in the replay (-1: it has nothing to show, and is shown as it is). */
  const placeIn = (seat: number) => queue.findIndex((q) => q.seat === seat);
  const shownYet = (seat: number) => view !== 'replay' || !before || placeIn(seat) <= at;
  /** How far the money has followed the replay: a seat's coins go in once its cards have moved. */
  let betsAt = $state(0);
  /** What a seat has in the pot, as far as the table has seen. */
  const betOf = (seat: number) => (view !== 'replay' || !before || placeIn(seat) <= betsAt ? round : before).bets[seat];
  /** A swap being shown: the seat, and how many replacements have been dealt so far (0: the thrown cards have just gone). */
  let swapping = $state<{ seat: number; drawn: number } | null>(null);
  /**
   * A seat's hand as it should be seen, slot by slot: mid-swap, a thrown card's slot is empty (null) until its
   * replacement is dealt. The cards you throw leave your hand as you throw them (they're on your discard pile by
   * then); only their replacements wait for your turn in the seating order.
   */
  function handOf(seat: number): (Card | null)[] {
    const sw = swapping;
    const move = queue.find((q) => q.seat === seat)?.action;
    const mid = sw?.seat === seat;
    if ((mid || (seat === me && view === 'replay' && !shownYet(seat))) && before && move?.type === 'draw') {
      const old = before.seats[seat].hand;
      let dealtIn = mid ? sw.drawn : 0;
      return round.seats[seat].hand.map((c) => (old.some((o) => o.id === c.id) || dealtIn-- > 0 ? c : null));
    }
    // Your hand on the River is as you laid it (the cards you play shown apart): only a swap waits its turn.
    return (seat === me && before && before.street >= 2 ? round : seen(seat)).seats[seat].hand;
  }
  /** A seat as it should be seen just now. */
  const seen = (seat: number) => (shownYet(seat) ? round : before!);
  /** Board cards on show: a new street's card waits until the replay is done. */
  let boardShown = $state(3);
  /** The showdown's order (you first, then the rivals left to right), and how far it has got. */
  let revealOrder = $state<number[]>([]);
  let revealed = $state(0);

  /** The rival in focus: the one whose move or hand is being shown. */
  const focus = $derived(view === 'replay' ? queue[at]?.seat : view === 'reveal' && revealOrder[revealed] !== me ? revealOrder[revealed] : undefined);

  // --- Your move ----------------------------------------------------------
  const tappedCards = $derived(mine ? mine.hand.filter((c) => tapped.includes(c.id)) : []);
  const tappedSnags = $derived(mine ? mine.jokers.filter((c) => tapped.includes(c.id)) : []);
  const cost = $derived(
    // Without a pot (the first lessons) nothing costs anything.
    !round.potMode ? 0 : answering ? round.raise : meIn && !composing ? feeFor(round, table.config, round.street + 1) + discardCost(mine!.discarded.length, tappedCards.length) : 0,
  );
  /** What you have left to put in this hand: a price beyond it is everything, all in. */
  const left = $derived(me >= 0 ? roundLeft(round, me) : 0);
  // (Its cost is shown on your pile, in coins, never a figure: the buttons say only what they do.)
  const move = $derived(table.proxy ? { label: table.proxy, cost: 0 } : moveLabel({ composing, answering, swaps: tappedCards.length, cost, left, currency: table.currency }));

  /** On the River, your hand is laid (Play hand): what's left is to raise, or not (Next). A tap picks it back up. */
  let laid = $state(false);

  function tap(card: Card) {
    if (view !== 'choose' || !meIn) return;
    laid = false;
    raising = false;
    if (isJoker(card) && !composing) return; // Snags can't be thrown away
    if (tapped.includes(card.id)) tapped = tapped.filter((id) => id !== card.id);
    else if (!composing || tapped.length < 5) tapped = [...tapped, card.id]; // A hand is five cards at most
  }

  /**
   * Your move (or none, if you're out of the hand): the street resolves, and
   * the rivals' moves are replayed in seat order from the first. On the River
   * everyone just plays a hand, so only a raise is shown; then how the rest
   * answered it.
   */
  function play(action: Action | null) {
    // A move that arrives after the hand is over (a double tap, say) has nothing to act on.
    if (table.phase !== 'hand' || round.result) return;
    before = round;
    const river = composing;
    onplay(action);
    if (action?.type === 'draw' && !action.cardIds.length) fire('pat');
    tapped = [];
    laid = false;
    raising = false;
    // Whoever runs the game has played the street: the table now shows its outcome.
    const r = table.round;
    // Or not yet: other people owe their moves (the phone goes round), and there's nothing to show until they're in.
    if (r.history.length === before.history.length && !r.result) return;
    const moves = r.history.at(-1)!.actions;
    const order = Array.from({ length: r.seats.length }, (_, k) => (r.first + k) % r.seats.length);
    // The Flop and the Turn play out by themselves, every seat in turn (yours too); on the River only a raise is
    // shown, then how the rest answered it, a Next at a time.
    const auto = before.street < 2;
    // Every move with something to show, in its seat: yours too (but your own fold shows nothing new).
    const shown = (s: number, a: Action | null) => !!a && !(s === me && a.type === 'fold') && (auto || !river || (a.type === 'compose' && !!a.raise));
    queue = order.filter((s) => shown(s, moves[s])).map((s) => ({ seat: s, action: moves[s]! }));
    // All of it plays out by itself, in seat order: the Flop's and the Turn's moves, the River's raises, the answers.
    at = -1;
    betsAt = -1;
    boardShown = before.community.length;
    if (!queue.length) afterReplay();
    else {
      view = 'replay';
      void playOut();
    }
  }

  /** A thrown card: up out of the hand, turning, and gone (only in a swap or as you throw, and not when hurried). */
  function thrown(_node: Element, _card?: Card | null) {
    return thrownCard((!!swapping || (view === 'replay' && !!before && before.street < 2)) && !coins.still);
  }

  /** A breath between beats (none when hurried). */
  const pause = (ms: number) => (coins.still ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms)));
  const STEP_MS = 700;
  /** A touch past the throw itself, so a replacement never lands beside a card still on its way out. */
  const THROW_MS = 480;

  /**
   * The Flop's or the Turn's moves, by themselves, in seating order: each
   * seat's thrown cards go, its replacements are dealt (yours face up,
   * slowly), then its money goes in, and a breath before the next.
   */
  async function playOut() {
    coins.begin();
    try {
      for (let i = 0; i < queue.length; i++) {
        // (Never back: a Next tapped meanwhile may have moved it on already, and the money it showed went in once.)
        at = Math.max(at, i);
        const { seat, action } = queue[i];
        if (action.type === 'draw' && action.cardIds.length) {
          swapping = { seat, drawn: 0 };
          // Your own cards went as you threw them: unless that was just now, there's nothing to wait for.
          if (seat !== me || i === 0) await pause(THROW_MS);
          for (let k = 0; k < action.cardIds.length; k++) {
            swapping = { seat, drawn: k + 1 };
            await pause(seat === me ? FACE_UP_MS : FACE_DOWN_MS * 2);
          }
          swapping = null;
        }
        betsAt = Math.max(betsAt, i);
        await tick();
        await coins.idle;
        await pause(STEP_MS);
      }
    } finally {
      swapping = null;
      coins.end();
    }
    afterReplay();
  }

  /**
   * A new player's River: their cards shudder now and then till one's tapped (from a player who never found out that
   * making a hand means tapping the cards for it). For the first dozen Rivers played on this device, then no more.
   */
  const BECKON_RIVERS = 12;
  const RIVERS_KEY = 'wwr.riversPlayed';
  let riversPlayed = $state(
    (() => {
      try {
        return Number(localStorage.getItem(RIVERS_KEY) ?? 0);
      } catch {
        return BECKON_RIVERS;
      }
    })(),
  );
  function go(raise = false) {
    if (!mine) return;
    if (composing && riversPlayed < BECKON_RIVERS) {
      riversPlayed++;
      try {
        localStorage.setItem(RIVERS_KEY, String(riversPlayed));
      } catch {
        // (Not remembered: the shudder lasts a little longer.)
      }
    }
    // The move a line was waiting for closes it as it's made; so does any table talk still up: play comes first.
    // Made while its replies still stood, it skips past the line that would have asked for it.
    const skip = shortcut;
    if (skip) nextLine();
    // (The line the talk is at now, not the one up a moment ago: past a skip, the next hasn't landed yet, and it may be the very line asking for this move.)
    const now = talk ? talk.lines[talk.i] : null;
    if (now?.require || (now && !now.replies && now.size === 'aside')) nextLine();
    if (answering) play({ type: 'match' });
    else if (composing) play({ type: 'compose', cardIds: tappedCards.map((c) => c.id), jokers: tappedSnags.length, raise });
    else play({ type: 'draw', cardIds: tappedCards.map((c) => c.id) });
  }

  /** Dead level: on to the next part of the hand, the pot riding. */
  function ride() {
    onplay({ type: 'ride' });
  }

  function next() {
    if (view === 'verdict' && round.result?.rides) return ride();
    if (view === 'replay') {
      if (at + 1 < queue.length) betsAt = ++at;
      else afterReplay();
    } else if (view === 'reveal') {
      if (revealed + 1 < revealOrder.length) void turnOver(revealOrder[++revealed]);
      else {
        noteSnags();
        view = 'verdict';
      }
    } else if (view === 'verdict') {
      // Past the verdict: the hand's closing lines first, if it has any.
      if (!fire('verdict')) onnext();
    }
  }

  /** Past the rest of the rivals' moves at once: their money goes in without the flights. */
  async function skipReplay() {
    if (view !== 'replay') return;
    coins.rushing = true;
    afterReplay();
    // Their payments are queued once the table updates; the hurry ends when they're done.
    await tick();
    coins.later(async () => {});
  }

  function afterReplay() {
    // A new card for the board waits its turn, after the money.
    if (round.community.length > boardShown) coins.later(dealBoard);
    const res = round.result;
    if (!res) {
      // On to the next street (or a raise to answer): your move, or, with nothing for you to do, on we go without you.
      // (Your move where the replay's Next just was: held a moment, so a tap meant for Next isn't a Check.)
      if (myTurn) {
        if (view === 'replay') holdAMoment();
        view = 'choose';
      }
      else play(null);
      return;
    }
    if (res.byFolds) {
      view = 'verdict';
      return;
    }
    // The showdown: you first (if you're in), then the rest in their seats, left to right.
    const inHand = round.seats.map((_, s) => s).filter((s) => !round.seats[s].folded);
    const others = inHand.filter((s) => s !== me);
    revealOrder = [...(inHand.includes(me) ? [me] : []), ...others];
    revealed = 0;
    view = 'reveal';
    void showdown();
  }

  /** The showdown, by itself: each hand in turn (yours you know: just its name), a breath between, then the verdict. */
  async function showdown() {
    const hand = part;
    coins.begin();
    try {
      for (let i = 0; i < revealOrder.length; i++) {
        // Tapped ahead (Next through the hands, then past the verdict): this showdown is done with.
        if (view !== 'reveal' || part !== hand) break;
        revealed = i;
        await turnOver(revealOrder[i]);
        await pause(STEP_MS);
      }
    } finally {
      coins.end();
    }
    // Only if it's still this hand's showdown: a quick tap may already have moved on to the next hand.
    if (view !== 'reveal' || part !== hand) return;
    noteSnags();
    view = 'verdict';
  }

  // A new hand: the board starts at the Flop, your move (or, with nothing for you to do, on without you).
  // Picked up again mid-hand, the board as it was; between hands, on to the next.
  let handNow = -1;
  $effect(() => {
    const hand = part;
    untrack(() => {
      if (hand === handNow) return;
      const first = handNow === -1;
      handNow = hand;
      tapped = [];
      laid = false;
      raising = false;
      pileGone = [];
      before = null;
      queue = [];
      // A hand picked up again after it was over opens at its verdict.
      view = round.result ? 'verdict' : 'choose';
      boardShown = first ? Math.max(3, round.community.length) : 3;
      showHelp = false;
      if (table.phase === 'handEnd') onnext();
      else if (table.phase === 'hand' && !round.result && !myTurn) play(null);
    });
  });

  // --- Table talk -------------------------------------------------------
  // Captains (and Willie) speaking at the table: a conversation is a list of lines, shown one at a time.
  let talk = $state<{ lines: SpeechLine[]; i: number } | null>(null);
  /** The line the conversation is at; it comes up once every coin in the air has landed. */
  const nextUp = $derived(talk ? talk.lines[talk.i] : null);
  let landedFor = $state<SpeechLine | null>(null);
  /** Which way the last line went off: swiped right, or left (the usual). */
  let exitDir = $state(-1);
  // Once a line's gone off its way, the next goes left unless it's swiped otherwise.
  $effect(() => {
    void line;
    const t = setTimeout(() => (exitDir = -1));
    return () => clearTimeout(t);
  });
  $effect(() => {
    const up = nextUp;
    // (Cleared between conversations: a rematch says the very same lines again.)
    if (!up) {
      landedFor = null;
      return;
    }
    if (up === landedFor || flight.coins > 0 || flight.flows > 0) return;
    // A frame later: coins sent off in the same moment as the line (the antes at a deal) are in the air by then.
    const id = requestAnimationFrame(() => {
      if (flight.coins === 0 && flight.flows === 0) landedFor = up;
    });
    return () => cancelAnimationFrame(id);
  });
  const line = $derived(nextUp && nextUp === landedFor ? nextUp : null);
  $effect(() => {
    if (line?.jolt) untrack(() => onjolt?.());
  });
  /** A line waiting for the coins: the buttons wait with it, so it can't be skipped unseen. */
  const lineWaiting = $derived(!!nextUp && !line);
  /** Exactly these cards tapped, and only these. Whole cards first, then ranks, so `4c` and `4` both find their four. */
  function tappedAre(want: string[]): boolean {
    if (tapped.length !== want.length || tappedSnags.length) return false;
    const open = [...want].sort((a, b) => b.length - a.length);
    return tappedCards.every((c) => {
      const k = open.findIndex((w) => w === c.id || (!isJoker(c) && w === rankLabel(c.rank)));
      return k >= 0 && open.splice(k, 1).length > 0;
    });
  }
  /** A move still to be taught in this conversation (and not yet asked for): the table holds its tongue until then. */
  const lessonAhead = $derived(!line?.require && !!talk?.lines.slice(talk.i).some((l) => l.require));
  /** The line is waiting for a move at the table: the white button only takes that one. */
  const complies = $derived.by(() => {
    const want = line?.require;
    // A move asked for later in the conversation: no playing ahead of it.
    if (!want) return !lessonAhead;
    if (want === 'fold' || want === 'help') return false;
    return tappedAre(want);
  });
  /**
   * A line asking for cards tapped, and they aren't yet (from a player who took the white button, shut until then, for
   * the game frozen): the button asks "What?", and a press has the speaker say it again, in other words, the same
   * cards still asked for. Tapped, the button is the move again.
   */
  const asking = $derived(!complies && Array.isArray(line?.require) && line.require.length > 0);
  /** How many times they've had to say it (the two ways of saying it, in turn). */
  let insisted = 0;
  function insist() {
    if (!talk || !line || !Array.isArray(line.require)) return;
    const cards = cardWords(line.require);
    const action = composing ? t('draw.play') : t('draw.discard');
    // (The very line again, a fresh one, so it comes up as said anew: the same move asked for, no replies, said once.)
    const again: SpeechLine = { ...line, text: t(`tutor.insist.${insisted++ % 2}`, { cards, action }), replies: undefined, id: undefined, next: undefined, branch: undefined, once: undefined, show: undefined, dealing: undefined, jolt: undefined };
    const lines = [...talk.lines];
    lines.splice(talk.i + 1, 0, again);
    exitDir = -1;
    talk = { lines, i: talk.i + 1 };
  }
  /** The cards a line asks for, in words: "jack and king", "queen and deuce", "two threes". */
  function cardWords(want: string[]): string {
    const ranks = want.map((w) => w[0]);
    const named = ranks.map((r) => t(`tutor.rank.${r}`));
    if (ranks.length > 1 && ranks.every((r) => r === ranks[0])) return t('tutor.cards.same', { n: t(`tutor.count.${ranks.length}`), ranks: t(`tutor.ranks.${ranks[0]}`) });
    return named.length > 1 ? `${named.slice(0, -1).join(', ')} ${t('tutor.and')} ${named.at(-1)}` : named[0];
  }
  /** "Show me": the line wants cards tapped to see what they make (no move); its replies wait for them. */
  const naming = $derived(!!line?.names);
  const named = $derived(!!line?.names && tappedAre(line.names));
  // Replies side by side unless one would be cut off on this screen: then they stack (measured, not guessed).
  let actionsEl = $state<HTMLElement>();
  let stackFor = $state<SpeechLine | null>(null);
  const stackReplies = $derived(!!line && stackFor === line);
  $effect(() => {
    const l = line;
    if (!l?.replies || l.replies.length > 2) return;
    tick().then(() => {
      if (line !== l || !actionsEl) return;
      const cut = [...actionsEl.querySelectorAll<HTMLButtonElement>(':scope > button:not([disabled])')].some((b) => b.scrollWidth > b.clientWidth + 1);
      if (cut) stackFor = l;
    });
  });
  /** A line with replies that also takes a move: once the move is tapped, the play buttons replace the replies. */
  const shortcut = $derived(!!line?.replies && !!line.require && complies);
  /** The line has the buttons: an answer to give, or a scene or more to read (one that asks for a move leaves them to play). */
  const holding = $derived(!!line && ((!!line.replies && !shortcut) || (line.size !== 'aside' && !line.require)));
  /** A rival speaking: their lines come from their side of the table. */
  const rivalSpeaks = (who: string) => table.ids.some((id, s) => s !== me && id === who);
  /** Your lines come from your side of the table, theirs from theirs. */
  /** Lines before the deal are being said (the preamble), or the table's only just up: on the river, the board waits off the screen till the round begins. */
  let preamble = $state(true);
  /** What kind of caption the line is (captions.ts): a rival's quip or longer line, yours, anyone else's. */
  const kind = $derived(line ? captionKind(line, { rival: rivalSpeaks(line.who), you: line.who === 'you' }, preamble) : null);
  let feltEl = $state<HTMLElement>();
  let boardEl = $state<HTMLElement>();
  let myPurseEl = $state<HTMLElement>();
  let speechAt = $state<CaptionBox>({ top: 0, bottom: 0 });
  /** Where the line goes (captions.ts): the table measures what its place is pinned to, and it says where. */
  function placeSpeech() {
    if (!line || !kind || !rootEl || !actionsEl || !boardEl || !feltEl || !myPurseEl) return;
    const tbl = rootEl.getBoundingClientRect();
    const rivalsEl = rootEl.querySelector('.rivals');
    const cards = (rivalsEl?.querySelector('.cards, .small-cards') ?? rivalsEl)?.getBoundingClientRect() ?? tbl;
    // The speaker at the table: a lone rival's portrait (it reaches down into their cards' row); at a table of more, their seat,
    // with their small portrait (or their name, with none) to point at.
    const k = table.chairs.findIndex((c) => c.id === line!.who);
    const portrait = table.chairs.length === 1 ? rivalsEl?.querySelector('.portrait-btn')?.getBoundingClientRect() : undefined;
    const seatEl = k >= 0 && table.chairs.length > 1 ? rivalsEl?.querySelectorAll(':scope > .seat')[k] : undefined;
    const seat = seatEl?.getBoundingClientRect();
    const purse = myPurseEl.getBoundingClientRect();
    speechAt = placeCaption(kind, {
      layer: rootEl.querySelector('.speech-slot')?.getBoundingClientRect() ?? tbl,
      top: tbl.top + parseFloat(getComputedStyle(rootEl).paddingTop),
      // (Above any replies stacked over the row too: the caption never under them.)
      buttons: Math.min(actionsEl.getBoundingClientRect().top, actionsEl.querySelector('.stack')?.getBoundingClientRect().top ?? Infinity),
      speaker:
        k < 0
          ? undefined
          : {
              face: portrait ?? seatEl?.querySelector('.mini-portrait, .tag')?.getBoundingClientRect(),
              below: portrait ? Math.max(cards.bottom, portrait.bottom) : (seat?.bottom ?? cards.bottom),
              seat,
              named: seatEl?.querySelector('.tagline')?.getBoundingClientRect().bottom,
            },
      board: boardEl.getBoundingClientRect(),
      heading: (feltEl.querySelector('.river-head') ?? feltEl).getBoundingClientRect().top,
      // (A line pointing at How it works: the heading, its "?" in it, stays in view.)
      ...(line.require === 'help' ? { keep: (feltEl.querySelector('.river-head') ?? feltEl).getBoundingClientRect() } : {}),
      yourName: myPurseEl.querySelector('.my-hand')?.getBoundingClientRect().bottom ?? purse.top,
      yourPurse: purse.bottom,
    });
  }
  $effect(() => {
    if (!line) return;
    untrack(placeSpeech);
    // (The table may still be coming in, its seats and portraits sliding into place: measured again each frame a while.)
    const until = performance.now() + 1800;
    let raf = requestAnimationFrame(function again(now) {
      placeSpeech();
      if (now < until) raf = requestAnimationFrame(again);
    });
    window.addEventListener('resize', placeSpeech);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', placeSpeech);
    };
  });
  /** Starts a conversation, or queues it behind the one under way. */
  function say(lines: SpeechLine[]) {
    if (!lines.length) return;
    // A line said over the deal gives way to whatever comes next.
    if (talk && line?.dealing) talk = { lines, i: 0 };
    else talk = talk ? { ...talk, lines: [...talk.lines, ...lines] } : { lines, i: 0 };
  }
  /** On to the line named `go`, or the next in order; past the last, the conversation is over. */
  function nextLine(go?: string) {
    if (!talk) return;
    const i = nextIndex(talk.lines, talk.i, go);
    talk = i >= 0 && i < talk.lines.length ? { ...talk, i } : null;
    if (!talk) talkOver();
  }
  /** When the line came up, and the line whose beats a Next brought up all at once. */
  let lineAt = 0;
  // (Raw: a line held in plain state comes back a proxy, never === the line.)
  let wholeFor = $state.raw<SpeechLine | null>(null);
  $effect(() => {
    if (line) lineAt = performance.now();
  });
  /** Next (the button, or the caption tapped or swiped): its beats all up first, if some are still to come; then on. */
  function onNext(dir = -1) {
    if (line && kind !== 'quip' && wholeFor !== line && beatsToCome(line, performance.now() - lineAt)) return void (wholeFor = line);
    exitDir = dir;
    nextLine();
  }
  /**
   * A quiz in the talk (Morag's "how many cards make a hand?"): a line's `{guess}` is a number drawn as it comes up (6 to
   * 52, a wrong answer on a button). Anything else in braces stays.
   */
  const guess = $derived.by(() => {
    void line;
    return 6 + Math.floor(Math.random() * 47);
  });
  const fillIn = (text: string) => text.replace(/\{guess\}/g, String(guess));
  const filled = $derived(line ? { ...line, text: Array.isArray(line.text) ? line.text.map(fillIn) : fillIn(line.text), replies: line.replies?.map((r) => ({ ...r, ...(r.label ? { label: fillIn(r.label) } : {}) })) } : null);
  function answer(reply: Reply) {
    exitDir = -1;
    // Shown, not played: the taps go.
    if (line?.names) tapped = [];
    if (reply.effect) ontalk?.(reply.effect);
    if (reply.end) talk = null;
    else nextLine(reply.go);
  }
  /** The lines after a hand, over: on (the next hand, or home), without a word more. */
  /**
   * A line just gone (Next, or an answer), or the rivals' moves just played out by themselves: for a moment
   * the button that takes its place must be held, so the tap meant for Next doesn't land on Check. (And while
   * a passing remark is up over the play, the same.)
   */
  let justTalked = $state(false);
  let hadLine = false;
  let talkedTimer: ReturnType<typeof setTimeout> | undefined;
  function holdAMoment() {
    justTalked = true;
    clearTimeout(talkedTimer);
    talkedTimer = setTimeout(() => (justTalked = false), 1200);
  }
  $effect(() => {
    const now = !!line;
    if (hadLine && !now) holdAMoment();
    hadLine = now;
  });
  $effect(() => () => clearTimeout(talkedTimer));
  function talkOver() {
    if (view === 'verdict' && verdictSaid === table.hand) onnext();
  }
  const speakerName = (who: string) => (who === 'you' ? t('character.captain.you') : who === 'willie' ? t('willie.name') : called(who));
  const lineMs = $derived(line ? autoMs(line, kind === 'quip') : null);
  // A line that closes by itself: the countdown runs on the speaker's portrait, and the table keeps the time.
  $effect(() => {
    if (!lineMs) return;
    const id = setTimeout(() => nextLine(), lineMs);
    return () => clearTimeout(id);
  });
  // For trying captions out in the browser console (dev builds only): say([...]).
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).say = say;

  // How it works, over the table down to the two buttons, which close it.
  let showHelp = $state(false);
  let helpBottom = $state(0);
  function openHelp() {
    if (rootEl && actionsEl) helpBottom = rootEl.getBoundingClientRect().bottom - actionsEl.getBoundingClientRect().top + 6;
    showHelp = true;
  }
  /** The line asks you to open How it works (the "?" beckons) and close it again: then on. */
  const helpWanted = $derived(line?.require === 'help');
  let helpOpened = false;
  $effect(() => {
    const open = showHelp;
    if (!helpWanted) return void (helpOpened = false);
    if (open) helpOpened = true;
    else if (helpOpened) untrack(() => ((helpOpened = false), nextLine()));
  });

  // Snags you just fished out of the deck: Willie announces them.
  let fishedSeen = 0;
  let fishedHand = -1;
  $effect(() => {
    const r = round;
    untrack(() => {
      const caught = r.fished.filter((f) => f.seat === me);
      if (fishedHand !== table.hand) {
        // A resumed hand shouldn't re-announce old catches; a new one starts fresh.
        fishedSeen = fishedHand === -1 ? caught.length : 0;
        fishedHand = table.hand;
      }
      const fresh = caught.slice(fishedSeen);
      fishedSeen = caught.length;
      if (fresh.length) say([{ size: 'scene', who: 'willie', text: t('willie.fished', { jokers: jokerList(fresh.map((f) => f.joker)) }), replies: [{ label: t('willie.ok') }] }]);
    });
  });

  // A line where they show their hand: their cards stay face up for the rest of the hand.
  let showed = $state<{ hand: number; seats: number[] }>({ hand: -1, seats: [] });
  $effect(() => {
    const l = line;
    if (!l?.show) return;
    const seat = table.ids.indexOf(l.who);
    untrack(() => {
      if (seat < 0 || seat === me) return;
      showed = { hand: table.hand, seats: showed.hand === table.hand ? [...showed.seats, seat] : [seat] };
    });
  });
  const shows = (seat: number) => showed.hand === table.hand && showed.seats.includes(seat);

  // The hand's script: each trigger's lines once, when the hand gets there.
  let fired = new Set<string>();
  /** The hand whose lines after the verdict have been said (their end moves on). */
  let verdictSaid = $state(-1);
  function fire(trigger: Trigger): boolean {
    const key = `${table.hand}:${trigger}`;
    const res = round.result;
    const won = !!res && winnerOf(res) === me;
    // Dumped or kept only while the game goes on: at the end, the last word says it all.
    const outcomes = table.ending ? [table.ending] : won ? ['won', res!.dumped.length ? 'dumped' : 'kept'] : ['lost'];
    const holder = (snag: number) =>
      round.seats[me]?.jokers.some((j) => j.index === snag) ? 'you' : round.seats.some((s, i) => i !== me && s.jokers.some((j) => j.index === snag)) ? 'them' : null;
    const lines = script?.[trigger]?.filter(
      (l) => (!l.when || [l.when].flat().some((w) => outcomes.includes(w))) && (l.holding ?? []).every((h) => holder(h.snag) === h.by) && !(l.once && said.includes(l.once)),
    );
    if (!lines?.length || fired.has(key)) return false;
    fired.add(key);
    for (const l of lines) if (l.once) onsaid?.(l.once);
    if (trigger === 'verdict') verdictSaid = table.hand;
    say(lines);
    return true;
  }
  /** The hand whose cards are all dealt: its street's lines may come. */
  let dealtHand = $state(-1);
  /** How long the felt takes to slide back in after the lines before a deal (its transition: 0.8s). */
  const FELT_BACK_MS = 800;
  // A street's lines once its cards are on the table and the moves before them have played out.
  $effect(() => {
    if (table.phase !== 'hand' || round.result || view !== 'choose' || busy || dealtHand !== part || round.street > 2) return;
    const trigger: Trigger = round.street === 0 ? 'flop' : round.street === 1 ? 'turn' : 'river';
    untrack(() => fire(trigger));
  });
  // Nothing covers the table while the cards turn: anything still up goes (the lines after the verdict come later).
  $effect(() => {
    if (view === 'reveal' && line) untrack(() => (talk = null));
  });
  // A hand that ends in folds has no showdown: its closing lines come as it ends (with none, a lesson moves on after a beat).
  $effect(() => {
    if (view !== 'verdict' || !round.result?.byFolds || !script) return;
    untrack(() => {
      if (!fire('verdict')) setTimeout(() => onnext(), 1200);
    });
  });
  /** Waits until nothing is being said (or only a line said over the deal, its last beat out). */
  let quietWaiters: (() => void)[] = [];
  const quiet = () => (talk && !line?.dealing ? new Promise<void>((done) => quietWaiters.push(done)) : Promise.resolve());
  $effect(() => {
    if (talk && !line?.dealing) return;
    const l = line;
    const release = () => {
      const waiting = quietWaiters;
      quietWaiters = [];
      waiting.forEach((done) => done());
    };
    const wait = l?.dealing ? (beats(l).length - 1) * BEAT_MS + 500 : 0;
    if (!wait) return release();
    const id = setTimeout(release, wait);
    return () => clearTimeout(id);
  });

  /** Your cards beckon (a new player's River, none tapped, nobody talking): see BECKON_RIVERS. */
  const beckonCards = $derived(view === 'choose' && myTurn && composing && !laid && tapped.length === 0 && riversPlayed < BECKON_RIVERS && !line);
  /** The hand your taps make: on the River, or when a line asks you to show it. */
  const preview = $derived(
    view === 'choose' && myTurn && (composing || (naming && tapped.length)) ? bestHand([...tappedCards, ...tappedSnags], round.community, { min: tapped.length, max: tapped.length }) : null,
  );

  // --- Showing it ---------------------------------------------------------
  const shownTo = (seat: number) => view === 'verdict' || (view === 'reveal' && revealOrder.includes(seat) && revealOrder.indexOf(seat) <= revealed);
  /** At the showdown, how many of the current rival's played cards are turned over so far (all, once they're done). */
  const TURNED_ALL = 99;
  let turned = $state(TURNED_ALL);
  const FLIP_MS = 750;
  /** This rival's cards are being turned over right now. */
  const turning = (seat: number) => view === 'reveal' && revealOrder[revealed] === seat && turned < TURNED_ALL;
  /** A hand all turned up: its name said, its kept-back cards shown, its played snags lifted. */
  const turnedUp = (seat: number) => shownTo(seat) && !turning(seat);
  /** A rival's showdown: each card it played turned over in turn, a breath apart, then the rest. Yours you know already. */
  async function turnOver(seat: number) {
    const n = played(round.seats[seat].played).filter((c) => !isJoker(c)).length;
    if (seat === me || !n || coins.still || shows(seat)) return;
    coins.begin();
    turned = 0;
    try {
      for (let k = 0; k < n; k++) {
        await pause(k ? FLIP_MS : FLIP_MS / 2);
        turned = k + 1;
      }
      await pause(FLIP_MS);
    } finally {
      turned = TURNED_ALL;
      coins.end();
    }
  }
  /** What a rival did, in a word or two. */
  function moveText(action: Action): string {
    if (action.type === 'fold') return t('hr.move.fold');
    if (action.type === 'compose') return t('hr.move.raise');
    if (action.type === 'match') return t('hr.move.match');
    if (action.type === 'draw' && action.cardIds.length) return t('hr.move.swap');
    const fee = feeFor(round, table.config, (round.history.at(-1)?.street ?? 0) + 1);
    return fee ? t('hr.move.call') : t('hr.move.check');
  }
  /** Settled purses show only at the verdict; until then, what each had at the start of the hand, less what's in the pot. */
  const settled = $derived(view === 'verdict' && !round.result?.rides);
  /** The hand's antes are waiting to go in (the felt sliding back in): the purses show them still there. */
  let antesHeld = $state(false);
  const purse = (seat: number) => (settled ? table.money[seat] : table.start[seat] - (antesHeld ? 0 : betOf(seat)));
  /** What each seat has in the pot, as far as the table has seen. */
  const shownBets = $derived(round.seats.map((_, s) => betOf(s)));
  const potCount = $derived(shownBets.reduce((a, b) => a + b, 0));

  // --- Coins in flight, and the deal ------------------------------------------
  // Money moves through the shared coin queue (coinflow.svelte.ts): a purse at
  // a time, the pile to the winners. The cards are dealt in the same queue,
  // after the antes; a tap anywhere hurries it all along (the stacks just
  // change, as they do for those who'd rather have no motion).
  let rootEl = $state<HTMLElement>();
  let pileEl = $state<HTMLElement>();
  let flown: number[] = [];
  let flownHand = -1;
  let paidHand = -1;
  const purseEl = (seat: number) => rootEl?.querySelector<HTMLElement>(`[data-purse="${seat}"]`) ?? null;
  const coins = new CoinFlow({ purse: purseEl, pot: () => pileEl });

  /** A tap on the table (not on a button or a card: those are moves): everything in the air lands, and whatever is queued happens at once. */
  function hurry(e?: MouseEvent) {
    if (e?.target instanceof Element && e.target.closest('button')) return;
    if (!coins.hurry()) return;
    dealt = DEALT_ALL;
    boardShown = Math.max(boardShown, round.community.length);
  }

  // The deal, as at a real table: one card at a time round the table, from the
  // dealer's left, until everyone has three; then, after a breath, the Flop,
  // each card a thunderclap.
  const DEALT_ALL = 99;
  /** Cards dealt so far this hand, in dealing order (hole cards, then the Flop). */
  let dealt = $state(DEALT_ALL);
  /** The dealer sits just before the first to act (who is on the dealer's left). */
  const dealer = $derived((round.first + round.seats.length - 1) % round.seats.length);
  /** A seat's k-th hole card in dealing order: round by round, from the dealer's left. */
  const dealIndex = (seat: number, k: number) => k * round.seats.length + ((seat - round.first + round.seats.length) % round.seats.length);
  const holeDealt = (seat: number) => [0, 1, 2].filter((k) => dealIndex(seat, k) < dealt).length;
  /** The Flop's i-th card in dealing order: after every hole card. */
  const flopIndex = (i: number) => 3 * round.seats.length + i;
  /** The board as dealt so far: the Flop after every hole card, a new street's card once the replay is done. */
  const boardCards = $derived(Array.from({ length: 5 }, (_, i) => (i < boardShown && (i >= 3 || flopIndex(i) < dealt) ? (round.community[i] ?? null) : null)));
  function deal(): Promise<void> {
    if (coins.still) {
      dealt = DEALT_ALL;
      return Promise.resolve();
    }
    const n = round.seats.length;
    const holes = 3 * n;
    const cards = holes + 3;
    /** How long after card i is dealt before the next: a card of yours (face up) is worth a look; theirs go quicker. */
    const after = (i: number) => {
      if (i === holes - 1) return FLOP_MS[0];
      if (i >= holes) return FLOP_MS[i - holes + 1] ?? FACE_UP_MS;
      return (round.first + (i % n)) % n === me ? FACE_UP_MS : FACE_DOWN_MS;
    };
    return new Promise((done) => {
      const tick = () => {
        // Hurried along: the rest at once.
        if (coins.rushing) dealt = DEALT_ALL;
        if (dealt >= cards) return done();
        const i = dealt++;
        setTimeout(tick, after(i));
      };
      tick();
    });
  }

  /** The next street's card onto the board, in a beat of its own. */
  function dealBoard(): Promise<void> {
    if (coins.still) {
      boardShown = round.community.length;
      return Promise.resolve();
    }
    return new Promise((done) =>
      setTimeout(() => {
        boardShown = round.community.length;
        setTimeout(done, FACE_UP_MS);
      }, FACE_UP_MS / 2),
    );
  }

  // The Last Hand's moment: its name over the table, before the antes go in.
  let announcing = $state(false);
  const ANNOUNCE_MS = 2400;
  function announce(): Promise<void> {
    if (coins.still) return Promise.resolve();
    announcing = true;
    return pause(ANNOUNCE_MS).then(() => {
      announcing = false;
    });
  }

  // Snags changing hands at the verdict slide from where they were (a winner's fan, the board) to the weakest hand's.
  /** Where each snag stood just before the verdict. */
  let snagsWere = new Map<string, DOMRect>();
  function noteSnags() {
    snagsWere = new Map([...(rootEl?.querySelectorAll<HTMLElement>('[data-snag]') ?? [])].map((el) => [el.dataset.snag!, el.getBoundingClientRect()]));
  }
  const SLIDE_MS = 700;
  function slideSnags(ids: string[]): Promise<void> {
    const moves = ids
      .map((id) => ({ from: snagsWere.get(id), el: rootEl?.querySelector<HTMLElement>(`.seat [data-snag="${id}"], .mine [data-snag="${id}"]`) }))
      .filter((m): m is { from: DOMRect; el: HTMLElement } => !!m.from && !!m.el);
    // Waiting their turn, they're not in their new fan yet.
    for (const m of moves) m.el.classList.add('landing');
    return new Promise((done) =>
      coins.later(async () => {
        await Promise.all(
          moves.map(({ from, el }, i) => {
            el.classList.remove('landing');
            if (coins.still) return;
            const to = el.getBoundingClientRect();
            return el
              .animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, zIndex: 30 }, { transform: 'none', zIndex: 30 }], {
                duration: SLIDE_MS,
                delay: i * 150,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'backwards',
              })
              .finished.then(() => {});
          }),
        );
        done();
      }),
    );
  }

  $effect(() => {
    const bets = shownBets;
    const hand = part;
    const winners = settled ? round.result?.winners : undefined;
    untrack(() => {
      const fresh = hand !== flownHand;
      if (fresh && flownHand === -1 && (table.asItStands || round.history.length)) {
        // Taking a seat at a hand under way (or picking it up after a reload): the money's in, the cards are out.
        flownHand = hand;
        flown = [...bets];
        dealt = DEALT_ALL;
        dealtHand = hand;
        // What was to be said before the deal is said again: a conversation may be the whole point of the table (Willie, before she hits).
        preamble = fire('deal');
        return;
      }
      if (fresh) {
        flownHand = hand;
        // What's in a riding pot stays there: only the new antes go in.
        if (!round.part) flown = bets.map(() => 0);
        coins.reset();
        dealt = 0;
        // The Last Hand is announced before anything moves.
        if (round.stakes > 1) coins.later(announce);
      }
      // In seat order from the first, so the pile fills the way the table played: a purse at a time.
      const from = [...flown];
      const to = [...bets];
      const payIn = () => {
        for (let j = 0; j < to.length; j++) {
          const s = (round.first + j) % to.length;
          if (to[s] > from[s]) coins.payIn(s, from[s], to[s], s === me ? pileGone.splice(0) : undefined);
        }
      };
      flown = [...bets];
      // A new hand: any lines before the deal (the felt slid away while they're said), the antes in, then the deal.
      // (The antes wait for the felt: poured while it's away, they'd fly off the table, pot and all.)
      if (fresh) {
        const away = preamble;
        const said = fire('deal');
        preamble = said;
        if (said || away) antesHeld = true;
        const go = () => {
          if (leaving) return;
          preamble = false;
          if (said || away) coins.later(() => new Promise((r) => setTimeout(r, FELT_BACK_MS)));
          antesHeld = false;
          payIn();
          coins.later(() => deal().then(() => void (dealtHand = hand)));
        };
        if (said) void quiet().then(arrived).then(go);
        else if (arriving) void arrived().then(go);
        else go();
      } else payIn();
      if (winners && paidHand !== hand) {
        paidHand = hand;
        const side = table.side ?? [];
        coins.payOut(winners, !!table.config.attrition, winners.some((w) => side.includes(w)) ? side : []);
        const dumped = round.result ? [...round.result.dumped, ...round.result.boardTaken] : [];
        if (dumped.length) void slideSnags(dumped.map((j) => j.id));
      }
    });
  });
  /** The table is moving: money in the air, cards being dealt. The buttons wait. */
  const busy = $derived(coins.pending > 0);
  /** What a seat has paid into the pot this hand (its snags' stake with it) and won (at the verdict): its purse settles them. */
  const paidOut = (seat: number) => (settled && round.result ? round.bets[seat] : antesHeld ? 0 : betOf(seat));
  const wonIn = (seat: number) => (settled && round.result ? round.result.share[seat] : 0);
  /** The street the board shows (a new card waits for the replay to end). */
  const streetName = $derived(STREETS[Math.min(boardShown - 3, 2)]);
  const who = (s: number) => (s === me ? t('character.captain.you') : tagName(table.ids[s]));
  const verdictText = $derived.by(() => {
    const res = round.result;
    if (!res) return '';
    if (res.rides) return t('hr.rides');
    // You get your own line ("You take the pot!"), not your name in theirs.
    // (A table's own win line says the winning only: not where the snags go.)
    // (With no pot, a friendly game or a lesson, the hand's won and nothing's taken.)
    const hand = round.potMode ? '' : '.hand';
    const line = (key: string, s: number) => (s === me ? ((key === 'hr.wins' || key === 'hr.byFolds') && table.winLine) || t(`${key}${hand}.you`) : t(`${key}${hand}`, { name: who(s) }));
    // You folded and one captain is left: say so (with more still at the table, the rest folded too).
    if (res.byFolds && me >= 0 && round.seats[me].folded && res.winners.length === 1 && round.seats.length === 2) return t(`hr.youFolded${hand}`, { name: who(res.winners[0]) });
    // The snags: only whether you unloaded yours or took some on, and how many. Which, and to whom, the table
    // shows as they go (you tapped them: what they're called doesn't change what they do).
    const snags = (kind: 'unload' | 'take', n: number) => (n === 1 ? t(`hr.snags.${kind}.one`) : t(`hr.snags.${kind}`, { n: t(`number.${n}`).toLowerCase() }));
    const yours = me >= 0 ? round.seats[me].played.filter(isJoker).map((j) => j.id) : [];
    const unloaded = res.winners.includes(me) && res.weakest !== null ? res.dumped.filter((j) => yours.includes(j.id)).length : 0;
    const taken = res.weakest !== null && res.weakest === me ? res.dumped.length + res.boardTaken.length : 0;
    const moved = taken ? snags('take', taken) : unloaded ? snags('unload', unloaded) : '';
    if (res.byFolds) return [line('hr.byFolds', res.winners[0]), moved].filter(Boolean).join(' ');
    const wins = res.winners.length > 1 ? t(`hr.split${hand}`, { names: res.winners.map(who).join(' & ') }) : line('hr.wins', res.winners[0]);
    return [wins, moved, table.aftermath].filter(Boolean).join(' ');
  });
  const handName = (seat: number) => {
    const h = round.result?.hands[seat];
    return h ? handLabel(h) : null;
  };
  /** How a rival looks: at the verdict, pleased or not; before it, the emptier their purse, the more it shows. */
  function rivalMood(seat: number): MoodBlend {
    // Saying something in a mood of their own: their face in the seat says it too.
    if (line?.mood && line.who === table.ids[seat]) return line.mood;
    const res = round.result;
    if (view === 'verdict' && res) return res.rides ? 'nervous' : res.winners.includes(seat) ? 'confident' : 'nervous';
    if (view === 'choose' && round.raisers.includes(seat)) return 'confident';
    const start = table.start[seat] || 1;
    const nerves = Math.min(1, Math.max(0, 1 - purse(seat) / start));
    // (A hand who's low about their part of the boat looks it all evening; a proud one, till the purse empties.)
    const own = moods[table.ids[seat]];
    if (own === 'nervous') return 'nervous';
    if (own === 'confident') return { confident: 1 - nerves * 0.8, nervous: nerves * 0.8 };
    return { neutral: 1 - nerves * 0.8, nervous: nerves * 0.8 };
  }
  /** A rival's line under their cards: the move being shown, their hand at the showdown, or that they're out of it. */
  function rivalLine(seat: number): string {
    if (view === 'replay' && focus === seat) return moveText(queue[at].action);
    // While the rest answer a raise, the raisers keep saying so.
    if (view === 'choose' && round.street === 3 && round.raisers.includes(seat)) return t('hr.raised');
    if (turnedUp(seat) && handName(seat)) return twoLines(handName(seat)!.call);
    return seen(seat).seats[seat].folded ? t('hr.folded') : '';
  }
  const played = (cards: (Card | null)[]) => cards.filter((c): c is Card => c !== null);
  /** A rival's cards as they should be seen: face down while held (thrown ones leave, replacements are dealt in); at the showdown the played ones turning over one by one, then what they kept back, dimmed. */
  function rivalCards(seat: number): SeatCard[] {
    const s = seen(seat).seats[seat];
    const shown = played(s.played).filter((c) => !isJoker(c));
    if (s.folded && !shows(seat)) return s.hand.map((_, i) => ({ key: `f${i}`, faceDown: true, faded: true }));
    // Shown (a lesson, an encounter): face up, as they are, for the rest of the hand.
    if (shows(seat) && !(shownTo(seat) && shown.length))
      return [
        ...shown.map((card): SeatCard => ({ key: card.id, card, fresh: true })),
        ...handOf(seat).flatMap((card, slot): SeatCard[] => (card && shown.length + slot < holeDealt(seat) ? [{ key: card.id, card, fresh: true, held: shown.length + slot }] : [])),
      ];
    if (shownTo(seat) && shown.length)
      return [
        ...shown.map((card, k): SeatCard => (turning(seat) && k >= turned ? { key: card.id, faceDown: true } : { key: card.id, card, deal: turning(seat) ? 'flip' : null })),
        ...s.hand.map((card): SeatCard => (turnedUp(seat) ? { key: card.id, card, faded: true } : { key: card.id, faceDown: true, faded: true })),
      ];
    return handOf(seat).flatMap((card, slot): SeatCard[] => (card && slot < holeDealt(seat) ? [{ key: `h${slot}`, faceDown: true, deal: 'top', held: slot }] : []));
  }
  const myPlayed = $derived(mine ? played(mine.played).filter((c) => !isJoker(c)) : []);
  const myPlayedSnags = $derived(new Set(mine ? played(mine.played).filter(isJoker).map((c) => c.id) : []));
  /**
   * A seat's snags. At the showdown, as they stood before the River was
   * played (those played lift out of the fan); at the verdict, those it owns
   * now (a winner's played snags have gone to the weakest hand).
   */
  const snagsOf = (seat: number) => (view === 'reveal' && before ? before : seen(seat)).seats[seat].jokers;
  const mySnags = $derived(mine ? snagsOf(me) : []);

  // --- The pile: what you're putting in -------------------------------------
  /**
   * What your move would put in, set out over your snags before you make it (the author's "pile"): on the Flop and
   * the Turn the fee and your swaps, facing a raise the match, on the River your snags' stake (the engine's rule)
   * and a raise once you've pressed Raise. Each change moves coins between your purse and the pile, coin by coin
   * (the antes go straight in at the deal: nothing's set out till the cards are dealt). Made, the move's coins wait on the pile until the table has seen it,
   * then fly on to the pot.
   */
  let raising = $state(false);
  const myStake = $derived(meIn && composing ? forfeitFor(round, me, tappedSnags.length, table.config) : 0);
  const pending = $derived(
    !round.potMode || !meIn || table.proxy || view !== 'choose' || !myTurn || dealtHand !== part || antesHeld
      ? 0
      : composing
        ? myStake + (raising ? Math.min(round.raise, left - myStake) : 0)
        : Math.min(cost, left),
  );
  /** Made, but not yet seen by the table (the replay hasn't come to you). */
  const committed = $derived(me >= 0 && !settled ? Math.max(0, round.bets[me] - betOf(me)) : 0);
  const pile = $derived(pending + committed);
  let pileShown = 0;
  let paidSeen = 0;
  /** Where the pile's coins stood as they went to the pot: their flights start there (`payIn`). */
  let pileGone: DOMRect[] = [];
  /** Your purse's coins still on show, in spending order (the next to go first). */
  const purseCoins = () =>
    [...(purseEl(me)?.querySelectorAll<HTMLElement>('.coin[data-d]:not(.spent):not(.held)') ?? [])].sort((a, b) => Number(a.dataset.d) - Number(b.dataset.d));
  const pileCoin = (k: number) => rootEl?.querySelector<HTMLElement>(`[data-wager] [data-s="${k}"]`) ?? null;
  const coinClass = () => (table.currency === 'buttons' ? 'flying-coin button' : undefined);
  // (Before the screen changes: where the coins that are about to go stood.)
  $effect.pre(() => {
    const now = pile;
    const paid = me >= 0 ? betOf(me) : 0;
    untrack(() => {
      const was = pileShown;
      const paying = paid > paidSeen;
      pileShown = now;
      paidSeen = paid;
      if (now === was || !round.potMode) return;
      const gap = 60;
      if (now > was) {
        if (coins.still) return;
        // Over to the pile: the purse's next coins, from where they stand, each onto its spot.
        const from = purseCoins()
          .slice(0, now - was)
          .map((c) => c.getBoundingClientRect());
        void tick().then(() =>
          from.forEach((rect, i) => {
            const spot = pileCoin(was + i);
            if (spot) void flyFromRect(rect, spot, i * gap, coinClass());
          }),
        );
        return;
      }
      const from = Array.from({ length: was - now }, (_, i) => pileCoin(now + i)?.getBoundingClientRect() ?? null);
      // Paid in: on to the pot, from the pile (the coin flow picks them up, in its turn).
      if (paying) return void (pileGone = from.filter((r): r is DOMRect => !!r));
      if (coins.still) return;
      // Home again: the top coin first, back onto the purse's next spots.
      void tick().then(() => {
        const spots = purseCoins().slice(0, was - now);
        from.forEach((rect, i) => {
          const spot = spots[i];
          if (rect && spot) void flyFromRect(rect, spot, (was - now - 1 - i) * gap, coinClass());
        });
      });
    });
  });
  const myCall = $derived(preview ? handLabel(preview) : mine && shownTo(me) ? handName(me) : null);

  const callout = $derived(preview ? handLabel(preview) : null);
  /** Board cards your hand uses: marked below. The hand you're making (not while a lesson waits to show you), or at the showdown the one you played. */
  const usedIds = $derived(
    new Set(shownTo(me) && round.result?.hands[me] ? round.result.hands[me]!.cards.map((c) => c.id) : lessonAhead && !naming ? [] : (preview?.cards.map((c) => c.id) ?? [])),
  );
  /** Board cards their hand uses, marked above: the rival being shown down (or, with one opponent, theirs at the verdict). */
  const theirBoard = $derived.by(() => {
    const inHand = round.seats.map((_, i) => i).filter((i) => i !== me && !round.seats[i].folded);
    const seat = view === 'reveal' ? revealOrder[revealed] : view === 'verdict' && inHand.length === 1 ? inHand[0] : -1;
    const hand = seat >= 0 && seat !== me && turnedUp(seat) ? round.result?.hands[seat] : null;
    return new Set(hand ? hand.cards.map((c) => c.id) : []);
  });
  /** Folding gives up what you've put in so far: the black button says so, while you may fold at all. */
  // (Just Fold: how deep you're in isn't counted at the table.)
  const foldLabel = t('draw.fold');
  function fold() {
    if (!canFold(round, me)) return;
    if (line?.require === 'fold') nextLine();
    play({ type: 'fold' });
  }

  /** Snags on the board, and any riding with the pot: at stake, the weakest hand takes them. */
  const stakes = $derived([...(round.staked ?? []), ...boardCards.filter((c): c is Card => !!c && isJoker(c))]);

  // --- Fitting the screen --------------------------------------------------
  // The table is drawn to the screen's width, and its height follows (the cards are sized by the columns).
  // On a short screen (a phone with its browser's bars showing) that can run past the bottom and take the
  // buttons with it: then the cards get smaller, just enough for all of it to fit. The table keeps its
  // width (narrowing it squeezed the names, the portraits and what's said into a column down the middle).
  let cardCap = $state<number | null>(null);
  /**
   * How tall the table is laid out, ignoring transforms: a piece sliding in or out, or a card in flight,
   * reaches past the bottom for a moment, and mustn't squeeze the table for the rest of the game.
   */
  function laidOut(el: HTMLElement): number {
    let bottom = 0;
    for (const c of el.children) if (c instanceof HTMLElement && getComputedStyle(c).position !== 'absolute') bottom = Math.max(bottom, c.offsetTop + c.offsetHeight);
    return Math.max(el.clientHeight, bottom + parseFloat(getComputedStyle(el).paddingBottom || '0'));
  }
  async function fitScreen() {
    if (!rootEl) return;
    cardCap = null;
    await tick();
    const room = window.innerHeight;
    if (laidOut(rootEl) <= room + 1) return;
    // The biggest cards that fit, found by halving (a few layouts, no flicker: they all happen before the next frame).
    // (Between a card too small to read and one bigger than the columns would ever make it.)
    let lo = 32;
    let hi = Math.ceil(rootEl.clientWidth / 4);
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      cardCap = mid;
      await tick();
      if (laidOut(rootEl) <= room + 1) lo = mid;
      else hi = mid;
    }
    cardCap = lo;
  }
  $effect(() => {
    // (Again for a new table: who sits there, not just how many. The same company keeps its card size all game.)
    void table.chairs.map((c) => c.id).join();
    untrack(() => void fitScreen());
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void fitScreen(), 150);
    };
    window.addEventListener('resize', again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', again);
    };
  });
  /**
   * Keys: 1 to 5 tap your cards, left to right (as a tap would: picked, or put back); Esc, the menu. (The
   * buttons' own keys are heavy.ts's: ← for the black, → Space Return for the white.)
   */
  function keys(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || (e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
    if (e.key === 'Escape') {
      // (Something open over the table closes on its own Esc: the menu only when nothing is.)
      if (!e.defaultPrevented && !document.querySelector('.zoom, .ladder:not(.inline), .help-layer')) onmenu();
      return;
    }
    const n = Number(e.key);
    if (!Number.isInteger(n) || n < 1 || !mine) return;
    const card = mine.hand[n - 1];
    if (card) {
      e.preventDefault();
      tap(card);
    }
  }
  /** Snags shuffled into the deck, still in it: every card drawn might be one. */
  const deckSnags = $derived(round.deck.filter(isJoker).length);
</script>

<svelte:window onkeydown={keys} />
<!-- A tap anywhere, while the table is moving, hurries it along. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="table" class:buttons={table.currency === 'buttons'} class:preamble style:--card-cap={cardCap ? `${cardCap}px` : null} bind:this={rootEl} onclick={hurry}>
  {#if showHelp}<div class="help-layer layer" style="bottom: {helpBottom}px"><HowTo /></div>{/if}
  <!-- How it works covers what's said: the line comes back when it closes. -->
  {#if line && !showHelp}
    <!-- Each line slides in from the right, and out the way it went (swiped, or left on a button). (Its way out
         is local: when the whole table goes, a voyage started afresh say, it goes with it, not 220 ms later.) -->
    {#key line}
    <div class="speech-slot" class:over-buttons={kind === 'ours'} in:fly|global={{ x: 70, duration: 260, opacity: 0 }} out:fly={{ x: 90 * exitDir, duration: 220, opacity: 0 }}>
    <Speech
      line={filled ?? line}
      name={speakerName(line.who)}
      kind={kind ?? 'centre'}
      top={speechAt.top}
      bottom={speechAt.bottom}
      left={speechAt.left}
      right={speechAt.right}
      notch={speechAt.notch}
      whole={wholeFor === line}
      onnext={line.replies || line.require ? undefined : (dir) => onNext(dir)}
    />
    </div>
    {/key}
  {/if}
  <!-- Your opponents across the top, in seat order: one across the whole width, two or three sharing it. -->
  <div class="rivals">
    {#each table.chairs as chair (chair.id)}
      {@const seat = chair.seat}
      {#if seat < 0}
        <!-- Broke: still at the table, watching from the rail. -->
        <OpponentSeat id={chair.id} seat={-1} span={12 / table.chairs.length} cards={[]} {thrown} snags={[]} discarded={[]} purse={{ amount: 0, start: 0 }} broke />
      {:else}
        {@const s = seen(seat).seats[seat]}
        <OpponentSeat
          id={chair.id}
          {seat}
          span={12 / table.chairs.length}
          quipped={kind === 'quip' && table.chairs.length > 1 && line?.who === chair.id}
          cards={rivalCards(seat)}
          {thrown}
          mood={rivalMood(seat)}
          snags={snagsOf(seat)}
          snagLook={(card) => ({ lifted: turnedUp(seat) && s.played.some((c) => c.id === card.id) })}
          discarded={s.discarded}
          flopDiscards={s.flopDiscards}
          purse={round.potMode ? { amount: purse(seat), start: table.start[seat], keep: table.hand, paid: paidOut(seat), won: wonIn(seat), neat: table.neat } : null}
          line={rivalLine(seat)}
          lineCategory={turnedUp(seat) ? (round.result?.hands[seat]?.category ?? null) : null}
          dealer={dealer === seat}
          focus={focus === seat}
          folded={s.folded}
          onselect={onseat ? () => onseat(seat) : undefined}
        >
          {#snippet portrait()}{#if line && lineMs && line.who === chair.id && (kind === 'quip' || kind === 'long')}{#key line}<Countdown ms={lineMs} />{/key}{/if}{/snippet}
        </OpponentSeat>
      {/if}
    {/each}
  </div>

  <!-- The river: the street, the pot and the board. -->
  <div class="felt" bind:this={feltEl}>
    <!-- The Last Hand says so over the street's name (it plays for double). -->
    <!-- Only when the stakes are up (a hand starts that way, so nothing moves mid-hand). -->
    {#if round.stakes > 1}<p class="last-hand">{t('hr.lastHand')}</p>{/if}
    <div class="river-head">
      <!-- Which crossing, and the snags in the deck (face down: how many is public, which ones isn't). -->
      <span class="crossing">
        <!-- Which hand of how many, without a figure: a dot a hand, white to come, black (white-rimmed) once reached, left to right. -->
        {#if table.rounds}
          <span class="rounds" role="img" aria-label={t('river.handOf', { n: table.rounds.at, of: table.rounds.of })}>
            {#each Array.from({ length: table.rounds.of }, (_, i) => i) as i (i)}<span class="round" class:reached={i < table.rounds.at}></span>{/each}
          </span>
        {:else}{table.label ?? ''}{/if}<DeckSnags count={deckSnags} />
      </span>
      <span class="street">
        {table.heading ?? (round.part ? t(`street.part.${Math.min(round.part, 2)}`) : t(`street.${streetName}`))}
        <!-- Every street has a second line, so nothing moves. -->
        <span class="street-sub">{table.heading ? '' : round.part ? t(`street.${streetName}`) : round.result ? '' : t(`street.sub.${composing && streetName === 'river' ? 'compose' : streetName}`)}</span>
      </span>
      <span class="help-spot">
        <!-- (A lesson pointing at it: a hand points too, as the papers' notices do. Text, not an emoji.) -->
        {#if helpWanted && !showHelp}<span class="point" aria-hidden="true">{'\u261E\uFE0E'}</span>{/if}
        <button class="ghost icon" class:beckon={helpWanted && !showHelp} onclick={openHelp} aria-label={t('title.howTo')}>?</button>
      </span>
    </div>
    {#if announcing}
      <!-- The Last Hand: its moment, before the antes. -->
      <div class="title-card" aria-live="polite">
        <p class="big">{t('hr.lastHandTitle')}</p>
        <p class="small">{t('hr.lastHandStakes')}</p>
      </div>
    {/if}
    <!-- Between hands, whatever comes then (the standings, a captain's details) takes the board's place; it stays, hidden, so nothing moves. -->
    <div class="board-place" class:covered={!!cover}>
      <PotBand count={potCount} paid={settled} outcome={view === 'verdict' ? verdictText : null} won={!!round.result?.winners.includes(me)} wordy bind:el={pileEl} />
      <Board cards={boardCards} marks={(card) => ({ above: theirBoard.has(card.id), below: usedIds.has(card.id) })} bind:el={boardEl} />
      {#if cover}<div class="cover">{@render cover()}</div>{/if}
    </div>
    <!-- Always there, so a snag coming up never moves the table; empty when nothing is at stake (after a fold the snag goes back into the deck). -->
    <p class="stakes">{#if stakes.length && !cover && !round.result?.byFolds}{t('table.stakes')}: {stakes.map(cardLabel).join(', ')}{/if}</p>
  </div>

  <!-- Your side, as in a duel: your money nearest the pot, then your cards, your snags and your discards. -->
  <!-- (Stepping aside while a stack of answers rises over it: a question's being put, not a card asked for.) -->
  <div class="mine" class:hushed={!!line?.replies && (line.replies.length > 2 || stackReplies) && !shortcut && !line.names && !line.require}>
    {#if mine && !shownTo(me) && preview && (naming || !lessonAhead)}
      <!-- On the River (or when a line asks you to show it) the hand you're making, named under the board, short ("Two
           pair": the board says the rest), its nickname under it where there's room. Your coins and discards stay. -->
      <div class="hand-call" aria-live="polite">
        <button class="call ladder-link" onclick={() => (cardPrefs.ladder = preview?.category ?? 'all')}>{shortCall(preview)}</button>
        {#if callout?.lingo}<span class="lingo">{callout.lingo}</span>{/if}
      </div>
    {/if}
    <div class="my-purse" data-purse={me} bind:this={myPurseEl}>
      {#if mine}
        {#if round.potMode}<Purse amount={purse(me)} start={table.start[me]} showAmount={false} focus={18} label={t('character.captain.you')} keep={table.hand} paid={paidOut(me)} won={wonIn(me)} held={pile} tidy neat={table.neat} />{/if}
        <!-- (Once your cards are coming: before the deal it sat alone, a white dot with nothing beside it.) -->
        {#if dealer === me && holeDealt(me) > 0}<span class="button own" title={t('hr.dealer')}></span>{/if}
        {#if shownTo(me) && myCall}
          <!-- At the showdown your hand's name, one line above your coins (the pot may fly to them). -->
          <button class="my-hand ladder-link" onclick={() => (cardPrefs.ladder = round.result?.hands[me]?.category ?? 'all')}>{myCall.lingo ?? twoLines(myCall.call)}</button>
        {/if}
      {:else}
        <p class="my-hand">{t('hr.youAreOut')}</p>
      {/if}
    </div>
    {#if mine}
      <MyCards
        played={myPlayed}
        hand={handOf(me).flatMap((card, slot) => (card && (slot >= 3 || dealIndex(me, slot) < dealt) ? [{ card, slot }] : []))}
        look={(card) => ({
          selected: (composing || naming) && tapped.includes(card.id),
          used: (composing || naming) && usedIds.has(card.id) && !tapped.includes(card.id),
          toss: !composing && !naming && tapped.includes(card.id),
          faded: mine.folded || (shownTo(me) && myPlayed.length > 0) || (laid && !tapped.includes(card.id)),
        })}
        ontap={view === 'choose' && meIn ? tap : undefined}
        {thrown}
        snags={mySnags}
        snagLook={(card) => ({
          selected: tapped.includes(card.id),
          used: myPlayedSnags.has(card.id),
          lifted: shownTo(me) && myPlayedSnags.has(card.id),
        })}
        onsnag={view === 'choose' && meIn && composing ? tap : undefined}
        discarded={mine.discarded}
        flopDiscards={mine.flopDiscards}
        beckon={beckonCards}
        {pile}
      />
    {/if}
  </div>

  <!-- The two buttons. Call, Swap and Play hand are held (heavy); the rest are light taps. -->
  <ActionBar inert={busy || lineWaiting} bind:el={actionsEl}>
    {#if buttons}
      {@render buttons()}
    {:else if showHelp}
      <!-- How it works is up: Menu (the way out mid-hand) and Close. -->
      <button class="ghost" data-heavy="true" onclick={() => ((showHelp = false), onmenu())}>{t('end.pause')}</button>
      <button onclick={() => (showHelp = false)}>{t('draw.close')}</button>
    {:else if line?.replies && !shortcut}
      <!-- A line waiting for an answer (Replies: the same at every conversation). "Show me" waits for the cards it asks you to tap. -->
      <Replies replies={filled?.replies ?? line.replies} onanswer={answer} disabled={naming && !named} stacked={stackReplies} />
    {:else if holding}
      <!-- A scene to read: skip the conversation, or on to the next line. -->
      <!-- (Next black too, while they talk: the play's white button that follows reads as a different one.) -->
      <button class="ghost" onclick={() => (talk = null)}>{t('show.skip')}</button>
      <button class="ghost" onclick={() => onNext()}>{t('show.next')}</button>
    {:else if view === 'choose' && myTurn && composing && round.raise && laid}
      <!-- The River, your hand laid: raise on it, or let it stand. Either commits you. -->
      <!-- All in already: nothing left to raise with. -->
      <!-- Raise: two short presses, its coins set out on your pile between them (Back takes them home). No raising on credit. -->
      {#if raising}
        <button class="ghost" onclick={() => (raising = false)}>{t('draw.back')}</button>
        <button onclick={() => go(true)}>{round.raise > left - myStake ? t('draw.allIn') : t('hr.raise')}</button>
      {:else}
        <button class="ghost" onclick={() => (raising = true)} disabled={!canRaise(round, me, tappedSnags.length, table.config)}>{t('hr.raise')}</button>
        <button onclick={() => go()} data-heavy="true">{t('show.next')}</button>
      {/if}
    {:else if view === 'choose' && myTurn && composing && round.raise}
      <!-- The River, first: lay your hand (held: high stakes, heavy decisions; then Raise or Next commits it). -->
      <button class="ghost" disabled>{t('draw.fold')}</button>
      <button onclick={() => (laid = true)} data-heavy="true">{move.label}</button>
    {:else if view === 'choose' && myTurn}
      <!-- A line asking for a move: only that move will do (no folding your way out of a lesson). -->
      <button class="ghost" onclick={fold} disabled={!!table.proxy || dealtHand !== part || !canFold(round, me) || (line?.require ? line.require !== 'fold' : !complies)}>{foldLabel}</button>
      <!-- (Asked for cards not tapped yet: "What?", and the speaker says it again.) -->
      {#if asking && dealtHand === part}
        <button onclick={insist}>{t('tutor.what')}</button>
      {:else}
        <button onclick={() => go()} disabled={dealtHand !== part || !complies} data-heavy={composing || answering || tappedCards.length > 0 || Math.min(cost, left) > 0 || justTalked || !!line ? 'true' : undefined}>{move.label}</button>
      {/if}
    {:else if view === 'replay'}
      <!-- The rivals' turns: Next through them, one by one, or Skip to the end. -->
      <button class="ghost" onclick={skipReplay}>{t('show.skip')}</button>
      <button onclick={next}>{t('show.next')}</button>
    {:else}
      <button class="ghost" data-heavy="true" onclick={onmenu}>{t('end.pause')}</button>
      <button onclick={next}>{t('show.next')}</button>
    {/if}
  </ActionBar>

</div>

<style>
  /* The board's place: the pot over the board, and between hands whatever covers them (they stay, hidden, so nothing moves). */
  .board-place {
    position: relative;
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
  }
  .board-place.covered > :global(:not(.cover)) {
    visibility: hidden;
  }
  .cover {
    position: absolute;
    inset: 0;
    z-index: 2;
    overflow: auto;
  }
  /*
   * The duel's screen grid: 12 columns (a card is two and a gap wide), the
   * table kept to the bottom so the buttons sit where they always do.
   */
  /* A caption's own layer over the table: the caption is placed in it as it was in the table (it's the table's size). */
  .speech-slot {
    position: absolute;
    inset: 0;
    z-index: 20;
    pointer-events: none;
  }
  .speech-slot > :global(*) {
    pointer-events: auto;
  }
  /* The player's own line: its circle comes down over the top of the button below (it takes no taps). */
  .speech-slot.over-buttons {
    z-index: 52;
  }
  .table {
    --gap: 0.5rem;
    container-type: inline-size;
    position: relative;
    /* Over the film's vignette (app.css), under its grain: the edges' darkness falls on the scene behind, not the table. */
    z-index: 2;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    row-gap: clamp(0.5rem, 2vh, 1.4rem);
    /* Spread top to bottom: a tall phone's room goes between the rivals, the board and your side. */
    align-content: space-between;
    width: 100%;
    /* As wide as the screen allows, till the table stops making sense. (Short of height, the cards shrink: fitScreen.) */
    max-width: 720px;
    min-height: 100svh;
    margin: 0 auto;
    padding: 1rem 1rem calc(0.75rem + var(--foot));
  }
  /*
   * A short screen (a phone with its browser's bars showing): the room between things taken in first, so the
   * cards needn't shrink (fitScreen). About 30px: the padding, the gaps, and the street's heading (below).
   */
  @media (max-height: 760px) {
    .table {
      row-gap: 0.35rem;
      padding-top: 0.4rem;
      padding-bottom: calc(0.4rem + var(--foot));
    }
  }
  .table > :not(.layer) {
    --col: calc((100cqw - 11 * var(--gap)) / 12);
    /* (Smaller on a short screen: fitScreen.) */
    --card-w: min(calc(2 * var(--col) + var(--gap)), var(--card-cap, 999px));
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
  }
  .felt > *,
  .mine > * {
    grid-column: 1 / -1;
  }
  .table :global(.card:not(.huge)) {
    --w: var(--card-w) !important;
  }
  /* The dealer's button: the dealer this hand (the one on their left acts, and draws, first). */
  .button {
    flex: none;
    align-self: center;
    width: calc(0.6 * var(--u, 1rem));
    height: calc(0.6 * var(--u, 1rem));
    border-radius: 50%;
    background: var(--paper);
    box-shadow:
      0 0 0 2px #0c0c0b,
      0 0 0 3px var(--grey);
  }
  .button.own {
    position: absolute;
    top: 4px;
    right: 4px;
  }

  /* The river: the street, the pot, the board. */
  /* (Plain: its faint ruled lines read as a mistake, not a choice. Something with a reason to be there, for chapter two, perhaps.) */
  .felt {
    text-align: center;
  }
  .street {
    margin: 0;
    font-family: var(--title-font);
    font-size: calc(1.3 * var(--u, 1rem));
  }

  /* Your side: the duel's rows (cards in columns 1–6, the snag fan 7–10, the discards 11–12). */
  .mine {
    row-gap: calc(0.4 * var(--u, 1rem));
    transition: opacity 0.2s;
  }
  /* Several answers stacked over it (and none of them about your cards): your side gives way, not half-covered. */
  .mine.hushed {
    opacity: 0;
  }
  /*
   * The purse's row: your coins; your discards (MyCards) on the right, on every street. (The hand you're making is
   * named over it, under the board: `.hand-call`.)
   */
  .my-purse {
    position: relative;
    z-index: 2;
    grid-row: 1;
    min-height: 72px;
    pointer-events: none;
  }
  .my-purse > * {
    pointer-events: auto;
  }
  /* A short screen: the row as tall as the coins (and the pile beside them, MyCards), no more. */
  @media (max-height: 760px) {
    .my-purse {
      min-height: 60px;
    }
  }
  .mine > :global(.side-row) {
    grid-row: 1;
  }
  :global(.short) .my-purse {
    min-height: 56px;
  }
  .my-hand {
    white-space: pre-line;
    position: absolute;
    /* (A little above the coins: there's room, and it needn't lie over them.) */
    top: calc(0.8 * var(--u, 1rem) - 8px);
    left: 0;
    right: 0;
    margin: 0;
    text-align: center;
    font-style: italic;
    font-size: calc(0.95 * var(--u, 1rem));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-shadow:
      0 0 3px #000,
      0 0 6px #000;
    /* Only the words are a tap target (the hands, best first). */
    width: fit-content;
    max-width: 100%;
    margin: 0 auto;
  }
  /* The Last Hand's title, over the pot and the board for a moment. */
  .felt {
    position: relative;
  }
  .title-card {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: grid;
    place-content: center;
    gap: calc(0.4 * var(--u, 1rem));
    background: rgba(12, 12, 11, 0.85);
    animation: title-in 0.6s ease-out;
  }
  .title-card p {
    margin: 0;
  }
  .title-card .big {
    font-family: var(--title-font);
    font-size: calc(2.2 * var(--u, 1rem));
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .title-card .small {
    font-family: var(--title-font);
    font-size: var(--u, 1rem);
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--grey);
  }
  @keyframes title-in {
    from {
      opacity: 0;
      transform: scale(1.06);
    }
  }
  .last-hand {
    margin: 0;
    min-height: 1.2em;
    font-family: var(--title-font);
    font-size: calc(0.8 * var(--u, 1rem));
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--grey);
  }

  /* The head and the showdown callout that replaces it are the same height: nothing moves. */
  .river-head {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    height: calc(3.5 * var(--u, 1rem));
    margin-bottom: calc(0.4 * var(--u, 1rem));
  }
  /* (A short screen: see the table's own, above.) */
  @media (max-height: 760px) {
    .river-head {
      height: calc(3 * var(--u, 1rem));
      margin-bottom: calc(0.2 * var(--u, 1rem));
    }
  }
  /* The hands as dots on a thread, all of them always there (nothing moves as one fills). */
  .rounds {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.28em;
    height: 1em;
  }
  .rounds::before {
    content: '';
    position: absolute;
    left: 0.2em;
    right: 0.2em;
    top: 50%;
    border-top: 1px solid var(--grey);
  }
  .round {
    position: relative;
    width: 0.55em;
    height: 0.55em;
    border-radius: 50%;
    background: var(--paper);
    box-sizing: border-box;
  }
  .round.reached {
    background: #0c0c0b;
    border: 1.5px solid var(--paper);
  }
  .crossing {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    font-family: var(--title-font);
    font-size: calc(0.85 * var(--u, 1rem));
    color: var(--grey);
    text-align: left;
  }
  .river-head .street {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: 0;
    line-height: 1.1;
  }
  .street-sub {
    min-height: 1.2em;
    font-family: var(--body-font);
    font-size: calc(0.85 * var(--u, 1rem));
    letter-spacing: 0.02em;
    color: var(--grey);
  }
  .help-spot {
    justify-self: end;
    position: relative;
    display: inline-flex;
  }
  .help-spot > .point {
    position: absolute;
    right: calc(100% + 0.25em);
    top: 50%;
    transform: translateY(-50%);
    font-size: calc(1.7 * var(--u, 1rem));
    line-height: 1;
    color: var(--paper);
    pointer-events: none;
    animation: point 1.1s ease-in-out infinite;
  }
  @keyframes point {
    50% {
      transform: translate(0.3em, -50%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .help-spot > .point {
      animation: none;
    }
  }
  .icon {
    justify-self: end;
    padding: 0 0.55em;
    font-size: var(--u, 1rem);
    border-radius: 50%;
  }
  /* A lesson pointing at How it works: the "?" pulses until it's opened. */
  .icon.beckon {
    border-color: var(--paper);
    color: var(--paper);
    animation: beckon 1.1s ease-in-out infinite;
  }
  @keyframes beckon {
    50% {
      box-shadow: 0 0 0 6px rgba(242, 239, 230, 0.25);
      transform: scale(1.12);
    }
  }

  .help-layer {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 30;
  }
  /*
   * The hand you're making, under the board: in the gap over your row, anchored to its foot (no box: the felt shows
   * through). The nickname under it only where there's room for it (not on a short screen).
   */
  .mine {
    position: relative;
  }
  .hand-call {
    position: absolute;
    bottom: calc(100% + 0.2 * var(--u, 1rem));
    left: 0;
    right: 0;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.1em;
    text-align: center;
    pointer-events: none;
    animation: callout-in 0.2s ease-out;
  }
  .hand-call > * {
    pointer-events: auto;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .call {
    font-family: var(--title-font);
    font-size: calc(1.1 * var(--u, 1rem));
    line-height: 1.1;
  }
  .lingo {
    font-style: italic;
    font-size: calc(0.95 * var(--u, 1rem));
    line-height: 1.1;
    color: var(--grey);
  }
  :global(.short) .hand-call .lingo {
    display: none;
  }
  @keyframes callout-in {
    from { opacity: 0; }
  }
  /* A short screen: the gaps at their least, the room to the cards. */
  :global(.short) .table {
    row-gap: 0.5rem;
  }
  :global(.short) .river-head {
    height: calc(3.3 * var(--u, 1rem));
  }
</style>

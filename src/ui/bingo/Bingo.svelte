<script lang="ts">
  /**
   * Bingo at the Pilot Games' noon (docs/bingo.md): Ellie calls a number every few seconds, at the pace
   * the Captain picks; the Captain taps it on their sheet, and claims Bingo! with a line. The rivals
   * mark theirs as the numbers come (Gaylord, badly), and claim when they notice: how close each one
   * thinks they are shows under their face.
   */
  import { onDestroy } from 'svelte';
  import { COLUMNS, FREE, callNext, calledNumbers, canClaim, claim, lastCall, letterOf, mark, newBingo, squaresToGo, type BingoGame } from '../../story/mechanics/bingo';
  import Portrait from '../portrait/Portrait.svelte';
  import { hasFace } from '../portrait/faces';
  import type { Mood } from '../portrait/rig';

  interface Props {
    seed: number;
    /** Who's at the table, the Captain first; a rival's chances of missing a call, and of marking a wrong square. */
    players: { id: string; human?: boolean; miss?: number; wrong?: number }[];
    names: Record<string, string>;
    /** Who calls the numbers (her face by the ball). */
    caller?: string;
    /** A face that keeps one mood all game, whatever the pips say (Gaylord: nervous, always). */
    moods?: Record<string, Mood>;
    /** The game's over and seen: Continue, with who won. */
    onend?: (winner: string) => void;
  }
  let { seed, players, names, caller = 'ellie', moods = {}, onend }: Props = $props();

  /** The pace is the Captain's to ask for: slow to start with (it's hard enough). */
  const PACES = [
    { label: 'Slow', ms: 5000 },
    { label: 'Steady', ms: 3500 },
    { label: 'Brisk', ms: 2000 },
  ];
  let pace = $state(5000);

  // (The table, once: the props are how it starts.)
  // svelte-ignore state_referenced_locally
  let game = $state<BingoGame>(newBingo(seed, players));
  const me = $derived(game.players.find((p) => p.human)!);
  const recent = $derived(calledNumbers(game).slice(-6, -1).reverse());
  const call = $derived(lastCall(game));

  // The auntie calls, at her pace, till somebody wins.
  let timer: ReturnType<typeof setTimeout>;
  const next = () => {
    game = callNext(game);
    if (!game.winner) timer = setTimeout(next, pace);
  };
  // svelte-ignore state_referenced_locally
  timer = setTimeout(next, Math.min(1200, pace));
  onDestroy(() => clearTimeout(timer));

  /** A tap marks the square, called or not: a wrong mark is the Captain's own (Bingo! checks). */
  function tap(square: number) {
    if (square === FREE || game.winner) return;
    game = mark(game, me.id, square);
  }
  function bingo() {
    game = claim(game, me.id);
    if (game.winner) clearTimeout(timer);
  }
  const locked = $derived(!game.winner && !canClaim(game, me.id));
  /** Five in a row, any row: the button's circles fill toward the Captain's best line (by their marks). */
  const filled = $derived(5 - squaresToGo(me));
  /** Someone's just cried a false Bingo! (heard for a call or two). */
  const falseCry = $derived(game.falseCall && game.calls - game.falseCall.at <= 1 ? game.falseCall.id : null);
</script>

<div class="bingo">
  <!-- The call: the pace on the left (the Captain's to ask), Ellie gleeful by the number just drawn, the ones before it on the right. -->
  <div class="caller">
    <div class="pace" role="group" aria-label="Pace">
      {#each PACES as p (p.ms)}<button class="ghost" class:on={pace === p.ms} onclick={() => (pace = p.ms)}>{p.label}</button>{/each}
    </div>
    <div class="calling">
      {#if hasFace(caller)}<span class="caller-face" aria-label="{names[caller] ?? caller} calls"><Portrait id={caller} mood="confident" /></span>{/if}
      {#key call}
        <span class="ball" class:empty={!call}>{#if call}<small>{letterOf(call)}</small>{call}{/if}</span>
      {/key}
    </div>
    <span class="recent">{#each recent as n (n)}<span><small>{letterOf(n)}</small><b>{n}</b></span>{/each}</span>
    <!-- (Drafts, for the author.) -->
    <span class="cry">{#if falseCry}{falseCry === me.id ? 'Not so, Captain. Mind your sheet.' : `${names[falseCry] ?? falseCry} cries Bingo! Not so.`}{/if}</span>
  </div>

  <!-- The rivals, and how close they are: the fewer to go, the more it shows. -->
  <div class="rivals">
    {#each game.players.filter((p) => !p.human) as p (p.id)}
      {@const togo = squaresToGo(p)}
      <div class="rival" class:won={game.winner === p.id}>
        {#if hasFace(p.id)}<span class="face"><Portrait id={p.id} mood={moods[p.id] ?? (togo <= 1 ? 'confident' : togo >= 4 ? 'nervous' : 'neutral')} /></span>{/if}
        <span class="name">{names[p.id] ?? p.id}</span>
        <span class="togo" aria-label="{togo} to go">{#each Array.from({ length: 5 }, (_, k) => k) as k (k)}<i class:on={k >= togo}></i>{/each}</span>
      </div>
    {/each}
  </div>

  <!-- Your sheet: tap a number to mark it (right or wrong: Bingo! checks). -->
  <div class="sheet" role="grid" aria-label="Your bingo sheet">
    {#each COLUMNS as letter (letter)}<span class="head">{letter}</span>{/each}
    {#each me.sheet as n, square (square)}
      <button
        class="square"
        class:free={square === FREE}
        class:marked={square !== FREE && me.marks.includes(square)}
        disabled={!!game.winner}
        onclick={() => tap(square)}
        aria-label={square === FREE ? 'Free' : `${letterOf(n)} ${n}`}>{square === FREE ? '★' : n}</button
      >
    {/each}
  </div>

  <div class="dock">
    {#if game.winner}
      <!-- (Ellie's words at noon's end, as at the Snag table.) -->
      <p class="verdict">{game.winner === me.id ? 'That’s you, Captain. Get your hat.' : `Bingo, ${names[game.winner] ?? game.winner}. Not today, Captain.`}</p>
      <button onclick={() => onend?.(game.winner!)}>Continue</button>
    {:else}
      <button class="claim" disabled={locked || filled < 5} onclick={bingo}>
        <span class="row" aria-label="{filled} of 5 in a row">{#each Array.from({ length: 5 }, (_, k) => k) as k (k)}<i class:on={k < filled}></i>{/each}</span>
        {locked ? `Bingo! (wait ${me.lockedUntil - game.calls})` : 'Bingo!'}
      </button>
    {/if}
  </div>
</div>

<style>
  /* Compact: everything stacked close from the top (the host decides where it sits on the screen). */
  /* Set down on the table, the Snag game swept off it. */
  .bingo {
    animation: set-down 0.5s ease-out;
    --news: #e9e3d2;
    display: grid;
    align-content: start;
    gap: 0.5rem;
    max-width: 480px;
    margin: 0 auto;
    padding: 0.75rem 1rem;
    text-wrap: balance;
  }
  .caller {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 0.2rem 0.6rem;
  }
  .calling {
    display: flex;
    align-items: center;
    gap: 1rem;
  }
  /* Ellie as big as the ball she's calling, to its outer ring (the ball's 4rem and its two rings, 5px). */
  .caller-face {
    width: calc(4rem + 10px);
    height: calc(4rem + 10px);
  }
  /* A false Bingo!, heard across the table: room kept for it, so nothing moves. */
  .cry {
    grid-column: 1 / -1;
    justify-self: center;
    min-height: 1.2em;
    font-size: 0.8rem;
    font-style: italic;
    color: var(--paper);
  }
  /* The number, on its ball: it lands with each call. */
  .ball {
    display: grid;
    place-content: center;
    width: 4rem;
    height: 4rem;
    border-radius: 50%;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--title-font);
    font-size: 1.6rem;
    line-height: 1;
    box-shadow:
      0 0 0 3px var(--screen),
      0 0 0 5px var(--paper);
    animation: drop 0.35s ease-out;
  }
  .ball small {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    font-size: 1.2rem;
    line-height: 1;
    text-align: center;
  }
  .ball.empty {
    opacity: 0.25;
    animation: none;
  }
  @keyframes drop {
    from {
      transform: translateY(-30%) scale(0.8);
      opacity: 0;
    }
  }
  /* The numbers before, newest first, down the right. */
  .recent {
    justify-self: end;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.05rem;
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    font-size: 1rem;
    line-height: 1.15;
    color: var(--paper);
  }
  /* Letter and number in columns of their own, so the letters line up; the letter a shade back of the number. */
  .recent > span {
    display: flex;
    align-items: baseline;
  }
  .recent small {
    width: 1.1em;
    font-size: 0.75em;
    color: var(--paper);
    opacity: 0.8;
  }
  .recent b {
    min-width: 2ch;
    text-align: right;
  }
  .rivals {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }
  .rival {
    display: grid;
    justify-items: center;
    gap: 0.2rem;
  }
  .face {
    width: 2.6rem;
    height: 2.6rem;
  }
  .name {
    font-family: var(--title-font);
    font-size: 0.85rem;
  }
  /* How close they are: a pip lit for each square of their best line already called. */
  .togo {
    display: flex;
    gap: 3px;
  }
  .togo i {
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 50%;
    border: 1px solid var(--grey);
  }
  .togo i.on {
    background: var(--paper);
    border-color: var(--paper);
  }
  .rival.won .name {
    text-decoration: underline;
  }
  /* The sheet: newsprint, ruled, B I N G O across the top. */
  .sheet {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 4px;
    padding: 8px;
    /* (No border round it: the sheet's own edge, the width of the button under it.) */
    background: var(--news);
  }
  /* (The paper's bold serif, not Limelight: its G reads as a C, and BINCO won't do.) */
  .head {
    text-align: center;
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    color: var(--ink);
    font-size: 1.5rem;
    line-height: 1.2;
  }
  .square {
    all: unset;
    position: relative;
    display: grid;
    place-content: center;
    aspect-ratio: 1;
    border: 1px solid var(--ink);
    color: var(--ink);
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    font-size: 1.35rem;
    cursor: pointer;
    user-select: none;
  }
  .square.free {
    font-size: 1.6rem;
    cursor: default;
  }
  /* Marked: a dab of ink over the number, as a dauber leaves it. */
  .square.marked::after,
  .square.free::after {
    content: '';
    position: absolute;
    inset: 12%;
    border-radius: 50%;
    background: rgba(17, 17, 17, 0.38);
    mix-blend-mode: multiply;
  }
  .square.free::after {
    background: rgba(17, 17, 17, 0.15);
  }
  /* (The number just called isn't pointed out on your sheet: finding it is the game.) */
  .dock {
    display: grid;
    gap: 0.4rem;
    margin-top: 0.4rem;
  }
  .pace {
    justify-self: start;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .pace button {
    padding: 0.15rem 0.6rem;
    font-size: 0.75rem;
  }
  .pace button.on {
    background: var(--paper);
    color: var(--ink);
  }
  .claim {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.8rem;
    font-family: var(--title-font);
    font-size: 1.4rem;
    padding: 0.7rem;
  }
  /* What you're after: five in a row, any row (not the whole sheet). They fill as your best line does. */
  .row {
    display: flex;
    gap: 4px;
  }
  .row i {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 50%;
    border: 2px solid currentColor;
  }
  .row i.on {
    background: currentColor;
  }
  @keyframes set-down {
    from {
      opacity: 0;
      transform: translateY(1.5rem);
    }
  }
  .verdict {
    margin: 0;
    text-align: center;
    font-family: var(--title-font);
    font-size: 1.2rem;
    padding: 0.7rem;
  }
</style>

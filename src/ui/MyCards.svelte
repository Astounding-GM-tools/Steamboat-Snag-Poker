<script lang="ts">
  import type { Card, StdCard } from '../engine';
  import { t } from '../i18n';
  import CardView from './CardView.svelte';
  import DiscardChips from './DiscardChips.svelte';
  import SnagFan from './SnagFan.svelte';
  import SnagStake from './SnagStake.svelte';

  /**
   * Your cards, the same at every table, in fixed cells so nothing moves: your discards to the right
   * of your purse (the table sets them in its row), and under them your hand, each card half a
   * button wide (they're what you play: on a phone, at the board's size, they were too small to
   * enjoy), your snags fanned beside it. Each card where it was held, played or not; tall enough for
   * a lifted card.
   */
  interface Look {
    selected?: boolean;
    /** Marked for swapping. */
    toss?: boolean;
    used?: boolean;
    faded?: boolean;
  }
  interface Props {
    /** The cards you played, shown first at the showdown. */
    played: Card[];
    /** The cards in your hand (dealt so far), each in its slot: a thrown card's stays empty until its replacement comes. */
    hand: { card: Card; slot: number }[];
    look: (card: Card) => Look;
    ontap?: (card: Card) => void;
    /** A card leaving your hand (thrown away). */
    thrown: (node: Element, card: Card) => { duration: number; css: (t: number) => string };
    snags: Card[];
    snagLook: (card: Card) => { selected?: boolean; used?: boolean; lifted?: boolean };
    onsnag?: (card: Card) => void;
    discarded: StdCard[];
    flopDiscards?: number;
    /** Your cards asking to be tapped (the River, a new player, none tapped yet): a little shudder now and then. */
    beckon?: boolean;
    /** The forfeit of the snags in your hand on the River (in coins, over the fan). */
    staked?: number;
  }
  let { played, hand, look, ontap, thrown, snags, snagLook, onsnag, discarded, flopDiscards, beckon = false, staked = 0 }: Props = $props();

  /**
   * Where each card was held, remembered until the hand's played: then the cards played stay in their
   * slots (raised), and those kept back in theirs, instead of closing up.
   */
  // (Taken in only as the hand fills, dealt or swapped: when it shrinks, the cards are being played.)
  let held = new Map<string, number>();
  let count = 0;
  const slotOf = $derived.by(() => {
    if (!played.length && hand.length > count) held = new Map(hand.map(({ card, slot }) => [card.id, slot]));
    count = hand.length;
    const at = held;
    return (card: Card, fallback: number) => at.get(card.id) ?? fallback;
  });
</script>

<div class="side-row">
  <div class="discard-cell"><DiscardChips tall cards={discarded} flop={flopDiscards} title={t('draw.yourDiscards')} /></div>
</div>
<div class="hand-row">
  <div class="hand-cell" class:beckon>
    {#each played as card, k (card.id)}<span class="held" style="--slot: {slotOf(card, k)}"><CardView {card} selected /></span>{/each}
    {#each hand as { card, slot } (card.id)}
      {@const l = look(card)}
      <span class="held" style="--slot: {slotOf(card, played.length + slot)}" out:thrown={card}><CardView {card} deal="left" selected={l.selected} toss={l.toss} used={l.used} faded={l.faded} onclick={ontap ? () => ontap?.(card) : undefined} /></span>
    {/each}
  </div>
  <div class="fan-cell"><SnagStake amount={staked} /><SnagFan cards={snags} look={snagLook} ontap={onsnag} /></div>
</div>

<style>
  /* The discards, at the board's size: in the purse's row, on its right (it takes no taps but theirs). */
  .side-row {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: end;
    height: calc(var(--card-w) * 1.4 + 4px);
    pointer-events: none;
  }
  .side-row > * {
    pointer-events: auto;
  }
  /*
   * The hand: three columns and their gaps a card (about half a button), up to a size that still looks
   * like a card on a wide screen; on a short one, as much smaller as the board's cards are made (fitScreen's cap).
   */
  .hand-row {
    --hand-w: min(calc(3 * var(--col) + 2 * var(--gap)), 168px, calc(var(--card-cap, 999px) * 1.7));
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: end;
    height: calc(var(--hand-w) * 1.4 + 14px);
  }
  .hand-cell {
    grid-column: 1 / 10;
    position: relative;
    display: flex;
    gap: var(--gap);
    align-items: flex-end;
    height: 100%;
  }
  .hand-row .hand-cell :global(.card:not(.huge)) {
    --w: var(--hand-w) !important;
  }
  /* A card held in a hand: its own box in its own slot, so it can leave on its own and nothing moves. */
  .held {
    position: absolute;
    bottom: 0;
    left: calc(var(--slot) * (var(--hand-w) + var(--gap)));
  }
  /*
   * Your cards asking to be tapped: every few seconds a small shudder, card after card, as if they'd been nudged. (Not
   * for those who'd rather the screen kept still.)
   */
  .hand-cell.beckon .held {
    animation: shudder 3.2s ease-in-out infinite;
    animation-delay: calc(var(--slot) * 0.12s + 0.6s);
  }
  @keyframes shudder {
    0%,
    82%,
    100% {
      transform: none;
    }
    85% {
      transform: translateY(-3px) rotate(-2deg);
    }
    88% {
      transform: translateY(-3px) rotate(2deg);
    }
    91% {
      transform: translateY(-1px) rotate(-1deg);
    }
    94% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hand-cell.beckon .held {
      animation: none;
    }
  }
  /* The snags beside the hand, fanned into its last three columns; over them, the coins they'd cost (clear of a lifted snag). */
  .fan-cell {
    grid-column: 10 / 13;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: flex-end;
    gap: 16px;
    min-width: 0;
  }
  .fan-cell :global(.snag-fan) {
    --fan: calc(3 * var(--col) + 2 * var(--gap));
  }
  .discard-cell {
    grid-column: 11 / 13;
    display: flex;
    justify-content: flex-end;
    align-items: flex-end;
  }
  /* A short screen: the pile no taller than your coins beside it (a card's height made the row taller than they need). */
  @media (max-height: 760px) {
    .side-row {
      height: 60px;
    }
    .discard-cell :global(.tall) {
      --h: 56px;
    }
  }
</style>

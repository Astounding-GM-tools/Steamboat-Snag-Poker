<script lang="ts">
  import type { Card, StdCard } from '../engine';
  import { t } from '../i18n';
  import CardView from './CardView.svelte';
  import DiscardChips from './DiscardChips.svelte';
  import SnagFan from './SnagFan.svelte';

  /**
   * Your cards, the same at every table, in fixed cells so nothing moves: your snags and your
   * discards to the right of your purse (the table sets them in its row), and under them your hand,
   * the three cards across the whole width (they're
   * what you play: on a phone, at the board's size, they were too small to enjoy). Each card where
   * it was held, played or not; tall enough for a lifted card.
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
  }
  let { played, hand, look, ontap, thrown, snags, snagLook, onsnag, discarded, flopDiscards }: Props = $props();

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
  <div class="fan-cell"><SnagFan cards={snags} look={snagLook} ontap={onsnag} /></div>
  <div class="discard-cell"><DiscardChips tall cards={discarded} flop={flopDiscards} title={t('draw.yourDiscards')} /></div>
</div>
<div class="hand-row">
  <div class="hand-cell">
    {#each played as card, k (card.id)}<span class="held" style="--slot: {slotOf(card, k)}"><CardView {card} selected /></span>{/each}
    {#each hand as { card, slot } (card.id)}
      {@const l = look(card)}
      <span class="held" style="--slot: {slotOf(card, played.length + slot)}" out:thrown={card}><CardView {card} deal="left" selected={l.selected} toss={l.toss} used={l.used} faded={l.faded} onclick={ontap ? () => ontap?.(card) : undefined} /></span>
    {/each}
  </div>
</div>

<style>
  /* The snags and the discards, at the board's size: in the purse's row, on its right (it takes no taps but theirs). */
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
   * The hand: a third of the width each (less the gaps), up to a size that still looks like a card on
   * a wide screen; on a short one, as much smaller as the board's cards are made (fitScreen's cap).
   */
  .hand-row {
    --hand-w: min(calc((100cqw - 2 * var(--gap)) / 3), 168px, calc(var(--card-cap, 999px) * 1.7));
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: end;
    height: calc(var(--hand-w) * 1.4 + 14px);
  }
  .hand-cell {
    grid-column: 1 / -1;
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
  .fan-cell {
    grid-column: 9 / 13;
    display: flex;
    justify-content: flex-end;
    align-items: flex-end;
  }
  .discard-cell {
    grid-column: 7 / 9;
    display: flex;
    justify-content: flex-end;
    align-items: flex-end;
  }
</style>

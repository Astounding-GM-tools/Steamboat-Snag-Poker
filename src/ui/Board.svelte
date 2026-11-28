<script lang="ts">
  import { isJoker, type Card } from '../engine';
  import CardView from './CardView.svelte';
  import { switchFaces } from './settings.svelte';

  /**
   * The cards in the middle, the same at every table: each lands with a
   * thud, the Flop's last card and the River slam down. A tap on the board
   * switches every card's face (the value, or value and suit, for spotting
   * flushes). A snag on the board carries `data-snag`, so it can slide to
   * whoever takes it.
   */
  interface Props {
    /** Five places, empty until dealt. */
    cards: (Card | null)[];
    /** Marks on a card: used by their hand (above), by yours (below). */
    marks?: (card: Card) => { above?: boolean; below?: boolean };
    el?: HTMLElement;
  }
  let { cards, marks, el = $bindable() }: Props = $props();
</script>

<div class="community" bind:this={el}>
  {#each cards as card, i}
    {@const m = card && marks ? marks(card) : {}}
    {#key card?.id}<span class="board-card" data-snag={card && isJoker(card) ? card.id : undefined}><CardView {card} deal={i === 2 || i === 4 ? 'slam' : 'drop'} markAbove={!!m.above} markBelow={!!m.below} onclick={card ? switchFaces : undefined} /></span>{/key}
  {/each}
</div>

<style>
  /*
   * The board across the whole width: five cards and their gaps, a fifth of it each. Short of height, they
   * shrink with the table's other cards (fitScreen's cap), a little less than them: the board's what's played on.
   */
  .community {
    --board-w: min(calc((100cqw - 4 * var(--gap)) / 5), calc(var(--card-cap, 999px) * 1.3));
    grid-column: 1 / -1;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: var(--gap);
  }
  .board-card {
    display: block;
    flex: none;
  }
  .community .board-card :global(.card:not(.huge)) {
    --w: var(--board-w) !important;
  }
</style>

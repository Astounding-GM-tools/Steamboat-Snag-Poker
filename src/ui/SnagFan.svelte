<script lang="ts">
  import type { Card } from '../engine';
  import CardView from './CardView.svelte';

  /**
   * A captain's snags, fanned: however many there are, the fan never grows
   * past its width (four columns; `tiny`, a rival's at a table of four): a thin
   * fan or a thick one, no count (few or many is what tells). Snags are public: always
   * face up. Each carries `data-snag`, so a snag changing hands can slide
   * from where it was.
   */
  interface Look {
    selected?: boolean;
    used?: boolean;
    /** Played, and riding along in the hand: risen out of the fan. */
    lifted?: boolean;
    fresh?: boolean;
  }
  interface Props {
    cards: Card[];
    look?: (card: Card) => Look;
    /** Tappable (yours, when making your hand). */
    ontap?: (card: Card) => void;
    tiny?: boolean;
    /** Played snags drop out of the fan, not rise (a rival's: up is their portrait). */
    sink?: boolean;
  }
  let { cards, look = () => ({}), ontap, tiny = false, sink = false }: Props = $props();
</script>

{#if cards.length}
  <div class="snag-fan" class:tiny class:sink class:live={!!ontap} style="--n: {cards.length}">
    {#each cards as card (card.id)}
      {@const l = look(card)}
      <span class="snag" data-snag={card.id}><CardView {card} selected={l.selected} used={l.used} lifted={l.lifted} fresh={l.fresh} onclick={ontap ? () => ontap?.(card) : undefined} /></span>
    {/each}
  </div>
{/if}

<style>
  .snag-fan {
    --fan: calc(4 * var(--col) + 3 * var(--gap));
    position: relative;
    display: flex;
    max-width: var(--fan);
  }
  .snag {
    display: block;
    flex: none;
  }
  .snag + .snag {
    margin-left: min(3px, calc((var(--fan) - var(--card-w) * var(--n)) / (var(--n) - 1)));
  }
  /* A rival's: played, a snag drops out of the fan (up is their portrait). */
  .sink .snag :global(.card.lifted) {
    transform: translateY(14px) !important;
  }
  /* A tappable fan: the card under the finger comes to the front. */
  .live .snag :global(.card:hover) {
    z-index: 3;
  }
  .snag-fan.tiny {
    --fan: 32px;
    flex: none;
    margin-left: auto;
  }
  .snag-fan.tiny .snag :global(.card:not(.huge)) {
    --w: 18px !important;
  }
  .tiny .snag + .snag {
    margin-left: min(2px, calc((var(--fan) - 18px * var(--n)) / (var(--n) - 1)));
  }
</style>

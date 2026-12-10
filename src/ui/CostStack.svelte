<script lang="ts">
  import { moneyText, type Currency } from './prices';

  /**
   * What a move costs, on its button: a little stack of coins, not a figure ("You never count your money while
   * sitting at the table": the author's, after Kenny Rogers). It grows with the cost, a coin a coin at first and
   * then more slowly, but it doesn't count: the purse's stacks are the real money, and the coins fly from there
   * when the move's made. (A screen reader still hears the sum.)
   */
  let { amount, currency }: { amount: number; currency?: Currency } = $props();

  /** How tall the stack stands: one coin for each of the first five, then a coin for each doubling, ten at most. */
  const coins = $derived(amount <= 0 ? 0 : amount <= 5 ? amount : Math.min(10, 5 + Math.ceil(Math.log2(amount / 5) * 1.5)));
</script>

{#if coins}
  <span class="cost" role="img" aria-label={moneyText(amount, currency)} style:--n={coins}>
    {#each Array.from({ length: coins }, (_, i) => i) as i (i)}<span class="coin" style:--i={i}></span>{/each}
  </span>
{/if}

<style>
  /* Beside the word, as tall as the stack: the coins of the purse, small (an ellipse, light to grey, a black rim). */
  .cost {
    --w: 0.95em;
    --step: 0.2em;
    position: relative;
    display: inline-block;
    vertical-align: -0.15em;
    width: var(--w);
    height: calc(var(--w) * 0.34 + (var(--n) - 1) * var(--step));
    margin-left: 0.45em;
  }
  .coin {
    position: absolute;
    left: 0;
    bottom: calc(var(--i) * var(--step));
    width: var(--w);
    height: calc(var(--w) * 0.34);
    border-radius: 50%;
    background: linear-gradient(#fff, #a9a69e);
    border: 1px solid #111;
    box-sizing: border-box;
  }
</style>

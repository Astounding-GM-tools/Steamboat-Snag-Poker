<script lang="ts">
  import { moneyText, type Currency } from './prices';

  /**
   * What a move costs, on its button: coins, not a figure ("You never count your money while sitting at the table":
   * the author's, after Kenny Rogers). The purse's coins, bunched tight: a coin a dollar (or a button), in towers of
   * ten, two towers at most (more than twenty shows as twenty: a lot). Each card more to swap is a coin more. The box
   * keeps its size whatever it holds, so the button's word never moves. (A screen reader still hears the sum.)
   */
  /** `snug`: only as tall and wide as its coins, no room kept (a small fixed price: the Mercantile's fee on the town's menu). */
  let { amount, currency, snug = false }: { amount: number; currency?: Currency; snug?: boolean } = $props();

  const TOWER = 10;
  const coins = $derived(Math.max(0, Math.min(2 * TOWER, Math.round(amount))));
  const towers = $derived(coins > TOWER ? [TOWER, coins - TOWER] : [coins]);
</script>

{#if coins}
  <span class="cost" class:snug role="img" aria-label={moneyText(amount, currency)} style:--n={Math.min(coins, TOWER)}>
    {#each towers as n, t (t)}
      <span class="tower">
        {#each Array.from({ length: n }, (_, i) => i) as i (i)}<span class="coin" style:--i={i}></span>{/each}
      </span>
    {/each}
  </span>
{/if}

<style>
  /* Room for two full towers, always: the word beside it never shifts. The towers stand at its foot, centred. */
  .cost {
    --w: 0.9em;
    --h: calc(var(--w) * 0.34);
    --step: 0.1em;
    display: inline-flex;
    justify-content: center;
    align-items: flex-end;
    gap: 0.12em;
    width: calc(2 * var(--w) + 0.12em);
    height: calc(var(--h) + 9 * var(--step));
    margin-left: 0.4em;
    vertical-align: -0.3em;
  }
  .cost.snug {
    --w: 1.4em;
    --step: 0.26em;
    width: auto;
    height: calc(var(--h) + (var(--n) - 1) * var(--step));
    margin-left: 0;
    vertical-align: middle;
  }
  .tower {
    position: relative;
    width: var(--w);
    height: 100%;
  }
  /* The purse's coin (Purse.svelte), small: an ellipse, light to grey, a black rim. */
  .coin {
    position: absolute;
    left: 0;
    bottom: calc(var(--i) * var(--step));
    width: var(--w);
    height: var(--h);
    border-radius: 50%;
    background: linear-gradient(#fff, #a9a69e);
    border: 1px solid #111;
    box-sizing: border-box;
  }
</style>

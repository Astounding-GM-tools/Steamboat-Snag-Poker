<script lang="ts">
  /**
   * What your snags would cost you on the River: the coins of their forfeit, set aside from your purse in a little
   * stack over the fan while they're in your hand (lose with them and they're gone; win, and they come home). Coins,
   * never a figure: a coin a dollar (or a button), in towers of ten, four towers at most. Each coin is a spot
   * (`data-s`) the table flies a coin onto, or off.
   */
  let { amount }: { amount: number } = $props();

  const TOWER = 10;
  const coins = $derived(Math.max(0, Math.min(4 * TOWER, Math.round(amount))));
  const towers = $derived(Array.from({ length: Math.ceil(coins / TOWER) }, (_, t) => Math.min(TOWER, coins - t * TOWER)));
</script>

{#if coins}<span class="stake" data-stake aria-hidden="true">
  {#each towers as n, t (t)}
    <span class="tower">
      {#each Array.from({ length: n }, (_, i) => i) as i (i)}<span class="coin" data-s={t * TOWER + i} style:--i={i}></span>{/each}
    </span>
  {/each}
</span>{/if}

<style>
  .stake {
    --w: 16px;
    --h: calc(var(--w) * 0.34);
    --step: 2.4px;
    display: flex;
    flex-direction: row-reverse;
    gap: 3px;
    height: calc(var(--h) + 9 * var(--step));
    pointer-events: none;
  }
  .tower {
    position: relative;
    width: var(--w);
    height: 100%;
  }
  /* The purse's coin (Purse.svelte): an ellipse, light to grey, a black rim. */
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

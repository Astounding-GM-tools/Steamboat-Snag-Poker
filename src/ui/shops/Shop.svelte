<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../../i18n';

  /**
   * A shop's page: its ad on top; under it what the pick does (the game's own words; the purse is in
   * the heading); at the bottom the two buttons, back to the Mercantile and the shop's own.
   */
  interface Props {
    /** What the pick does, in the game's words (room kept for two lines, so a pick moves nothing). */
    effect?: string;
    /** The white button (none: Back alone, the width of the page). */
    action?: { label: string; disabled?: boolean; onclick: () => void };
    onback: () => void;
    /** The black button's word (default: Back, to the Mercantile). */
    back?: string;
    children: Snippet;
  }
  let { effect, action, onback, back, children }: Props = $props();
</script>

<div class="shop">
  <div class="page">{@render children()}</div>
  {#if effect !== undefined}<p class="effect">{effect}</p>{/if}
  <div class="dock" class:alone={!action}>
    <button class="ghost" onclick={onback}>{back ?? t('shop.back')}</button>
    {#if action}<button disabled={action.disabled} onclick={action.onclick}>{action.label}</button>{/if}
  </div>
</div>

<style>
  /* Every line in the paper and the shops balanced (it's inherited: the ads, the news, the buttons' words). */
  .shop {
    text-wrap: balance;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 0.8rem;
    min-height: 0;
  }
  /* A tall ad on a small phone scrolls in its own room; the buttons stay where they are. */
  .page {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .effect {
    margin: 0;
    text-align: center;
    font-size: 0.8rem;
    color: var(--grey);
    min-height: calc(2 * 1.3em);
    line-height: 1.3;
  }
  .dock {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .dock.alone {
    grid-template-columns: 1fr;
  }
  /* One line each, however long the deal's balance. */
  .dock button {
    white-space: nowrap;
    padding-left: 0.3em;
    padding-right: 0.3em;
  }
</style>

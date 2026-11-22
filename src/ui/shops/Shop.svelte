<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../../i18n';

  /**
   * A shop's page: its ad on top; under it what the pick does (the game's own words), and the
   * strongbox; at the bottom the two buttons, back to the Mercantile and the shop's own.
   */
  interface Props {
    purse: number;
    /** What the pick does, in the game's words (room kept for two lines, so a pick moves nothing). */
    effect?: string;
    action: { label: string; disabled?: boolean; onclick: () => void };
    onback: () => void;
    /** The black button's word (default: Back, to the Mercantile). */
    back?: string;
    children: Snippet;
  }
  let { purse, effect, action, onback, back, children }: Props = $props();
</script>

<div class="shop">
  <div class="page">{@render children()}</div>
  <div class="foot">
    {#if effect !== undefined}<p class="effect">{effect}</p>{/if}
    <p class="strongbox">{t('shop.strongbox')} <strong>${purse}</strong></p>
  </div>
  <div class="dock">
    <button class="ghost" onclick={onback}>{back ?? t('shop.back')}</button>
    <button disabled={action.disabled} onclick={action.onclick}>{action.label}</button>
  </div>
</div>

<style>
  /* Every line in the paper and the shops balanced (it's inherited: the ads, the news, the buttons' words). */
  .shop {
    text-wrap: balance;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto auto;
    gap: 0.8rem;
    min-height: 0;
  }
  /* A tall ad on a small phone scrolls in its own room; the buttons stay where they are. */
  .page {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .foot {
    display: grid;
    gap: 0.35rem;
    text-align: center;
  }
  .foot p {
    margin: 0;
  }
  .effect {
    font-size: 0.8rem;
    color: var(--grey);
    min-height: calc(2 * 1.3em);
    line-height: 1.3;
  }
  .strongbox {
    font-size: 0.85rem;
  }
  .strongbox strong {
    font-family: var(--title-font);
    font-weight: 400;
  }
  .dock {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  /* One line each, however long the deal's balance. */
  .dock button {
    white-space: nowrap;
    padding-left: 0.3em;
    padding-right: 0.3em;
  }
</style>

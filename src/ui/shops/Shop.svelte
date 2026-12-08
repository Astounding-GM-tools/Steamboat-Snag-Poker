<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../../i18n';
  import { heavy } from '../heavy';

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
    /** The black button held, not tapped (Pause, out of the game: a tap by mistake mustn't do it). */
    backHeld?: boolean;
    children: Snippet;
  }
  let { effect: says, action, onback, back, backHeld = false, children }: Props = $props();

  /** A held button let go too soon: how to press it, a moment over the buttons (as at the table). */
  let dock = $state<HTMLElement>();
  let hint = $state<string | null>(null);
  $effect(() => {
    const row = dock;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const short = (e: Event) => {
      hint = t('hold.hint', { action: (e as CustomEvent<string>).detail });
      clearTimeout(timer);
      timer = setTimeout(() => (hint = null), 3200);
    };
    row?.addEventListener('holdshort', short);
    return () => {
      row?.removeEventListener('holdshort', short);
      clearTimeout(timer);
    };
  });
</script>

<div class="shop">
  <div class="page">{@render children()}</div>
  {#if says !== undefined}<p class="effect">{says}</p>{/if}
  <div class="dock" class:alone={!action} use:heavy bind:this={dock}>
    {#if hint}<p class="hold-hint" role="status">{hint}</p>{/if}
    <button class="ghost" data-heavy={backHeld ? 'true' : undefined} onclick={onback}>{back ?? t('shop.back')}</button>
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
  .dock {
    position: relative;
  }
  /* How to press a held button let go too soon: over the buttons, as at the table (ActionBar). */
  .hold-hint {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 0.6rem);
    z-index: 60;
    transform: translateX(-50%);
    width: max-content;
    max-width: 92%;
    margin: 0;
    padding: 0.45em 0.8em;
    background: var(--paper);
    color: var(--ink);
    font-size: 0.85rem;
    line-height: 1.3;
    text-align: center;
    pointer-events: none;
    box-shadow: 0 0 0 2px #0c0c0b;
  }
  /* One line each, however long the deal's balance. */
  .dock button {
    white-space: nowrap;
    padding-left: 0.3em;
    padding-right: 0.3em;
  }
</style>

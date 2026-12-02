<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Card, Category } from '../engine';
  import { t } from '../i18n';
  import CardView from './CardView.svelte';
  import DiscardChips from './DiscardChips.svelte';
  import Purse from './Purse.svelte';
  import SnagFan from './SnagFan.svelte';
  import { cardPrefs } from './cards.svelte';
  import { name, nickname, tagName } from './format';
  import Portrait from './portrait/Portrait.svelte';
  import { hasFace, type MoodBlend } from './portrait/faces';

  /**
   * An opponent at the table, however many there are: what it shows depends
   * on the room it gets, measured, not on the phase of the game. Across the
   * whole table (one opponent): the name and title over their coins, a tall
   * portrait beside, their cards full size on the table's grid. Half of it
   * (two): a small portrait by the name, smaller coins. A third (three): the
   * short name, tiny coins, small cards, and no portrait. Under the cards a
   * line says what they did, or the hand they showed.
   */
  export interface SeatCard {
    key: string;
    /** The card, when it's face up (or when it's thrown away: the transition reads it). */
    card?: Card | null;
    faceDown?: boolean;
    faded?: boolean;
    fresh?: boolean;
    deal?: 'top' | 'flip' | null;
    /** Held in the hand, in this slot: it can leave on its own when thrown away, and nothing moves. */
    held?: number;
  }
  interface PurseShown {
    amount: number;
    start: number;
    keep?: number;
    paid?: number;
    won?: number;
    /** Neat stacks, however little (the Pilot Games). */
    neat?: boolean;
  }
  interface Props {
    /** The captain (their character id). */
    id: string;
    /** Their seat at this hand's table (the purse carries it, for the coins). */
    seat: number;
    cards: SeatCard[];
    thrown: (node: Element, card: Card | null | undefined) => { duration: number; css: (t: number) => string };
    snags: Card[];
    snagLook?: (card: Card) => { lifted?: boolean; fresh?: boolean };
    discarded: Card[];
    flopDiscards?: number;
    /** Their money on the table (none in the first lessons). */
    purse?: PurseShown | null;
    /** What they did, or the hand they showed (with its category, the name opens the hands). */
    line?: string | null;
    lineCategory?: Category | null;
    dealer?: boolean;
    /** Their move or their hand is being shown. */
    focus?: boolean;
    folded?: boolean;
    /** Out of money: still in their chair, watching. */
    broke?: boolean;
    /** Their quip over their seat (two or three rivals): their discards, which reach up beside their name, kept out of its way. */
    quipped?: boolean;
    /** Tapping their name or portrait (their details). */
    onselect?: () => void;
    /** Something over the portrait (a line's countdown). */
    portrait?: Snippet;
    /** How they look, for those with a face. */
    mood?: MoodBlend;
    /** Columns of the table's twelve it spans (twelve: the whole width). */
    span?: number;
    cardsEl?: HTMLElement;
    purseEl?: HTMLElement;
  }
  let {
    id,
    seat,
    cards,
    thrown,
    snags,
    snagLook,
    discarded,
    flopDiscards,
    purse = null,
    line = null,
    lineCategory = null,
    dealer = false,
    focus = false,
    folded = false,
    broke = false,
    quipped = false,
    onselect,
    portrait,
    mood = 'neutral',
    span = 12,
    cardsEl = $bindable(),
    purseEl = $bindable(),
  }: Props = $props();

  /**
   * The room it gets, measured: the whole table (288px on the smallest phone),
   * about half (around 170px), or about a third (never more than 146px).
   * Until it's measured, the columns it spans say as much.
   */
  let width = $state(0);
  const room = $derived(width || span * 28);
  // Across the whole table (a lone rival) it's all there. Sharing the row, it keeps its share, however wide
  // the screen: 'full' takes the whole row, and two of them stacked one over the other.
  const mode = $derived(span === 12 ? 'full' : room >= 150 ? 'medium' : 'compact');
  /** Under the name, no quotes: their nickname (Hurler, Deck hand), or else their boat (the Walrus: The Cacophony). */
  const title = $derived(nickname(id) ?? t(`character.${id}.boat`).replace(/^Captain of the /, 'The '));
</script>

{#snippet likeness()}
  {#if hasFace(id)}<span class="likeness"><Portrait {id} {mood} /></span>{:else}{name(id)[0]}{/if}
{/snippet}
{#snippet hand()}
  {#each cards as c (c.key)}
    {#if c.held !== undefined}<span class="held" style="--slot: {c.held}" out:thrown={c.card}>{@render one(c)}</span>{:else}{@render one(c)}{/if}
  {/each}
{/snippet}
{#snippet one(c: SeatCard)}
  {#if c.faceDown || !c.card}<CardView faceDown faded={c.faded} deal={c.deal === 'top' ? 'top' : null} />{:else}<CardView card={c.card} faded={c.faded} fresh={c.fresh} deal={c.deal} />{/if}
{/snippet}
{#snippet theLine()}
  {#if lineCategory}
    <button class="line ladder-link" onclick={() => (cardPrefs.ladder = lineCategory)}>{line}</button>
  {:else}
    <p class="line">{line ?? ''}</p>
  {/if}
{/snippet}
{#snippet coins(size: 'big' | 'small' | 'tiny')}
  {#if purse}<Purse amount={purse.amount} start={purse.start} {size} showAmount={false} focus={size === 'big' ? 18 : 30} label={name(id)} keep={purse.keep} paid={purse.paid} won={purse.won} neat={purse.neat} rise />{/if}
{/snippet}

<div class="seat {mode}" class:focus class:folded class:broke class:quipped style:grid-column={mode === 'full' ? '1 / -1' : `span ${span}`} bind:clientWidth={width}>
  {#if mode === 'full'}
    <!-- Name and title over their coins; a tall portrait beside both. -->
    <div class="head">
      <div class="left">
        <button class="name-btn" onclick={onselect}>
          <span class="who">
            <span class="name">{name(id)}</span>
            <span class="title">{title}</span>
          </span>
        </button>
        <div class="purse-place" data-purse={seat} bind:this={purseEl}>{@render coins('big')}</div>
      </div>
      <!-- The dealer: the portrait's double border filled in (for those who look). -->
      <button class="portrait-btn" class:dealer onclick={onselect} aria-label={name(id)} title={dealer ? t('hr.dealer') : undefined}>
        <span class="oval portrait">{@render likeness()}{@render portrait?.()}</span>
      </button>
    </div>
    <div class="cards" bind:this={cardsEl}>
      <div class="hand-cell">{@render hand()}</div>
      <!-- Played snags rise out of the fan as they're revealed: riding along in their hand. -->
      <div class="fan-cell"><SnagFan cards={snags} look={snagLook} sink /></div>
      <div class="discard-cell"><DiscardChips tall cards={discarded} flop={flopDiscards} title={t('draw.theirDiscards', { name: name(id) })} /></div>
    </div>
    <!-- Always there (empty when there's nothing to say), so a move shown or a hand named never moves the table. -->
    {@render theLine()}
  {:else}
    <!-- Mirroring yours across the table: the name at their edge, cards held close, their purse with them, and what they do (or hold) under it, nearest the pot. -->
    <!-- The name, centred (the portrait at the left; the dealer's, its border filled in); their coins under it,
         rising behind it; their cards. Down the right: the discards piling up, over the snag fan in the corner. -->
    <div class="tagline">
      {#if mode === 'medium'}
        <button class="mini-portrait" class:dealer onclick={onselect} aria-label={name(id)} title={dealer ? t('hr.dealer') : undefined}><span class="oval">{@render likeness()}{@render portrait?.()}</span></button>
      {/if}
      <span class="tag">{tagName(id)}</span>
    </div>
    <div class="purse-place" data-purse={seat} bind:this={purseEl}>{@render coins(mode === 'medium' ? 'small' : 'tiny')}</div>
    <div class="small-cards" bind:this={cardsEl}>
      <div class="small-hand">{@render hand()}</div>
    </div>
    <div class="side">
      <DiscardChips cards={discarded} flop={flopDiscards} title={tagName(id)} />
      <SnagFan tiny sink cards={snags} look={snagLook} />
    </div>
    {#if broke}<p class="line">{t('hr.out')}</p>{:else}{@render theLine()}{/if}
  {/if}
</div>

<style>
  /* Across the whole table: on the table's own grid, so their cards line up with the board and yours. */
  .seat.full {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    row-gap: calc(0.5 * var(--u, 1rem));
  }
  :global(.short) .seat.full {
    row-gap: calc(0.25 * var(--u, 1rem));
  }
  /*
   * Name and title in columns 1–7, their coins close under them, rising behind them; the portrait, five columns
   * wide, hangs from the top on the right and may reach down over the snag fan and the discards. Not a list
   * of facts, a picture: a pile that crowds the name says more than a number would.
   */
  .head {
    position: relative;
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
  }
  .left {
    grid-column: 1 / 8;
    min-width: 0;
    justify-content: center;
    display: flex;
    flex-direction: column;
  }
  /* Centred in the space beside the portrait; a long title wraps rather than spill. */
  .left .name-btn {
    align-self: center;
    max-width: 100%;
  }
  .name-btn {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: calc(0.5 * var(--u, 1rem));
    background: none;
    outline: none;
    border: none;
    color: var(--paper);
    padding: 0;
  }
  .who {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1.15;
  }
  .name,
  .title {
    text-shadow: 0 0 2px #000, 0 0 4px #000, 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000;
  }
  .name {
    display: inline-flex;
    align-items: center;
    gap: calc(0.4 * var(--u, 1rem));
    white-space: nowrap;
    font-family: var(--title-font);
    font-size: calc(1.3 * var(--u, 1rem));
    text-decoration: underline dotted var(--grey);
    text-underline-offset: 4px;
  }
  .title {
    position: relative;
    font-size: calc(0.8 * var(--u, 1rem));
    color: var(--grey);
    letter-spacing: 0.04em;
    white-space: normal;
    text-align: center;
    line-height: 1.15;
  }
  /* One row's room (the purse rises out of it), close under the title; the cards a little under that. */
  .full .purse-place {
    margin-top: 2px;
  }
  .portrait-btn {
    position: absolute;
    top: 0;
    right: 0;
    /* Five columns, but no more than a phone's (and a little): on a big screen it'd all but cover the snag fan. A little overlap, no more. */
    width: min(calc(5 * var(--col) + 4 * var(--gap)), 180px);
    aspect-ratio: 1;
    display: block;
    /* Over the snag fan and the discards where it reaches down. */
    z-index: 2;
    padding: 0;
    background: none;
    border: none;
    outline: none;
    box-shadow: none;
  }
  .portrait {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    border-radius: 50%;
    font-size: calc(3.2 * var(--u, 1rem));
    /* A little in from the screen's edge: drawn smaller about its own middle, so it stays level with the name
       and the title beside it, and nothing else on the table moves. */
    scale: 0.91;
  }
  /* Their cards on the grid, like yours: three cards in columns 1–6, the snag fan in 7–10, the discards in 11–12. */
  .cards {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: end;
  }
  .hand-cell {
    --step: calc(var(--card-w) + var(--gap));
    grid-column: 1 / 7;
    position: relative;
    display: flex;
    gap: var(--gap);
    align-items: flex-end;
  }
  .fan-cell {
    grid-column: 7 / 11;
    display: flex;
    align-items: flex-end;
  }
  .discard-cell {
    grid-column: 11 / 13;
    display: flex;
    justify-content: flex-end;
    align-items: flex-end;
  }
  .full .line {
    grid-column: 1 / -1;
    min-height: 2.5em;
  }

  /* Half or a third of the table: the seat lays itself out, every one the same fixed height, so nothing moves. */
  .seat.medium,
  .seat.compact {
    container-type: inline-size;
    display: grid;
    /* The name, the coins (rising behind it), the cards, the line; down the right, the discards over the snags. */
    grid-template-columns: minmax(0, 1fr) 26px;
    grid-template-rows: 26px 18px auto calc(1.9 * var(--u, 1rem) + 4px);
    column-gap: 4px;
    row-gap: 3px;
    padding: 3px 4px 0;
    margin: -4px -4px 0;
    border: 1px solid transparent;
    border-radius: 4px;
    min-width: 0;
    transition:
      border-color 0.2s,
      background 0.2s;
  }
  .seat.medium {
    grid-template-rows: 40px 26px auto calc(1.9 * var(--u, 1rem));
  }
  .seat.medium > *,
  .seat.compact > * {
    grid-column: 1;
  }
  .seat.medium > .line,
  .seat.compact > .line {
    grid-column: 1 / -1;
  }
  /* Down the right: the discards, piling up from above the snag fan (as high as the corner, if it comes to that). */
  .seat.medium > .side,
  .seat.compact > .side {
    grid-column: 2;
    grid-row: 1 / 4;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 3px;
    min-height: 0;
  }
  .side :global(.discards) {
    --h: auto;
    --chip-h: 11px;
    width: 22px;
    flex: none;
  }
  .side :global(.discards.fanned .chip + .chip) {
    margin-bottom: 0;
  }
  .side :global(.discards .chip) {
    font-size: calc(0.55 * var(--u, 1rem));
    border-radius: 2px;
  }
  .side :global(.discards .suit) {
    display: none;
  }
  .seat.focus {
    border-color: var(--paper);
    background: rgba(242, 239, 230, 0.06);
  }
  .seat.folded .tagline,
  .seat.folded :global(.purse) {
    opacity: 0.5;
  }
  .seat.broke {
    opacity: 0.45;
  }
  .seat.quipped > .side {
    visibility: hidden;
  }
  /* Over their coins, which rise behind it; with no portrait, the name centred and the dealer's dot out of the flow. */
  .tagline {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 0;
  }

  /* The name centred in the room beside the portrait, which stays where it was, at the left. */
  .medium .tagline {
    padding-left: 42px;
  }
  .medium .mini-portrait {
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
  }
  /* The dealer: the portrait's double border filled in. */
  .dealer .oval,
  .portrait-btn.dealer .portrait {
    border-style: solid;
  }
  .tag {
    text-shadow: 0 0 2px #000, 0 0 4px #000, 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000;
    font-family: var(--title-font);
    font-size: calc(0.85 * var(--u, 1rem));
    line-height: 1.2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .medium .tag {
    font-size: var(--u, 1rem);
  }
  /* A drawn face, in the oval's shape. */
  .likeness {
    position: absolute;
    inset: 0;
  }
  .mini-portrait {
    flex: none;
    padding: 0;
    background: none;
    border: none;
    outline: none;
    box-shadow: none;
  }
  .mini-portrait .oval {
    position: relative;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border-width: 3px;
    font-size: calc(1.2 * var(--u, 1rem));
  }
  .small-cards {
    --small-w: calc((100cqw - 44px) / 3);
    display: flex;
    align-items: flex-end;
    gap: 4px;
  }
  .small-hand {
    --step: calc(var(--small-w) + 2px);
    position: relative;
    display: flex;
    gap: 2px;
    flex: none;
    width: 100%;
    min-height: calc(var(--small-w) * 1.4);
  }
  .seat .small-hand :global(.card:not(.huge)) {
    --w: var(--small-w) !important;
  }
  /* A layer of its own: the coins' own drawing order stays inside it, under the name and title (which rise over it). */
  .purse-place {
    position: relative;
    z-index: 0;
  }
  /* A card held in a hand: its own box in its own slot, so it can leave on its own and nothing moves. */
  .held {
    position: absolute;
    bottom: 0;
    left: calc(var(--slot) * var(--step));
  }
  /* (A hand's name on two lines: the hand, then the rest.) */
  .line {
    white-space: pre-line;
    margin: 0;
    font-size: calc(0.7 * var(--u, 1rem));
    line-height: 1.25;
    /* Room for two lines always (a hand's name takes two): nothing below moves when one comes up. */
    min-height: 2.5em;
    box-sizing: content-box;
    text-align: center;
    overflow: hidden;
  }
  /* A third of the table: a little room over what they did. */
  .compact .line {
    padding-top: 4px;
  }
  .medium .line {
    font-size: calc(0.8 * var(--u, 1rem));
  }
  .seat.folded .line {
    color: var(--grey);
  }
</style>

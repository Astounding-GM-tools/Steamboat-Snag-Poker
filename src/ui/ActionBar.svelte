<script lang="ts">
  import type { Snippet } from 'svelte';
  import { heavy } from './heavy';
  import { t } from '../i18n';

  /**
   * The two buttons, the same on every screen: black on the left half, white
   * on the right, nearest the thumb. Call, Swap and Play hand are held, not
   * tapped (heavy.ts). More replies than two, or longer ones than half the
   * row holds, stack up over the table (`.stack`), the row keeping its height
   * with an invisible `.stand-in`.
   */
  interface Props {
    children: Snippet;
    /** The table is busy: nothing can be pressed. */
    inert?: boolean;
    /** Nothing to do: the buttons stay, invisible, so nothing moves. */
    idle?: boolean;
    /** Its row on the table's grid. */
    row?: number;
    el?: HTMLElement;
  }
  let { children, inert = false, idle = false, row, el = $bindable() }: Props = $props();

  /** A held button let go too soon: how to press it, a moment over the row (the commonest stumble). */
  let hint = $state<string | null>(null);
  let hintTimer: ReturnType<typeof setTimeout> | undefined;
  function show(text: string) {
    hint = text;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => (hint = null), 3200);
  }
  function short(e: Event) {
    // (The move's words, without its price: "Swap 1", not "Swap 1 · $1".)
    const action = (e as CustomEvent<string>).detail.split(' · ')[0];
    if (action) show(t('hold.hint', { action }));
  }
  /** Whatever else the row should say over it, a moment (`hint`, its words): tap the cards first, say. */
  const said = (e: Event) => show((e as CustomEvent<string>).detail);
  $effect(() => {
    const row = el;
    row?.addEventListener('holdshort', short);
    row?.addEventListener('hint', said);
    return () => {
      row?.removeEventListener('holdshort', short);
      row?.removeEventListener('hint', said);
      clearTimeout(hintTimer);
    };
  });
</script>

<div class="actions" class:idle {inert} style:grid-row={row} bind:this={el} use:heavy>
  <!-- (First, out of the grid, over the row: the buttons after it are laid out as ever.) -->
  {#if hint}<p class="hold-hint" role="status">{hint}</p>{/if}
  {@render children()}
</div>

<style>
  .actions {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    /* Above the film's vignette and grain: the buttons must read clearly, whatever the edges do. */
    position: relative;
    z-index: 51;
  }
  .actions > :global(:first-child),
  .actions > :global(.hold-hint + *),
  .actions > :global(.stack.above + *) {
    grid-column: 1 / 7;
  }
  .actions > :global(:last-child) {
    grid-column: 7 / 13;
  }
  .actions > :global(.whole) {
    grid-column: 1 / -1;
  }
  .actions > :global(.stand-in) {
    grid-column: 1 / -1;
    visibility: hidden;
  }
  .actions > :global(.stack) {
    grid-column: 1 / -1;
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    gap: calc(0.6 * var(--u, 1rem));
    padding-top: calc(0.6 * var(--u, 1rem));
    background: #0c0c0b;
    box-shadow: 0 -0.6rem calc(0.8 * var(--u, 1rem)) #0c0c0b;
  }
  .actions :global(.stack button) {
    width: 100%;
  }
  /* Over the row, not on it: the row's two buttons stay where they always are, the others just above them. */
  .actions > :global(.stack.above) {
    bottom: 100%;
    padding-top: calc(0.6 * var(--u, 1rem));
    padding-bottom: calc(0.6 * var(--u, 1rem));
  }
  /* (Not the bottom row: no screen corner to follow.) */
  .actions :global(.stack.above > button:last-child) {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
  /* Two short answers side by side. */
  .actions :global(.stack .pair) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: calc(0.6 * var(--u, 1rem));
  }
  /* A long answer takes the row, and as many lines as its words need. */
  .actions :global(.stack button.long) {
    white-space: normal;
    line-height: 1.25;
  }
  .actions :global(.stack button.ghost) {
    background: #0c0c0b;
  }
  .actions :global(button:not(.ghost)) {
    outline-offset: -2px;
  }
  .actions :global(button) {
    padding-top: 0.6em;
    padding-bottom: 0.6em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .actions.idle {
    visibility: hidden;
  }
  .actions > .hold-hint {
    grid-column: 1 / -1;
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
    font-size: calc(0.85 * var(--u, 1rem));
    line-height: 1.3;
    text-align: center;
    text-wrap: balance;
    pointer-events: none;
    box-shadow: 0 0 0 2px #0c0c0b;
  }
  @media (max-width: 600px) {
    .actions :global(button) {
      font-size: calc(1.15 * var(--u, 1rem));
      padding-left: 0.5em;
      padding-right: 0.5em;
    }
  }
</style>

<script lang="ts">
  import type { Snippet } from 'svelte';

  /**
   * A shop's page: its newspaper ad, ink on newsprint, the one light thing on
   * the screen. The dateline, the name, a line under it; the shop fills the rest.
   */
  interface Props {
    dateline: string;
    name: string;
    sub?: string;
    children: Snippet;
  }
  let { dateline, name, sub, children }: Props = $props();
</script>

<article class="ad">
  <p class="dateline">{dateline}</p>
  <hr class="rule double" />
  <h2>{name}</h2>
  {#if sub}<p class="sub">{sub}</p>{/if}
  {@render children()}
</article>

<style>
  .ad {
    --news: #e9e3d2;
    background: var(--news);
    color: var(--ink);
    font-family: Georgia, 'Times New Roman', serif;
    border: 3px double var(--ink);
    outline: 1px solid var(--news);
    outline-offset: 4px;
    margin: 5px;
    padding: 0.9rem 1rem 1rem;
    text-align: center;
    transform: rotate(-0.3deg);
  }
  .dateline {
    font-size: 0.62rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin: 0;
  }
  h2 {
    font-family: var(--title-font);
    font-weight: 400;
    font-size: 1.6rem;
    line-height: 1;
    margin: 0.35rem 0 0.2rem;
  }
  .sub {
    font-style: italic;
    margin: 0 0 0.4rem;
  }
  /* What the shops put in their ads. */
  .ad :global(.rule) {
    border: 0;
    border-top: 1px solid var(--ink);
    margin: 0.45rem 0;
  }
  .ad :global(.rule.double) {
    border-top: 3px double var(--ink);
  }
  .ad :global(.puff) {
    font-size: 0.86rem;
    line-height: 1.35;
    margin: 0.3rem 0;
  }
  .ad :global(.puff strong),
  .ad :global(.head) {
    font-variant: small-caps;
    letter-spacing: 0.06em;
  }
  .ad :global(.head) {
    font-size: 0.85rem;
    margin: 0.4rem 0 0.5rem;
  }
  .ad :global(.fine) {
    font-size: 0.72rem;
    font-style: italic;
    margin: 0.5rem 0 0;
  }
  .ad :global(.cut) {
    display: block;
    margin: 0.2rem auto 0.3rem;
  }
</style>

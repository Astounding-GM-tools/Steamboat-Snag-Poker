<script lang="ts">
  import { t } from '../../i18n';
  import type { FrontPage } from '../../story/chapters/02_triCities/gazette';
  import Shop from './Shop.svelte';

  /**
   * The Mercantile's front page: the local paper, today's headline and the news under it, and the
   * businesses along the levee as their ads (tap one to step in).
   */
  interface Props {
    news: FrontPage | null;
    shops: string[];
    purse: number;
    leave: string;
    onshop: (id: string) => void;
    onmenu: () => void;
    onleave: () => void;
  }
  let { news, shops, purse, leave, onshop, onmenu, onleave }: Props = $props();
</script>

<Shop {purse} back={t('river.menu')} onback={onmenu} action={{ label: leave, onclick: onleave }}>
  <article class="paper">
    {#if news}
      <h1 class="masthead">{news.paper}</h1>
      <p class="dateline">{news.dateline}</p>
      <hr class="rule double" />
      <h2 class="lead">{news.lead.head}</h2>
      <p class="deck">{news.lead.deck}</p>
      <hr class="rule" />
      <div class="briefs">
        {#each news.briefs as brief}
          <div class="brief">
            <h3>{brief.head}</h3>
            <p>{brief.deck}</p>
          </div>
        {/each}
      </div>
      <hr class="rule double" />
    {/if}
    <p class="along">{t('shop.along')}</p>
    <div class="ads">
      {#each shops as id}
        <button class="ad" data-shop={id} onclick={() => onshop(id)}>
          <span class="name">{t(`shop.${id}.name`)}</span>
          <span class="tag">{t(`shop.${id}.desc`)}</span>
        </button>
      {/each}
    </div>
  </article>
</Shop>

<style>
  .paper {
    --news: #e9e3d2;
    background: var(--news);
    color: var(--ink);
    font-family: Georgia, 'Times New Roman', serif;
    border: 3px double var(--ink);
    outline: 1px solid var(--news);
    outline-offset: 4px;
    margin: 5px;
    padding: 0.8rem 0.9rem 0.9rem;
    text-align: center;
    transform: rotate(0.25deg);
  }
  .masthead {
    font-family: var(--title-font);
    font-weight: 400;
    /* On one line, whatever the phone. */
    font-size: min(1.9rem, 6.4vw);
    white-space: nowrap;
    line-height: 1;
    margin: 0.1rem 0 0.25rem;
    letter-spacing: 0.02em;
  }
  .dateline {
    font-size: 0.62rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin: 0;
  }
  .rule {
    border: 0;
    border-top: 1px solid var(--ink);
    margin: 0.45rem 0;
  }
  .rule.double {
    border-top: 3px double var(--ink);
  }
  .lead {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    font-size: 1.35rem;
    line-height: 1.1;
    text-transform: uppercase;
    margin: 0.35rem 0 0.25rem;
  }
  .deck {
    font-style: italic;
    font-size: 0.9rem;
    line-height: 1.3;
    margin: 0 0 0.2rem;
  }
  .briefs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 0.7rem;
    text-align: left;
  }
  .brief + .brief {
    border-left: 1px solid var(--ink);
    padding-left: 0.7rem;
  }
  .briefs h3 {
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    line-height: 1.15;
    margin: 0.1rem 0 0.2rem;
  }
  .briefs p {
    font-size: 0.78rem;
    line-height: 1.3;
    margin: 0;
  }
  .along {
    font-variant: small-caps;
    letter-spacing: 0.12em;
    font-size: 0.85rem;
    margin: 0.3rem 0 0.5rem;
  }
  /* The businesses' ads: boxed, as in the paper; the last one across both columns. */
  .ads {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.55rem;
  }
  .ads .ad:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
  .ad {
    all: unset;
    box-sizing: border-box;
    display: grid;
    gap: 0.2rem;
    padding: 0.5rem 0.4rem;
    border: 3px double var(--ink);
    cursor: pointer;
    transition: transform 0.12s;
  }
  .ad:hover,
  .ad:focus-visible {
    transform: rotate(-0.8deg) scale(1.02);
  }
  .ad .name {
    font-family: var(--title-font);
    font-size: 1.02rem;
    line-height: 1.05;
  }
  .ad .tag {
    font-style: italic;
    font-size: 0.75rem;
    line-height: 1.2;
  }
  /* A short phone: the paper set tighter, so the three ads are all in sight without scrolling. */
  @media (max-height: 740px) {
    .paper {
      padding: 0.6rem 0.7rem 0.7rem;
    }
    .masthead {
      font-size: min(1.5rem, 6.4vw);
    }
    .lead {
      font-size: 1.05rem;
    }
    .deck {
      font-size: 0.8rem;
    }
    .briefs h3,
    .briefs p {
      font-size: 0.7rem;
    }
    .along {
      margin: 0.2rem 0 0.35rem;
    }
    .ad {
      padding: 0.35rem 0.3rem;
    }
    .ad .name {
      font-size: 0.92rem;
    }
    .ad .tag {
      font-size: 0.68rem;
    }
  }
</style>

<script lang="ts">
  import { t } from '../../i18n';
  import type { FrontPage } from '../../story/chapters/02_triCities/gazette';
  import Shop from './Shop.svelte';

  /**
   * The Mercantile's front page: the local paper, today's headline and the news under it, and the
   * classifieds: the businesses' ads (tap one to step in; the Chandlery's boiler offer opens on its
   * upgrades).
   */
  interface Props {
    news: FrontPage | null;
    shops: string[];
    purse: number;
    leave: string;
    onshop: (id: string, page?: string) => void;
    onmenu: () => void;
    onleave: () => void;
  }
  let { news, shops, purse, leave, onshop, onmenu, onleave }: Props = $props();

  /** How each line of an ad is set: a small line over it, the big one, the body, a small line, the business's name. */
  type Line = 'kicker' | 'big' | 'line' | 'line2' | 'small' | 'sig';
  interface Classified {
    ad: string;
    shop: string;
    page?: string;
    lines: Line[];
  }
  const CLASSIFIEDS: Classified[] = [
    { ad: 'boiler', shop: 'chandlery', page: 'upgrades', lines: ['kicker', 'big', 'line', 'sig'] },
    { ad: 'exchange', shop: 'exchange', lines: ['kicker', 'big', 'line', 'sig'] },
    { ad: 'diner', shop: 'diner', lines: ['big', 'line', 'line2', 'sig'] },
    { ad: 'chandlery', shop: 'chandlery', lines: ['big', 'line', 'small', 'sig'] },
  ];
  const ads = $derived(CLASSIFIEDS.filter((c) => shops.includes(c.shop)));
</script>

<Shop back={t('river.pause')} backHeld onback={onmenu} action={{ label: leave, onclick: onleave }}>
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
    <p class="along">{t('shop.classifieds')}</p>
    <div class="ads">
      {#each ads as c (c.ad)}
        <button class="ad" data-ad={c.ad} onclick={() => onshop(c.shop, c.page)}>
          {#each c.lines as line}<span class={line}>{t(`shop.ad.${c.ad}.${line}`)}</span>{/each}
          <span class="inquire">{t('shop.inquire')}</span>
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
    font-size: min(2.3rem, 8vw);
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
  /* The headline: big, in two balanced lines, set full measure (justified, the last line too). */
  .lead {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
    font-size: min(2.1rem, 8.4vw);
    line-height: 1.02;
    text-transform: uppercase;
    text-wrap: balance;
    text-align: justify;
    text-align-last: justify;
    margin: 0.3rem 0 0.3rem;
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
  /* (The paper's own bold serif, as the lead: Limelight's G reads as a C this small.) */
  .briefs h3 {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: bold;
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
    align-content: space-between;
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
  .ad:focus-visible {
    transform: rotate(-0.8deg) scale(1.02);
  }
  /* (Where a pointer really hovers: on a touch screen a tapped ad stayed tilted.) */
  @media (hover: hover) {
    .ad:hover {
      transform: rotate(-0.8deg) scale(1.02);
    }
  }
  .ad > span {
    display: block;
    line-height: 1.15;
  }
  .ad .kicker,
  .ad .small {
    font-size: 0.7rem;
    font-style: italic;
  }
  .ad .big {
    font-family: var(--title-font);
    font-size: 1.05rem;
    text-transform: uppercase;
    line-height: 1.05;
  }
  .ad .line,
  .ad .line2 {
    font-size: 0.74rem;
  }
  .ad .sig {
    font-variant: small-caps;
    font-weight: bold;
    letter-spacing: 0.04em;
    font-size: 0.8rem;
    border-top: 1px solid var(--ink);
    padding-top: 0.2rem;
    margin-top: 0.15rem;
  }
  /* What says it can be tapped: the hand pointing in, as the old ads had it. */
  .ad .inquire {
    font-size: 0.68rem;
    font-style: italic;
    text-align: right;
    margin-top: 0.1rem;
  }
  /* A phone: the paper set tighter, so the classifieds are in sight (the smallest phones scroll the rest). */
  @media (max-height: 900px) {
    .paper {
      padding: 0.55rem 0.65rem 0.6rem;
    }
    .masthead {
      font-size: min(1.9rem, 8vw);
    }
    .lead {
      font-size: min(1.6rem, 7.2vw);
      margin: 0.2rem 0;
    }
    .deck {
      font-size: 0.78rem;
    }
    .rule {
      margin: 0.35rem 0;
    }
    .briefs h3 {
      font-size: 0.68rem;
    }
    .briefs p {
      font-size: 0.7rem;
      line-height: 1.25;
    }
    .along {
      margin: 0.15rem 0 0.3rem;
    }
    .ads {
      gap: 0.4rem;
    }
    .ad {
      padding: 0.3rem 0.3rem 0.25rem;
    }
    .ad .big {
      font-size: 0.92rem;
    }
    .ad .line,
    .ad .line2 {
      font-size: 0.7rem;
    }
    .ad .sig {
      font-size: 0.74rem;
    }
  }
  /* A phone's width: the display face is too fine for a column this narrow; the ads' heads go in type. */
  @media (max-width: 600px) {
    .ad .big {
      font-family: 'Special Elite', monospace;
      font-size: 1rem;
      letter-spacing: 0.01em;
      line-height: 1.1;
    }
    .briefs h3 {
      font-size: 0.74rem;
    }
  }
</style>

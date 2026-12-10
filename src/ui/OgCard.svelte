<script lang="ts">
  /**
   * The picture a shared link unfurls with (Reddit, Slack, Discord, X): 1200 by 630, the title screen laid out
   * landscape, the boat beside the title card, in the film's own light. Development only (`?og`, src/main.ts);
   * photographed into public/og.png by `npm run og` (scripts/og.mjs).
   */
  import { t } from '../i18n';
  import BoatScene from './BoatScene.svelte';
</script>

<div class="film og">
  <div class="boat"><BoatScene /></div>
  <div class="intertitle card">
    <h1 class="game-title">
      <span class="line-1">{t('title.line1')}</span>
      <span class="line-2">{t('title.line2')}</span>
    </h1>
    <p class="tagline">{t('title.tagline.2')}</p>
  </div>
</div>

<style>
  .og {
    width: 1200px;
    height: 630px;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 540px;
    align-items: center;
    gap: 40px;
    padding: 0 64px 0 48px;
  }
  .boat {
    --boat-width: 100%;
  }
  /* No spotlight round the card here: the whole picture is the screen. */
  .card {
    box-shadow: none;
    max-width: none;
    margin: 0;
    padding: 44px 28px 36px;
  }
  .game-title {
    font-size: 64px;
    line-height: 1;
    margin-bottom: 0.35em;
  }
  .game-title span {
    display: block;
  }
  /* "Steamboat" is a word shorter, so it runs a size larger to line up with "Snag Poker" (as on the title screen). */
  .line-1 {
    font-size: 1.06em;
    letter-spacing: 0.02em;
  }
  .line-2 {
    margin-top: 0.08em;
  }
  .tagline {
    margin: 0;
    font-size: 22px;
    font-style: italic;
    color: var(--grey);
    text-wrap: balance;
  }
</style>

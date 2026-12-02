<script lang="ts">
  /**
   * A chapter's title, once the game's begun in earnest (chapter one's, a while after The Sandbar): the screen
   * fades to black, the story's name comes up, then the chapter's, then Continue; Continue fades it all away.
   * Whatever's behind it holds still meanwhile (the steaming waits on `open`).
   */
  import { t } from '../i18n';

  interface Props {
    /** The chapter: its words are `chapter.{n}.*`. */
    chapter: number;
    oncontinue: () => void;
  }
  let { chapter, oncontinue }: Props = $props();

  /** Fading out, on Continue: then it's gone. */
  let leaving = $state(false);
  function go() {
    if (leaving) return;
    leaving = true;
    setTimeout(oncontinue, 1200);
  }
</script>

<div class="card" class:leaving role="dialog" aria-modal="true" aria-label={t('chapter.story')}>
  <h1 class="story">{t('chapter.story')}</h1>
  <p class="chapter"><span class="number">{t(`chapter.${chapter}.number`)}</span><span class="name">{t(`chapter.${chapter}.name`)}</span></p>
  <button class="go" onclick={go}>{t('chapter.continue')}</button>
</div>

<style>
  .card {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 1.4rem;
    padding: 2rem 1rem;
    background: #000;
    color: var(--paper);
    text-align: center;
    animation: dark 1.6s ease-in both;
  }
  .card.leaving {
    animation: light 1.2s ease-out both;
  }
  @keyframes dark {
    from {
      opacity: 0;
    }
  }
  @keyframes light {
    to {
      opacity: 0;
    }
  }
  .story {
    margin: 0;
    font-family: var(--title-font);
    font-size: clamp(2rem, 9vw, 3.4rem);
    line-height: 1.1;
    text-wrap: balance;
    animation: rise 1.6s ease-out 1.6s both;
  }
  .chapter {
    margin: 0;
    display: grid;
    gap: 0.35rem;
    animation: rise 1.6s ease-out 3.4s both;
  }
  .number {
    font-family: var(--body-font);
    font-size: 0.95rem;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: var(--grey);
  }
  .name {
    font-family: var(--title-font);
    font-size: clamp(1.4rem, 6vw, 2rem);
    text-wrap: balance;
  }
  .go {
    margin-top: 1.6rem;
    min-width: 12rem;
    animation: rise 1s ease-out 5.2s both;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(0.4rem);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .story,
    .chapter,
    .go {
      animation-duration: 0.01s;
    }
  }
</style>

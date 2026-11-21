<script lang="ts">
  /**
   * Starting the story again, from Muscatine: the saved voyage goes. It has to be meant, so it's said
   * plainly first, and the button is held (heavy.ts) like a Call. Keeping the voyage is a tap.
   */
  import { t } from '../i18n';
  import { heavy } from './heavy';

  let { onrestart, onkeep }: { onrestart: () => void; onkeep: () => void } = $props();
</script>

<div class="overlay">
  <div class="intertitle">
    <h2>{t('restart.title')}</h2>
    <p>{t('restart.body')}</p>
    <div class="buttons" use:heavy>
      <button class="ghost" onclick={onkeep}>{t('restart.keep')}</button>
      <button data-heavy="true" onclick={onrestart}>{t('restart.yes')}</button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 1rem;
    z-index: 60;
    background: rgba(12, 12, 11, 0.85);
  }
  .intertitle {
    max-width: 30rem;
    text-align: center;
  }
  p {
    line-height: 1.4;
  }
  .buttons {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
    margin: 1.5rem 0 1rem;
  }
</style>

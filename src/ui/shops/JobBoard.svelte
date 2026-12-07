<script lang="ts">
  import { t } from '../../i18n';
  import Ad from './Ad.svelte';
  import Shop from './Shop.svelte';

  /**
   * Odd jobs, as the paper's Help Wanted column: free to read (no docking fee), an ad for each job
   * going; tap one to take it. One that wants coal the bunker hasn't got says so instead.
   */
  interface Props {
    jobs: { id: string; open: boolean; coal?: number }[];
    onjob: (id: string) => void;
    onback: () => void;
  }
  let { jobs, onjob, onback }: Props = $props();

  /** The ad's name for a job: `job:timber` → `timber`. */
  const key = (id: string) => id.replace(/^job:/, '');
</script>

<Shop {onback}>
  <Ad dateline={t('jobs.dateline')} name={t('jobs.name')} sub={t('jobs.sub')}>
    <div class="ads">
      {#each jobs as job (job.id)}
        <button class="job" disabled={!job.open} onclick={() => onjob(job.id)}>
          <span class="kicker">{t(`jobs.${key(job.id)}.kicker`)}</span>
          <span class="big">{t(`jobs.${key(job.id)}.big`)}</span>
          <span class="line">{t(`jobs.${key(job.id)}.line`)}</span>
          <span class="terms">{t(`hub.${job.id}.desc`)}</span>
          <span class="sig">{t(`jobs.${key(job.id)}.sig`)}</span>
          <span class="inquire">{job.open ? t('shop.inquire') : t('river.needsCoal', { n: job.coal ?? 0 })}</span>
        </button>
      {/each}
    </div>
  </Ad>
</Shop>

<style>
  /* Boxed, two to a row, as the front page's classifieds; the last one across both if it's alone. */
  .ads {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.55rem;
    margin-top: 0.6rem;
  }
  .ads .job:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
  .job {
    all: unset;
    box-sizing: border-box;
    display: grid;
    align-content: space-between;
    gap: 0.2rem;
    padding: 0.5rem 0.4rem;
    border: 3px double var(--ink);
    cursor: pointer;
    text-align: center;
    transition: transform 0.12s;
  }
  .job:focus-visible {
    transform: rotate(-0.8deg) scale(1.02);
  }
  /* (Where a pointer really hovers: on a touch screen a tapped job stayed tilted.) */
  @media (hover: hover) {
    .job:hover:not(:disabled) {
      transform: rotate(-0.8deg) scale(1.02);
    }
  }
  .job:disabled {
    cursor: default;
    opacity: 0.55;
  }
  .job > span {
    display: block;
    line-height: 1.15;
  }
  .kicker {
    font-size: 0.7rem;
    font-style: italic;
  }
  .big {
    font-family: var(--title-font);
    font-size: 1.05rem;
    text-transform: uppercase;
    line-height: 1.05;
  }
  .line {
    font-size: 0.74rem;
  }
  .terms {
    font-size: 0.74rem;
    font-weight: bold;
  }
  .sig {
    font-variant: small-caps;
    font-weight: bold;
    letter-spacing: 0.04em;
    font-size: 0.8rem;
    border-top: 1px solid var(--ink);
    padding-top: 0.2rem;
    margin-top: 0.15rem;
  }
  .inquire {
    font-size: 0.68rem;
    font-style: italic;
    text-align: right;
  }
  /* A phone's width: the display face too fine this narrow (as on the front page); the heads in type. */
  @media (max-width: 600px) {
    .big {
      font-family: 'Special Elite', monospace;
      font-size: 1rem;
      line-height: 1.1;
    }
  }
</style>

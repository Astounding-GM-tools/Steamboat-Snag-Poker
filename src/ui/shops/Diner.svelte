<script lang="ts">
  import { t } from '../../i18n';
  import Ad from './Ad.svelte';
  import Shop from './Shop.svelte';

  /**
   * The Davenport Lunch Room: a bill of fare, every dish one Crew Supper (the same price, the same
   * strength tomorrow). Pick a dish and order it; Willie logs what the crew had.
   */
  interface Props {
    purse: number;
    price: number;
    /** Strength it adds tomorrow. */
    strength: number;
    can: boolean;
    onorder: (dish: string) => void;
    onback: () => void;
  }
  let { purse, price, strength, can, onorder, onback }: Props = $props();

  /** How many dishes the bill has (shop.diner.dish.0 … n-1): the first half in the left column. */
  const DISHES = 12;
  const dishes = Array.from({ length: DISHES }, (_, i) => t(`shop.diner.dish.${i}`));
  const columns = [dishes.slice(0, DISHES / 2 - 1), dishes.slice(DISHES / 2 - 1)];
  let chosen = $state<string | null>(null);

  function order() {
    if (!chosen || !can) return;
    onorder(chosen);
    chosen = null;
  }
</script>

<Shop
  {purse}
  {onback}
  effect={t('shop.diner.effect', { n: strength })}
  action={{ label: t('shop.diner.order', { n: price }), disabled: !chosen || !can, onclick: order }}
>
  <Ad dateline={t('shop.diner.dateline')} name={t('shop.diner.name')} sub={t('shop.diner.sub')}>
    <!-- A stand-in for a period engraving: a pie, steaming. -->
    <svg class="cut" viewBox="0 0 120 70" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
      <path d="M44 20c-4-5 4-8 0-14M60 18c-4-5 4-8 0-14M76 20c-4-5 4-8 0-14" stroke-width="1" />
      <ellipse cx="60" cy="40" rx="44" ry="12" />
      <path d="M16 40v8c0 7 20 12 44 12s44-5 44-12v-8" />
      <path d="M22 44v6M30 46v7M38 47v7M46 48v7M54 48v8M62 48v8M70 48v7M78 47v7M86 46v7M94 44v6" stroke-width="0.7" />
      <path d="M30 37c8 3 14 3 22 0M56 35c7 3 13 3 20 0M78 38c5 2 10 2 14 0M40 43c6 2 12 2 18 0M64 44c6 2 12 2 18 0" stroke-width="0.8" />
      <path d="M4 62h112" stroke-width="0.8" />
    </svg>
    <p class="puff"><strong>{t('shop.diner.puffHead')}</strong> {t('shop.diner.puff')}</p>
    <p class="puff"><strong>{t('shop.diner.noBeans')}</strong></p>
    <hr class="rule" />
    <p class="head">{t('shop.diner.bill')}</p>
    <div class="cols">
      {#each columns as column}
        <ul class="bill">
          {#each column as dish}
            <li>
              <button aria-pressed={chosen === dish} disabled={!can} onclick={() => (chosen = chosen === dish ? null : dish)}>
                <span class="dish">{dish}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/each}
    </div>
    <hr class="rule" />
    <p class="puff"><strong>{t('shop.diner.price')}</strong></p>
    <p class="fine">{t('shop.diner.fine')}</p>
  </Ad>
</Shop>

<style>
  .cut {
    width: 150px;
  }
  .cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 0.8rem;
  }
  .bill {
    list-style: none;
    margin: 0;
    padding: 0;
    text-align: left;
    font-size: 0.86rem;
  }
  .bill button {
    all: unset;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: 1.3em 1fr;
    width: 100%;
    padding: 0.18rem 0.2rem;
    cursor: pointer;
    line-height: 1.25;
  }
  .bill button::before {
    content: '';
  }
  .bill button[aria-pressed='true'] {
    background: rgba(17, 17, 17, 0.09);
  }
  .bill button[aria-pressed='true']::before {
    content: '☞';
  }
  .bill button:disabled {
    cursor: default;
  }
  .dish {
    border-bottom: 1px dotted rgba(17, 17, 17, 0.35);
    padding-bottom: 0.12rem;
  }
</style>

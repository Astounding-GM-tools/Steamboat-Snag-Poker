<script lang="ts">
  import { t } from '../../i18n';
  import { ITEMS } from '../../story/mechanics';
  import Ad from './Ad.svelte';
  import Shop from './Shop.svelte';

  /** The Coal & Salvage Exchange: coal bought and sold, salvage sold off, a row each. */
  interface Props {
    items: string[];
    purse: number;
    can: (id: string) => boolean;
    price: (id: string) => number;
    owned: (id: string) => boolean;
    onbuy: (id: string) => void;
    onback: () => void;
  }
  let { items, purse, can, price, owned, onbuy, onback }: Props = $props();
</script>

<Shop {purse} {onback} action={{ label: t('shop.done'), onclick: onback }}>
  <Ad dateline={t('shop.exchange.dateline')} name={t('shop.exchange.name')} sub={t('shop.exchange.sub')}>
    <hr class="rule" />
    <ul class="rows">
      {#each items as id}
        <li>
          <span class="what"><strong>{t(`item.${id}.name`)}</strong><small>{t(`item.${id}.desc`)}</small></span>
          <button class="ghost" disabled={!can(id)} onclick={() => onbuy(id)}>
            {ITEMS[id].once && owned(id) ? t('river.owned') : price(id) < 0 ? `+$${-price(id)}` : `$${price(id)}`}
          </button>
        </li>
      {/each}
    </ul>
  </Ad>
</Shop>

<style>
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    text-align: left;
  }
  .rows li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.6rem;
    align-items: center;
    padding: 0.45rem 0;
    border-bottom: 1px dotted rgba(17, 17, 17, 0.4);
  }
  .what {
    display: grid;
  }
  .what strong {
    font-size: 0.95rem;
  }
  .what small {
    font-style: italic;
    font-size: 0.8rem;
  }
  /* Ink buttons on newsprint. */
  .rows button {
    font-size: 0.95rem;
    padding: 0.3em 0.7em;
    color: var(--ink);
    border-color: var(--ink);
    min-width: 4.2em;
  }
</style>

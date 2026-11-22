<script lang="ts">
  import { t } from '../../i18n';
  import { HOLD, buyPrice, forSale, sellPrice, type Crate, type GoodId } from '../../story/mechanics';
  import Ad from './Ad.svelte';
  import Shop from './Shop.svelte';

  /**
   * The Mercantile Exchange, in two pages. Sell: coal by the load, and the crates in the hold as a
   * hand to pick from (each for what its good fetches here; keep the rest for a better market).
   * Buy: coal, and the farm goods sold here by the crate (dearer upriver, in chapter two).
   */
  interface Props {
    market: string;
    cargo: Crate[];
    purse: number;
    /** Coal by the load: buy and sell, as rows. */
    can: (id: string) => boolean;
    price: (id: string) => number;
    onbuy: (id: string) => void;
    onsell: (picks: number[]) => void;
    ongoods: (goods: GoodId[]) => void;
    onback: () => void;
  }
  let { market, cargo, purse, can, price, onbuy, onsell, ongoods, onback }: Props = $props();

  type Page = 'sell' | 'buy';
  let page = $state<Page>('sell');
  let picks = $state<number[]>([]);
  let basket = $state<GoodId[]>([]);

  const room = $derived(HOLD - cargo.length);
  const sellTotal = $derived(picks.reduce((n, k) => n + (cargo[k] ? sellPrice(market, cargo[k].good) : 0), 0));
  const buyTotal = $derived(basket.reduce((n, g) => n + (buyPrice(market, g) ?? 0), 0));
  const goods = $derived(forSale(market));
  /** Why a good can't go in the basket: no room left in the hold, or the strongbox won't stretch to it. */
  const blocked = (g: GoodId) =>
    basket.includes(g) ? null : basket.length >= room ? t('shop.exchange.full') : buyTotal + (buyPrice(market, g) ?? 0) > purse ? t('shop.chandlery.stampAfford') : null;

  function go(p: Page) {
    page = p;
    picks = [];
    basket = [];
  }
  function pick(k: number) {
    picks = picks.includes(k) ? picks.filter((x) => x !== k) : [...picks, k];
  }
  function choose(g: GoodId) {
    if (basket.includes(g)) basket = basket.filter((x) => x !== g);
    else if (!blocked(g)) basket = [...basket, g];
  }
  function act() {
    if (page === 'sell' && picks.length) {
      onsell(picks);
      picks = [];
    } else if (page === 'buy' && basket.length && buyTotal <= purse && basket.length <= room) {
      ongoods(basket);
      basket = [];
    }
  }

  const action = $derived(
    page === 'sell'
      ? { label: picks.length ? t('shop.exchange.sellFor', { n: sellTotal }) : t('shop.exchange.sell'), disabled: !picks.length, onclick: act }
      : { label: basket.length ? t('shop.chandlery.buyFor', { n: buyTotal }) : t('shop.chandlery.buy'), disabled: !basket.length, onclick: act },
  );
  const effect = $derived(
    page === 'sell' ? t('shop.exchange.pickSell') : basket.length ? t('shop.exchange.upriver') : t('shop.exchange.pickBuy'),
  );
  const coalRow = $derived(page === 'sell' ? 'sellCoal' : 'coal');
</script>

<Shop {purse} {onback} {effect} {action}>
  <nav class="pages">
    <button class="ghost" class:on={page === 'sell'} onclick={() => go('sell')}>{t('shop.exchange.sell')}</button>
    <button class="ghost" class:on={page === 'buy'} onclick={() => go('buy')}>{t('shop.exchange.buy')}</button>
  </nav>
  <Ad dateline={t('shop.exchange.dateline')} name={t('shop.exchange.name')} sub={t('shop.exchange.sub')}>
    <hr class="rule" />
    <div class="row">
      <span class="what"><strong>{t(`item.${coalRow}.name`)}</strong><small>{t(`item.${coalRow}.desc`)}</small></span>
      <button class="ghost" disabled={!can(coalRow)} onclick={() => onbuy(coalRow)}>{price(coalRow) < 0 ? `+$${-price(coalRow)}` : `$${price(coalRow)}`}</button>
    </div>
    <hr class="rule" />
    {#if page === 'sell'}
      <p class="head">{t('shop.exchange.hold', { n: cargo.length, max: HOLD })}</p>
      {#if cargo.length}
        <div class="tiles">
          {#each cargo as crate, k}
            <button class="tile" class:on={picks.includes(k)} onclick={() => pick(k)}>
              {@render box()}
              <span class="name">{t(`good.${crate.good}`)}</span>
              <span class="price">${sellPrice(market, crate.good)}</span>
              {#if crate.salvaged}<span class="mark">{t('shop.exchange.salvaged')}</span>{/if}
            </button>
          {/each}
        </div>
      {:else}
        <p class="fine">{t('shop.exchange.empty')}</p>
      {/if}
    {:else}
      <p class="head">{t('shop.exchange.goods')}</p>
      <div class="tiles">
        {#each goods as g (g)}
          {@const on = basket.includes(g)}
          {@const why = blocked(g)}
          <button class="tile" class:on class:out={!!why} onclick={() => choose(g)}>
            {@render box()}
            <span class="name">{t(`good.${g}`)}</span>
            <span class="price">${buyPrice(market, g)}</span>
            {#if why}<span class="stamp">{why}</span>{/if}
          </button>
        {/each}
      </div>
      <p class="fine">{t('shop.exchange.holdRoom', { n: room })}</p>
    {/if}
  </Ad>
</Shop>

{#snippet box()}
  <!-- A stand-in for a period engraving: a crate. -->
  <svg class="crate" viewBox="0 0 40 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1">
    <rect x="4" y="4" width="32" height="20" /><path d="M4 4l32 20M36 4 4 24M4 14h32" stroke-width="0.6" />
  </svg>
{/snippet}

<style>
  .pages {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    margin-bottom: 0.8rem;
  }
  .pages button {
    font-size: 0.85rem;
    padding: 0.4em 0.3em;
    border: 1px solid var(--grey);
  }
  .pages button.on {
    border: 3px double var(--paper);
  }
  .pages button:hover {
    transform: none;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.6rem;
    align-items: center;
    text-align: left;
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
  .row button {
    font-size: 0.95rem;
    padding: 0.3em 0.7em;
    color: var(--ink);
    border-color: var(--ink);
    min-width: 4.2em;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }
  .tile {
    all: unset;
    box-sizing: border-box;
    position: relative;
    display: grid;
    justify-items: center;
    gap: 0.1rem;
    padding: 0.35rem 0.25rem;
    background: var(--paper);
    border: 2px solid var(--ink);
    border-radius: 6px;
    cursor: pointer;
    transition: transform 0.15s;
  }
  .crate {
    width: 34px;
  }
  .tile .name {
    font-weight: bold;
    font-size: 0.74rem;
    line-height: 1.1;
  }
  .tile .price {
    font-family: var(--title-font);
    font-size: 0.9rem;
  }
  .tile .mark {
    font-size: 0.62rem;
    font-style: italic;
  }
  .tile.on {
    transform: translateY(-5px) rotate(-1.5deg);
    box-shadow: 0 5px 0 rgba(17, 17, 17, 0.25);
  }
  .tile.out {
    color: rgba(17, 17, 17, 0.45);
    border-color: rgba(17, 17, 17, 0.45);
  }
  .stamp {
    position: absolute;
    top: 40%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-12deg);
    border: 2px solid var(--ink);
    color: var(--ink);
    background: rgba(233, 227, 210, 0.85);
    padding: 0 0.25rem;
    font-family: var(--title-font);
    font-size: 0.62rem;
    white-space: nowrap;
  }
</style>

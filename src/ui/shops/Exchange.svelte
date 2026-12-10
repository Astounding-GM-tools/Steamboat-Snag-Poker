<script lang="ts">
  import { t } from '../../i18n';
  import { buyPrice, sellPrice, stockOf, type Crate, type Deal } from '../../story/mechanics';
  import Ad from './Ad.svelte';
  import Shop from './Shop.svelte';

  /**
   * The Mercantile Exchange, one page of hands: loads of coal to buy (as many as the bunker takes)
   * and to sell (as many as are aboard), the hold's crates to sell, and the farm goods to buy, a
   * crate each. Pick from any of them; the balance is reckoned as you go, and the deal is closed
   * in one go (what's sold pays for what's bought).
   */
  interface Props {
    market: string;
    cargo: Crate[];
    /** How many crates the hold takes. */
    hold: number;
    coal: number;
    bunker: number;
    purse: number;
    /** A load of coal: what it costs here, and what it fetches (null where it isn't traded). */
    coalPrice: number | null;
    coalFetches: number | null;
    ondeal: (deal: Deal) => void;
    onback: () => void;
  }
  let { market, cargo, hold, coal, bunker, purse, coalPrice, coalFetches, ondeal, onback }: Props = $props();

  let buyCoal = $state<number[]>([]);
  let sellCoal = $state<number[]>([]);
  let sell = $state<number[]>([]);
  /** The market's crates picked, by their place in its stock. */
  let buy = $state<number[]>([]);

  const stock = $derived(stockOf(market));
  const balance = $derived(
    -(coalPrice ?? 0) * buyCoal.length +
      (coalFetches ?? 0) * sellCoal.length +
      sell.reduce((n, k) => n + (cargo[k] ? sellPrice(market, cargo[k].good) : 0), 0) -
      buy.reduce((n, k) => n + (buyPrice(market, stock[k]) ?? 0), 0),
  );
  const holdAfter = $derived(cargo.length - sell.length + buy.length);
  const coalAfter = $derived(coal + buyCoal.length - sellCoal.length);
  const dealt = $derived(buyCoal.length + sellCoal.length + sell.length + buy.length > 0);
  const affordable = $derived(purse + balance >= 0);

  /** Why one more can't be picked: no room for it, or the strongbox won't stretch to it. */
  const afford = (price: number) => (purse + balance - price < 0 ? t('shop.chandlery.stampAfford') : null);
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  function pickBuyCoal(k: number) {
    if (buyCoal.includes(k) || !afford(coalPrice ?? 0)) buyCoal = toggle(buyCoal, k);
  }
  function pickCrate(k: number) {
    if (buy.includes(k)) buy = buy.filter((x) => x !== k);
    else if (holdAfter < hold && !afford(buyPrice(market, stock[k]) ?? 0)) buy = [...buy, k];
  }
  function close() {
    if (!dealt) return onback();
    if (!affordable) return;
    ondeal({ buyCoal: buyCoal.length, sellCoal: sellCoal.length, sell, buy: buy.map((k) => stock[k]) });
    buyCoal = [];
    sellCoal = [];
    sell = [];
    buy = [];
  }

  const label = $derived(
    !dealt ? t('shop.exchange.close') : t('shop.exchange.closeDeal', { sign: balance >= 0 ? '+' : '−', n: Math.abs(balance) }),
  );
  const range = (n: number) => Array.from({ length: Math.max(0, n) }, (_, k) => k);
</script>

<!-- (Nothing picked: one button, Close. A deal picked: Back, or close it.) -->
<Shop
  {onback}
  back={dealt ? undefined : t('shop.exchange.close')}
  effect={t('shop.exchange.after', { hold: holdAfter, holdMax: hold, coal: coalAfter, bunker })}
  action={dealt ? { label, disabled: !affordable, onclick: close } : undefined}
>
  <Ad dateline={t('shop.exchange.dateline')} name={t('shop.exchange.name')}>
    {#if coalPrice !== null}
      <hr class="rule" />
      <p class="hand-head">{t('item.coal.name')} <small>{t('item.coal.desc')}</small></p>
      {#if bunker - coal > 0}
        <div class="hand">
          {#each range(bunker - coal) as k}
            {@const on = buyCoal.includes(k)}
            {@const why = on ? null : afford(coalPrice)}
            <button class="tile coal" class:on class:out={!!why} onclick={() => pickBuyCoal(k)}>{@render lump()}<span class="price">${coalPrice}</span></button>
          {/each}
        </div>
      {:else}
        <p class="fine">{t('shop.exchange.bunkerFull')}</p>
      {/if}
    {/if}
    {#if coalFetches !== null}
      <hr class="rule" />
      <p class="hand-head">{t('item.sellCoal.name')} <small>{t('item.sellCoal.desc')}</small></p>
      {#if coal > 0}
        <div class="hand">
          {#each range(coal) as k}
            <button class="tile coal" class:on={sellCoal.includes(k)} onclick={() => (sellCoal = toggle(sellCoal, k))}>{@render lump()}<span class="price">+${coalFetches}</span></button>
          {/each}
        </div>
      {:else}
        <p class="fine">{t('shop.exchange.noCoal')}</p>
      {/if}
    {/if}
    <hr class="rule" />
    <p class="hand-head"><span class="lines">{t('shop.exchange.sellSalvage')}</span> <small>{t('shop.exchange.sellSalvageDesc')}</small></p>
    {#if cargo.length}
      <div class="hand">
        {#each cargo as crate, k}
          <button class="tile" class:on={sell.includes(k)} onclick={() => (sell = toggle(sell, k))}>
            {@render box()}
            <span class="name">{t(`good.${crate.good}`)}</span>
            <span class="price">+${sellPrice(market, crate.good)}</span>
          </button>
        {/each}
      </div>
    {:else}
      <p class="fine">{t('shop.exchange.empty')}</p>
    {/if}
    <hr class="rule" />
    <p class="hand-head">{t('shop.exchange.buyGoods')} <small>{t('shop.exchange.buyGoodsDesc')}</small></p>
    <div class="hand">
      {#each stock as g, k}
        {@const on = buy.includes(k)}
        {@const why = on ? null : holdAfter >= hold ? t('shop.exchange.full') : afford(buyPrice(market, g) ?? 0)}
        <button class="tile" class:on class:out={!!why} onclick={() => pickCrate(k)}>
          {@render box()}
          <span class="name">{t(`good.${g}`)}</span>
          <span class="price">${buyPrice(market, g)}</span>
          {#if why}<span class="stamp">{why}</span>{/if}
        </button>
      {/each}
    </div>
  </Ad>
</Shop>

{#snippet box()}
  <!-- Stand-ins for period engravings: a crate, a load of coal. -->
  <svg class="cut" viewBox="0 0 40 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1">
    <rect x="4" y="4" width="32" height="20" /><path d="M4 4l32 20M36 4 4 24M4 14h32" stroke-width="0.6" />
  </svg>
{/snippet}
{#snippet lump()}
  <svg class="cut" viewBox="0 0 40 28" aria-hidden="true" fill="currentColor" stroke="none">
    <path d="M6 24l5-8 6 2 4-7 7 3 5 10z" /><path d="M14 13l4-5 5 3-3 4zM24 12l5-3 3 5-4 2z" opacity="0.7" />
  </svg>
{/snippet}

<style>
  /* A hand's heading: its name in the display face, its line in the typewriter's, set apart. */
  /* A heading set on two lines, where the words say, and only there (the small print beside it gives way). */
  .hand-head .lines {
    white-space: pre;
    flex: none;
  }
  .hand-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
    text-align: left;
    margin: 0.1rem 0 0.35rem;
    font-family: var(--title-font);
    font-variant: normal;
    letter-spacing: 0.03em;
    font-size: 0.9rem;
  }
  .hand-head small {
    font-family: var(--body-font);
    letter-spacing: 0;
    font-size: 0.68rem;
    text-align: right;
  }
  /* A hand: small tiles, as many to a row as fit. */
  .hand {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(3.4rem, 1fr));
    gap: 0.35rem;
  }
  .tile {
    all: unset;
    box-sizing: border-box;
    position: relative;
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 0.05rem;
    min-height: 3.1rem;
    padding: 0.25rem 0.15rem;
    background: var(--paper);
    border: 2px solid var(--ink);
    border-radius: 5px;
    cursor: pointer;
    transition: transform 0.15s;
  }
  .cut {
    width: 26px;
  }
  .tile .name {
    font-weight: bold;
    font-size: 0.62rem;
    line-height: 1.05;
  }
  .tile .price {
    font-family: var(--title-font);
    font-size: 0.8rem;
  }
  .tile.on {
    transform: translateY(-4px) rotate(-2deg);
    box-shadow: 0 4px 0 rgba(17, 17, 17, 0.25);
  }
  .tile.out {
    color: rgba(17, 17, 17, 0.45);
    border-color: rgba(17, 17, 17, 0.45);
  }
  .stamp {
    position: absolute;
    top: 45%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-14deg);
    border: 1.5px solid var(--ink);
    color: var(--ink);
    background: rgba(233, 227, 210, 0.9);
    padding: 0 0.15rem;
    font-family: var(--title-font);
    font-size: 0.5rem;
    white-space: nowrap;
  }
</style>

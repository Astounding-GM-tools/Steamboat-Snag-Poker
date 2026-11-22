<script lang="ts">
  import type { JokerCard } from '../../engine';
  import { t } from '../../i18n';
  import { REPAIRABLE } from '../../story/mechanics/snags';
  import CardView from '../CardView.svelte';
  import { snagTitle } from '../format';
  import Ad from './Ad.svelte';
  import Shop from './Shop.svelte';

  /**
   * The Moline Chandlery, in two pages. Repairs: the snags aboard, as their cards; pick a trouble
   * and the yard mends it. Upgrades & Extensions: a catalogue to pick from, as many as the strongbox
   * stretches to, the prices added up; and the bandstand, not to be had yet (it needs a Texas deck).
   */
  interface Props {
    /** The page it opens on. */
    start?: 'repairs' | 'upgrades';
    purse: number;
    snags: JokerCard[];
    /** The upgrades sold here (item ids), in catalogue order. */
    upgrades: string[];
    repairPrice: number;
    canRepair: boolean;
    price: (id: string) => number;
    owned: (id: string) => boolean;
    onrepair: (snag: number) => void;
    onupgrade: (ids: string[]) => void;
    onback: () => void;
  }
  let { start = 'repairs', purse, snags, upgrades, repairPrice, canRepair, price, owned, onrepair, onupgrade, onback }: Props = $props();

  type Page = 'repairs' | 'upgrades';
  // svelte-ignore state_referenced_locally
  let page = $state<Page>(start);

  // Repairs.
  let chosenSnag = $state<number | null>(null);
  const affordRepair = $derived(purse >= repairPrice);

  // The catalogue: what's sold here, and the bandstand (shown, never sold: there's no Texas deck to put it on).
  interface Offer {
    id: string;
    price: number | null;
    requires?: string;
  }
  const offers = $derived<Offer[]>([...upgrades.map((id) => ({ id, price: price(id) })), { id: 'bandstand', price: null, requires: t('shop.chandlery.bandstand.effect') }]);
  let picked = $state<string[]>([]);
  let peeked = $state<string | null>(null);
  const basket = $derived(picked.map((id) => offers.find((o) => o.id === id)!));
  const total = $derived(basket.reduce((n, o) => n + (o.price ?? 0), 0));
  const shown = $derived(peeked ?? picked.at(-1) ?? null);
  /** Why it can't be picked: aboard already, something it needs isn't, or the strongbox won't stretch to it (with what's picked). */
  const blocked = (o: Offer) =>
    owned(o.id) ? t('shop.chandlery.stampAboard') : (o.requires ?? (o.price !== null && !picked.includes(o.id) && total + o.price > purse ? t('shop.chandlery.stampAfford') : null));

  function go(p: Page) {
    page = p;
    chosenSnag = null;
    picked = [];
    peeked = null;
  }
  function tapSnag(index: number) {
    chosenSnag = chosenSnag === index ? null : index;
  }
  function pick(o: Offer) {
    peeked = null;
    if (picked.includes(o.id)) picked = picked.filter((id) => id !== o.id);
    else if (!blocked(o)) picked = [...picked, o.id];
    else peeked = o.id;
  }
  function act() {
    if (page === 'repairs' && chosenSnag !== null && canRepair && affordRepair) {
      onrepair(chosenSnag);
      chosenSnag = null;
    } else if (page === 'upgrades' && picked.length && total <= purse) {
      onupgrade(picked);
      picked = [];
    }
  }

  const effect = $derived(
    page === 'repairs'
      ? chosenSnag !== null
        ? t('shop.chandlery.mends', { snag: snagTitle(chosenSnag) })
        : t('shop.chandlery.pickTrouble')
      : peeked
        ? t(`shop.chandlery.${peeked}.effect`)
        : picked.length
          ? picked.map((id) => t(`shop.chandlery.${id}.effect`)).join(' · ')
          : t('shop.chandlery.pickUpgrades'),
  );
  const action = $derived(
    page === 'repairs'
      ? { label: t('shop.chandlery.repair', { n: repairPrice }), disabled: chosenSnag === null || !canRepair || !affordRepair, onclick: act }
      : { label: picked.length ? t('shop.chandlery.buyFor', { n: total }) : t('shop.chandlery.buy'), disabled: !picked.length || total > purse, onclick: act },
  );
</script>

<Shop {purse} {onback} {effect} {action}>
  <!-- The chandlery's two pages, as a newspaper's sections. -->
  <nav class="pages">
    <button class="ghost" class:on={page === 'repairs'} onclick={() => go('repairs')}>{t('shop.chandlery.repairs')}</button>
    <button class="ghost" class:on={page === 'upgrades'} onclick={() => go('upgrades')}>{t('shop.chandlery.upgrades')}</button>
  </nav>
  <Ad dateline={t('shop.chandlery.dateline')} name={t('shop.chandlery.name')} sub={page === 'repairs' ? t('shop.chandlery.repairsSub') : t('shop.chandlery.upgrades')}>
    {#if page === 'repairs'}
      <p class="puff"><strong>{t('shop.chandlery.repairsPuffHead')}</strong> {t('shop.chandlery.repairsPuff')}</p>
      <hr class="rule" />
      <p class="head">{t('shop.chandlery.troubles')}</p>
      {#if snags.some((c) => REPAIRABLE.includes(c.index))}
        <div class="cards">
          {#each snags as card (card.id)}
            {@const ours = REPAIRABLE.includes(card.index)}
            {@const open = ours && affordRepair}
            <figure>
              <CardView {card} selected={chosenSnag === card.index} faded={!open} onclick={open ? () => tapSnag(card.index) : undefined} />
              <figcaption>{!ours ? t('shop.chandlery.notOurs') : affordRepair ? `$${repairPrice}` : t('shop.chandlery.cantAfford')}</figcaption>
            </figure>
          {/each}
        </div>
      {:else}
        <p class="fine">{t('shop.chandlery.nothing')}</p>
      {/if}
    {:else}
      <hr class="rule" />
      <p class="head">{t('shop.chandlery.catalogue')}</p>
      <div class="tiles">
        {#each offers as o (o.id)}
          {@const on = picked.includes(o.id)}
          {@const why = on ? null : blocked(o)}
          <button class="tile" class:on class:out={!!why} class:peek={peeked === o.id} onclick={() => pick(o)}>
            <!-- Stand-ins for period engravings. -->
            <svg class="cut" viewBox="0 0 60 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1">
              {#if o.id === 'boilerOverhaul'}
                <rect x="8" y="12" width="40" height="18" rx="9" /><ellipse cx="48" cy="21" rx="4" ry="9" />
                <path d="M18 12v18M28 12v18M38 12v18" stroke-width="0.6" stroke-dasharray="1 2" /><path d="M20 12V5h5v7" /><path d="M4 36h52" stroke-width="0.7" />
              {:else if o.id === 'engineOverhaul'}
                <circle cx="20" cy="20" r="13" /><circle cx="20" cy="20" r="3" /><path d="M20 7v26M7 20h26M11 11l18 18M29 11 11 29" stroke-width="0.6" />
                <path d="M23 20h22M40 15h12v10H40z" /><path d="M4 36h52" stroke-width="0.7" />
              {:else if o.id === 'helmOverhaul'}
                <circle cx="30" cy="20" r="11" /><circle cx="30" cy="20" r="3" />
                <path d="M30 4v32M14 20h32M19 9l22 22M41 9 19 31" stroke-width="0.9" /><circle cx="30" cy="20" r="14" stroke-width="0.5" />
              {:else}
                <path d="M8 18 30 6l22 12" /><path d="M10 18h40M12 18v16M48 18v16M30 18v16" /><path d="M8 34h44" />
                <path d="M19 26v-5l3 1v5M38 27a2 2 0 1 1 0-.1V22h3" stroke-width="0.8" />
              {/if}
            </svg>
            <span class="name">{t(`shop.chandlery.${o.id}.name`)}</span>
            <span class="price">{o.price === null ? '' : `$${o.price}`}</span>
            {#if why}<span class="stamp" class:long={why.length > 14}>{why}</span>{/if}
          </button>
        {/each}
      </div>
      <!-- The last pick's ad (or the one tapped that can't be had), in room kept for it: a pick moves nothing else. -->
      <p class="puff picked">{shown ? t(`shop.chandlery.${shown}.puff`) : ''}</p>
    {/if}
  </Ad>
</Shop>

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
  .cards {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem;
    padding-top: 0.6rem;
  }
  figure {
    margin: 0;
    display: grid;
    justify-items: center;
    gap: 0.25rem;
  }
  figcaption {
    font-size: 0.72rem;
    font-style: italic;
  }
  .tiles {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.7rem;
  }
  .tile {
    all: unset;
    box-sizing: border-box;
    position: relative;
    display: grid;
    justify-items: center;
    gap: 0.15rem;
    padding: 0.5rem 0.4rem 0.45rem;
    background: var(--paper);
    border: 2px solid var(--ink);
    border-radius: 6px;
    cursor: pointer;
    transition: transform 0.15s;
  }
  .tile .cut {
    width: 70px;
    margin: 0;
  }
  .tile .name {
    font-weight: bold;
    font-size: 0.8rem;
    line-height: 1.15;
  }
  .tile .price {
    font-family: var(--title-font);
    font-size: 0.95rem;
    min-height: 1.1em;
  }
  .tile.on {
    transform: translateY(-6px) rotate(-1.5deg);
    box-shadow: 0 6px 0 rgba(17, 17, 17, 0.25);
  }
  .tile.peek {
    border-style: dashed;
  }
  .tile.out {
    color: rgba(17, 17, 17, 0.45);
    border-color: rgba(17, 17, 17, 0.45);
  }
  .stamp {
    position: absolute;
    top: 38%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-12deg);
    border: 2px solid var(--ink);
    color: var(--ink);
    background: rgba(233, 227, 210, 0.85);
    padding: 0.05rem 0.35rem;
    font-family: var(--title-font);
    font-size: 0.75rem;
    letter-spacing: 0.05em;
    white-space: nowrap;
  }
  .stamp.long {
    white-space: normal;
    width: 80%;
    text-align: center;
    font-size: 0.68rem;
    line-height: 1.1;
  }
  .picked {
    font-style: italic;
    margin-top: 0.7rem;
    min-height: calc(4 * 1.35em);
  }
</style>

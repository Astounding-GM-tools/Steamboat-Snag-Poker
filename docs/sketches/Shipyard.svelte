<script lang="ts">
  /*
   * A sketch, not the game: the Mercantile's boat yard as a newspaper ad, in two pages.
   * Repairs: the snags aboard, the game's own cards; tap a trouble to mend it.
   * The catalogue: upgrades and extensions, picked the same way (several at once, the prices added up);
   * the bandstand a promise for later (it needs a Texas deck, and there's none to be had yet).
   * All the copy is a draft for the author to rewrite.
   */
  import CardView from '../../src/ui/CardView.svelte';
  import { jokerCard } from '../../src/engine';
  import { REPAIRABLE } from '../../src/story/mechanics/snags';
  import { snagTitle } from '../../src/ui/format';

  type Page = 'repairs' | 'catalogue';
  let page = $state<Page>('repairs');
  let purse = $state(62);
  let log = $state('');

  // What's aboard (the sketch's own): two troubles for the yard, one for nobody's yard, a duty.
  let aboard = $state([17, 26, 19, 22].map(jokerCard));
  let chosenSnag = $state<number | null>(null);

  interface Offer {
    id: 'boiler' | 'engine' | 'stove' | 'bandstand';
    name: string;
    puff: string;
    effect: string;
    price: number | null;
    /** What has to be aboard first (none of it to be had yet): stamped on the tile, not for sale. */
    requires?: string;
  }
  const offers: Offer[] = [
    { id: 'boiler', name: 'Boiler Overhaul', puff: 'Our Special Offer. Twice the work from the same coal, or your money cheerfully refunded.', effect: 'Boiler 2: twice the work from the furnace', price: 40 },
    { id: 'engine', name: 'Engine Overhaul', puff: 'New bearings, a true shaft. She’ll run like a watch.', effect: 'Engine 2', price: 60 },
    { id: 'stove', name: 'A Proper Galley Stove', puff: 'Six lids and a warming oven. Feed your crew like a hotel.', effect: 'A galley a cook can work in', price: 15 },
    { id: 'bandstand', name: 'A Bandstand', puff: 'Room for a ten-piece orchestra on your Texas deck, and dancing aboard every evening. Extensions and furnishings are built to order at our Clinton yard.', effect: 'Requires a Texas Deck', price: null, requires: 'Requires a Texas Deck' },
  ];
  /** Picked from the catalogue, in the order picked: bought together, the prices added up. */
  let picked = $state<Offer['id'][]>([]);
  const basket = $derived(picked.map((id) => offers.find((o) => o.id === id)!));
  const total = $derived(basket.reduce((n, o) => n + (o.price ?? 0), 0));
  /** The last one picked: its ad shown under the tiles. */
  /** One tapped that can't be picked (the bandstand, one out of reach): its ad shown all the same. */
  let peeked = $state<Offer['id'] | null>(null);
  const peek = $derived(offers.find((o) => o.id === peeked) ?? null);
  const shown = $derived(peek ?? basket.at(-1) ?? null);
  /** Why it can't be picked: something it needs isn't aboard, or the strongbox won't stretch to it (with what's picked). */
  const blocked = (o: Offer) =>
    o.requires ?? (o.price === null ? 'To Order' : !picked.includes(o.id) && total + o.price > purse ? 'Can’t Afford' : null);
  function pick(o: Offer) {
    peeked = null;
    if (picked.includes(o.id)) picked = picked.filter((id) => id !== o.id);
    else if (!blocked(o)) picked = [...picked, o.id];
    else peeked = o.id;
  }

  const REPAIR = 10;
  const canRepair = $derived(chosenSnag !== null && purse >= REPAIR);
  const canBuy = $derived(picked.length > 0 && total <= purse);

  function go(p: Page) {
    page = p;
    chosenSnag = null;
    picked = [];
    peeked = null;
  }
  function tapSnag(index: number) {
    if (!REPAIRABLE.includes(index) || purse < REPAIR) return;
    chosenSnag = chosenSnag === index ? null : index;
  }
  function act() {
    if (page === 'repairs' && canRepair && chosenSnag !== null) {
      const name = snagTitle(chosenSnag);
      aboard = aboard.filter((c) => c.index !== chosenSnag);
      purse -= REPAIR;
      log = `Had the yard mend the ${name.toLowerCase()}, $${REPAIR}.`;
      chosenSnag = null;
    } else if (page === 'catalogue' && canBuy) {
      const names = basket.map((o) => o.name.toLowerCase());
      const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
      purse -= total;
      log = `Bought ${list}, $${total}.`;
      picked = [];
    peeked = null;
    }
  }
</script>

<div class="screen">
  <header>
    <h1>Day 3: The Tri-Cities, docked · Morning</h1>
    <p>Purse ${purse} · Strength 18 · Coal 6 of 6 loads</p>
  </header>

  <!-- The yard's two pages, as a newspaper's sections. -->
  <nav class="pages">
    <button class:on={page === 'repairs'} onclick={() => go('repairs')}>Repairs</button>
    <button class:on={page === 'catalogue'} onclick={() => go('catalogue')}>Upgrades &amp; Extensions</button>
  </nav>

  <article class="ad">
    <p class="dateline">Moline, Ill. · Foot of the Levee · Telephone 212</p>
    <hr class="rule double" />
    <h2>Moline Chandlery</h2>

    {#if page === 'repairs'}
      <p class="sub">Troubles Mended While You Wait</p>
      <p class="puff"><strong>Boilers, Shafts, Paddles, Planking.</strong> Skilled mechanics on the levee day and night. Ten dollars the job, any job.</p>
      <hr class="rule" />
      <p class="head">Your Troubles, Captain</p>
      <div class="cards">
        {#each aboard as card (card.id)}
          {@const ours = REPAIRABLE.includes(card.index)}
          <figure>
            <CardView {card} selected={chosenSnag === card.index} faded={!ours || purse < REPAIR} onclick={ours && purse >= REPAIR ? () => tapSnag(card.index) : undefined} />
            <figcaption>{ours ? (purse < REPAIR ? 'Can’t afford' : `$${REPAIR}`) : 'Not our line'}</figcaption>
          </figure>
        {/each}
      </div>
      {#if !aboard.some((c) => REPAIRABLE.includes(c.index))}<p class="fine">Nothing aboard for us to mend. Come again.</p>{/if}
    {:else}
      <p class="sub">Upgrades &amp; Extensions</p>
      <hr class="rule" />
      <p class="head">Pick from the Catalogue</p>
      <div class="tiles">
        {#each offers as o (o.id)}
          {@const why = blocked(o)}
          {@const on = picked.includes(o.id)}
          <button class="tile" class:on class:out={!on && !!why} class:peek={peeked === o.id} onclick={() => pick(o)}>
            <!-- Stand-ins for period engravings. -->
            <svg class="cut" viewBox="0 0 60 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1">
              {#if o.id === 'boiler'}
                <rect x="8" y="12" width="40" height="18" rx="9" /><ellipse cx="48" cy="21" rx="4" ry="9" />
                <path d="M18 12v18M28 12v18M38 12v18" stroke-width="0.6" stroke-dasharray="1 2" /><path d="M20 12V5h5v7" /><path d="M4 36h52" stroke-width="0.7" />
              {:else if o.id === 'engine'}
                <circle cx="20" cy="20" r="13" /><circle cx="20" cy="20" r="3" /><path d="M20 7v26M7 20h26M11 11l18 18M29 11 11 29" stroke-width="0.6" />
                <path d="M23 20h22M40 15h12v10H40z" /><path d="M4 36h52" stroke-width="0.7" />
              {:else if o.id === 'stove'}
                <rect x="10" y="14" width="40" height="18" /><path d="M10 14l4-4h32l4 4" /><ellipse cx="22" cy="12" rx="5" ry="1.4" /><ellipse cx="38" cy="12" rx="5" ry="1.4" />
                <rect x="16" y="19" width="12" height="9" stroke-width="0.7" /><path d="M42 10V2" /><path d="M12 32v4M48 32v4" />
              {:else}
                <path d="M8 18 30 6l22 12" /><path d="M10 18h40M12 18v16M48 18v16M30 18v16" /><path d="M8 34h44" />
                <path d="M19 26v-5l3 1v5M38 27a2 2 0 1 1 0-.1V22h3" stroke-width="0.8" />
              {/if}
            </svg>
            <span class="name">{o.name}</span>
            <span class="price">{o.price === null ? '' : `$${o.price}`}</span>
            {#if !on && why}<span class="stamp" class:long={why.length > 14}>{why}</span>{/if}
          </button>
        {/each}
      </div>
      <!-- The last pick's ad, in room kept for it: picking moves nothing else. -->
      <p class="puff picked">{shown?.puff ?? ''}</p>
    {/if}
  </article>

  <p class="effect">
    {#if page === 'repairs'}{chosenSnag !== null ? `Mends the ${snagTitle(chosenSnag)}: gone from your snags` : 'Pick a trouble to mend'}
    {:else}{peek ? peek.effect : basket.length ? basket.map((o) => o.effect).join(' · ') : 'Pick from the catalogue, as many as you like'}{/if}
  </p>
  <p class="strongbox">In the strongbox: <strong>${purse}</strong></p>
  <p class="log">{log}</p>
  <div class="dock">
    <button class="ghost" onclick={() => (log = '')}>Back</button>
    {#if page === 'repairs'}
      <button disabled={!canRepair} onclick={act}>Repair ${REPAIR}</button>
    {:else}
      <button disabled={!canBuy} onclick={act}>{picked.length ? `Buy $${total}` : 'Buy'}</button>
    {/if}
  </div>
</div>

<style>
  .screen {
    max-width: 480px;
    min-height: 100svh;
    margin: 0 auto;
    padding: 1rem 1rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  header { border-bottom: 1px solid var(--grey); padding-bottom: 0.4rem; }
  header h1 { font-family: var(--title-font); font-weight: 400; font-size: 1.05rem; margin: 0 0 0.3rem; }
  header p { margin: 0; font-size: 0.8rem; color: var(--grey); }
  .pages { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .pages button { font-size: 0.85rem; padding: 0.4em 0.3em; background: transparent; color: var(--paper); border: 1px solid var(--grey); outline: none; }
  .pages button.on { border: 3px double var(--paper); }
  .pages button:hover { transform: none; }

  .ad {
    --news: #e9e3d2;
    margin: 0 0 auto;
    background: var(--news);
    color: var(--ink);
    font-family: Georgia, 'Times New Roman', serif;
    border: 3px double var(--ink);
    outline: 1px solid var(--news);
    outline-offset: 4px;
    padding: 0.9rem 1rem 1rem;
    text-align: center;
    transform: rotate(0.3deg);
  }
  .dateline { font-size: 0.62rem; letter-spacing: 0.12em; text-transform: uppercase; margin: 0; }
  .rule { border: 0; border-top: 1px solid var(--ink); margin: 0.45rem 0; }
  .rule.double { border-top: 3px double var(--ink); }
  h2 { font-family: var(--title-font); font-weight: 400; font-size: 1.6rem; line-height: 1; margin: 0.35rem 0 0.2rem; }
  h2 small { font-size: 0.6em; }
  .sub { font-style: italic; margin: 0 0 0.4rem; }
  .puff { font-size: 0.86rem; line-height: 1.35; margin: 0.3rem 0; }
  .puff strong, .head { font-variant: small-caps; letter-spacing: 0.06em; }
  .head { font-size: 0.85rem; margin: 0.3rem 0 0.6rem; }
  .cards { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; }
  figure { margin: 0; display: grid; justify-items: center; gap: 0.25rem; }
  figcaption { font-size: 0.75rem; font-style: italic; }
  .fine { font-size: 0.75rem; font-style: italic; }

  /* The catalogue: tiles picked like the snag cards (lifted when chosen), stamped when out of reach. */
  .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; }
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
  .tile .cut { width: 70px; }
  .tile .name { font-weight: bold; font-size: 0.8rem; line-height: 1.15; }
  .tile .price { font-family: var(--title-font); font-size: 0.95rem; min-height: 1.1em; }
  .tile.on { transform: translateY(-6px) rotate(-1.5deg); box-shadow: 0 6px 0 rgba(17, 17, 17, 0.25); }
  .tile.peek { border-style: dashed; }
  .tile.out { color: rgba(17, 17, 17, 0.45); border-color: rgba(17, 17, 17, 0.45); }
  .stamp {
    position: absolute;
    top: 38%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-12deg);
    border: 2px solid #111;
    color: #111;
    background: rgba(233, 227, 210, 0.85);
    padding: 0.05rem 0.35rem;
    font-family: var(--title-font);
    font-size: 0.75rem;
    letter-spacing: 0.05em;
    white-space: nowrap;
  }
  .stamp.long { white-space: normal; width: 80%; text-align: center; font-size: 0.68rem; line-height: 1.1; }
  .picked { font-style: italic; margin-top: 0.7rem; min-height: calc(4 * 1.35em); }

  .effect { text-align: center; font-size: 0.8rem; color: var(--grey); margin: 0; min-height: calc(2 * 1.3em); line-height: 1.3; }
  .strongbox { text-align: center; font-size: 0.85rem; margin: 0; }
  .strongbox strong { font-family: var(--title-font); font-weight: 400; }
  .log { min-height: 1.2em; font-size: 0.8rem; margin: 0; text-align: center; }
  .dock { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .dock button { padding: 0.6em 0.4em; outline-offset: -2px; }
</style>

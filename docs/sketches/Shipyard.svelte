<script lang="ts">
  /*
   * A sketch, not the game: the Mercantile's boat yard as a newspaper ad, in two pages.
   * Repairs: the snags aboard, the game's own cards; tap a trouble to mend it.
   * The catalogue: upgrades and extensions, Sears style; the bandstand a promise for later.
   * All the copy is a draft for the author to rewrite.
   */
  import CardView from '../../src/ui/CardView.svelte';
  import { jokerCard } from '../../src/engine';
  import { REPAIRABLE } from '../../src/story/mechanics/snags';
  import { snagTitle } from '../../src/ui/format';

  type Page = 'repairs' | 'catalogue';
  let page = $state<Page>('repairs');
  let purse = $state(52);
  let log = $state('');

  // What's aboard (the sketch's own): two troubles for the yard, one for nobody's yard, a duty.
  let aboard = $state([17, 26, 19, 22].map(jokerCard));
  let chosenSnag = $state<number | null>(null);

  interface Offer {
    id: string;
    name: string;
    puff: string;
    effect: string;
    price: number | null;
    /** Already aboard. */
    had?: boolean;
  }
  const offers: Offer[] = [
    { id: 'boiler', name: 'Boiler Overhaul', puff: 'Our Special Offer. Twice the work from the same coal, or your money cheerfully refunded.', effect: 'Boiler 2: twice the work from the furnace', price: 40 },
    { id: 'engine', name: 'Engine Overhaul', puff: 'New bearings, a true shaft. She’ll run like a watch.', effect: 'Engine 2', price: 60 },
    { id: 'stove', name: 'A Proper Galley Stove', puff: 'Six lids and a warming oven. Feed your crew like a hotel.', effect: 'A galley a cook can work in', price: 15 },
    { id: 'hammocks', name: 'Hammocks, All Hands', puff: 'Best duck canvas. A rested crew is a strong crew.', effect: 'Comfort +3', price: 12 },
    { id: 'pole', name: 'A Spare Pole', puff: 'Seasoned ash. Snap one, there’s another.', effect: 'No Broken Pole', price: 6 },
    { id: 'bandstand', name: 'A Bandstand for the Texas Deck', puff: 'Room for a seven-piece orchestra. Built to order. Inquire within.', effect: 'Not this season', price: null },
  ];
  let chosenOffer = $state<string | null>(null);
  const offer = $derived(offers.find((o) => o.id === chosenOffer) ?? null);

  const REPAIR = 10;
  const canRepair = $derived(chosenSnag !== null && purse >= REPAIR);
  const canBuy = $derived(!!offer && offer.price !== null && purse >= offer.price);

  function go(p: Page) {
    page = p;
    chosenSnag = null;
    chosenOffer = null;
  }
  function tapSnag(index: number) {
    if (!REPAIRABLE.includes(index)) return;
    chosenSnag = chosenSnag === index ? null : index;
  }
  function act() {
    if (page === 'repairs' && canRepair && chosenSnag !== null) {
      const name = snagTitle(chosenSnag);
      aboard = aboard.filter((c) => c.index !== chosenSnag);
      purse -= REPAIR;
      log = `Had the yard mend the ${name.toLowerCase()}, $${REPAIR}.`;
      chosenSnag = null;
    } else if (page === 'catalogue' && canBuy && offer) {
      purse -= offer.price!;
      log = `Bought ${offer.name.toLowerCase()}, $${offer.price}.`;
      chosenOffer = null;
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
    <h2>Levee Boat Works<br /><small>&amp; Chandlery</small></h2>

    {#if page === 'repairs'}
      <p class="sub">Troubles Mended While You Wait</p>
      <p class="puff"><strong>Boilers, Shafts, Paddles, Planking.</strong> Skilled mechanics on the levee day and night. Ten dollars the job, any job.</p>
      <hr class="rule" />
      <p class="head">Your Troubles, Captain</p>
      <div class="cards">
        {#each aboard as card (card.id)}
          {@const ours = REPAIRABLE.includes(card.index)}
          <figure>
            <CardView {card} selected={chosenSnag === card.index} faded={!ours} onclick={ours ? () => tapSnag(card.index) : undefined} />
            <figcaption>{ours ? `$${REPAIR}` : 'Not our line'}</figcaption>
          </figure>
        {/each}
      </div>
      {#if !aboard.some((c) => REPAIRABLE.includes(c.index))}<p class="fine">Nothing aboard for us to mend. Come again.</p>{/if}
    {:else}
      <p class="sub">From Our Catalogue</p>
      <!-- A stand-in for a period engraving: a boiler. -->
      <svg class="cut" viewBox="0 0 140 60" aria-hidden="true" fill="none" stroke="#111" stroke-width="1.2">
        <rect x="18" y="14" width="96" height="34" rx="17" />
        <ellipse cx="114" cy="31" rx="8" ry="17" />
        <path d="M34 14v34M54 14v34M74 14v34M94 14v34" stroke-width="0.7" stroke-dasharray="1 3" />
        <path d="M40 14V4h8v10M70 14V8h6v6" />
        <path d="M24 48l-4 8M108 48l4 8M2 57h136" stroke-width="0.8" />
      </svg>
      <ul class="catalogue">
        {#each offers as o (o.id)}
          <li>
            <button class:on={chosenOffer === o.id} class:none={o.price === null} onclick={() => (chosenOffer = chosenOffer === o.id ? null : o.id)}>
              <span class="name">{o.name}</span>
              <span class="price">{o.price === null ? 'To Order' : `$${o.price}`}</span>
              <span class="puffline">{o.puff}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </article>

  <p class="effect">
    {#if page === 'repairs'}{chosenSnag !== null ? `Mends the ${snagTitle(chosenSnag)}: gone from your snags` : 'Pick a trouble to mend'}
    {:else}{offer ? offer.effect : 'Pick from the catalogue'}{/if}
  </p>
  <p class="log">{log}</p>
  <div class="dock">
    <button class="ghost" onclick={() => (log = '')}>Back</button>
    {#if page === 'repairs'}
      <button disabled={!canRepair} onclick={act}>Repair ${REPAIR}</button>
    {:else}
      <button disabled={!canBuy} onclick={act}>{offer?.price === null ? 'Not This Season' : `Buy${offer ? ` $${offer.price}` : ''}`}</button>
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
    margin: auto 0;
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
  .head { font-size: 0.85rem; margin: 0.3rem 0 0.5rem; }
  .cards { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; }
  figure { margin: 0; display: grid; justify-items: center; gap: 0.25rem; }
  figcaption { font-size: 0.75rem; font-style: italic; }
  .fine { font-size: 0.75rem; font-style: italic; }
  .cut { width: 150px; display: block; margin: 0.1rem auto 0.3rem; }

  .catalogue { list-style: none; margin: 0; padding: 0; text-align: left; }
  .catalogue button {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0 0.5rem;
    padding: 0.3rem 0.3rem;
    border-top: 1px dotted rgba(17, 17, 17, 0.4);
    cursor: pointer;
  }
  .catalogue button.on { background: rgba(17, 17, 17, 0.09); }
  .catalogue button.on .name::before { content: '☞ '; }
  .catalogue .name { font-weight: bold; font-size: 0.9rem; }
  .catalogue .price { font-family: var(--title-font); }
  .catalogue .puffline { grid-column: 1 / -1; font-size: 0.78rem; font-style: italic; line-height: 1.3; }
  .catalogue .none .price { font-family: inherit; font-style: italic; font-size: 0.8rem; }

  .effect { text-align: center; font-size: 0.8rem; color: var(--grey); margin: 0; }
  .log { min-height: 1.2em; font-size: 0.8rem; margin: 0; text-align: center; }
  .dock { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .dock button { padding: 0.6em 0.4em; outline-offset: -2px; }
</style>

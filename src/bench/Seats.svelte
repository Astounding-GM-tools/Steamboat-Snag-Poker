<script lang="ts">
  /**
   * The rivals' seats in many states at once (development only, temporary: /seats.html): the header's
   * variants side by side, to see where a change would clash. Long names, many snags, a lot of money and
   * none, a long line at the showdown; one rival, two, three. "Short screen" puts the page in the compact
   * table (as a phone under 740px tall).
   */
  import { jokerCard, parseCard } from '../engine';
  import MyCards from '../ui/MyCards.svelte';
  import OpponentSeat, { type SeatCard } from '../ui/OpponentSeat.svelte';
  import Purse from '../ui/Purse.svelte';
  import type { Card } from '../engine';
  import { thrownCard } from '../ui/coinflow.svelte';
  import Frame from './Frame.svelte';

  const WIDTHS = [320, 375, 390, 430];
  let width = $state(390);
  let short = $state(document.documentElement.classList.contains('short'));
  $effect(() => {
    document.documentElement.classList.toggle('short', short);
  });

  const c = (codes: string) => codes.split(' ').map(parseCard);
  const snags = (n: number, from = 0) => Array.from({ length: n }, (_, i) => jokerCard(from + i));
  const thrown = () => thrownCard(false);
  const pot = (n: number) => ({ amount: n, start: n });
  const down = (): SeatCard[] => [0, 1, 2].map((i) => ({ key: `h${i}`, faceDown: true, held: i }));
  const shown = (codes: string): SeatCard[] => {
    const [a, b, held] = c(codes);
    return [
      { key: a.id, card: a },
      { key: b.id, card: b },
      { key: held.id, card: held, faded: true },
    ];
  };
  const folded = (): SeatCard[] => [0, 1, 2].map((i) => ({ key: `f${i}`, faceDown: true, faded: true }));
  /** Your hand, each card in its slot. */
  const slotted = (cards: Card[]) => cards.map((card, slot) => ({ card, slot }));
  const noLook = () => ({});
</script>

<main>
  <header>
    <h1>Seats</h1>
    <label>
      Width
      <select bind:value={width}>
        {#each WIDTHS as w (w)}<option value={w}>{w}px</option>{/each}
      </select>
    </label>
    <label><input type="checkbox" bind:checked={short} /> Short screen</label>
  </header>

  <h2>One rival (the whole table)</h2>
  <div class="grid">
    <Frame {width} label="Plain: short name, a little money, dealt">
      <div><OpponentSeat id="walrus" seat={1} cards={down()} {thrown} snags={[]} discarded={[]} purse={pot(12)} /></div>
    </Frame>
    <Frame {width} label="Long name and title, a lot of money, the dealer">
      <div><OpponentSeat id="gaylord" seat={1} cards={down()} {thrown} snags={[]} discarded={[]} purse={pot(220)} dealer /></div>
    </Frame>
    <Frame {width} label="Long title (Steamboat Bill), several snags, discards">
      <div><OpponentSeat id="steamboatBill" seat={1} cards={down()} {thrown} snags={snags(5, 12)} discarded={c('2c 3d 9s')} flopDiscards={1} purse={pot(45)} /></div>
    </Frame>
    <Frame {width} label="Showdown: a long hand's name, snags riding">
      <div><OpponentSeat id="gaylord" seat={1} cards={shown('Qd Kd 2c')} {thrown} snags={snags(3, 3)} snagLook={(card) => ({ lifted: card.id === jokerCard(3).id })} discarded={[]} purse={pot(80)} line="Straight flush, Diamonds, Queen high" lineCategory="straightFlush" focus /></div>
    </Frame>
    <Frame {width} label="Folded, many snags (8)">
      <div><OpponentSeat id="konrad" seat={1} cards={folded()} {thrown} snags={snags(8, 14)} discarded={[]} purse={pot(30)} line="Folds" folded /></div>
    </Frame>
    <Frame {width} label="Broke: still in the chair">
      <div><OpponentSeat id="odds" seat={-1} cards={[]} {thrown} snags={[]} discarded={[]} purse={pot(0)} broke /></div>
    </Frame>
  </div>

  <h2>Your side (the purse's row, your cards under it)</h2>
  <div class="grid">
    <Frame {width} label="Dealt, $30, no snags">
      <div class="mine">
        <div class="my-purse"><Purse amount={30} showAmount={false} focus={18} /></div>
        <MyCards played={[]} hand={slotted(c('Kd Ks 7h'))} look={noLook} {thrown} snags={[]} snagLook={noLook} discarded={[]} />
      </div>
    </Frame>
    <Frame {width} label="A lot of money, two snags">
      <div class="mine">
        <div class="my-purse"><Purse amount={220} showAmount={false} focus={18} /></div>
        <MyCards played={[]} hand={slotted(c('As 9d 4c'))} look={noLook} {thrown} snags={snags(2, 12)} snagLook={noLook} discarded={[]} />
      </div>
    </Frame>
    <Frame {width} label="Little money (the moths), six snags, discards">
      <div class="mine">
        <div class="my-purse"><Purse amount={4} showAmount={false} focus={18} /></div>
        <MyCards played={[]} hand={slotted(c('Qh 6s 2d'))} look={noLook} {thrown} snags={snags(6, 14)} snagLook={noLook} discarded={c('3c 8h')} flopDiscards={1} />
      </div>
    </Frame>
    <Frame {width} label="Showdown: two played, one held back, a snag riding">
      <div class="mine">
        <div class="my-purse"><Purse amount={45} showAmount={false} focus={18} /></div>
        <MyCards played={c('Kd Ks')} hand={slotted(c('7h'))} look={() => ({ faded: true })} {thrown} snags={snags(2, 12)} snagLook={(card) => ({ used: card.id === jokerCard(12).id, lifted: card.id === jokerCard(12).id })} discarded={[]} />
      </div>
    </Frame>
  </div>

  <h2>Two rivals (half each)</h2>
  <div class="grid">
    <Frame {width} label="Long names, lots of money, snags">
      <div>
        <OpponentSeat id="gaylord" seat={1} span={6} cards={down()} {thrown} snags={snags(4)} discarded={c('9h 2s')} purse={pot(220)} line="Swaps 2" focus dealer />
        <OpponentSeat id="odds" seat={2} span={6} cards={down()} {thrown} snags={snags(1, 6)} discarded={[]} purse={pot(150)} />
      </div>
    </Frame>
    <Frame {width} label="Showdown and folded">
      <div>
        <OpponentSeat id="steamboatBill" seat={1} span={6} cards={shown('As Ah 7c')} {thrown} snags={snags(2, 12)} discarded={[]} purse={pot(60)} line="Three of a kind, Aces" lineCategory="threeOfAKind" />
        <OpponentSeat id="walrus" seat={2} span={6} cards={folded()} {thrown} snags={snags(6, 3)} discarded={[]} purse={pot(4)} line="Folds" folded />
      </div>
    </Frame>
  </div>

  <h2>Three rivals (a third each)</h2>
  <div class="grid">
    <Frame {width} label="Long names, lots of money, snags, the dealer">
      <div>
        <OpponentSeat id="gaylord" seat={1} span={4} cards={down()} {thrown} snags={snags(5)} discarded={c('8c 4d')} purse={pot(220)} dealer />
        <OpponentSeat id="odds" seat={2} span={4} cards={down()} {thrown} snags={snags(2, 6)} discarded={[]} purse={pot(150)} line="Swaps 2" focus />
        <OpponentSeat id="tripp" seat={3} span={4} cards={down()} {thrown} snags={[]} discarded={[]} purse={pot(90)} />
      </div>
    </Frame>
    <Frame {width} label="Showdown, folded, broke">
      <div>
        <OpponentSeat id="konrad" seat={1} span={4} cards={shown('Qh Qs 5d')} {thrown} snags={snags(1)} snagLook={() => ({ lifted: true })} discarded={c('8c')} purse={pot(120)} line="Pair of Queens" lineCategory="pair" />
        <OpponentSeat id="walrus" seat={2} span={4} cards={folded()} {thrown} snags={snags(7, 3)} discarded={[]} purse={pot(30)} line="Folds" folded />
        <OpponentSeat id="steamboatBill" seat={-1} span={4} cards={[]} {thrown} snags={[]} discarded={[]} purse={pot(0)} broke />
      </div>
    </Frame>
  </div>
</main>

<style>
  main {
    padding: 1rem;
    max-width: 1400px;
    margin: 0 auto;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
  }
  h1 {
    margin: 0;
  }
  h2 {
    margin: 2rem 0 0.8rem;
    font-size: 1rem;
    color: var(--grey);
  }
  /* Your side, as the table sets it (Table.svelte: .mine, .my-purse): the purse's row with the discards on its right, the hand under. */
  .mine {
    row-gap: 0.4rem;
  }
  .mine > :global(*) {
    grid-column: 1 / -1;
  }
  .my-purse {
    position: relative;
    z-index: 2;
    grid-row: 1;
    min-height: 72px;
    pointer-events: none;
  }
  :global(.short) .my-purse {
    min-height: 56px;
  }
  .mine > :global(.side-row) {
    grid-row: 1;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
    gap: 1.5rem;
    align-items: start;
  }
</style>

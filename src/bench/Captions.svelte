<script lang="ts">
  /**
   * The captions bench (development only): what's said at the table, over real tables, one caption to a
   * frame, each frame a phone of its own (an iframe of this page with `?one=…`), so the table's own sizing
   * and the caption's placing run as they do in play. Rivals one, two or three; sizes aside, scene and
   * full; placed in their half (band), over the empty board (mid), or on your side (low); said by a rival,
   * by you, or by someone not at the table; with one, two or several answers; short and long. Said on the
   * Flop (the cards out), or before the deal where that's the point (mid).
   */
  import { newSession, seatOf, type TableSession } from '../engine';
  import { STORY_CONFIG } from '../story/mechanics';
  import type { RoundScript } from '../story/mechanics';
  import Table, { type TableView } from '../ui/Table.svelte';
  import type { SpeechLine } from '../ui/Speech.svelte';

  const params = new URLSearchParams(location.search);

  /** One case: who's at the table, and the line said as the cards come. */
  interface Case {
    key: string;
    label: string;
    rivals: string[];
    line: SpeechLine;
  }
  const SHORT = 'Deal the cards, Captain.';
  const LONG = [
    'Ellie Sawyer, out of Cordova. I take one boat up the rapids today.',
    'Whoever wins this table goes up with me, and the rest of you can wait for the river to make up its mind.',
  ];
  const two = [{ label: 'No' }, { label: 'Yes' }];
  const many = [{ label: 'Bingo' }, { label: 'Contract' }, { label: 'Snag' }];
  const CASES: Case[] = [
    // One rival (the duel): their lines come from their portrait.
    { key: 'duel-aside', label: 'Duel · aside, the rival', rivals: ['walrus'], line: { size: 'aside', who: 'walrus', text: 'Another hand, Captain?', auto: false } },
    { key: 'duel-scene', label: 'Duel · scene, the rival', rivals: ['gaylord'], line: { size: 'scene', who: 'gaylord', text: 'Ah, finally! A proper game, at last.', replies: two } },
    { key: 'duel-scene-long', label: 'Duel · scene, long, three answers', rivals: ['ellie'], line: { size: 'scene', who: 'ellie', text: LONG, replies: many } },
    { key: 'duel-full', label: 'Duel · full, the rival', rivals: ['steamboatBill'], line: { size: 'full', who: 'steamboatBill', text: LONG } },
    { key: 'duel-band', label: 'Duel · band (between their cards and the board)', rivals: ['lenny'], line: { size: 'scene', who: 'lenny', at: 'band', text: 'Everybody knows the river’s strong.' } },
    { key: 'duel-mid', label: 'Duel · mid (over the empty board)', rivals: ['konrad'], line: { size: 'scene', who: 'konrad', at: 'mid', text: 'I don’t like the look of that sky.' } },
    { key: 'duel-you', label: 'Duel · you', rivals: ['walrus'], line: { size: 'scene', who: 'you', text: 'Me, Captain? I’m only the first mate.' } },
    { key: 'duel-you-aside', label: 'Duel · you, an aside', rivals: ['walrus'], line: { size: 'aside', who: 'you', text: SHORT, auto: false } },
    { key: 'duel-away', label: 'Duel · someone not at the table (Willie)', rivals: ['walrus'], line: { size: 'scene', who: 'willie', text: 'Crate in the water, Captain! Let’s fish it out.' } },
    // Two and three rivals.
    { key: 'two-scene', label: 'Two rivals · scene, one of them', rivals: ['gaylord', 'odds'], line: { size: 'scene', who: 'odds', text: 'Three to one Bettendorf makes Tri-Cities the Quad-Cities.', replies: two } },
    { key: 'two-aside', label: 'Two rivals · aside', rivals: ['finlay', 'odds'], line: { size: 'aside', who: 'finlay', text: '♪ Everybody knows ♪', auto: false } },
    { key: 'three-scene', label: 'Three rivals · scene, one of them', rivals: ['voss', 'morag', 'finlay'], line: { size: 'scene', who: 'morag', text: 'You’re good company, Captain. Better than some.', replies: [{ label: 'Good night' }, { label: 'Passengers' }] } },
    { key: 'three-long', label: 'Three rivals · scene, long', rivals: ['voss', 'morag', 'finlay'], line: { size: 'scene', who: 'voss', text: ['Captain! Jack Voss, of the Belle. Come aboard.', 'These are my wife’s people, Finlay and Morag. Bound for Dubuque, for the President’s rally.'] } },
    { key: 'three-away', label: 'Three rivals · someone not at the table (Gus)', rivals: ['crabb', 'dunn', 'gaylord'], line: { size: 'scene', who: 'gus', text: 'Anything broken, Captain, play it on the table.' } },
    { key: 'three-you', label: 'Three rivals · you', rivals: ['crabb', 'dunn', 'gaylord'], line: { size: 'scene', who: 'you', text: 'Matter of fact, I am going up to Dubuque myself.', replies: [{ label: 'No' }, { label: 'Yes' }] } },
  ];

  const SIZES = { tall: [390, 844], short: [390, 680], small: [375, 667], wide: [430, 932] } as const;
  type SizeKey = keyof typeof SIZES;
  let size = $state<SizeKey>((params.get('size') as SizeKey) ?? 'tall');

  // --- One table, in its frame -------------------------------------------------------------------
  const one = CASES.find((c) => c.key === params.get('one'));
  let view = $state<TableView | null>(null);
  if (one) {
    const players = [{ id: 'captain', money: 30 }, ...one.rivals.map((id) => ({ id, money: 40 }))];
    const s: TableSession = newSession(7, players, STORY_CONFIG);
    view = {
      round: s.round!,
      config: s.config,
      hand: s.hand,
      ids: s.seated.map((i) => s.seats[i].id),
      me: seatOf(s, 0),
      chairs: s.seats.flatMap((p, i) => (i === 0 ? [] : [{ id: p.id, seat: seatOf(s, i) }])),
      start: s.seated.map((i) => s.seats[i].money),
      money: s.seated.map((i) => s.seats[i].money),
      phase: s.phase,
    };
  }
  // On the Flop, as most are said in play, the cards out (an aside sits on their cards); over the empty board, before the deal.
  const script: RoundScript | undefined = one ? (one.line.at === 'mid' ? { deal: [one.line] } : { flop: [one.line] }) : undefined;
  const nothing = () => {};
</script>

{#if one && view}
  <Table table={view} onplay={nothing} onnext={nothing} onmenu={nothing} {script} />
{:else}
  <main>
    <header>
      <h1>Captions</h1>
      {#each Object.keys(SIZES) as k (k)}<button class="ghost" class:on={size === k} onclick={() => (size = k as SizeKey)}>{k} {SIZES[k as SizeKey].join('×')}</button>{/each}
    </header>
    <div class="grid" style="--fw: {SIZES[size][0]}px">
      {#each CASES as c (c.key + size)}
        <figure>
          <figcaption>{c.label}</figcaption>
          <iframe title={c.label} src="?one={c.key}" width={SIZES[size][0]} height={SIZES[size][1]} loading="lazy"></iframe>
        </figure>
      {/each}
    </div>
  </main>
{/if}

<style>
  main {
    padding: 1rem;
    margin: 0 auto;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 1rem;
  }
  h1 {
    margin: 0 1rem 0 0;
  }
  header button {
    padding: 0.2rem 0.6rem;
    font-size: 0.8rem;
  }
  header button.on {
    background: var(--paper);
    color: var(--ink);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--fw), 1fr));
    gap: 1.5rem;
  }
  figure {
    margin: 0;
  }
  figcaption {
    margin-bottom: 0.4rem;
    font-size: 0.75rem;
    color: var(--grey);
  }
  iframe {
    display: block;
    border: 1px dashed var(--dim);
    background: #0c0c0b;
  }
</style>

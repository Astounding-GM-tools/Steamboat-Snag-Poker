<script lang="ts">
  /**
   * The captions bench (development only): what's said at the table, over real tables, one caption to a
   * frame, each frame a phone of its own (an iframe of this page with `?one=…`), so the table's own sizing
   * and the caption's placing run as they do in play. Grouped by where the table puts them (placeSpeech in
   * Table.svelte), each placement with its edges: aside, aside over a seat, scene, full, band, mid, your
   * aside, your side. One, two or three rivals; a rival, you, or someone not at the table; short and long.
   */
  import { newSession, seatOf, type TableSession } from '../engine';
  import { STORY_CONFIG } from '../story/mechanics';
  import type { RoundScript } from '../story/mechanics';
  import Table, { type TableView } from '../ui/Table.svelte';
  import type { SpeechLine } from '../ui/Speech.svelte';

  const params = new URLSearchParams(location.search);

  /** One case: who's at the table, and the line said as the cards come (or over the empty board, before the deal). */
  interface Case {
    key: string;
    label: string;
    rivals: string[];
    line: SpeechLine;
    /** When it's said: on the Flop (the default), or before the deal. */
    on?: 'flop' | 'deal';
  }
  /** One placement: where the table puts a caption (Table.svelte, placeSpeech), its edges, and the cases that land there. */
  interface Placement {
    key: string;
    name: string;
    /** Its edges, top to bottom (and sides, where it has them). */
    bounds: string;
    /** Which lines get it. */
    who: string;
    cases: Case[];
  }
  const SHORT = 'Deal the cards, Captain.';
  const LONG = [
    'Ellie Sawyer, out of Cordova. I take one boat up the rapids today.',
    'Whoever wins this table goes up with me, and the rest of you can wait for the river to make up its mind.',
  ];
  const two = [{ label: 'No' }, { label: 'Yes' }];
  const many = [{ label: 'Bingo' }, { label: 'Contract' }, { label: 'Snag' }];
  const PLACEMENTS: Placement[] = [
    {
      key: 'aside',
      name: 'Quip',
      bounds: 'Under their cards and portrait (+ 10) → the board’s top − 20 (clear of the ▼ marks). The notch under the portrait’s middle.',
      who: 'A rival’s aside with nothing to answer: a sentence at a time, the ring on their portrait running down the whole.',
      cases: [
        { key: 'duel-aside', label: 'Duel', rivals: ['walrus'], line: { size: 'aside', who: 'walrus', text: 'Another hand, Captain?', auto: false } },
        { key: 'duel-aside-long', label: 'Duel, two sentences (one, then the other)', rivals: ['ellie'], line: { size: 'aside', who: 'ellie', text: LONG[0], auto: 60000 } },
        { key: 'duel-aside-lesson', label: 'Duel, a lesson waiting for a move (no timer, all at once)', rivals: ['walrus'], line: { size: 'aside', who: 'walrus', text: 'Throw away the five and the six. I’ll find you something better still.', require: ['5h', '6d'] } },
      ],
    },
    {
      key: 'aside-seat',
      name: 'Quip over their seat',
      bounds: 'The speaker’s seat, from just under their name to its foot; one thin line.',
      who: 'A rival’s aside at a table of two or three.',
      cases: [
        { key: 'two-aside', label: 'Two rivals', rivals: ['finlay', 'odds'], line: { size: 'aside', who: 'finlay', text: '♪ Everybody knows ♪', auto: false } },
        { key: 'three-aside', label: 'Three rivals, the middle seat', rivals: ['voss', 'morag', 'finlay'], line: { size: 'aside', who: 'morag', text: 'Better than some.', auto: false } },
      ],
    },
    {
      key: 'long',
      name: 'Long',
      bounds: 'Under their cards and portrait (+ 10; at a table of more, under their seats) → the board’s bottom + 8. The notch under the speaker’s face.',
      who: 'Anything a rival says that isn’t a quip: longer, or with answers; on a street, after the verdict, before the deal.',
      cases: [
        { key: 'duel-scene', label: 'Duel, two answers', rivals: ['gaylord'], line: { size: 'scene', who: 'gaylord', text: 'Ah, finally! A proper game, at last.', replies: two } },
        { key: 'duel-scene-long', label: 'Duel, long, three answers', rivals: ['ellie'], line: { size: 'scene', who: 'ellie', text: LONG, replies: many } },
        { key: 'two-scene', label: 'Two rivals', rivals: ['gaylord', 'odds'], line: { size: 'scene', who: 'odds', text: 'Three to one Bettendorf makes Tri-Cities the Quad-Cities.', replies: two } },
        { key: 'three-scene', label: 'Three rivals', rivals: ['voss', 'morag', 'finlay'], line: { size: 'scene', who: 'morag', text: 'You’re good company, Captain. Better than some.', replies: [{ label: 'Good night' }, { label: 'Passengers' }] } },
        { key: 'three-long', label: 'Three rivals, long', rivals: ['voss', 'morag', 'finlay'], line: { size: 'scene', who: 'voss', text: ['Captain! Jack Voss, of the Belle. Come aboard.', 'These are my wife’s people, Finlay and Morag. Bound for Dubuque, for the President’s rally.'] } },
        { key: 'duel-band', label: 'Duel, after the verdict', rivals: ['lenny'], line: { size: 'scene', who: 'lenny', at: 'band', text: 'Everybody knows the river’s strong.' } },
        { key: 'duel-band-long', label: 'Duel, after the verdict, long, two answers', rivals: ['gaylord'], line: { size: 'scene', who: 'gaylord', at: 'band', text: LONG, replies: two } },
        { key: 'three-band', label: 'Three rivals, after the verdict', rivals: ['voss', 'morag', 'finlay'], line: { size: 'scene', who: 'voss', at: 'band', text: 'That’s the evening, Captain.' } },
        { key: 'duel-mid', label: 'Duel, before the deal', rivals: ['konrad'], on: 'deal', line: { size: 'scene', who: 'konrad', text: 'I don’t like the look of that sky.' } },
        { key: 'three-mid', label: 'Three rivals, before the deal', rivals: ['crabb', 'dunn', 'gaylord'], on: 'deal', line: { size: 'scene', who: 'dunn', text: 'Ante up, gentlemen.' } },
        { key: 'two-aside-answer', label: 'Two rivals, an aside with answers', rivals: ['foreman', 'rourke'], line: { size: 'aside', who: 'rourke', text: 'How do I look, Captain?', replies: [{ label: 'Good' }, { label: 'Striking' }] } },
      ],
    },
    {
      key: 'scene',
      name: 'Scene (to become Centre)',
      bounds: 'Their cards’ top (one rival: the portrait’s bottom + 8) → the board’s bottom.',
      who: 'Anyone not at the table (Willie, Gus), on a street.',
      cases: [
        { key: 'duel-away', label: 'Duel, Willie (not at the table)', rivals: ['walrus'], line: { size: 'scene', who: 'willie', text: 'Crate in the water, Captain! Let’s fish it out.' } },
        { key: 'three-away', label: 'Three rivals, Gus', rivals: ['crabb', 'dunn', 'gaylord'], line: { size: 'scene', who: 'gus', text: 'Anything broken, Captain, play it on the table.' } },
      ],
    },
    {
      key: 'full',
      name: 'Full',
      bounds: 'The table’s top (under its padding) → the buttons’ top − 10.',
      who: 'A full-size line, anywhere.',
      cases: [
        { key: 'duel-full', label: 'Duel', rivals: ['steamboatBill'], line: { size: 'full', who: 'steamboatBill', text: LONG } },
        { key: 'three-full', label: 'Three rivals', rivals: ['crabb', 'dunn', 'gaylord'], line: { size: 'full', who: 'willie', text: LONG } },
      ],
    },
    {
      key: 'mid',
      name: 'Mid',
      bounds: 'The felt’s top → the board’s bottom, over the empty board.',
      who: 'Anyone but a rival, before the deal.',
      cases: [
        { key: 'duel-mid-long', label: 'Duel, long, Willie', rivals: ['walrus'], on: 'deal', line: { size: 'scene', who: 'willie', text: LONG } },
      ],
    },
    {
      key: 'low-aside',
      name: 'Your aside',
      bounds: 'Your purse’s row (its top → its bottom). Grows up.',
      who: 'Your own aside.',
      cases: [{ key: 'duel-you-aside', label: 'Duel', rivals: ['walrus'], line: { size: 'aside', who: 'you', text: SHORT, auto: false } }],
    },
    {
      key: 'low',
      name: 'Your side',
      bounds: 'Your hand’s name + 8 → the buttons’ top − 10. Grows up.',
      who: 'Your own scene lines; anyone but a rival after the verdict.',
      cases: [
        { key: 'duel-you', label: 'Duel, you', rivals: ['walrus'], line: { size: 'scene', who: 'you', text: 'Me, Captain? I’m only the first mate.' } },
        { key: 'three-you', label: 'Three rivals, you, two answers', rivals: ['crabb', 'dunn', 'gaylord'], line: { size: 'scene', who: 'you', text: 'Matter of fact, I am going up to Dubuque myself.', replies: two } },
        { key: 'duel-low-away', label: 'Duel, Willie after the verdict', rivals: ['walrus'], line: { size: 'scene', who: 'willie', at: 'low', text: 'That’s the pot, Captain. Now let’s get her moving.' } },
      ],
    },
  ];
  const CASES = PLACEMENTS.flatMap((p) => p.cases);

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
  // On the Flop, as most are said in play, the cards out; or before the deal (the table places those over the empty board).
  const script: RoundScript | undefined = one ? (one.on === 'deal' ? { deal: [one.line] } : { flop: [one.line] }) : undefined;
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
    <nav>{#each PLACEMENTS as p (p.key)}<a href="#{p.key}">{p.name}</a>{/each}</nav>
    {#each PLACEMENTS as p (p.key)}
      <section id={p.key}>
        <h2>{p.name}</h2>
        <p><b>Edges:</b> {p.bounds}<br /><b>For:</b> {p.who}</p>
        <div class="grid" style="--fw: {SIZES[size][0]}px">
          {#each p.cases as c (c.key + size)}
            <figure>
              <figcaption>{c.label}</figcaption>
              <iframe title={c.label} src="?one={c.key}" width={SIZES[size][0]} height={SIZES[size][1]} loading="lazy"></iframe>
            </figure>
          {/each}
        </div>
      </section>
    {/each}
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
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    margin-bottom: 1rem;
    font-size: 0.85rem;
  }
  nav a {
    color: var(--paper);
  }
  h2 {
    margin: 2rem 0 0.3rem;
    font-size: 1.1rem;
  }
  section > p {
    margin: 0 0 0.8rem;
    font-size: 0.8rem;
    color: var(--grey);
    max-width: 60rem;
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

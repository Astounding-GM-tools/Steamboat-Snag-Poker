<script module lang="ts">
  import type { MoodBlend } from './portrait/faces';
  export type SpeechSize = 'aside' | 'scene' | 'full';

  /** An answer on one of the two buttons. */
  export interface Reply {
    /** The button's text; defaults to Agree (white) or Decline (black). */
    label?: string;
    /** The line to go to (by its `id`); without one, the next line in order. */
    go?: string;
    /** Ends the conversation. */
    end?: boolean;
    /** Something that happens at the table, handled by whoever started the conversation. */
    effect?: string;
  }

  /** One line of a conversation. */
  /** How a hand went, as a line can wait on it. */
  export type Outcome = 'won' | 'dumped' | 'kept' | 'lost' | 'wonAll' | 'lostAll';
  export interface SpeechLine {
    /** How the speaker looks saying it, if they have a face. */
    mood?: MoodBlend;
    /** It hits as it's said: the whole picture lurches (whoever runs the game shakes it: the table's `onjolt`). */
    jolt?: boolean;
    id?: string;
    size: SpeechSize;
    /** A captain's id, `you` or `willie`. */
    who: string;
    /** The words; a list is said in beats, each part a paragraph of its own, a moment after the last. A `\n` breaks a line within one. */
    text: string | string[];
    /** The same said in another mood (the crew's, by their part of the boat): the words used in that mood instead. */
    alt?: Partial<Record<'nervous' | 'confident', string | string[]>>;
    /**
     * The answers, and the line waits for one: one (on the white button), two
     * (black, white) or more. More than two, or any too long for half the row,
     * stack up from the buttons, the last (white) nearest the thumb.
     */
    replies?: Reply[];
    /** Closes by itself: `true` for a time fitted to the line, or a number of ms. Asides do by default. */
    auto?: boolean | number;
    /**
     * The line waits for a move at the table: these cards tapped, and only
     * these, then the white button. With replies too, the replies stand until
     * the move is tapped; making it then skips ahead past the next line that
     * asks for a move (no need to ask what you already know). A rank (`4`, `T`, `A`) matches any suit;
     * a card (`4c`) only itself. An empty list is standing pat; `fold` is the
     * black button. The move closes it. `help` waits for How it works to be
     * opened and closed again (the lesson shows you where it is).
     */
    require?: string[] | 'fold' | 'help';
    /**
     * "Show me": tap these cards (as for `require`) to see what they make,
     * named over your purse on any street, without it counting as a move
     * (no swap); then the replies unlock. Answering clears the taps.
     */
    names?: string[];
    /**
     * Only after this outcome (for lines after the verdict): you won the hand
     * or lost it with the game going on (a win either `dumped` a snag on them
     * or `kept` yours), or the game is over, all the money yours or all of
     * it theirs. After a story's lines the table moves on by itself.
     */
    when?: Outcome | readonly Outcome[];
    /** They show their hand (even after a fold): the cards turn face up, and the words follow. */
    show?: boolean;
    /** Said as the cards go out: the deal goes ahead beneath it, and it stays until the next lines take its place. */
    dealing?: boolean;
    /** Only reached by a reply that goes to it (by `id`): the conversation passes it by otherwise. */
    branch?: boolean;
    /** The line to go on to (by `id`) once this one's said, in place of the next in order: how a branch runs on. */
    next?: string;
    /** A rival's line said as a quip though it has answers or asks for a move: under their cards, the board in view; its last sentence stays till it's answered. */
    quip?: boolean;
    /** Said once a voyage (a quip that's only funny once): the key it's remembered by. */
    once?: string;
    /** Only while these snags (by number) are where it says: with `you`, or with `them`. Snags outlive the game. */
    holding?: { snag: number; by: 'you' | 'them' }[];
  }

  /**
   * How long a line stays up when it closes by itself. A quip's sentences come one after another, each
   * for its own time: the whole of it is theirs added up.
   */
  export function autoMs(line: SpeechLine, quip = false): number | null {
    const auto = line.auto ?? (line.size === 'aside' && !line.replies && !line.require);
    if (typeof auto === 'number') return auto;
    if (!auto) return null;
    if (quip) return sentences(line).reduce((ms, s) => ms + sentenceMs(s), 0);
    return 3500 + beats(line).join(' ').length * 45 + (beats(line).length - 1) * BEAT_MS;
  }

  /** A sentence ends at . ! ? or … with the next starting in a capital (or a ♪, a quote): not after Mr., Mrs., Dr. or St. */
  const SENTENCE = /(?<!\b(?:Mr|Mrs|Dr|St)\.)(?<=[.!?…])\s+(?=[^\sa-z])/;
  /** A line's sentences, one by one (its beats split further). */
  export const sentences = (line: SpeechLine): string[] => beats(line).flatMap((b) => b.split(SENTENCE).filter(Boolean));
  /** How long a quip's sentence stays up: a beat to see it, and time to read it. */
  export const sentenceMs = (sentence: string): number => 2000 + sentence.length * 45;

  /** The pause before each further beat of a line. */
  export const BEAT_MS = 1400;
  /** A beat's words, a hyphenated word (Tri-Cities, whiskey-swilling) marked to be kept on one line. */
  export const keepHyphens = (text: string): { text: string; whole: boolean }[] =>
    text.split(/(\S+-\S+)/).filter(Boolean).map((part) => ({ text: part, whole: /\S-\S/.test(part) }));
  export const beats = (line: SpeechLine): string[] => (Array.isArray(line.text) ? line.text : [line.text]);
</script>

<script lang="ts">
  import Portrait from './portrait/Portrait.svelte';
  import { hasFace } from './portrait/faces';
  import Countdown from './Countdown.svelte';
  import type { CaptionKind } from './captions';

  /**
   * A captain speaking at the table, as a silent-film caption laid over it. Where it goes is the
   * table's (captions.ts, by its kind); how it looks is this. Two sizes of words: an `aside` (a remark)
   * and a `scene` (a line worth stopping for); and `full`, everything but the buttons.
   *
   * A rival's lines (a quip, or longer) have a notch pointing up at their face on the table, and need no
   * name. Anyone else (Willie, a passer-by, you) has their name over the line and their portrait in the
   * caption's corner, where the countdown runs. A quip on a timer is said a sentence at a time.
   * The table places it (`top`, `bottom` in px within its layer).
   */
  let {
    line,
    name,
    kind,
    top,
    bottom,
    left,
    right,
    notch,
    fit = false,
    whole = false,
    onnext,
  }: {
    line: SpeechLine;
    /** The speaker's name, shown unless they are the opponent at the table. */
    name: string;
    /** What kind of caption it is (captions.ts): a rival's (`quip`, `long`) has the notch, no name, the countdown on their portrait. */
    kind: CaptionKind;
    top: number;
    bottom: number;
    /** Its sides, in px from the table's (over one rival's seat); else the table's width. */
    left?: number;
    right?: number;
    /** Where the notch points up from, in px from the caption's layer's left edge: the middle of the speaker's portrait. */
    notch?: number;
    /** Sized to its words and placed by its parent (a conversation over the chart), not pinned top and bottom. */
    fit?: boolean;
    /** Every beat up at once (Next tapped before the last had come): no more waiting for them. */
    whole?: boolean;
    /** Tapping the caption: absent while the line waits for an answer or a move. */
    onnext?: (dir?: number) => void;
  } = $props();

  const opponent = $derived(kind === 'quip' || kind === 'long');
  const ms = $derived(autoMs(line, kind === 'quip'));
  /** A quip, a sentence at a time; the last stays up till it's done (its time up, or answered, or the move made). */
  const parts = $derived(kind === 'quip' ? sentences(line) : null);
  let part = $state(0);
  $effect(() => {
    const said = parts;
    part = 0;
    if (!said || said.length < 2) return;
    let id: ReturnType<typeof setTimeout>;
    const next = (k: number) => {
      id = setTimeout(() => {
        part = k + 1;
        if (k + 2 < said.length) next(k + 1);
      }, sentenceMs(said[k]));
    };
    next(0);
    return () => clearTimeout(id);
  });

  // The notch glides only once the caption's been up a moment (its first place taken at once).
  let glide = $state(false);
  $effect(() => {
    void line;
    glide = false;
    const id = setTimeout(() => (glide = true), 120);
    return () => clearTimeout(id);
  });

  // Swiped aside: a line that can be passed by (it has no answer to wait for) goes the way it's flung.
  const SWIPE_PX = 70;
  let drag = $state<{ x: number; y: number } | null>(null);
  let dx = $state(0);
  let dragged = false;
  function down(e: PointerEvent) {
    if (!onnext || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY };
    dragged = false;
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const x = e.clientX - drag.x;
    if (!dragged && Math.abs(x) > 8 && Math.abs(x) > Math.abs(e.clientY - drag.y)) {
      dragged = true;
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // (A pointer that's already gone: the drag goes on without it.)
      }
    }
    if (dragged) dx = x;
  }
  function up() {
    if (!drag) return;
    drag = null;
    const flung = Math.abs(dx) > SWIPE_PX ? Math.sign(dx) : 0;
    dx = 0;
    if (flung) onnext?.(flung);
  }

</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div
  class="speech {line.size} {kind}"
  class:after-show={line.show}
  class:notch={opponent && left === undefined}
  class:seat={left !== undefined}
  class:you={line.who === 'you'}
  class:waits={!onnext}
  class:fit
  class:whole
  style={fit ? null : `top: ${top}px; min-height: calc(100% - ${top + bottom}px)`}
  onclick={(e) => (e.stopPropagation(), dragged ? (dragged = false) : onnext?.())}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  style:left={left !== undefined ? `${left}px` : null}
  style:right={right !== undefined ? `${right}px` : null}
  style:--notch={notch !== undefined ? `${notch - (left ?? 5)}px` : null}
  style:translate={dx ? `${dx}px 0` : null}
  style:opacity={dx ? Math.max(0.3, 1 - Math.abs(dx) / 300) : null}
  class:dragging={drag !== null}
  class:glide
  role="status"
  aria-live="polite"
>
  {#key line}
    {#if !opponent}
      <span class="face" aria-hidden="true">
        {#if hasFace(line.who)}<span class="likeness"><Portrait id={line.who} mood={line.mood} /></span>{:else if line.who === 'you'}<span class="you-name">{name}</span>{:else}{name[0]}{/if}
        {#if ms}<Countdown {ms} />{/if}
      </span>
    {/if}
    <div class="words">
      {#if !opponent && line.who !== 'you'}<span class="who">{name}</span>{/if}
      <p>
        {#if parts}
          {#key part}<span class="beat">{#each keepHyphens(parts[part]) as w, k (k)}{#if w.whole}<span class="nobreak">{w.text}</span>{:else}{w.text}{/if}{/each}</span>{/key}
        {:else}
          {#each beats(line) as beat, i}<span class="beat" style="animation-delay: calc(var(--beats-after, 0ms) + {i * BEAT_MS}ms)">{#each keepHyphens(beat) as w, k (k)}{#if w.whole}<span class="nobreak">{w.text}</span>{:else}{w.text}{/if}{/each}</span>{/each}
        {/if}
      </p>
    </div>
  {/key}
</div>

<style>
  /*
   * Sized by the table it's on (its width, cqw): a tablet's captions, portraits and words grow with
   * its table, a phone's stay as they were. Everything inside is in em, from this.
   */
  /*
   * Every caption as wide as the buttons below: its outer line (the outline, 4px out and 1px thick) on their
   * edges (the caption's layer is the table's content box, the buttons' width), and the gap between the two
   * lines filled (the box-shadow), so nothing on the table shows through beside it.
   */
  .speech {
    font-size: var(--u, 1rem);
    position: absolute;
    left: 5px;
    right: 5px;
    box-shadow: 0 0 0 4px #0c0c0b;
    z-index: 20;
    display: grid;
    place-items: center;
    padding: 0.5em 1em;
    background: #0c0c0b;
    border: 2px solid var(--paper);
    outline: 1px solid var(--paper);
    outline-offset: 4px;
    text-align: center;
    cursor: pointer;
    touch-action: pan-y;
    transition: translate 0.2s ease-out, opacity 0.2s ease-out;
  }
  /* Once it's up, the notch glides to its place as the table settles under it, slowly: never a jump. (Not as it
     comes up: then its first place is taken at once, not glided to from the last caption's.) */
  .glide {
    transition: translate 0.2s ease-out, opacity 0.2s ease-out, --notch 1.2s ease-in-out;
  }
  .dragging {
    transition: none;
  }
  /* Its parent places it, and it's as tall as its words. */
  .fit {
    position: relative;
    inset: auto;
    margin: 0 5px;
  }
  /* Over the speaker's own seat (two or three rivals): their name and portrait, just above it, say who. */
  .seat .face,
  .seat .who {
    display: none;
  }
  .waits {
    cursor: default;
  }
  /* A notch in the top edge, under the portrait: who is talking. */
  .notch::before {
    content: '';
    position: absolute;
    top: -11px;
    right: calc(12.5% - 9px);
    width: 14px;
    height: 14px;
    background: #0c0c0b;
    border-left: 2px solid var(--paper);
    border-top: 2px solid var(--paper);
    transform: rotate(45deg);
  }
  /* Placed by the table: under the middle of the portrait (the square's 14px, turned, centred on it). */
  .notch[style*='--notch']::before {
    right: auto;
    left: calc(var(--notch) - 9px);
  }
  /* A quip's words in the middle of it, both ways: the room the font keeps over its capitals and under its line trimmed off. */
  .quip p {
    text-box: trim-both cap alphabetic;
  }
  .full {
    outline-offset: 6px;
    border-width: 3px;
    /* (Its outer line further out: 7px in, for it to sit on the buttons' edges, and the wider gap filled.) */
    left: 7px;
    right: 7px;
    box-shadow: 0 0 0 6px #0c0c0b;
  }
  /* Anyone but the opponent: their portrait sits on the caption's bottom right corner (the top is where the opponent's own portrait looks down from). */
  .face {
    position: absolute;
    bottom: -0.625em;
    right: -0.27em;
    display: grid;
    place-items: center;
    /* In its own em (1.4 of the caption's): about 90px on a phone. */
    width: max(3.9em, 24cqw);
    height: max(3.9em, 24cqw);
    border-radius: 50%;
    background: #0c0c0b;
    border: 2px solid var(--paper);
    font-family: var(--title-font);
    font-size: 1.4em;
    line-height: 1;
  }
  /* Room at the foot for the portrait, so it never sits on the words (in the caption's em: the face's are 1.4 of them, 2 in a full one). */
  .speech:has(> .face) {
    padding-bottom: calc(max(5.46em, 24cqw) - 0.875em);
  }
  .full.speech:has(> .face) {
    padding-bottom: calc(max(8em, 34cqw) + 0.75em);
  }
  /* Cramped over a seat: one thin line round it, not the double, its edge the seat's own. */
  .speech.seat {
    border-width: 1px;
    outline: none;
    box-shadow: none;
    /* (No room kept for a face at the foot: it isn't shown.) */
    padding: 0.4em 0.6em;
  }
  .likeness {
    position: absolute;
    inset: 0;
  }
  /*
   * The player's own line: the circle says "You", and sits lower, over the top of the button below (an Art
   * Deco touch). It takes no taps: they go through to the button. (The rest of the caption still does.)
   */
  .you .face {
    bottom: -1em;
    z-index: 1;
    pointer-events: none;
  }
  .you-name {
    font-size: 0.62em;
    letter-spacing: 0.04em;
  }
  /* The full caption fills the screen: its portrait sits inside the frame. */
  .full .face {
    bottom: 0.375em;
    right: 0.375em;
    width: max(4em, 34cqw);
    height: max(4em, 34cqw);
    font-size: 2em;
  }
  .words {
    animation: appear 0.2s ease-out;
  }
  /* Cards first, then the words about them. */
  .after-show .words {
    animation-delay: 0.8s;
    animation-fill-mode: backwards;
  }
  p {
    margin: 0;
    line-height: 1.35;
  }
  /* Each beat on a line of its own, broken evenly: captions read best balanced. */
  .beat {
    display: block;
    white-space: pre-line;
    text-wrap: balance;
    animation: appear 0.3s ease-out backwards;
  }
  /* Separate sentences, separate paragraphs (in an aside, beats sit closer). */
  .beat + .beat {
    margin-top: 0.9em;
  }
  .whole .beat {
    animation: none;
  }
  /* A hyphenated word kept whole: "Tri-" at a line's end and "Cities" on the next reads as two words. */
  .nobreak {
    white-space: nowrap;
  }
  .aside .beat + .beat {
    margin-top: 0.2em;
  }
  .aside p {
    font-size: 1em;
    line-height: 1.25;
  }
  .scene p {
    font-size: 1.2em;
  }
  /* Over your side there's a little less room. */
  .ours p {
    font-size: 1.05em;
  }
  .ours .who {
    margin-bottom: 0.35em;
  }
  .full p {
    font-size: 1.25em;
  }
  .who {
    display: block;
    margin-bottom: 0.75em;
    font-family: var(--title-font);
    font-size: 1.1em;
    letter-spacing: 0.08em;
    color: var(--grey);
  }
  .aside .who {
    margin-bottom: 0.15em;
    font-size: 0.85em;
  }
  .full .who {
    font-size: 1.5em;
    color: var(--paper);
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .speech,
    .words,
    .beat {
      animation: none;
    }
  }
</style>

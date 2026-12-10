<script lang="ts">
  /**
   * A conversation with no game: lines said one at a time over whatever is behind it (the chart), the
   * Captain answering on the two buttons. The same lines as at a table (Speech's), the same answers
   * (Replies), the same way through them (talk.ts): who's speaking, the Captain's replies and where they
   * go, lines that close by themselves, lines that jolt. What an answer's effect does is the caller's
   * (`ontalk`: handled, the conversation's over as far as it's concerned); said to its end, `ondone`.
   *
   * The caption sits just over the buttons (over any replies stacked above them), as wide as they are,
   * as tall as its words: the chart stays in view above it.
   */
  import { tick, untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { t } from '../i18n';
  import ActionBar from './ActionBar.svelte';
  import Replies from './Replies.svelte';
  import Speech, { autoMs, type Reply, type SpeechLine } from './Speech.svelte';
  import { captionKind } from './captions';
  import { beatsToCome, nextIndex } from './talk';

  interface Props {
    lines: SpeechLine[];
    /** The speaker's name, by their id (`you`, `willie`, a captain's). */
    name: (who: string) => string;
    /** Lines said once a voyage, said already (their keys): passed by. */
    said?: string[];
    /** A once-a-voyage line is being said: remember it. */
    onsaid?: (key: string) => void;
    /** An answer with an effect: true if that took it from here (the conversation's done with). */
    ontalk?: (effect: string) => boolean;
    /** A line that hits as it's said. */
    onjolt?: () => void;
    /** Said to its end (or answered with one that ends it, and nothing else taking it). */
    ondone: () => void;
  }
  let { lines, name, said = [], onsaid, ontalk, onjolt, ondone }: Props = $props();

  /** The lines as they stood when it started (a once-said line remembered mid-way doesn't shift them). */
  const script = untrack(() => lines.filter((l) => !(l.once && said.includes(l.once))));
  untrack(() => script.forEach((l) => l.once && onsaid?.(l.once)));
  let i = $state(0);
  let over = false;
  const line = $derived(script[i] ?? null);
  const kind = $derived(line ? captionKind(line, { rival: false, you: line.who === 'you' }) : null);

  function finish() {
    if (over) return;
    over = true;
    ondone();
  }
  // Nothing to say at all: over before it starts.
  $effect(() => {
    if (!script.length) untrack(finish);
  });
  /** Which way the last line went off: swiped right, or left (the usual). */
  let exitDir = $state(-1);
  function goTo(k: number) {
    if (k < 0 || k >= script.length) return finish();
    i = k;
  }
  function nextLine(go?: string) {
    goTo(nextIndex(script, i, go));
  }
  /** Skip: on to the next question (an answer that decides something can't be skipped); with none ahead, over. */
  function skip() {
    let k = i;
    while ((k = nextIndex(script, k)) >= 0 && !script[k].replies);
    goTo(k);
  }
  /** When the line came up, and the line whose beats a Next brought up all at once. */
  let lineAt = 0;
  // (Raw: a line held in plain state comes back a proxy, never === the line.)
  let wholeFor = $state.raw<SpeechLine | null>(null);
  $effect(() => {
    if (line) lineAt = performance.now();
  });
  /** Next (the button, or the caption tapped or swiped): its beats all up first, if some are still to come; then on. */
  function onNext(dir = -1) {
    if (line && wholeFor !== line && beatsToCome(line, performance.now() - lineAt)) return void (wholeFor = line);
    exitDir = dir;
    nextLine();
  }
  function answer(reply: Reply) {
    exitDir = -1;
    if (reply.effect && ontalk?.(reply.effect)) return void (over = true);
    if (reply.end) finish();
    else nextLine(reply.go);
  }

  $effect(() => {
    if (line?.jolt) untrack(() => onjolt?.());
  });
  // A line that closes by itself (an aside, or one timed): the countdown runs on the speaker's portrait.
  const lineMs = $derived(line && !line.replies ? autoMs(line) : null);
  $effect(() => {
    if (!lineMs) return;
    const id = setTimeout(() => nextLine(), lineMs);
    return () => clearTimeout(id);
  });

  // The caption's place: just over the buttons, or over the replies stacked above them.
  let rootEl = $state<HTMLElement>();
  let actionsEl = $state<HTMLElement>();
  let above = $state(0);
  function place() {
    if (!rootEl || !actionsEl) return;
    const top = Math.min(actionsEl.getBoundingClientRect().top, actionsEl.querySelector('.stack')?.getBoundingClientRect().top ?? Infinity);
    above = rootEl.getBoundingClientRect().bottom - top;
  }
  // Two replies side by side unless one would be cut off on this screen: then they stack (measured, as at a table).
  let stackFor = $state<SpeechLine | null>(null);
  const stacked = $derived(!!line && stackFor === line);
  $effect(() => {
    const l = line;
    void stacked;
    tick().then(() => {
      if (line !== l || !actionsEl) return;
      if (l?.replies && l.replies.length <= 2 && stackFor !== l) {
        const cut = [...actionsEl.querySelectorAll<HTMLButtonElement>(':scope > button:not([disabled])')].some((b) => b.scrollWidth > b.clientWidth + 1);
        if (cut) return void (stackFor = l);
      }
      place();
    });
  });
  $effect(() => {
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  });
</script>

<div class="conversation" bind:this={rootEl}>
  {#if line}
    {#key line}
      <div class="slot" style:bottom="{above}px" in:fly|global={{ x: 70, duration: 260, opacity: 0 }} out:fly={{ x: 90 * exitDir, duration: 220, opacity: 0 }}>
        <Speech
          {line}
          name={name(line.who)}
          kind={kind ?? 'centre'}
          top={0}
          bottom={0}
          fit
          whole={wholeFor === line}
          onnext={line.replies ? undefined : (dir) => onNext(dir)}
        />
      </div>
    {/key}
  {/if}
  <ActionBar bind:el={actionsEl} idle={!line}>
    {#if line?.replies}
      <Replies replies={line.replies} onanswer={answer} {stacked} />
    {:else}
      <!-- A scene to read: skip to the next question (or the end), or on to the next line. -->
      <button class="ghost" onclick={skip}>{t('show.skip')}</button>
      <button onclick={() => onNext()}>{t('show.next')}</button>
    {/if}
  </ActionBar>
</div>

<style>
  /* As wide as a table, and its buttons where a table's are: a conversation looks the same over the chart as at one. */
  .conversation {
    --gap: 0.5rem;
    container-type: inline-size;
    position: relative;
    z-index: 51;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    align-content: end;
    width: 100%;
    max-width: 720px;
    min-height: 100svh;
    margin: 0 auto;
    padding: 1rem 1rem calc(0.75rem + var(--foot));
  }
  @media (max-height: 760px) {
    .conversation {
      padding-bottom: calc(0.4rem + var(--foot));
    }
  }
  .conversation > :global(*) {
    --u: clamp(1rem, 3.7cqw, 1.7rem);
  }
  .conversation :global(button) {
    font-size: calc(1.1 * var(--u, 1rem));
  }
  /* The caption's own place, the buttons' width, its foot a little over them (clear of its outer line). */
  .slot {
    position: absolute;
    left: 1rem;
    right: 1rem;
    z-index: 20;
    padding-bottom: 0.9rem;
    --u: clamp(1rem, 3.7cqw, 1.7rem);
  }
</style>

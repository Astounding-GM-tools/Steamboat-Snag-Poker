<script lang="ts">
  /**
   * The dialogue bench (development only, /dialogue.html): every cue file in the story, read as a script
   * and checked (a mistake shown with its line), each section played at a real table in a phone frame (an
   * iframe of this page with `?file=…&section=…`), answers and all. Edit a file and the page follows.
   * Who sits at the table: everyone who speaks in the file, but you and the crew (they're not at it).
   */
  import { newSession, seatOf, type TableSession } from '../engine';
  import { STORY_CONFIG, type RoundScript } from '../story/mechanics';
  import { cueLines, readCue, speakerId } from '../story/cue';
  import type { CueScript } from '../cue/parse';
  import Table, { type TableView } from '../ui/Table.svelte';

  const FILES = import.meta.glob('../story/**/*.cue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  /** Not at the table: you, and the crew. */
  const AWAY = ['you', 'willie', 'gus', 'lars'];
  const params = new URLSearchParams(location.search);

  interface Read {
    path: string;
    name: string;
    text: string;
    script?: CueScript;
    error?: string;
  }
  const nameOf = (path: string) => path.split('/').at(-1)!.replace(/\.cue$/, '');
  const files: Read[] = Object.entries(FILES).map(([path, text]) => {
    const name = nameOf(path);
    try {
      return { path, name, text, script: readCue(text, name) };
    } catch (e) {
      return { path, name, text, error: (e as Error).message };
    }
  });

  // --- One section, at its table, in its frame --------------------------------------------------------
  const playing = files.find((f) => f.name === params.get('file'));
  const sectionAt = Number(params.get('section'));
  const section = playing?.script?.sections[sectionAt];
  let view = $state<TableView | null>(null);
  if (playing?.script && section) {
    const speakers = [...new Set(playing.script.sections.flatMap((s) => s.lines.flatMap((l) => (l.speaker ? [speakerId(l.speaker)] : []))))];
    const rivals = speakers.filter((id) => !AWAY.includes(id)).slice(0, 3);
    const players = [{ id: 'captain', money: 30 }, ...(rivals.length ? rivals : ['walrus']).map((id) => ({ id, money: 40 }))];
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
  // Said on the Flop, whatever its moment: the cards out, and a table to say it at.
  const script: RoundScript | undefined = playing && section ? { flop: cueLines(section, playing.name) } : undefined;
  const nothing = () => {};
  /** An answer that does something at the table: the page around the frame says what. */
  const told = (effect: string) => window.parent.postMessage({ cueEffect: effect }, location.origin);

  // --- The page ---------------------------------------------------------------------------------------
  let open = $state<{ file: string; section: number; n: number } | null>(null);
  let effects = $state<string[]>([]);
  if (!playing) {
    window.addEventListener('message', (e) => {
      if (e.origin === location.origin && typeof e.data?.cueEffect === 'string') effects = [...effects, e.data.cueEffect];
    });
  }
  function play(file: string, k: number) {
    effects = [];
    open = { file, section: k, n: (open?.n ?? 0) + 1 };
  }
  /** The file's text split at its sections: what comes before the first, then each section's own. */
  function parts(f: Read): { k: number; text: string }[] {
    const lines = f.text.split(/\r?\n/);
    const starts = f.script?.sections.map((s) => s.line - 1) ?? [];
    return [{ k: -1, text: lines.slice(0, starts[0] ?? lines.length).join('\n') }, ...starts.map((at, k) => ({ k, text: lines.slice(at, starts[k + 1] ?? lines.length).join('\n') }))];
  }
</script>

{#if playing}
  {#if view}
    <Table table={view} onplay={nothing} onnext={nothing} onmenu={nothing} ontalk={told} {script} />
  {:else}
    <p class="error">{playing.error ?? 'No such section'}</p>
  {/if}
{:else}
  <main>
    <header>
      <h1>Dialogue</h1>
      <p>Every cue file, read and checked. ▶ plays a section at a table (on the Flop, whatever its moment). Edit a file and this page follows.</p>
    </header>
    <div class="split">
      <div class="files">
        {#each files as f (f.path)}
          <section>
            <h2>{f.script?.title || f.name} <small>{f.path.replace('../', 'src/')}</small></h2>
            {#if f.error}<p class="error">{f.error}</p>{/if}
            {#each parts(f) as p (p.k)}
              <div class="part" class:on={open?.file === f.name && open.section === p.k}>
                {#if p.k >= 0 && f.script}<button class="ghost play" onclick={() => play(f.name, p.k)} aria-label="Play this section">▶</button>{/if}
                <pre>{p.text.trim()}</pre>
              </div>
            {/each}
          </section>
        {/each}
      </div>
      <aside>
        {#if open}
          {#key open.n}<iframe title="The section, played" src="?file={open.file}&section={open.section}" width="390" height="844"></iframe>{/key}
          <div class="under">
            <button class="ghost" onclick={() => open && play(open.file, open.section)}>Again</button>
            {#each effects as e, i (i)}<span class="effect">Answer did: {e}</span>{/each}
          </div>
        {:else}
          <p class="hint">Pick a section with ▶.</p>
        {/if}
      </aside>
    </div>
  </main>
{/if}

<style>
  main {
    padding: 1rem;
    max-width: 1400px;
    margin: 0 auto;
  }
  header p {
    color: var(--grey);
    font-size: 0.85rem;
  }
  h1 {
    margin: 0 0 0.3rem;
  }
  h2 {
    font-size: 1.1rem;
    margin: 1.5rem 0 0.5rem;
  }
  h2 small {
    font-size: 0.7rem;
    color: var(--grey);
    margin-left: 0.5rem;
  }
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 400px;
    gap: 1.5rem;
    align-items: start;
  }
  aside {
    position: sticky;
    top: 1rem;
  }
  iframe {
    display: block;
    border: 1px dashed var(--dim);
    background: #0c0c0b;
  }
  .under {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin-top: 0.5rem;
    font-size: 0.8rem;
  }
  .effect {
    color: var(--paper);
  }
  .part {
    position: relative;
    padding: 0.4rem 0.6rem 0.4rem 2.4rem;
    border-left: 2px solid transparent;
  }
  .part.on {
    border-left-color: var(--paper);
    background: rgba(242, 239, 230, 0.05);
  }
  .play {
    position: absolute;
    left: 0;
    top: 0.3rem;
    padding: 0.1rem 0.5rem;
    font-size: 0.8rem;
  }
  pre {
    margin: 0;
    white-space: pre-wrap;
    font-family: var(--body-font, inherit);
    font-size: 0.85rem;
    line-height: 1.45;
  }
  .error {
    color: #e07a6a;
    font-family: monospace;
  }
  .hint {
    color: var(--grey);
  }
  @media (max-width: 900px) {
    .split {
      grid-template-columns: 1fr;
    }
  }
</style>

<script lang="ts">
  /**
   * Development only (`?places` in the address): the places on the chart (src/story/map/places.json),
   * shown and moved over it. Each place set is a dot (where she lies, or what the view looks at) with its
   * name; a mooring's view spot is a square, tied to it. Drag either. Pick a place in the list to go to it;
   * one not set yet is put in the middle of the view with Put it here. For a mooring, , and . (or 1 and 2, or [ and ]) turn her
   * (5° at a time) and the arrow keys shift her (2 px; with Shift, 10): she lies there as you go. Hold the
   * view to look round the chart freely (drag to pan, the wheel to zoom); let go and it follows her again.
   * Save writes the file through the dev server; Copy puts it on the clipboard instead.
   */
  import { formatPlaces, PLACE_NAMES, type Place, type PlaceName, type Pt } from '../../story/map/places';
  import { places } from './placeStore.svelte';

  interface Props {
    center: readonly [number, number];
    /** The view's zoom (log2 of its scale) and scale, as the map has them now. */
    zoom: number;
    scale: number;
    width: number;
    height: number;
  }
  let { center, zoom, scale, width, height }: Props = $props();

  const ox = $derived(width / 2 - center[0] * scale);
  const oy = $derived(height / 2 - center[1] * scale);
  const toMap = (e: PointerEvent | WheelEvent): Pt => [(e.clientX - ox) / scale, (e.clientY - oy) / scale];
  const sx = (p: Pt) => ox + p[0] * scale;
  const sy = (p: Pt) => oy + p[1] * scale;

  let picked = $state<PlaceName | null>(null);
  let status = $state('');
  let saved = $state(formatPlaces(places.list));
  const dirty = $derived(formatPlaces(places.list) !== saved);
  let paste = $state<string | null>(null);
  const placed = $derived(PLACE_NAMES.filter((n) => places.list[n]));
  const pickedPlace = $derived(picked ? places.list[picked] : null);

  const TURN_STEP = Math.PI / 36;
  const deg = (r?: number) => Math.round(((r ?? 0) * 180) / Math.PI);

  function set(name: PlaceName, p: Place | null) {
    places.list[name] = p;
  }
  /** Hold the view (where it is, or at a spot), or let it follow her again. */
  function hold(at?: Pt, z?: number) {
    places.view = { center: at ?? [center[0], center[1]], zoom: z ?? places.view?.zoom ?? zoom };
  }
  function release() {
    places.view = null;
  }
  function pick(name: PlaceName) {
    picked = name;
    const p = places.list[name];
    if (p) hold([...p.at] as Pt, Math.max(places.view?.zoom ?? zoom, -0.5));
  }
  function putHere() {
    if (!picked) return;
    const was = places.list[picked];
    set(picked, { ...(was ?? {}), at: [center[0], center[1]] });
  }
  function lookHere() {
    if (!picked || !pickedPlace) return;
    set(picked, { ...$state.snapshot(pickedPlace), look: [center[0], center[1]] } as Place);
  }
  function noLook() {
    if (!picked || !pickedPlace) return;
    const { look: _, ...rest } = $state.snapshot(pickedPlace) as Place;
    set(picked, rest);
  }
  function unset() {
    if (picked && confirm(`Take “${picked}” off the chart?`)) set(picked, null);
  }
  function turn(by: number) {
    if (!picked || !pickedPlace) return;
    set(picked, { ...($state.snapshot(pickedPlace) as Place), turn: (pickedPlace.turn ?? 0) + by });
  }
  function shift(dx: number, dy: number) {
    if (!picked || !pickedPlace) return;
    const [x, y] = pickedPlace.shift ?? [0, 0];
    set(picked, { ...($state.snapshot(pickedPlace) as Place), shift: [x + dx, y + dy] });
  }

  // Dragging a place's dot or its view spot; or, the view held, the chart itself.
  let drag: { name?: PlaceName; part: 'at' | 'look' | 'pan'; grab: Pt; was: Pt; screen: Pt } | null = null;
  function start(e: PointerEvent, name: PlaceName, part: 'at' | 'look') {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    picked = name;
    const p = places.list[name]!;
    drag = { name, part, grab: toMap(e), was: [...(part === 'at' ? p.at : p.look!)] as Pt, screen: [e.clientX, e.clientY] };
  }
  function startPan(e: PointerEvent) {
    if (e.button !== 0 || !places.view) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = { part: 'pan', grab: [0, 0], was: [...places.view.center] as Pt, screen: [e.clientX, e.clientY] };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    if (drag.part === 'pan') {
      if (places.view) places.view.center = [drag.was[0] - (e.clientX - drag.screen[0]) / scale, drag.was[1] - (e.clientY - drag.screen[1]) / scale];
      return;
    }
    const at = toMap(e);
    const to: Pt = [drag.was[0] + at[0] - drag.grab[0], drag.was[1] + at[1] - drag.grab[1]];
    const p = $state.snapshot(places.list[drag.name!]) as Place;
    set(drag.name!, drag.part === 'at' ? { ...p, at: to } : { ...p, look: to });
  }
  function end() {
    drag = null;
  }
  function wheel(e: WheelEvent) {
    if (!places.view) return;
    e.preventDefault();
    places.view.zoom = Math.max(-5, Math.min(1, places.view.zoom + (e.deltaY < 0 ? 0.25 : -0.25)));
  }
  function key(e: KeyboardEvent) {
    if ((e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
    const step = e.shiftKey ? 10 : 2;
    // (Keys without Shift on any keyboard, a Norwegian one too: , and . or 1 and 2; [ and ] as well.)
    if (e.key === '[' || e.key === ',' || e.key === '1') turn(-TURN_STEP);
    else if (e.key === ']' || e.key === '.' || e.key === '2') turn(TURN_STEP);
    else if (e.key === 'ArrowLeft') shift(-step, 0);
    else if (e.key === 'ArrowRight') shift(step, 0);
    else if (e.key === 'ArrowUp') shift(0, -step);
    else if (e.key === 'ArrowDown') shift(0, step);
    else if (e.key === 'Escape') picked = null;
    else return;
    e.preventDefault();
  }

  async function save() {
    const text = formatPlaces(places.list);
    try {
      const r = await fetch('/__places', { method: 'POST', headers: { 'content-type': 'application/json' }, body: text });
      if (!r.ok) throw new Error(await r.text());
      saved = text;
      status = `Saved ${placed.length} of ${PLACE_NAMES.length} to src/story/map/places.json`;
    } catch (err) {
      status = `Not saved (${err}): copy them instead`;
    }
  }
  async function copy() {
    const text = formatPlaces(places.list);
    try {
      await navigator.clipboard.writeText(text);
      status = 'Copied: paste into src/story/map/places.json';
      paste = null;
    } catch {
      status = 'No clipboard here: copy them from the box';
      paste = text;
    }
  }
  // Never left holding the view once the editor's gone.
  $effect(() => () => release());
</script>

<svelte:window onkeydown={key} />

<svg class="places" {width} {height} role="presentation">
  {#if places.view}
    <!-- The view held: the chart itself is dragged and zoomed. -->
    <rect class="pan" {width} {height} role="presentation" onpointerdown={startPan} onpointermove={move} onpointerup={end} onpointercancel={end} onwheel={wheel} />
  {/if}
  {#each placed as name (name)}
    {@const p = places.list[name]!}
    <g class:picked={picked === name}>
      {#if p.look}
        <line class="tie" x1={sx(p.at)} y1={sy(p.at)} x2={sx(p.look)} y2={sy(p.look)} />
        <rect class="look" x={sx(p.look) - 6} y={sy(p.look) - 6} width="12" height="12" role="presentation" onpointerdown={(e) => start(e, name, 'look')} onpointermove={move} onpointerup={end} onpointercancel={end} />
      {/if}
      <circle class="spot" cx={sx(p.at)} cy={sy(p.at)} r="7" role="presentation" onpointerdown={(e) => start(e, name, 'at')} onpointermove={move} onpointerup={end} onpointercancel={end} />
      <text x={sx(p.at) + 11} y={sy(p.at) + 4}>{name}</text>
    </g>
  {/each}
  <!-- The middle of the view: where Put it here puts a place. -->
  <path class="cross" d="M{width / 2 - 8} {height / 2}h16M{width / 2} {height / 2 - 8}v16" />
</svg>

<div class="panel">
  <p><strong>Places</strong> {placed.length} of {PLACE_NAMES.length} set{dirty ? ' (unsaved)' : ''}</p>
  <p>
    {#if places.view}
      <button onclick={release}>Follow her</button>
      <button onclick={() => places.view && (places.view.zoom -= 0.5)}>−</button>
      <button onclick={() => places.view && (places.view.zoom += 0.5)}>+</button>
    {:else}
      <button onclick={() => hold()}>Hold the view</button>
    {/if}
  </p>
  <ul>
    {#each PLACE_NAMES as name (name)}
      <li><button class="name" class:on={picked === name} class:unset={!places.list[name]} onclick={() => pick(name)}>{name}</button></li>
    {/each}
  </ul>
  {#if picked}
    <div class="detail">
      <p><strong>{picked}</strong></p>
      {#if pickedPlace}
        <p>At {pickedPlace.at.map(Math.round).join(', ')}{pickedPlace.look ? `; view on ${pickedPlace.look.map(Math.round).join(', ')}` : ''}</p>
        <p>Turned {deg(pickedPlace.turn)}° (, and .), shifted {(pickedPlace.shift ?? [0, 0]).join(', ')} (arrows)</p>
        <p>
          <button onclick={putHere}>Move here</button>
          {#if pickedPlace.look}<button onclick={noLook}>No view spot</button>{:else}<button onclick={lookHere}>View spot here</button>{/if}
          <button onclick={unset}>Unset</button>
        </p>
      {:else}
        <p>Not on the chart yet.</p>
        <p><button onclick={() => (hold(), putHere())}>Put it here</button></p>
      {/if}
    </div>
  {/if}
  <p>
    <button onclick={save} disabled={!dirty}>Save</button>
    <button onclick={copy}>Copy</button>
  </p>
  {#if status}<p class="status">{status}</p>{/if}
  {#if paste}<textarea readonly rows="6">{paste}</textarea>{/if}
</div>

<style>
  .places {
    position: fixed;
    inset: 0;
    z-index: 1000;
    pointer-events: none;
    overflow: visible;
  }
  .pan {
    fill: transparent;
    pointer-events: all;
    cursor: move;
  }
  .spot,
  .look {
    pointer-events: all;
    cursor: grab;
    stroke: #fff;
    stroke-width: 1.5;
  }
  .spot {
    fill: #1e5fd0;
  }
  .look {
    fill: #2a9d4b;
  }
  .tie {
    stroke: #2a9d4b;
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
  }
  .picked .spot,
  .picked .look {
    stroke: #ffd23a;
    stroke-width: 3;
  }
  text {
    fill: #fff;
    font: 12px system-ui, sans-serif;
    paint-order: stroke;
    stroke: rgba(0, 0, 0, 0.7);
    stroke-width: 3px;
    pointer-events: none;
  }
  .cross {
    stroke: #d0301e;
    stroke-width: 1.5;
  }
  .panel {
    position: fixed;
    left: 12px;
    top: 44px;
    z-index: 1001;
    max-width: 280px;
    max-height: calc(100vh - 60px);
    overflow: auto;
    padding: 8px 10px;
    background: rgba(20, 16, 12, 0.88);
    color: #f4ecd8;
    font: 12px/1.35 system-ui, sans-serif;
    border-radius: 6px;
    pointer-events: auto;
  }
  .panel p {
    margin: 4px 0;
  }
  .panel ul {
    list-style: none;
    margin: 4px 0;
    padding: 0;
  }
  .panel button {
    font: inherit;
    padding: 2px 6px;
    margin: 1px 2px 1px 0;
  }
  .name {
    background: none;
    border: none;
    color: inherit;
    text-align: left;
  }
  .name.on {
    color: #ffd23a;
  }
  .name.unset {
    opacity: 0.55;
    font-style: italic;
  }
  .status {
    color: #ffd23a;
  }
  textarea {
    width: 100%;
    font: 11px monospace;
  }
</style>

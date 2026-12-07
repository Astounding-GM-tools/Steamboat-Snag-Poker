<script lang="ts">
  /**
   * Development only (npm run dev, then /nudges.html): the course's nudges, on a bench of their own. Chapter
   * one's leg on the chart, nothing of the game over it: the course she sails drawn bold, every place marked
   * by name, the view free to roam (drag to pan, wheel to zoom, the buttons to jump). The nudge editor lies
   * over it as in the game (`?nudge`): drag the red line to bend it, the handles to push, Save to repo.
   * Crossings: the ways across the Tri-Cities from berth to berth, every pair, with nudges of their own
   * (src/story/map/crossings.json), to bend them off the land where the reckoned curve cuts over it.
   */
  import TileMap from '../ui/map/TileMap.svelte';
  import NudgeEditor from '../ui/map/NudgeEditor.svelte';
  import { course as forked, route, type Pt, type TravelSidecar } from '../ui/map/route';
  import { loadLeg, MAP_ROOT } from '../ui/map/legs';
  import { bendLeg } from '../ui/map/nudges';
  import { sailLine } from '../ui/map/sail';
  import { crossingNudges, nudges } from '../ui/map/nudgeStore.svelte';
  import { berthPose, crossing, dockLength, upAlong } from '../ui/map/crossing';
  import { voyage } from '../ui/map/tuning.svelte';
  import { RIVER } from '../story/river';
  import { hubPlaces } from '../story/mechanics';
  import { places } from '../ui/map/placeStore.svelte';

  const LEG = 'chapter-1-upbound';

  let sidecar = $state<TravelSidecar | null>(null);
  let error = $state('');
  loadLeg(LEG)
    .then((s) => {
      if (!s) throw new Error('no tiles in public/maptiles');
      sidecar = s;
      jump('rapids');
    })
    .catch((e) => (error = String(e)));

  /** The course as she sails it, nudges and all, rounded as the game rounds it. */
  const line = $derived.by((): Pt[] => {
    if (!sidecar) return [];
    const bent = bendLeg(sidecar, nudges.list);
    return sailLine(forked(route(bent.path.px[0], bent.stops), LEG, bent.islands ?? [], {}).line(0, 1));
  });
  const points = $derived(line.map((q) => `${q[0]},${q[1]}`).join(' '));

  /** What's on the bench: the course and its nudges, or the crossings across town and theirs. */
  let mode = $state<'course' | 'crossings'>('course');
  /**
   * Every way across the Tri-Cities, berth to berth, as the game sails it (crossing.ts): her berth at each
   * of the town's places, worked out as at the landing, and the curve between each pair, bent by its nudges.
   */
  const crossings = $derived.by((): Pt[][] => {
    if (mode !== 'crossings' || !line.length) return [];
    const length = dockLength(voyage.boatSize, voyage.steamZoom, voyage.dockZoom);
    const up = upAlong(line, length);
    const down: Pt = [-Math.cos(up), -Math.sin(up)];
    const berths = hubPlaces(RIVER.hubs!.triCities).flatMap((name) => {
      const p = places.list[name];
      if (!p) return [];
      const pose = berthPose(p.at as Pt, up, line[0], length, p as { turn?: number; shift?: Pt });
      // (Her way out as the game reckons it, leaving: from the landing to where she lies.)
      const ox = pose.moored[0] - pose.landing[0], oy = pose.moored[1] - pose.landing[1], ol = Math.hypot(ox, oy) || 1;
      return [{ pose, leaving: [ox / ol, oy / ol] as Pt }];
    });
    const out: Pt[][] = [];
    for (let i = 0; i < berths.length; i++)
      for (let j = i + 1; j < berths.length; j++) out.push(crossing(berths[i].pose.moored, berths[i].leaving, berths[j].pose.moored, berths[j].pose.out, down, crossingNudges.list));
    return out;
  });
  const crossingPoints = $derived(crossings.map((l) => l.map((q) => `${q[0]},${q[1]}`).join(' ')));

  let width = $state(0);
  let height = $state(0);
  /** log2 of the scale: 0 is native (2 m a pixel). */
  let zoom = $state(-3);
  let center = $state<Pt>([0, 0]);
  const scale = $derived(2 ** zoom);

  const marked = $derived(Object.entries(places.list).flatMap(([name, p]) => (p ? [{ name, at: p.at }] : [])));

  /** Where to look: a place by name, the middle of a few, or the whole leg. */
  function jump(to: 'rapids' | 'tri-cities' | 'muscatine' | 'leg') {
    const at = (n: string) => places.list[n as keyof typeof places.list]?.at;
    const mid = (...names: string[]): Pt | null => {
      const ps = names.map((n) => at(n) as Pt | undefined).filter((p): p is Pt => !!p);
      return ps.length ? [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length] : null;
    };
    if (to === 'leg' && line.length) {
      const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      center = [(x0 + x1) / 2, (y0 + y1) / 2];
      zoom = Math.log2(Math.min((width || innerWidth) / (x1 - x0 || 1), (height || innerHeight) / (y1 - y0 || 1)) * 0.9);
      return;
    }
    const spot = to === 'rapids' ? mid('moline chain foot', 'long reach head') : to === 'tri-cities' ? mid('davenport landing', 'mercantile') : mid('muscatine levee');
    if (spot) center = spot;
    zoom = to === 'rapids' ? -3.5 : -2.5;
  }

  /** Panning: a drag on the chart itself (the editor's line and handles take their own). */
  let drag: { x: number; y: number; c: Pt } | null = null;
  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, c: center };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    center = [drag.c[0] - (e.clientX - drag.x) / scale, drag.c[1] - (e.clientY - drag.y) / scale];
  }
  function up() {
    drag = null;
  }
  /** Zooming round the pointer: the spot under it stays put. */
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const was = scale;
    const at: Pt = [center[0] + (e.clientX - width / 2) / was, center[1] + (e.clientY - height / 2) / was];
    zoom = Math.max(-8, Math.min(1, zoom + (e.deltaY < 0 ? 0.25 : -0.25)));
    const now = 2 ** zoom;
    center = [at[0] - (e.clientX - width / 2) / now, at[1] - (e.clientY - height / 2) / now];
  }
</script>

{#snippet over()}
  <polyline {points} fill="none" stroke="#d0301e" stroke-width="4" stroke-opacity={mode === 'course' ? 0.85 : 0.3} vector-effect="non-scaling-stroke" />
  {#each crossingPoints as cp, k (k)}
    <polyline points={cp} fill="none" stroke="#1e7fd0" stroke-width="3" stroke-opacity="0.85" vector-effect="non-scaling-stroke" />
  {/each}
  {#each marked as m (m.name)}
    <circle cx={m.at[0]} cy={m.at[1]} r={5 / scale} fill={m.name.includes('chain') || m.name.includes('reach') ? '#ffd23a' : '#1e5fd0'} stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke" />
    <text x={m.at[0] + 8 / scale} y={m.at[1] + 4 / scale} font-size={13 / scale} fill="#fff" stroke="#000" stroke-width={3 / scale} paint-order="stroke">{m.name}</text>
  {/each}
{/snippet}

<div class="bench" bind:clientWidth={width} bind:clientHeight={height} role="application" aria-label="The chart" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onwheel={wheel}>
  {#if sidecar}
    <TileMap base={MAP_ROOT} tiles={sidecar.tiles} {center} {scale} children={over} />
  {:else}
    <p class="msg">{error || 'Loading the chart…'}</p>
  {/if}
</div>
{#if sidecar && line.length}
  {#key mode}
    {#if mode === 'course'}
      <NudgeEditor {line} {center} {scale} {width} {height} />
    {:else}
      <NudgeEditor lines={crossings} {center} {scale} {width} {height} store={crossingNudges} route="/__crossings" file="src/story/map/crossings.json" label="Crossing nudges" />
    {/if}
  {/key}
{/if}
<div class="jumps">
  <button onclick={() => ((mode = mode === 'course' ? 'crossings' : 'course'), mode === 'crossings' && jump('tri-cities'))}>{mode === 'course' ? 'Crossings' : 'The course'}</button>
  <button onclick={() => jump('rapids')}>The rapids</button>
  <button onclick={() => jump('tri-cities')}>Tri-Cities</button>
  <button onclick={() => jump('muscatine')}>Muscatine</button>
  <button onclick={() => jump('leg')}>Whole leg</button>
</div>

<style>
  :global(body) {
    margin: 0;
    background: #111;
    overflow: hidden;
  }
  .bench {
    position: fixed;
    inset: 0;
    cursor: grab;
    touch-action: none;
  }
  .msg {
    color: #ddd;
    font: 14px system-ui, sans-serif;
    padding: 16px;
  }
  .jumps {
    position: fixed;
    top: 8px;
    right: 8px;
    z-index: 1002;
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .jumps button {
    font: 12px system-ui, sans-serif;
    padding: 4px 8px;
  }
</style>

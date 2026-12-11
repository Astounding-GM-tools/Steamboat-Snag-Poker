<script lang="ts">
  /**
   * The river beneath the felt: the leg's map, behind everything, with the
   * Best Intentions on it at `t`. Steaming, it follows her at a leisurely
   * height, the travelled channel drawn behind her. At play (an encounter, or
   * a game on deck), it closes in on her spot, dimmed, warmed and softened so
   * the cards read over it, and she fades: the table is there now.
   *
   * It comes in with the felt lifting off it (black fading away). Without the
   * tiles (they're served apart from the game: public/maptiles in
   * development), it stays the black felt, and nothing else changes.
   */
  import { untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { draw, fade } from 'svelte/transition';
  import TileMap from './TileMap.svelte';
  import { course as forked, route, type Pt, type TravelSidecar } from './route';
  import { loadLeg, MAP_ROOT as ROOT } from './legs';
  import { voyage } from './tuning.svelte';
  import { bendLeg } from './nudges';
  import { sailLine } from './sail';
  import { berthPose, crossing, dockLength, GROWTH, TOP_SCALE, TRI_CITIES, townRoute, streamRoute, upstreamAt, flowAlong, type Berth } from './crossing';
  import { steer, STEER, type Steering } from './steer';
  import { crossingNudges, nudges } from './nudgeStore.svelte';
  import { places } from './placeStore.svelte';
  import { creepZoom } from './creep';
  import BoatTop from '../boat/BoatTop.svelte';
  import type { Built } from '../boat/boat';
  import { t as say } from '../../i18n';


  interface Props {
    leg: string;
    t: number;
    mode: 'steam' | 'play';
    /** It hits her: the map lurches too. */
    jolt?: boolean;
    /** Round the islands, the passages chosen (by island key). */
    lanes?: Record<string, 'left' | 'right'>;
    /** X marks the spot: what's been scrawled on this leg's chart, where (the leg's t), after the fact. */
    marks?: { t: number; label: string }[];
    /** Something ahead to see before she gets there (an island to choose a way round): the view leans towards it. */
    ahead?: Pt | null;
    /** What she has built so far: Bill's bare boat until the story says otherwise. */
    built?: Built;
    /** Skip held: the view stays on her rather than letting her steam across it. */
    racing?: boolean;
    /** How hard the engine's working (1: steaming upstream at her pace): she chuffs this much more, or less. */
    effort?: number;
    /**
     * She lies at a landing (its spot on the map): moored there, still, and the opening shot plays (once);
     * `onopened` when the view's come to rest on her. She stays till `cast`.
     */
    departure?: Pt | null;
    /** Moored, the view looks here instead of at her (the harbour master's office): a slow pan there, and back. */
    look?: Pt | null;
    /** Moored, and now she casts off: the view comes back to her, then she backs out, and `ondeparted` when she's under way. */
    cast?: boolean;
    ondeparted?: () => void;
    /** Moored when the map comes up: the voyage's opening shot, panning in to her (Muscatine), or just there (Davenport). */
    opening?: boolean;
    /** Taken to this landing by the story from afar (a climb called off): she's simply there, not sailed in. */
    placed?: boolean;
    /** How she lies at the landing, set by eye: turned from the reckoned berth (radians, + clockwise), and shifted (px). */
    berth?: { turn?: number; shift?: Pt } | null;
    /** Departing, the wheel turns ahead: she's about to get under way. */
    onturn?: () => void;
    /** Departing, the opening shot over: the view has come to rest on her at the landing. */
    onopened?: () => void;
    /** Set here once her course is known: a spot on the chart to the leg's t (the nearest point of her course). */
    project?: ((p: Pt) => number) | null;
    /** Titles lettered on this leg's chart, where (map px), in what words (lines by \n), how big (map px). */
    labels?: { key: string; p: Pt; text: string; size: number }[];
    /**
     * Titles still to letter, in order: 'chapter' goes in the view she's in as a table lifts (in the half
     * ahead of her), any other at the middle of the view the chart slides to next. `onletter` says where.
     */
    toLetter?: string[];
    onletter?: (key: string, p: Pt) => void;
    /** A conversation's up over the lower half: the view comes to rest with her in the open water above it. */
    talking?: boolean;
    /**
     * A job worked under way (the story's `work`): she goes slowly by its places in turn (once a key), the river kept
     * moving behind the job; held at `hold` (an index into `way`) till `release`. A new order leaves it off.
     */
    work?: { key: string; way: string[]; pause?: number; hold?: number; release: boolean } | null;
    /** Sent to a landing in town, she's made fast there (or simply put there): the story can go on. */
    onberthed?: () => void;
  }
  let { onberthed, work = null, talking = false, leg, t, mode, jolt = false, lanes = {}, marks = [], ahead = null, built = {}, racing = false, effort = 1, departure = null, look = null, cast = false, ondeparted, opening: openingShot = true, placed = false, berth = null, onturn, onopened, project = $bindable(null), labels = [], toLetter = [], onletter }: Props = $props();

  let sidecar = $state<TravelSidecar | null>(null);
  $effect(() => {
    const id = leg;
    loadLeg(id).then((s) => {
      if (leg === id) sidecar = s;
    });
  });

  /** The leg with the course's nudges in (nudges.ts): the channel bent by hand where the chart's calculation went wrong. */
  const bent = $derived(sidecar ? bendLeg(sidecar, nudges.list) : null);
  /** The channel, round the islands by the passages chosen. */
  const course = $derived(bent ? forked(route(bent.path.px[0], bent.stops), leg, bent.islands ?? [], lanes) : null);
  /** Development only (`?nudge`): the nudge overlay, to bend the course by eye. Never in a build. */
  const nudgeEditor = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('nudge') ? import('./NudgeEditor.svelte').then((m) => m.default) : null;
  const placeEditor = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('places') ? import('./PlaceEditor.svelte').then((m) => m.default) : null;



  /**
   * The way she sails: the whole leg's course, rounded, worked out once (again only when a passage
   * is chosen). She steers along it (see `boat`). No line is drawn behind her: she shows the way
   * herself. `along` turns her progress (t) into distance along it: sampled once with the line.
   */
  const SAMPLES = 2000;
  const sailed = $derived.by(() => {
    if (!course) return null;
    const line = sailLine(course.line(0, 1));
    const cum = new Float64Array(line.length);
    for (let i = 1; i < line.length; i++) cum[i] = cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const drawn = cum[line.length - 1];
    const along = new Float64Array(SAMPLES + 1);
    let prev = course.at(0).p;
    for (let i = 1; i <= SAMPLES; i++) {
      const q = course.at(i / SAMPLES).p;
      along[i] = along[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      prev = q;
    }
    // Stretched to the rounded line's length, so progress and the line agree.
    const k = along[SAMPLES] ? drawn / along[SAMPLES] : 1;
    for (let i = 0; i <= SAMPLES; i++) along[i] *= k;
    /** The point at distance `d` along the line. */
    const point = (d: number): Pt => {
      d = Math.max(0, Math.min(drawn, d));
      let lo = 0, hi = line.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < d) lo = mid;
        else hi = mid;
      }
      const f = (d - cum[lo]) / (cum[hi] - cum[lo] || 1);
      return [line[lo][0] + f * (line[hi][0] - line[lo][0]), line[lo][1] + f * (line[hi][1] - line[lo][1])];
    };
    return { drawn, along, point, line, cum };
  });
  /** A spot on the chart to the leg's t: the nearest point of her course, and how far along it that is. */
  function tAt(p: Pt): number {
    const s = sailed!;
    let best = Infinity, d = 0;
    for (let i = 1; i < s.line.length; i++) {
      const [ax, ay] = s.line[i - 1], dx = s.line[i][0] - ax, dy = s.line[i][1] - ay;
      const l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l2));
      const off = Math.hypot(p[0] - ax - u * dx, p[1] - ay - u * dy);
      if (off < best) (best = off), (d = s.cum[i - 1] + u * Math.sqrt(l2));
    }
    let lo = 0, hi = SAMPLES;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s.along[mid] < d) lo = mid;
      else hi = mid;
    }
    return (lo + (d - s.along[lo]) / (s.along[hi] - s.along[lo] || 1)) / SAMPLES;
  }
  $effect(() => {
    project = sailed ? tAt : null;
  });
  /** How far along the line a spot on the leg (t) is. */
  function distanceAt(at: number): number {
    if (!sailed) return 0;
    const x = Math.max(0, Math.min(1, at)) * SAMPLES, i = Math.floor(x);
    const { along } = sailed;
    return i >= SAMPLES ? along[SAMPLES] : along[i] + (x - i) * (along[i + 1] - along[i]);
  }
  /** How far along the line she is. */
  const distance = $derived(distanceAt(t));
  /**
   * The story's name and the chapter's, lettered on the chart itself, as the Commission lettered its towns and
   * rapids: each in the middle of a view the chart came to rest on as she steamed (`labels`, `toLetter`), and
   * there for good. A halo of paper round the letters, as map-makers keep a name readable over busy ground.
   */
  /** A label's drawing, in map pixels (it scales with the chart, as its own lettering does). */
  const LABEL_W = 2600, LABEL_H = 600;
  /** Each title's width as lettered (label units), measured once it's drawn: on a narrow screen it's shrunk to fit. */
  let labelWidths = $state<Record<string, number>>({});
  function measureLabel(node: SVGTextElement, key: string) {
    const measure = () => {
      const w = node.getBBox().width;
      if (w && labelWidths[key] !== w) labelWidths = { ...labelWidths, [key]: w };
    };
    measure();
    // (Again once the title's typeface is in: measured in a stand-in, it'd be the wrong width.)
    void document.fonts?.ready.then(measure);
  }
  /** A title's own scale on screen: the chart's, or less, so it never runs past the screen's sides (a margin kept). */
  const labelScale = (key: string) => {
    const w = labelWidths[key];
    return w && mapW ? Math.min(scale, (mapW * 0.9) / w) : scale;
  };
  /**
   * The marks on the chart, on her course where each was made: an X in two strokes, a little different
   * every time (drawn from where it is and what it says, so a reload draws the same), and the word or two by it.
   */
  const scrawled = $derived(
    sailed
      ? marks.map((m) => {
          let h = Math.round(m.t * 1e6);
          for (const ch of m.label) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
          const j = (k: number) => (((h >>> (k * 3)) & 7) - 3.5) * 0.5;
          return {
            key: `${m.t}:${m.label}`,
            p: sailed.point(distanceAt(m.t)),
            label: m.label,
            strokes: [
              `M ${-7 + j(0)} ${-6 + j(1)} Q ${j(2)} ${j(3) - 1} ${7 + j(4)} ${7 + j(5)}`,
              `M ${6 + j(6)} ${-7 + j(7)} Q ${j(8) + 1} ${j(9)} ${-6 + j(10)} ${6 + j(1)}`,
            ],
            tilt: j(5) * 2,
          };
        })
      : [],
  );

  /** A mark's layer, wide enough for its word or two; and how long after it's made the pencil comes down (the table going). */
  const MARK_W = 200;
  const MARK_DELAY_MS = 900;

  /** log2 of the scale: steaming, high enough to see the river's bends; at play, down on her. */
  const zoom = new Tween(untrack(() => (departure ? voyage.dockZoom : voyage.steamZoom)), { duration: 1100, easing: cubicInOut });
  let wasDeparting = untrack(() => !!departure);
  /** The map's been up a moment (coming in to a landing later zooms in gently; opening at one, at once). */
  let opened = false;
  $effect(() => {
    const id = setTimeout(() => (opened = true), 500);
    return () => clearTimeout(id);
  });
  /** Motion reduced: a hand is a plain stop, the view no closer as it goes on. */
  const STILL = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** When play began (a table came up), and how long the view takes to come down to the table's height. */
  let playSince = 0;
  const SETTLE_MS = 1100;
  let wasMode: Props['mode'] | null = null;
  // (Before the view's effects, so they all see it.)
  let playing = false;
  $effect.pre(() => {
    const p = mode === 'play';
    if (p && !playing) playSince = performance.now();
    playing = p;
  });
  $effect(() => {
    const at = !!departure, m = mode;
    untrack(() => {
      if (at) {
        if (!shooting && !sailing) zoom.set(voyage.dockZoom, { duration: wasDeparting || !opened ? 0 : BERTH_MS * 1.5 });
      }
      // Under way from the landing: the camera draws back slowly to the river's height.
      else if (wasDeparting) zoom.set(voyage.steamZoom, { duration: 7000 });
      else if (m === 'play') {
        if (wasMode !== 'play') zoom.set(voyage.playZoom, { duration: SETTLE_MS });
      }
      // The hand settled: back out to the river's height, gently (she's getting under way again meanwhile).
      else if (wasMode === 'play') zoom.set(voyage.steamZoom, { duration: STILL ? SETTLE_MS : voyage.backOutMs });
      else zoom.target = voyage.steamZoom;
      wasDeparting = at;
      wasMode = m;
    });
  });
  /**
   * At play on the river, the longer it goes on the closer the view comes (src/ui/map/creep.ts), towards
   * the chart's full detail and never past it. Stepped four times a second, not every frame: the steps
   * are far under a pixel, and the blurred chart under the table is repainted only then.
   */
  $effect(() => {
    if (mode !== 'play' || departure || STILL) return;
    const timer = setInterval(() => {
      // Hidden (another tab, the window minimised), nothing to repaint: it's reckoned from the clock, so it catches up.
      if (document.hidden) return;
      const s = (performance.now() - playSince - SETTLE_MS) / 1000;
      if (s > 0) zoom.set(creepZoom(s, voyage.playZoom, voyage.handZoom, voyage.closeInTail), { duration: 0 });
    }, 250);
    return () => clearInterval(timer);
  });
  /**
   * In close (at a landing) she's drawn bigger, so her wheel can be seen turning, but not as much bigger
   * as the map is (she'd fill the river): at the river's height, her usual size.
   */
  const growth = $derived(Math.max(1, 2 ** ((zoom.current - voyage.steamZoom) * GROWTH)));
  const scale = $derived(2 ** (places.view?.zoom ?? zoom.current));
  /** Her length on the screen (the top view is drawn about 260 units long). */
  const boatOnScreen = $derived(260 * voyage.boatSize * TOP_SCALE);

  /**
   * How she moves: she glides. Drawn far bigger than the map would make her, she can't follow every
   * wiggle of the channel without sliding sideways, so she steers instead: she aims at a spot on the
   * channel a good way ahead (`LOOK` boat lengths), turns towards it no tighter than her length
   * allows (`TURN_RADIUS`), and moves the way she points, as far as she's steamed. On a straight she
   * runs straight; at a bend she swings round in an arc, and she's drawn back towards her spot on the
   * channel as she goes (`PULL`), so the arc stays close to it. Should she ever stray far from her spot
   * (a reload, a race), she's set back on it.
   */
  const LOOK = 1.6;
  const TURN_RADIUS = 1.1;
  /** The size she steers as (in `boatSize` terms), however small she's drawn: wide, unhurried turns. */
  const STEER_SIZE = 1.5;
  /** Development only (`?path` in the address, or `?nudge`): her course drawn on the chart, and her spot on it. */
  const SHOW_PATH = import.meta.env.DEV && typeof location !== 'undefined' && /[?&](path|nudge)\b/.test(location.search);
  /**
   * How hard she's drawn back to her spot on the way: for every length she steams, this share of the gap
   * closes. Steering alone, as big as she's drawn, she'd swing half a length wide of the channel at a
   * bend (over a bank, or an island), and never quite come back to it.
   */
  const PULL = 2.5;
  let boat = $state<{ p: Pt; heading: number } | null>(null);
  let lastDistance = 0;
  /**
   * Off a landing, the channel starts where the departure left her, not where the chart's course
   * begins: the difference (`join`), fading out over her first `JOIN_LENGTHS` lengths of the way.
   */
  let join: Pt | null = null;
  const JOIN_LENGTHS = 6;
  $effect(() => {
    const d = distance, s = sailed;
    if (!s || departure) return;
    untrack(() => {
      // She steers as a boat of `STEER_SIZE` would, whatever size she's drawn: drawn small, she'd
      // otherwise turn as sharply as her little length allows, and dart about.
      const length = (260 * Math.max(voyage.boatSize, STEER_SIZE) * TOP_SCALE) / scale;
      const moved = d - lastDistance;
      lastDistance = d;
      const fade = (x: number) => (join ? Math.max(0, 1 - x / (JOIN_LENGTHS * length)) ** 2 : 0);
      /** Her spot on the way at distance `x`: the channel, and off a landing, where she joined it. */
      const at = (x: number): Pt => {
        const q = s.point(x), k = fade(x);
        return k ? [q[0] + join![0] * k, q[1] + join![1] * k] : q;
      };
      if (join && !fade(d)) join = null;
      /** The spot she aims for: the channel a good way ahead of where she's got to. */
      const mark = at(d + Math.sign(moved || 1) * LOOK * length);
      const there = at(d);
      if (!boat || Math.abs(moved) > 3 * length || Math.hypot(boat.p[0] - there[0], boat.p[1] - there[1]) > 1.5 * length) {
        boat = { p: there, heading: Math.atan2(mark[1] - there[1], mark[0] - there[0]) };
        return;
      }
      if (!moved) return;
      const want = Math.atan2(mark[1] - boat.p[1], mark[0] - boat.p[0]);
      const turn = ((((want - boat.heading) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      const most = Math.abs(moved) / (TURN_RADIUS * length);
      const heading = boat.heading + Math.max(-most, Math.min(most, turn));
      const step = Math.abs(moved);
      const ahead: Pt = [boat.p[0] + Math.cos(heading) * step, boat.p[1] + Math.sin(heading) * step];
      // Then drawn back towards her spot on the way, a little for every bit of way she makes.
      const k = Math.min(1, (PULL * step) / length);
      boat = { p: [ahead[0] + (there[0] - ahead[0]) * k, ahead[1] + (there[1] - ahead[1]) * k], heading };
    });
  });
  /**
   * Her heading, to the nearest quarter of a degree. Cost, not look: every change re-renders her top view
   * (some three dozen attributes, under the print filters) and she steers a hair each step, 30 times a
   * second; a quarter degree swings her bow under a tenth of a pixel, and the derived stays put till it's crossed.
   */
  const deg = $derived(boat ? Math.round((boat.heading * 180) / Math.PI * 4) / 4 : 0);

  /**
   * The chart, moved like a chart on a table: it holds still while she steams across it, and when
   * she nears the edge she's heading for, it's slid back (gently, a few seconds) so she's near the
   * opposite edge again, with the whole screen ahead of her. Any heading: north, south, east or
   * west. Racing (Skip held), or at play, the view stays on her.
   */
  /** Clear of the heading above and the buttons below (px), and a margin inside that. */
  const CLEAR_TOP = 80;
  const CLEAR_BOTTOM = 130;
  const cam = new Tween<Pt>([0, 0], { duration: 2800, easing: cubicInOut });
  let camReady = false;
  $effect(() => {
    const b = boat;
    if (!b) return;
    const follow = racing || mode === 'play' || !!departure;
    void talking;
    untrack(() => {
      // Talking (out on the river, not at a landing): her a third of the way down, clear of the caption and the
      // buttons (slid there gently; just there, the screen first coming up).
      if (talking && !departure) {
        const to: Pt = [b.p[0], b.p[1] + (innerHeight * (0.5 - 0.32)) / scale];
        if (Math.hypot(cam.target[0] - to[0], cam.target[1] - to[1]) * scale > 2) cam.set(to, { duration: camReady ? 1400 : 0 });
        camReady = true;
        return;
      }
      if (!camReady) {
        cam.set(b.p, { duration: 0 });
        camReady = true;
        return;
      }
      // Moored, the view is the shots' (the opening, a look elsewhere); casting off, it follows her again.
      if (departure && !casting) return;
      if (follow) {
        // At play the view comes down onto her spot, then keeps on it as she creeps (in steps under a pixel: no tween restarted each time).
        const settling = mode === 'play' ? Math.max(0, playSince + SETTLE_MS - performance.now()) : 0;
        if (cam.target[0] !== b.p[0] || cam.target[1] !== b.p[1]) cam.set(b.p, { duration: settling });
        return;
      }
      const W = innerWidth, H = innerHeight;
      const margin = 0.6 * boatOnScreen;
      // The open water of the screen: inside the margin, clear of the heading and the buttons.
      const x0 = margin, x1 = W - margin, y0 = CLEAR_TOP + margin, y1 = H - CLEAR_BOTTOM - margin;
      const [cx, cy] = cam.target;
      const sx = W / 2 + (b.p[0] - cx) * scale, sy = H / 2 + (b.p[1] - cy) * scale;
      const ux = Math.cos(b.heading), uy = Math.sin(b.heading);
      const leaving = (ux > 0.25 && sx > x1) || (ux < -0.25 && sx < x0) || (uy > 0.25 && sy > y1) || (uy < -0.25 && sy < y0) || sx < 0 || sx > W || sy < 0 || sy > H;
      if (!leaving) return;
      // Where she should land: from the middle of the open water, back against her heading to its edge.
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
      const reach = Math.min(Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : Infinity);
      const bx = mx - ux * reach, by = my - uy * reach;
      cam.target = [b.p[0] - (bx - W / 2) / scale, b.p[1] - (by - H / 2) / scale];
      // A title waiting for a view of its own: lettered in the middle of this one, the chart sliding in with it.
      // (The chapter's goes in as a table lifts; if it missed that, a reload just after, here.)
      const next = toLetter[0];
      if (next) onletter?.(next, [cam.target[0], cam.target[1]]);
    });
  });
  /** A table lifts and she steams on: the chapter's title, in the view she's in, in the half ahead of her. */
  let modeWas: Props['mode'] | null = null;
  $effect(() => {
    const m = mode, b = boat;
    untrack(() => {
      const lifted = modeWas === 'play' && m === 'steam';
      modeWas = m;
      if (!lifted || !b || toLetter[0] !== 'chapter') return;
      const ux = Math.cos(b.heading), uy = Math.sin(b.heading);
      onletter?.('chapter', [b.p[0] + (ux * innerWidth) / 4 / scale, b.p[1] + (uy * innerHeight) / 4 / scale]);
    });
  });
  /** How far the view leans towards what's ahead (0: on her). */
  const lean = new Tween(0, { duration: 1400, easing: cubicInOut });
  let leanTo = $state<Pt | null>(null);
  $effect(() => {
    if (ahead) leanTo = ahead;
    lean.target = ahead ? 0.65 : 0;
  });
  const center = $derived.by<Pt>(() => {
    // Development (`?places`): the view where the place editor holds it.
    if (places.view) return places.view.center;
    // Development (`?nudge`): the view held still while the course is bent, she steaming on out of it.
    if (nudges.hold) return nudges.hold;
    const [cx, cy] = cam.current, k = lean.current, a = leanTo ?? cam.current;
    return [cx + k * (a[0] - cx), cy + k * (a[1] - cy)];
  });

  /** The chart's size on screen, and a spot on the chart (map px) on the screen. */
  let mapW = $state(0);
  let mapH = $state(0);
  const onScreen = (p: Pt): Pt => [mapW / 2 + (p[0] - center[0]) * scale, mapH / 2 + (p[1] - center[1]) * scale];
  /** The boat's own layer: a square of the top view's units, room for her at any heading. */
  const BOAT_BOX = 460;
  const boatBox = $derived(BOAT_BOX * voyage.boatSize * TOP_SCALE * growth);
  const boatAt = $derived(boat ? onScreen(boat.p) : ([0, 0] as Pt));

  /**
   * Steam, as particles on one canvas over the chart, drawn thirty times a second while she steams
   * (and not at all otherwise). It lives on the chart, not on her: chuffed from her chimneys, it
   * hangs where it came out, drifts on the wind, swells and thins. Each cloudlet is one stamp of a
   * small image drawn once: about the cheapest thing a canvas does. How hard she chuffs comes from
   * how hard she's going (racing, for now; the engine later: see EXHAUST). A steamboat: steam, no
   * smoke, and no wake to speak of (the steam covers her track).
   */
  let canvas = $state<HTMLCanvasElement>();
  interface Mote {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    life: number;
    r0: number;
    r1: number;
    alpha: number;
    /** Which cloudlet: a few drawn, each its own lumpy shape. */
    shape: number;
  }
  /** How she steams, in the top view's units (her length is about 260) and seconds. */
  const EXHAUST = {
    /** The wind (units a second); the steam rides it lazily (`steamDrift`). */
    wind: [10, -14] as const,
    /**
     * Steam from the chimneys: big, portly cloudlets, cel-shaded as the cartoons drew them (flat white,
     * a flat grey shade on the side away from the light, an ink outline), in chuffs as the engine
     * breathes. Each swells out fast, then slowly, and drifts lazily off before thinning away.
     */
    steamEvery: 0.6,
    steamLife: 6,
    steamSize: [14, 70] as const,
    steamAlpha: 1,
    /** How much of the wind the steam rides. */
    steamDrift: 0.45,
  };
  /** Where the chimneys stand, from her middle in the top view's units (BoatTop: chimneys at 142, middle at 100). */
  const CHIMNEYS: Pt[] = [
    [42, -9],
    [42, 9],
  ];
  /** How many lumpy cloudlet shapes are drawn (each chuff picks one). */
  const CLOUDLETS = 5;
  type Puffs = [number, number, number][];
  /**
   * Now and then a cloudlet comes out in the shape of a suit: the white steam's are hearts and
   * diamonds (clubs and spades will be the dark wood-fired smoke's, when she burns wood). Puffs are
   * [x, y, radius] in half-widths, y down; they stand upright on the screen whatever her heading.
   */
  const SUITS: Puffs[] = [
    // A heart: two lobes, tapering to a point below.
    [[-0.19, -0.14, 0.25], [0.19, -0.14, 0.25], [0, 0.04, 0.24], [-0.12, 0.17, 0.17], [0.12, 0.17, 0.17], [0, 0.3, 0.12], [0, 0.4, 0.06]],
    // A diamond: puffs along its four edges, small at the four tips, with its middle filled.
    diamond(),
  ];
  function diamond(): Puffs {
    const tips: [number, number][] = [[0, -0.44], [0.3, 0], [0, 0.44], [-0.3, 0]];
    const puffs: Puffs = [[0, 0, 0.19], [0, -0.17, 0.13], [0, 0.17, 0.13]];
    for (let e = 0; e < 4; e++) {
      const [ax, ay] = tips[e], [bx, by] = tips[(e + 1) % 4];
      for (let k = 0; k <= 4; k++) {
        const f = k / 4;
        // Pulled in a little from the edge, so the outline runs along it; small at the tips.
        const r = 0.035 + 0.085 * Math.sin(Math.PI * f);
        puffs.push([(ax + (bx - ax) * f) * (1 - r * 1.2), (ay + (by - ay) * f) * (1 - r * 1.2), r]);
      }
    }
    return puffs;
  }
  /** One cloudlet in this many is a suit. */
  const SUIT_EVERY = 9;

  function sprite(draw: (c: CanvasRenderingContext2D, n: number) => void, n: number): HTMLCanvasElement {
    const img = document.createElement('canvas');
    img.width = img.height = n;
    draw(img.getContext('2d')!, n);
    return img;
  }
  $effect(() => {
    const cv = canvas;
    if (!cv || mode !== 'steam') {
      cv?.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
      return;
    }
    const ctx = cv.getContext('2d')!;
    /**
     * Cel-shaded cloudlets: a lumpy cluster of round puffs, an ink outline round the whole, flat white,
     * and a flat grey where the puffs turn away from the light (down and to the right).
     */
    const lumpy = (seed: number): Puffs => {
      let x = seed * 9301 + 49297;
      const rand = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
      const puffs: Puffs = [[0, 0, 0.42]];
      for (let i = 0; i < 6; i++) {
        const a = rand() * Math.PI * 2, d = 0.18 + rand() * 0.22;
        puffs.push([Math.cos(a) * d, Math.sin(a) * d * 0.8, 0.2 + rand() * 0.16]);
      }
      return puffs;
    };
    const cloudlet = (puffs: Puffs) =>
      sprite((c, n) => {
        const R = n / 2;
        const ink = 0.045;
        const disc = (ctx: CanvasRenderingContext2D, grow: number, dx = 0, dy = 0) => {
          ctx.beginPath();
          for (const [px, py, pr] of puffs) {
            ctx.moveTo(R + (px + dx) * R + (pr + grow) * R, R + (py + dy) * R);
            ctx.arc(R + (px + dx) * R, R + (py + dy) * R, (pr + grow) * R, 0, Math.PI * 2);
          }
          ctx.fill();
        };
        // The body: grey where it turns away, white where the light falls (the same puffs, nudged up-left).
        const body = document.createElement('canvas');
        body.width = body.height = n;
        const b = body.getContext('2d')!;
        b.fillStyle = '#c9c5b8';
        disc(b, 0);
        b.globalCompositeOperation = 'source-atop';
        b.fillStyle = '#fbf9f2';
        disc(b, -0.03, -0.07, -0.08);
        // The outline under it all, then the body.
        c.fillStyle = '#1d1a14';
        disc(c, ink);
        c.drawImage(body, 0, 0);
      }, 160);
    // The lumpy ones first, then the suits.
    const steam = [...Array.from({ length: CLOUDLETS }, (_, k) => cloudlet(lumpy(k + 1))), ...SUITS.map(cloudlet)];
    const motes: Mote[] = [];
    let raf = 0, last = performance.now(), steamClock = 0;
    let was: Pt | null = null;
    let drawnAt: Pt = [NaN, NaN], drawnScale = NaN, blank = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Thirty times a second while the chart holds still; every frame while it's moving (a pan, a lean,
      // a zoom), so the steam moves with the chart and doesn't judder against it.
      const view = center, zoomed = scale;
      const panning = view[0] !== drawnAt[0] || view[1] !== drawnAt[1] || zoomed !== drawnScale;
      if (!panning && now - last < 1000 / 30) return;
      drawnAt = view;
      drawnScale = zoomed;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(mapW * dpr) || cv.height !== Math.round(mapH * dpr)) {
        cv.width = Math.round(mapW * dpr);
        cv.height = Math.round(mapH * dpr);
      }
      const b = boat;
      // Units of the top view, in map px, at this zoom: the boat's (where her chimneys are), and the steam's (how big it billows, how far it drifts).
      const u = (voyage.boatSize * TOP_SCALE * growth) / scale;
      const su = (voyage.steamSize * TOP_SCALE * growth) / scale;
      // How hard she's working: chuffs come oftener, and bigger, the harder it is.
      const hard = departure ? departEffort : effort;
      const moving = !!b && !!was && Math.hypot(b.p[0] - was[0], b.p[1] - was[1]) > 0.01;
      if (b) was = b.p;
      if (b && (moving || (departure && departEffort > 0))) {
        const cos = Math.cos(b.heading), sin = Math.sin(b.heading);
        const at = ([fx, fy]: Pt): Pt => [b.p[0] + (fx * cos - fy * sin) * u, b.p[1] + (fx * sin + fy * cos) * u];
        steamClock += dt * hard;
        while (steamClock > EXHAUST.steamEvery) {
          steamClock -= EXHAUST.steamEvery * (0.8 + Math.random() * 0.4);
          const [x, y] = at(CHIMNEYS[Math.floor(Math.random() * CHIMNEYS.length)]);
          const k = EXHAUST.steamDrift;
          motes.push({ x, y, vx: (EXHAUST.wind[0] * k + (Math.random() - 0.5) * 10) * su, vy: (EXHAUST.wind[1] * k + (Math.random() - 0.5) * 10) * su, age: 0, life: EXHAUST.steamLife * (0.8 + Math.random() * 0.4), r0: EXHAUST.steamSize[0] * su, r1: EXHAUST.steamSize[1] * su * Math.sqrt(hard) * (0.8 + Math.random() * 0.4), alpha: EXHAUST.steamAlpha, shape: Math.random() < 1 / SUIT_EVERY ? CLOUDLETS + Math.floor(Math.random() * SUITS.length) : Math.floor(Math.random() * CLOUDLETS) });
        }
      }
      // Nothing in the air: cleared once, then left alone till there is.
      if (!motes.length) {
        if (!blank) ctx.clearRect(0, 0, cv.width, cv.height);
        blank = true;
        return;
      }
      blank = false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, mapW, mapH);
      for (let k = motes.length - 1; k >= 0; k--) {
        const m = motes[k];
        m.age += dt;
        if (m.age >= m.life) {
          motes.splice(k, 1);
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const f = m.age / m.life;
        // It swells out fast, then slowly.
        const grow = 1 - (1 - f) ** 3;
        const r = (m.r0 + (m.r1 - m.r0) * grow) * scale;
        const [sx, sy] = onScreen([m.x, m.y]);
        if (sx < -r || sy < -r || sx > mapW + r || sy > mapH + r) continue;
        // It holds solid, then thins in its last third (a cel drawing doesn't blur).
        ctx.globalAlpha = m.alpha * Math.min(1, (1 - f) * 3);
        ctx.drawImage(steam[m.shape], sx - r, sy - r, 2 * r, 2 * r);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });

  /**
   * The departure, from a landing: the picture fades in on her made fast bow-first at the levee, close
   * enough to see her wheel. A moment, then light puffs of steam; the wheel turns astern; she backs
   * out, swinging her stern downstream so her bow comes round upstream, drifting down a little on the
   * current; the wheel stops, then turns ahead, the steam comes up, and she's under way (`ondeparted`):
   * from there she steers up the channel as always, and the camera draws back to the river's height.
   */
  const DEPART = {
    /**
     * The opening shot, before any of it: the chart fades in as the view pans in from the west (`pan`
     * seconds, from `panFrom` map px west of her), over the land and onto the river, zooming in from
     * `openZoom` to the landing's full detail as it goes, both tapering off as it comes to rest on her.
     */
    pan: 14,
    panFrom: 1800,
    openZoom: -1,
    /**
     * Seconds from casting off (the view back on her, Willie typing how the dock fee went): the first puff,
     * a few more as the steam comes up, the wheel astern, backing out (from, to), the wheel ahead.
     */
    steam: 1,
    astern: 5,
    back: [6, 14.5] as const,
    ahead: 16,
    /** How far she backs out, and drifts down, in her lengths. */
    out: 0.7,
    drift: 0.6,
    /** The share of the backing spent pushing off the bank, before the current takes her and she comes round. */
    push: 0.45,
  };
  /** Set out from a landing: the opening shot (the felt lifts slowly). */
  const opening = untrack(() => !!departure && openingShot);
  /** The opening shot is the first berth's only (Muscatine's, a chapter's start): every berth after, in any town, she's just there. */
  let openingDue = opening;
  /** Up on her at a landing, no opening shot (Davenport): the felt lifts slowly and the view comes down to her. */
  const fadingIn = untrack(() => !!departure && !openingShot);
  /** Coming in close to her at a landing: how long the view takes (half as long again). */
  const BERTH_MS = 3200;
  let berthRaf = 0;
  /**
   * Across from one berth to another (the Tri-Cities' landings), steered as a boat is (steer.ts): off the berth
   * stern first (the current setting her down as she backs), her bow coming round in the stream; along the way bow
   * first, at a steady paddle, turning only as she can with way on her, about a pivot forward of her middle, her bow
   * laid into the current; and in to the next berth bow first; or up to an anchorage, where she lets go and the
   * current swings her round her anchor, about her bow, to ride bow upstream. Never slid sideways or backwards. The way across is by the town's nodes, or reckoned (crossing.ts);
   * her motion is worked out ahead, so the same way is always the same crossing. The view goes with her.
   */
  /** Sailing across town: the view stays in close and goes with her (drawing back and coming in again is a chapter's opening shot's). */
  let sailing = false;
  function sailTo(a: { p: Pt; heading: number }, aOut: Pt, b: { p: Pt; heading: number }, bOut: Pt, down: Pt, route: Pt[] | null | undefined, steering: Steering, done?: () => void) {
    cancelAnimationFrame(berthRaf);
    // (The way across: by the town's nodes, or reckoned; bent by the crossings' own nudges where it would cut over land.)
    const way = route ?? crossing(a.p, aOut, b.p, bOut, down, crossingNudges.list);
    // (The current runs down the river's centreline: her course's, the other way.)
    const frames = steer(way, a, b, sailed ? flowAlong(sailed.line, way) : down, steering);
    const ms = (frames.length - 1) * STEER.dt * 1000;
    sailing = true;
    zoom.set(voyage.dockZoom, { duration: 800, easing: cubicInOut });
    const t0 = performance.now();
    const frame = (now: number) => {
      // (A frame's time can come in a hair before the start.)
      const f = Math.max(0, Math.min(frames.length - 1, (now - t0) / 1000 / STEER.dt));
      const [i, k] = [Math.floor(f), f - Math.floor(f)];
      const [x, y] = [frames[i], frames[Math.min(frames.length - 1, i + 1)]];
      const p: Pt = [x.p[0] + (y.p[0] - x.p[0]) * k, x.p[1] + (y.p[1] - x.p[1]) * k];
      boat = { p, heading: x.heading + Math.atan2(Math.sin(y.heading - x.heading), Math.cos(y.heading - x.heading)) * k };
      departWheel = x.wheel;
      departEffort = x.effort;
      cam.set(p, { duration: 0 });
      if (now - t0 < ms) berthRaf = requestAnimationFrame(frame);
      else {
        (departWheel = 'still'), (departEffort = 0), (sailing = false);
        done?.();
      }
    };
    berthRaf = requestAnimationFrame(frame);
  }

  /**
   * At work under way (a job's `work`): slowly, at a working boat's pace, by its places in turn from wherever she is
   * (each a berth as she'd lie there, or a part of town: a spot on her course, bow upstream), waiting at the hold till
   * the job's far enough along; and stopped at the last, out in the stream. Off her berth now: the next order sails
   * her from where she is. Any other sailing leaves the work off where it's got to.
   */
  const WORK_PACE = 24;
  /** The work begun (by its key: once each); a count bumped by every other sailing, which leaves the work off. */
  let worked: string | null = null;
  let workRun = 0;
  /** Her work's taken her off her berth: the next order sails her from the stream, not from the landing. */
  let adrift = false;
  /** The landing she was last sent to, as last seen (none: tied up nowhere). */
  let seenLanding: Pt | null = null;
  /** Waiting at the work's hold: go on (called when the job's far enough along). */
  let held: (() => void) | null = null;
  /** The work under way, and the leg of it she's on (none: done, or left off). */
  let working: { w: NonNullable<typeof work>; i: number } | null = null;
  /**
   * Her work from where she is: at its working pace, or (`pace` null: the job over, won or lost) at her own, steaming
   * on to the end of it.
   */
  function goToWork(w: NonNullable<typeof work>, pace: number | null = WORK_PACE) {
    const s = sailed;
    if (!s || !boat) return;
    const run = ++workRun;
    held = null;
    adrift = true;
    const length = dockLength(voyage.boatSize, voyage.steamZoom, voyage.dockZoom);
    const start = s.point(0), ahead = s.point(length);
    const up = Math.atan2(ahead[1] - start[1], ahead[0] - start[0]);
    // How she lies as each leg begins: at a landing she backs off it, at anchor she weighs it, else she's in the stream.
    const at0 = pose && Math.hypot(boat.p[0] - pose.moored[0], boat.p[1] - pose.moored[1]) < 2 ? pose : null;
    let lay: Steering['start'] = at0 ? (at0.anchored ? 'anchor' : 'berth') : 'under way';
    /** The landing she's leaving, if she lies at one (from one landing to another, she goes the town's way between). */
    let from: Pt | null = at0 ? at0.landing : null;
    const leg = (i: number) => {
      if (run !== workRun || !boat) return;
      if (i >= w.way.length) return void (working = null);
      working = { w, i };
      const place = places.list[w.way[i] as keyof typeof places.list];
      if (!place) return leg(i + 1);
      const at = place.at as Pt;
      // A part of town (a node on her course): out in the stream there, bow upstream. A landing: as she'd lie at it.
      const node = Object.keys(TRI_CITIES.nodes).includes(w.way[i]);
      const anchored = (TRI_CITIES.anchored ?? []).includes(w.way[i]);
      const lies = berthPose(at, up, s.line, length, place as { turn?: number; shift?: Pt });
      const shift = (place as { shift?: Pt }).shift ?? [0, 0];
      const to = node ? { p: at, heading: upstreamAt(s.line, at) } : anchored ? { p: [at[0] + shift[0], at[1] + shift[1]] as Pt, heading: upstreamAt(s.line, at) + ((place as { turn?: number }).turn ?? 0) } : { p: lies.moored, heading: lies.into };
      // (Landing to landing: the town's own way, a ferry's crossing straight over, say; else onto her course and along.)
      const town = from && !node ? townWay(from, at, up, start, length) : null;
      const way = town ?? (node ? streamRoute(s.line, boat.p, { moored: at, out: [0, 0] }, crossingNudges.list) : streamRoute(s.line, boat.p, { moored: to.p, out: lies.out }, crossingNudges.list));
      const next = () => {
        if (run !== workRun) return;
        lay = node ? 'under way' : anchored ? 'anchor' : 'berth';
        from = node ? null : at;
        // (The hold: there till the job's far enough along, or done.)
        if (w.hold === i && untrack(() => work?.key === w.key && !work.release)) held = () => leg(i + 1);
        else leg(i + 1);
      };
      sailTo({ ...boat }, [0, 0], to, lies.out, [-Math.cos(up), -Math.sin(up)], way, { start: lay, anchorAt: anchored, length, pace: pace ?? undefined }, next);
    };
    working = { w, i: 0 };
    // (A moment where she lies first, if the job says: loading the stock, say.)
    if (w.pause && pace) setTimeout(() => leg(0), w.pause * 1000);
    else leg(0);
  }
  // A job worked under way: begun once (after any sailing to its landing), and let go on from its hold when the job's far enough along.
  $effect(() => {
    const w = work, s = sailed, b = boat;
    if (!w || !s || !b || worked === w.key) return;
    worked = w.key;
    // (A frame on, so any sailing to the job's landing, ordered with it, is under way first; and once she's there.)
    const waitFor = () => (sailing ? requestAnimationFrame(waitFor) : goToWork(w));
    requestAnimationFrame(waitFor);
  });
  $effect(() => {
    const w = work;
    untrack(() => {
      // The job over (won or lost): she powers up, and steams on to the end of her work at her own pace.
      if (!w && working) {
        const { w: was, i } = working;
        working = null;
        return goToWork({ ...was, way: was.way.slice(i), hold: undefined, pause: undefined }, null);
      }
      // Far enough along: on from the hold.
      if (w?.release && held) {
        const h = held;
        held = null;
        h();
      }
    });
  });
  /**
   * The way between two of a town's places (crossing.ts), if both are in it: each place's berth worked out as
   * she'd lie there, and her course through the town, joined and left in the way she's going.
   */
  function townWay(fromAt: Pt, toAt: Pt, up: number, start: Pt, length: number): Pt[] | null {
    const s = sailed;
    if (!s) return null;
    const named = (q: Pt) => Object.entries(places.list).find(([, v]) => v && v.at[0] === q[0] && v.at[1] === q[1])?.[0];
    const [from, to] = [named(fromAt), named(toAt)];
    if (!from || !to) return null;
    const berths: Record<string, Berth> = {};
    const town = TRI_CITIES;
    for (const name of [...Object.values(town.nodes).flat(), ...(town.links ?? []).flat()]) {
      const p = places.list[name as keyof typeof places.list];
      if (!p) continue;
      const pose = berthPose(p.at as Pt, up, s.line, length, p as { turn?: number; shift?: Pt });
      // (At anchor: right at the spot, as she lies there.)
      berths[name] = (town.anchored ?? []).includes(name) ? { ...pose, moored: [(p.at as Pt)[0] + ((p as { shift?: Pt }).shift?.[0] ?? 0), (p.at as Pt)[1] + ((p as { shift?: Pt }).shift?.[1] ?? 0)] } : pose;
    }
    return townRoute(town, from, to, berths, s.line, [-Math.cos(up), -Math.sin(up)], crossingNudges.list);
  }
  let departEffort = $state(0);
  let departWheel = $state<'ahead' | 'astern' | 'still'>('still');
  /** The old film's scratches and specks, over the fade-in, gone once the picture's settled. */
  let oldFilm = $state(false);
  /** Seconds the view takes to look elsewhere from her moorings, and back: unhurried, a walk into town. */
  const LOOK_S = 9;
  /** How she lies at the landing, and the way she'll come round: worked out once she's moored. */
  let pose: { landing: Pt; moored: Pt; into: number; swing: number; off: Pt; down: Pt; anchored: boolean } | null = null;
  /** The opening shot under way (its zoom isn't to be snapped back), and done (the view is free to look about). */
  let shooting = false;
  let shot = $state(false);
  /** Casting off: from here the view follows her again. */
  let casting = false;
  const ease = (f: number) => f * f * (3 - 2 * f);

  // Moored at the landing: she lies bow-first on the bank, still; the opening shot pans and zooms in to her.
  $effect(() => {
    const landing = departure, s = sailed;
    // (The landing as last seen here: at work, she's off it, but still on the story's books there till the job's done;
    // only a new order, a landing named afresh, sails her.)
    const seen = seenLanding;
    seenLanding = landing;
    if (!landing || !s) return;
    const again = !!seen && seen[0] === landing[0] && seen[1] === landing[1];
    if (pose && (adrift ? again : pose.landing[0] === landing[0] && pose.landing[1] === landing[1])) return;
    // Her length on the map, as she's drawn at the landing (in close, she's shorter on the map than at the river's height).
    const length = dockLength(voyage.boatSize, voyage.steamZoom, voyage.dockZoom);
    // Her bow on the bank, and the current dragging her stern downstream: she lies out from the landing
    // towards the channel, angled down the river (crossing.ts: the same for the nudge bench's crossings).
    const start = s.point(0);
    const ahead = s.point(length);
    const up = Math.atan2(ahead[1] - start[1], ahead[0] - start[0]);
    const ux = Math.cos(up), uy = Math.sin(up);
    const lies = berthPose(landing, up, s.line, length, berth);
    const [nx, ny] = lies.out;
    // At anchor (out in the stream, not alongside): right there, bow upstream into the current (turned as set by eye).
    const anchoredHere = (TRI_CITIES.anchored ?? []).some((n) => {
      const p = places.list[n as keyof typeof places.list];
      return !!p && p.at[0] === landing[0] && p.at[1] === landing[1];
    });
    const shiftBy = berth?.shift ?? [0, 0];
    const moored: Pt = anchoredHere ? [landing[0] + shiftBy[0], landing[1] + shiftBy[1]] : lies.moored;
    const into = anchoredHere ? upstreamAt(s.line, landing) + (berth?.turn ?? 0) : lies.into;
    // Coming round: the stern swings downstream, so the bow turns the short way past the bank's normal.
    const swing = ((((up - into) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    /** Off the levee, and down the river: she backs out over the backing, and drifts down until the wheel turns ahead. */
    const off: Pt = [nx * DEPART.out * length, ny * DEPART.out * length];
    const down: Pt = [-Math.cos(up) * DEPART.drift * length, -Math.sin(up) * DEPART.drift * length];
    /** Where she lay before (moored elsewhere in the same town): she sails across from there. */
    const was = pose;
    pose = { landing, moored, into, swing, off, down, anchored: anchoredHere };
    // (The opening shot, if it's still to be played: this berth's, then never again.)
    const shotHere = openingDue;
    openingDue = false;
    /** Where the opening pan starts: due west of her, inland (the chart's x runs east). */
    const panFrom: Pt = [moored[0] - DEPART.panFrom, moored[1]];
    /** The opening's easing: it tapers off, coming to rest gently. */
    const settle = (f: number) => 1 - (1 - f) ** 3;
    untrack(() => {
      // Ordered to a landing (from another, or from the stream where she lay), she's steered into her berth, the
      // view with her. (Taken there by the story from afar, back down from the rapids: she's simply there.)
      const from = !shotHere && boat && !untrack(() => placed) ? { ...boat } : null;
      // (Ordered elsewhere: any work under way is left off where it's got to, and she sails on from there.)
      const fromStream = adrift;
      workRun++;
      held = null;
      working = null;
      adrift = false;
      departEffort = 0;
      departWheel = 'still';
      // From one berth to another (across, down on the current and back up along the bank), or in off the river.
      const sailing = !!from;
      if (from && was && !fromStream) {
        const ox = was.moored[0] - was.landing[0], oy = was.moored[1] - was.landing[1], ol = Math.hypot(ox, oy) || 1;
        sailTo(from, [ox / ol, oy / ol], { p: moored, heading: into }, [nx, ny], [-ux, -uy], townWay(was.landing, landing, up, start, length), { start: was.anchored ? 'anchor' : 'berth', anchorAt: anchoredHere, length }, () => onberthed?.());
      } else if (from) sailTo(from, [0, 0], { p: moored, heading: into }, [nx, ny], [-ux, -uy], streamRoute(s.line, from.p, { moored, out: [nx, ny] }, crossingNudges.list), { start: 'under way', anchorAt: anchoredHere, length }, () => onberthed?.());
      else {
        boat = { p: moored, heading: into };
        onberthed?.();
      }
      // Up on her at the landing: just there, as the chart fades in (the pan and zoom are a chapter's opening shot's).
      if (!from && fadingIn) zoom.set(voyage.dockZoom, { duration: 0 });
      if (!shotHere) {
        shot = true;
        // (Sailing, the view goes with her, frame by frame.)
        if (!sailing) cam.set(moored, { duration: 0 });
        onopened?.();
        return;
      }
      shooting = true;
      oldFilm = true;
      cam.set(panFrom, { duration: 0 });
      // From further out, in to the landing's full detail as the view pans.
      zoom.set(DEPART.openZoom, { duration: 0 });
      zoom.set(voyage.dockZoom, { duration: DEPART.pan * 1000, easing: (f: number) => 1 - (1 - f) ** 2 });
    });
    if (!shotHere) return;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      if (t > 4.5) oldFilm = false;
      const f = settle(Math.min(1, t / DEPART.pan));
      cam.set([panFrom[0] + (moored[0] - panFrom[0]) * f, panFrom[1] + (moored[1] - panFrom[1]) * f], { duration: 0 });
      if (t < DEPART.pan) {
        shotRaf = requestAnimationFrame(frame);
        return;
      }
      shooting = false;
      shot = true;
      untrack(() => onopened?.());
    };
    shotRaf = requestAnimationFrame(frame);
    // (No cleanup here: the effect re-runs when the course is rebuilt, and that mustn't stop the shot halfway.)
  });

  // Moored, looking elsewhere (the harbour master's office) or back at her: a slow pan, as if on foot.
  $effect(() => {
    const at = look, ready = shot;
    if (!departure || !ready || casting || !pose) return;
    untrack(() => cam.set(at ?? pose!.moored, { duration: LOOK_S * 1000, easing: cubicInOut }));
  });

  // Casting off: the view comes back to her if it's elsewhere, then the steam comes up, the wheel turns
  // astern, she backs out, comes round, drifts down a little, the wheel turns ahead, and she's under way.
  $effect(() => {
    if (!cast || !departure || !shot || !pose || casting) return;
    const p = pose, s = sailed;
    if (!s) return;
    casting = true;
    const [cx, cy] = cam.target;
    const away = Math.hypot(cx - p.moored[0], cy - p.moored[1]) > 1;
    if (away) cam.set(p.moored, { duration: LOOK_S * 1000, easing: cubicInOut });
    const t0 = performance.now() + (away ? LOOK_S * 1000 : 0);
    let done = false, turned = false;
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      if (t < 0) {
        castRaf = requestAnimationFrame(frame);
        return;
      }
      if (t >= DEPART.ahead && !turned) {
        turned = true;
        untrack(() => onturn?.());
      }
      // (One puff to begin with, a few more as the steam comes up, then the steady working steam of backing out.)
      departEffort = t < DEPART.steam ? 0 : t < DEPART.steam + 0.8 ? 0.8 : t < DEPART.astern ? 0.3 : t < DEPART.back[1] ? 0.35 : t < DEPART.ahead ? 0.2 : 1.1;
      departWheel = t < DEPART.astern ? 'still' : t < DEPART.back[1] ? 'astern' : t < DEPART.ahead ? 'still' : 'ahead';
      const clamp = (x: number) => Math.max(0, Math.min(1, x));
      const span = DEPART.back[1] - DEPART.back[0];
      // First she pushes off the bank, straight back along her length (quick, then easing off)...
      const pushed = 1 - (1 - clamp((t - DEPART.back[0]) / (span * DEPART.push))) ** 2;
      // ...then, clear of it, the current takes her: she drifts down as she comes round, until she's driving ahead.
      const turning = DEPART.back[0] + span * DEPART.push * 0.7;
      const drifted = ease(clamp((t - turning) / (DEPART.ahead + 0.6 - turning)));
      const swung = ease(clamp((t - turning) / (DEPART.back[1] - turning)));
      boat = {
        p: [p.moored[0] + p.off[0] * pushed + p.down[0] * drifted, p.moored[1] + p.off[1] * pushed + p.down[1] * drifted],
        heading: p.into + p.swing * swung,
      };
      if (t >= DEPART.ahead + 0.6 && !done) {
        done = true;
        lastDistance = 0;
        // The way on starts here, where she is: it joins the channel over her first few lengths.
        const o = s.point(0);
        join = [boat!.p[0] - o[0], boat!.p[1] - o[1]];
        // Under way, the berth's behind her: coming back to the same one (Davenport, a climb called off) is an arrival again.
        pose = null;
        untrack(() => ondeparted?.());
        return;
      }
      castRaf = requestAnimationFrame(frame);
    };
    castRaf = requestAnimationFrame(frame);
    // (No cleanup here either: once she's casting off, she goes, whatever re-runs the effect.)
  });
  // The shot's and the casting off's frames, stopped only when the map goes.
  let shotRaf = 0, castRaf = 0;
  $effect(() => () => {
    cancelAnimationFrame(shotRaf);
    cancelAnimationFrame(castRaf);
  });
</script>

<!-- Development (`?path`): the course she steers by, drawn on the chart. -->
{#snippet coursePath()}
  {#if sailed}
    <polyline points={sailed.line.map((q) => `${q[0]},${q[1]}`).join(' ')} fill="none" stroke="#d0301e" stroke-width="2" vector-effect="non-scaling-stroke" />
    {#if boat}<circle cx={sailed.point(distance)[0]} cy={sailed.point(distance)[1]} r={4 / scale} fill="#d0301e" />{/if}
  {/if}
{/snippet}

<div class="backdrop" class:opening class:fading={fadingIn} class:play={mode === 'play'} class:jolt aria-hidden="true">
  {#if sidecar && boat}
    <div class="map" bind:clientWidth={mapW} bind:clientHeight={mapH}>
      <TileMap base={ROOT} tiles={sidecar.tiles} {center} {scale} children={SHOW_PATH ? coursePath : undefined} />
      <!--
        What's on the chart, each in a small layer of its own, placed by a transform: their smoke and
        bobbing repaint only themselves, not a drawing the size of the screen.
      -->
      {#each scrawled as m (m.key)}
        {@const [x, y] = onScreen(m.p)}
        <!-- X marks the spot, in Willie's hand: drawn after the fact (on the chart as it's made; a reload just has it there). -->
        <svg class="mark scrawl" viewBox="-12 -12 {MARK_W} 24" width={MARK_W} height="24" style:transform="translate3d({x - 12}px, {y - 12}px, 0)">
          <path d={m.strokes[0]} in:draw={{ duration: 260, delay: MARK_DELAY_MS }} />
          <path d={m.strokes[1]} in:draw={{ duration: 260, delay: MARK_DELAY_MS + 340 }} />
          <text x="13" y="5" transform="rotate({m.tilt} 13 0)" in:fade={{ duration: 500, delay: MARK_DELAY_MS + 700 }}>{m.label}</text>
        </svg>
      {/each}
      {#each labels as l (l.key)}
        {@const [x, y] = onScreen(l.p)}
        {@const lines = l.text.split('\n')}
        <!-- The story's name, or the chapter's, in the chart's own ink: a layer of its own, scaled and turned with it. -->
        <svg class="mark chart-label" viewBox="{-LABEL_W / 2} {-LABEL_H / 2} {LABEL_W} {LABEL_H}" width={LABEL_W} height={LABEL_H} style:transform="translate3d({x - LABEL_W / 2}px, {y - LABEL_H / 2}px, 0) scale({labelScale(l.key)})">
          <!-- (Its lines centred on its place, a line apart.) -->
          <text x="0" y={l.size * (0.35 - ((lines.length - 1) * 1.05) / 2)} text-anchor="middle" font-size={l.size} stroke-width={l.size * 0.16} use:measureLabel={l.key}>
            {#each lines as line, i (i)}<tspan x="0" dy={i ? l.size * 1.05 : 0}>{line}</tspan>{/each}
          </text>
        </svg>
      {/each}
      <!-- The Best Intentions from above (src/ui/boat): she turns to any heading, never flips -->
      <svg class="mark boat" viewBox="{-BOAT_BOX / 2} {-BOAT_BOX / 2} {BOAT_BOX} {BOAT_BOX}" width={boatBox} height={boatBox} style:transform="translate3d({boatAt[0] - boatBox / 2}px, {boatAt[1] - boatBox / 2}px, 0)">
        <BoatTop {built} heading={deg} printed paddle={departure ? departWheel : 'still'} />
      </svg>
      <!-- Steam (particles), over her: it billows out of her chimneys, on top of everything -->
      <canvas class="exhaust" bind:this={canvas} style:width="{mapW}px" style:height="{mapH}px"></canvas>
    </div>
  {/if}
  <!-- The old film, over the opening fade-in: scratches and specks, gone once the picture's settled -->
  {#if oldFilm}<div class="old-film"></div>{/if}
  <!-- The projector's lamp: bright in the middle, falling away to black at the edges, so the chart's own edges never show hard. -->
  <div class="lamp"></div>
  <!-- The felt: black over the map, lifted off it as she sets out. -->
  <div class="felt"></div>
</div>
{#if nudgeEditor && sailed}
  {#await nudgeEditor then NudgeEditor}<NudgeEditor line={sailed.line} {center} {scale} width={mapW} height={mapH} />{/await}
{/if}
{#if placeEditor}
  {#await placeEditor then PlaceEditor}<PlaceEditor {center} zoom={places.view?.zoom ?? zoom.current} {scale} width={mapW} height={mapH} />{/await}
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: #000;
  }
  /* Off the chart is the dark of the table it lies on. */
  .map :global(.map) {
    background: transparent;
  }
  .map {
    position: absolute;
    inset: 0;
    transition: filter 1.1s ease;
  }
  /* At play: dimmed, warmed towards sepia, softened, and darker where the cards lie. */
  .play .map {
    filter: brightness(0.5) sepia(0.55) contrast(0.9) blur(1.2px);
  }
  .backdrop::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 70% 60% at 50% 55%, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.15) 75%, transparent);
    opacity: 0;
    transition: opacity 1.1s ease;
  }
  .play::after {
    opacity: 1;
  }
  .lamp {
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 75% 70% at 50% 50%, transparent 30%, rgba(0, 0, 0, 0.45) 60%, rgba(0, 0, 0, 0.85) 85%, #000 100%);
  }
  .felt {
    position: absolute;
    inset: 0;
    background: #000;
    animation: lift 1.8s ease-in 0.5s both;
  }
  /* The opening shot: the chart comes up out of the black slowly, as the view pans in. */
  .opening .felt {
    animation: lift 10s ease-in-out 0.3s both;
  }
  /* Up on her at a landing (Davenport): a slower lift, as the view comes down to her. */
  .fading .felt {
    animation: lift 4s ease-in-out 0.3s both;
  }
  @keyframes lift {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
  .jolt .map {
    animation: jolt 0.55s ease-out;
  }
  @keyframes jolt {
    12% {
      transform: translate(-18px, 12px) rotate(-1.2deg) scale(1.03);
    }
    30% {
      transform: translate(12px, -8px) rotate(0.9deg) scale(1.02);
    }
    55% {
      transform: translate(-6px, 3px) rotate(-0.4deg);
    }
  }
  .exhaust {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
  }
  .play .exhaust {
    opacity: 0;
  }
  /* The old film: grain and scratches jittering over the fade-in (only then: it's a whole-screen repaint). */
  .old-film {
    position: absolute;
    inset: -10%;
    z-index: 2;
    pointer-events: none;
    background:
      linear-gradient(90deg, transparent 31.8%, rgba(255, 255, 255, 0.12) 32%, transparent 32.2%),
      linear-gradient(90deg, transparent 77.9%, rgba(0, 0, 0, 0.35) 78%, transparent 78.15%),
      url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>");
    opacity: 0.3;
    animation:
      old-film-jitter 0.25s steps(3) infinite,
      old-film-out 1.5s ease-in 3s forwards;
  }
  @keyframes old-film-jitter {
    0% {
      background-position: 0 0, 0 0, 0 0;
    }
    33% {
      background-position: 18vw 0, -9vw 0, -40px 25px;
    }
    66% {
      background-position: -12vw 0, 25vw 0, 30px -45px;
    }
  }
  @keyframes old-film-out {
    to {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .old-film {
      display: none;
    }
  }
  /* A mark on the chart: a small layer of its own, moved by the compositor. */
  .mark {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
    pointer-events: none;
    will-change: transform;
  }
  .boat {
    transition: opacity 0.8s ease;
  }
  /* The story's name and the chapter's: the cartographer's ink, haloed in paper so the hatching under it can't swallow it. */
  .chart-label {
    transform-origin: center;
    opacity: 0.92;
  }
  .chart-label text {
    font-family: var(--title-font);
    letter-spacing: 0.04em;
    fill: #1d1813;
    stroke: #e8e2d2;
    stroke-linejoin: round;
    paint-order: stroke;
  }
  /* Willie's pencil on the chart: an X, and a word or two by it. */
  .scrawl path {
    fill: none;
    stroke: #5b1a0e;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
  .scrawl text {
    font-family: 'Bradley Hand', 'Noteworthy', 'Segoe Print', var(--body-font);
    font-size: 16px;
    font-weight: 700;
    fill: #5b1a0e;
    stroke: rgba(244, 236, 216, 0.85);
    stroke-width: 3px;
    stroke-linejoin: round;
    paint-order: stroke;
  }
  .play .boat {
    opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .felt,
    .jolt .map {
      animation: none;
    }
    .felt {
      opacity: 0;
    }
  }
</style>

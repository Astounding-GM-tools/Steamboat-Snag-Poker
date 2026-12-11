<script lang="ts">
  import RestartStory from './RestartStory.svelte';
  import { untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { CLIMB_STAGES } from '../story/chapters/03_rapids';
  import {
    BOAT,
    DOCK_FEE,
    ITEMS,
    bingoOver,
    bingoTable,
    holdSize,
    canDeal,
    closeDeal,
    dealBalance,
    type Deal,
    type GoodId,
    controlToday,
    chooseLane,
    meetDebris,
    driftOnRiver,
    meetOnRiver,
    passIsland,
    setPieceDue,
    laneCrateFlag,
    laneCratesNow,
    writeLog,
    markChart,
    buy,
    canBuy,
    skipStep,
    itemPrice,
    canCastOff,
    castOff,
    choose,
    closeMenu,
    crewMood,
    inMood,
    mended,
    closingLines,
    currentStep,
    goTo,
    handDone,
    hubOptions,
    leaveEncounter,
    lostAtThisShowdown,
    mySeatAt,
    newJourney,
    playEncounter,
    passEvening,
    proceed,
    pushAgain,
    setRehire,
    setStation,
    turnBack,
    snagDef,
    wonWithTrips,
    type JourneyState,
    type StoryLine,
  } from '../story/mechanics';
  import { friends, seatOf, type Action, type TableSession } from '../engine';
  import { t } from '../i18n';
  import { capital } from '../story/lines';
  import { RIVER, RIVER_NEWS, RIVER_START, RIVER_TALK } from '../story/river';
  import { roundScript } from '../story/mechanics/script';
  import BoatScene from './BoatScene.svelte';
  import RiverBackdrop from './map/RiverBackdrop.svelte';
  import { placeOf } from './map/placeStore.svelte';
  import { voyage } from './map/tuning.svelte';
  import { loadLeg } from './map/legs';
  import { creepRoom, nextOnRiver } from '../story/mechanics/stream';
  import { REAL_PACE_PX, crept } from './map/creep';
  import { crateAnteFor, crateAt, crateWorth, debrisAffordable, debrisAt, debrisRecord, debrisStep, type Debris } from '../story/characters/debris';
  import TypedLine from './TypedLine.svelte';
  import LogView from './LogView.svelte';
  import Exchange from './shops/Exchange.svelte';
  import Diner from './shops/Diner.svelte';
  import Chandlery from './shops/Chandlery.svelte';
  import FrontPage from './shops/FrontPage.svelte';
  import JobBoard from './shops/JobBoard.svelte';
  import { CHOICE_RECORDS, climbRecord, DOCK_FEE_FLAG, ENCOUNTER_MARKS, ENCOUNTER_RECORDS, SMOOTH_RUN, UNDER_WAY_AGAIN, LEAVING_MUSCATINE, castOffRecord, debrisMark, firstCrateRecord, islandRecord, leftMuscatine, tradeRecord } from '../story/log';
  import { DOCK_FEE_AMOUNT } from '../story/numbers';
  import { islandKey, pointAlong, route, sides, type Island, type Pt, type TravelSidecar } from './map/route';
  import { heavy } from './heavy';
  import ShipPage from './ShipPage.svelte';
  import Speech, { autoMs, type SpeechLine } from './Speech.svelte';
  import CostStack from './CostStack.svelte';
  import Table, { type TableView } from './Table.svelte';
  import Conversation from './Conversation.svelte';
  import { called, snagTitle, tagName } from './format';
  import Bingo from './bingo/Bingo.svelte';
  import { loadJourney, saveJourney } from './storage';
  import { musicAt } from './music/playlist';
  import { playHere } from './music/player.svelte';
  import NowPlaying from './music/NowPlaying.svelte';
  import { bigHand, setWhere, track } from '../report';

  /**
   * The story (Steamboat to St. Louis): the voyage's steps one after another
   * (src/story/mechanics plays them, src/story/chapters says what they are).
   * A caption is a title card to read; the morning council is the crew's
   * advice and the landing's trader; an encounter is played at the table, and
   * what came of it is read after. The voyage is saved at every step.
   */
  let { onmenu, onrestart, fresh = false }: { onmenu: () => void; onrestart?: () => void; fresh?: boolean } = $props();
  /** The buttons under the chart (in town, under way), and how to press a held one let go too soon (as at the table). */
  let dockEl = $state<HTMLElement | undefined>();
  let steamDockEl = $state<HTMLElement | undefined>();
  let holdHint = $state<string | null>(null);
  $effect(() => {
    const rows = [dockEl, steamDockEl];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const short = (e: Event) => {
      holdHint = t('hold.hint', { action: (e as CustomEvent<string>).detail });
      clearTimeout(timer);
      timer = setTimeout(() => (holdHint = null), 3200);
    };
    for (const row of rows) row?.addEventListener('holdshort', short);
    return () => {
      for (const row of rows) row?.removeEventListener('holdshort', short);
      clearTimeout(timer);
    };
  });
  /** The credits' Start again: asking first. */
  let confirmRestart = $state(false);

  // (A save from before snags were kept one of each is put right as it opens.)
  let journey = $state.raw<JourneyState>(
    untrack(() => {
      const saved = !fresh && loadJourney();
      return saved ? mended(saved, RIVER) : newJourney(Date.now() >>> 0, RIVER, RIVER_START);
    }),
  );
  $effect(() => {
    const j = journey;
    untrack(() => saveJourney(j));
  });

  const step = $derived(currentStep(journey, RIVER));
  const enc = $derived(journey.encounter);

  // Progress events (report.ts: anonymous counts, the live site only). The gauges with each: the day count (behind
  // the scenes only), the purse, the coal, the crew's Power.
  const gauges = (j: JourneyState) => ({ day: j.mornings, purse: j.purse, coal: j.coal, power: j.strength });
  /** Where the story is, for a choice's event: the table's, or the conversation's. */
  const at = () => enc?.def.id ?? (step?.type === 'talk' ? step.talk : step?.type);
  // A new voyage begun (not one picked up again).
  untrack(() => fresh || !loadJourney()) && track('story start', [], gauges(untrack(() => journey)));
  // A big hand laid at the showdown (four of a kind or better: the straight flush, and the royal one, by name).
  let bigDone = '';
  $effect(() => {
    const e = journey.encounter;
    const hand = e?.session.round?.result?.hands[mySeatAt(e)];
    const name = bigHand(hand);
    if (!e || !hand || !name) return;
    const key = `${e.def.id}:${journey.mornings}:${journey.step}:${e.session.hand}:${hand.score}`;
    if (key === bigDone) return;
    bigDone = key;
    untrack(() => track('big hand', [name, e.def.id], gauges(journey)));
  });
  // A place reached (not the one the voyage was picked up in), and the chapter's end.
  let placeWas = untrack(() => journey.place);
  $effect(() => {
    const place = journey.place;
    if (place === placeWas) return;
    placeWas = place;
    untrack(() => track('arrive', [place], gauges(journey)));
  });
  let ended = untrack(() => !!journey.done);
  $effect(() => {
    if (!journey.done || ended) return;
    ended = true;
    untrack(() => track('chapter end', [], gauges(journey)));
  });
  /** An option taken in town (not a list opened): which, and the time of day. */
  function order(id: string) {
    const option = hubOptions(journey, RIVER).find((o) => o.option.id === id)?.option;
    if (option && !option.menu) track('town', [id, journey.time], gauges(journey));
    journey = goTo(journey, RIVER, id);
  }
  const playing = $derived(step?.type === 'encounter' && !!enc && !enc.outcome);
  /** The band plays where it plays (The Sandbar, the Bettendorf saloon): through the table and its last words, and fades as she leaves. */
  const musicHere = $derived(musicAt(step?.type === 'encounter' ? step.encounter.id : null));
  $effect(() => {
    playHere(musicHere);
  });
  $effect(() => () => playHere(null));

  /** Seconds she takes to gather way from a standstill (casting off, getting off The Sandbar). */
  const GATHER_WAY_S = 10;
  /** Out of a town: this much longer than the river's usual rest before the first debris (seconds). */
  const FIRST_FILL_LATER_S = 10;
  /** Off a landing she gathers way slower still: momentum, and the current to push against. */
  const GATHER_WAY_LANDING_S = 36;
  /** She steams this long before Willie writes her getting under way: the river first, then the words. */
  const CAST_OFF_QUIET_MS = 8_000;
  /** After she's backed out and got under way from a landing, a moment before Willie writes. */
  const AFTER_DEPARTURE_MS = 3_000;
  /** How often she moves while steaming (ms): thirty times a second is smooth at a riverboat's pace. */
  const STEP_MS = 1000 / 30;
  /** Seconds a whole leg takes at her pace: the usual, or the stretch's own (a longer leg). */
  // (Pottering to a landing under a little steam: a third of her pace.)
  const legSeconds = $derived((step?.type === 'steam' && step.seconds ? step.seconds : voyage.legSeconds) * (step?.type === 'steam' && step.gentle ? 3 : 1));

  /** Development only: she steams the leg over and over, with nothing to stop her (no islands, chatter or encounters): something running while we work. */
  const endless = $derived(import.meta.env.DEV && journey.flags.includes('dev:endless'));

  /** Which way she's bound, as the river says it: up to Dubuque, then down (the first leg is all upbound). */
  const bound = $derived(journey.flags.includes('downbound') ? 'downbound' : 'upbound');
  /**
   * The log under the heading: entries are typed one after another, in turn, each in full before the
   * next begins (Willie types slowly). `seenLog` counts the entries typed (or there already when the
   * voyage was opened); the header shows the next one to type, or the last.
   */
  /** What he types in the header: the log, but for his thoughts (those are only in the log, to be found there). */
  const ticker = $derived((journey.log ?? []).filter((e) => e.kind !== 'thought'));
  // (Opened on a shot whose line is the latest entry, a new voyage's opening say: that one he types, as it comes up.)
  let seenLog = $state(
    untrack(() => {
      const at = currentStep(journey, RIVER);
      const typing = at?.type === 'shot' && at.log && ticker.at(-1)?.text === at.log.text;
      if (typing) return ticker.length - 1;
      // (A page with Willie's entries on it, the last thing written: he types them again, from the first.)
      const own = at?.type === 'caption' && at.log ? at.log.map((e) => e.text) : [];
      const first = own.length ? ticker.findIndex((e) => e.text === own[0]) : -1;
      return first >= 0 && ticker.slice(first).every((e) => own.includes(e.text)) ? first : ticker.length;
    }),
  );
  const lastEntry = $derived(ticker.length ? ticker[Math.min(seenLog, ticker.length - 1)].text : null);
  const freshEntry = $derived(ticker.length > seenLog);
  /**
   * A record left waiting this long (ms) while others came after it is passed by in the header (it's still
   * in the log): he types what's happening now. (Musings he always gets to.)
   */
  const STALE_MS = 30_000;
  /** When each entry came into the queue (by its place in the ticker). */
  const queuedAt = new Map<number, number>();
  $effect(() => {
    const n = ticker.length;
    untrack(() => {
      const now = performance.now();
      for (let i = seenLog; i < n; i++) if (!queuedAt.has(i)) queuedAt.set(i, now);
    });
  });
  /** Past the stale records waiting (the last one too: written while a table hid the header, it's long past by now). */
  const passStale = () => {
    const now = performance.now();
    while (seenLog < ticker.length && ticker[seenLog].kind === 'record' && now - (queuedAt.get(seenLog) ?? now) > STALE_MS) seenLog++;
  };
  const typed = () => {
    seenLog = Math.min(seenLog + 1, ticker.length);
    passStale();
    typedLines = 0;
  };
  // Back from a table (any change of step), before he starts on what's waiting: the stale ones pass by.
  $effect(() => {
    void step;
    untrack(() => typedLines === 0 && passStale());
  });
  /**
   * Willie's done with what he's writing (typed out: the time to read it waived), so a Snag table may come
   * up over the header. Till then the river's tables wait for him.
   */
  function willieDone(): boolean {
    for (let guard = 0; freshEntry && guard < 100; guard++) {
      if (!lastEntry || typedLines < lastEntry.split('\n').length) return false;
      // A breather after his last letter, before the table comes up over it.
      if (performance.now() - linesTypedAt < RIVER_BREATHER_MS) return false;
      typed();
    }
    return !freshEntry;
  }
  const RIVER_BREATHER_MS = 2500;
  // (The river doesn't wait for him: he types through anything, debris included. docs/playtest-2026-11-17.md.)
  /** How far into the entry he'd typed (lines): away at a table, he picks up there, not from the top. */
  let typedLines = $state(0);
  /** The log open over the river (the header opens it). */
  let logOpen = $state(false);
  // Where in the story we are, for an error report (report.ts): the place, the day, the step, the table.
  $effect(() => {
    setWhere({ game: 'story', place: journey.place, day: journey.mornings, time: journey.time, step: step?.type, encounter: journey.encounter?.def.id, moored: journey.moored });
    return () => setWhere({});
  });
  /** The log open over the page: the black button closes it (not Pause, to the title). */
  const reading = $derived(logOpen && !!journey.log?.length);
  /**
   * Setting out from a landing (the stretch has one, and she hasn't left it yet): she lies there till
   * the map's done with her backing out and swinging round (`departed`), and only then gets under way.
   */
  // (A landing left once a day: the Davenport landing again on another day's climb.)
  const departedFlag = $derived(`departed:${journey.place}:${journey.mornings}`);
  const departing = $derived(step?.type === 'steam' && !!step.landing && !journey.flags.includes(departedFlag));
  function departed() {
    if (!journey.flags.includes(departedFlag)) journey = { ...journey, flags: [...journey.flags, departedFlag] };
    // Cast off: no longer tied up.
    if (journey.moored) journey = { ...journey, moored: undefined };
  }


  /**
   * A morning at a landing the day casts off from (its stretch of river has a `landing`), till she's
   * under way: it's all on the map, her moored at the levee, the scenes (Bill's hands, the harbour
   * master's) played over it, and the shots moving the view about.
   */
  const dock = $derived.by(() => {
    if (journey.flags.includes(departedFlag) || journey.river) return null;
    const day = RIVER.days.find((d) => d.day === journey.day);
    const stretch = day && day.place === journey.place ? day.steps.find((x) => x.type === 'steam' && !!x.landing) : undefined;
    const at = stretch?.type === 'steam' ? placeOf(stretch.landing)?.at : undefined;
    // (The pan-and-zoom opening shot is a chapter's: the voyage's first day only. Elsewhere, just up on her.)
    return stretch?.type === 'steam' && at ? { leg: stretch.leg, landing: at as Pt, opening: day === RIVER.days[0] } : null;
  });
  /** The voyage's heading: "Day 2: Muscatine, upbound". */
  // (Moored, the place alone: "Muscatine". Under way: "Day 1: Muscatine, upbound".)
  // (Aground: stuck, a night on the obstacle and at it again in the morning. Under way: the nearer end of
  // the stretch, where she left or where she's bound ("inbound" past halfway). At a landing: docked.)
  const aground = $derived([step, ...journey.pending].some((x) => x?.type === 'encounter' && !!x.stuck && (x.attempt ?? 1) > 1));
  /** Anchored downstream of the dock for the night (it's free), the evening's deck game ahead: not docked. */
  const anchored = $derived([step, ...journey.pending].some((x) => x?.type === 'encounter' && x.encounter.id === 'deckIntel'));
  /** Partway up the rapids: between pushes (go again, or back?), or at Hampton before the last of them. */
  // (On the rapids: between pushes, at Hampton, and steaming the calm stretches between the chains.)
  const climbing = $derived(
    step?.type === 'fork' ||
      (step?.type === 'steam' && !!step.rapids) ||
      (step?.type === 'caption' && journey.pending[1]?.type === 'encounter' && !!journey.pending[1].encounter.push),
  );
  const boundFor = $derived.by(() => {
    const day = RIVER.days.find((d) => d.day === journey.day);
    const rest = [...journey.pending, ...(day?.steps.slice(journey.step) ?? [])];
    const travel = rest.find((x) => x.type === 'travel');
    const stretch = rest.find((x) => x.type === 'steam');
    return travel?.type === 'travel' ? { place: travel.to, to: stretch?.type === 'steam' ? stretch.to : 1 } : null;
  });
  const heading = $derived.by(() => {
    const day = journey.mornings;
    if (dock) return t('river.moored', { day, place: t(`place.${journey.place}`) });
    if (aground) return t('river.heading', { day, place: t('place.sandbar'), bound: t('river.aground') });
    if (climbing) return t('river.heading', { day, place: t('place.rapids'), bound: t('river.upbound') });
    if (!onRiver) return t('river.heading', { day, place: capital(t(`place.${journey.place}`)), bound: t(anchored ? 'river.anchored' : 'river.docked') });
    // Coming in to a landing here (to the Pilot Games at Davenport), tied up at it, or in town (lying in the stream
    // where she came in, awaiting orders): the place, plain.
    if ((step?.type === 'steam' && step.moor) || (journey.moored && !departing) || step?.type === 'hub') return t('river.moored', { day, place: capital(t(`place.${journey.place}`)) });
    const inbound = bound === 'upbound' && boundFor && boatT > boundFor.to / 2;
    return inbound
      ? t('river.heading', { day, place: capital(t(`place.${boundFor.place}`)), bound: t('river.inbound') })
      : t('river.heading', { day, place: capital(t(`place.${journey.place}`)), bound: t(`river.${bound}`) });
  });
  /** Out on the river, setting out on it, or at its landing: the map is beneath the felt. */
  const onRiver = $derived(!!journey.river || step?.type === 'steam' || !!dock);
  const leg = $derived(journey.river?.leg ?? (step?.type === 'steam' ? step.leg : (dock?.leg ?? '')));
  /** What's been marked on this leg's chart so far. */
  const legMarks = $derived((journey.marks ?? []).filter((m) => m.leg === leg));
  /** Where a shot has the view look, moored (the harbour master's office): held through what follows, till another shot or she casts off. */
  let lookHeld = $state<Pt | null>(null);
  $effect(() => {
    const st = step, d = departing;
    untrack(() => {
      if (st?.type === 'shot') lookHeld = (placeOf(st.look)?.at as Pt | undefined) ?? null;
      else if (d) lookHeld = null;
    });
  });
  /**
   * A shot on, till its seconds (the view's pan with them) have passed, and Willie's typed what it wrote
   * if it waits for him; then on. The player can skip it.
   */
  /** Made fast at the landing she was sent to (the chart says so): a shot that waits for it (`berth`) goes on. */
  let berthed = $state(false);
  /** The most a shot waits for her to make fast (a sail longer than any in town, or the chart not there to say). */
  const BERTH_WAIT_MAX_MS = 60000;
  $effect(() => {
    if (step?.type !== 'shot' || step.hold) return;
    const st = step, began = performance.now();
    if (st.berth) {
      // (This sail's arrival, not an earlier one's.)
      berthed = false;
      const timer = setInterval(() => {
        if (berthed || performance.now() - began >= BERTH_WAIT_MAX_MS) skipShot();
      }, 250);
      return () => clearInterval(timer);
    }
    const timer = setInterval(() => {
      const passed = performance.now() - began, due = (st.seconds ?? 6) * 1000;
      // (Waiting for Willie, but not for ever: with older entries still typing, or another written after the
      // shot's, he may never be seen finishing it, and the view sat on the river till Skip. The Sandbar's.)
      if (passed >= due && (!st.wait || shotTyped(st) || passed >= due + SHOT_WAIT_MAX_MS)) skipShot();
    }, 400);
    return () => clearInterval(timer);
  });
  /**
   * A shot's line typed out, its last letter a beat ago (SHOT_BEAT_MS): on a shot the view is the point,
   * so it doesn't wait out the time to read the line, as the ticker would.
   */
  const SHOT_BEAT_MS = 800;
  /** The most a shot waits on Willie past its own seconds. */
  const SHOT_WAIT_MAX_MS = 10000;
  let linesTypedAt = 0;
  function shotTyped(st: Extract<NonNullable<typeof step>, { type: 'shot' }>): boolean {
    if (!freshEntry) return true;
    const typingIt = !!st.log && lastEntry === st.log.text && typedLines >= st.log.text.split('\n').length;
    return typingIt && performance.now() - linesTypedAt >= SHOT_BEAT_MS;
  }
  function skipShot() {
    if (step?.type !== 'shot') return;
    // The shot's line is the shot's: moved on from, typed out or not, it's read (it's in the log). Else he'd
    // pick it up again at the next shot (the opening's line, on the walk to the harbour office).
    // (Anything older still waiting goes by with it: it's all in the log.)
    const st = step;
    const at = st.log ? ticker.map((e) => e.text).lastIndexOf(st.log.text) : -1;
    if (at >= seenLog) {
      seenLog = at + 1;
      typedLines = 0;
    }
    journey = proceed(journey, RIVER);
  }
  // Casting off from Muscatine: Willie writes how the dock fee went, as the view comes back to her.
  $effect(() => {
    if (departing) untrack(() => (journey = dockFeeEntry(journey)));
  });
  /**
   * The map casts her off (backing out, swinging round: about 20 s) and says when. Should it never say
   * (the chart didn't load: a blocked request, say), she casts off anyway, rather than wait for ever.
   */
  const DEPARTURE_FALLBACK_MS = 45_000;
  $effect(() => {
    if (!departing) return;
    const timer = setTimeout(() => untrack(departed), DEPARTURE_FALLBACK_MS);
    return () => clearTimeout(timer);
  });
  /** Where she is on the leg's map, as she steams. */
  let boatT = $state(untrack(() => journey.river?.t ?? 0));
  /**
   * The screen kept awake while the story's up: a slow stretch of river, or a long think over a hand, shouldn't
   * dim it and lock the phone. Asked again whenever the page comes back (the browser lets go of it when hidden).
   */
  $effect(() => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const ask = () => {
      if (gone || document.visibilityState !== 'visible') return;
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (gone) void l.release();
          else lock = l;
        })
        .catch(() => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  });
  /**
   * The story's name and chapter one's, lettered on the chart where the view comes to rest (RiverBackdrop): the
   * story's at the first slide out of Muscatine; once The Sandbar's cleared, "Chapter One" as its table lifts,
   * and "Grease and Sand" at the next slide. Where each went is kept with the voyage.
   */
  const SANDBAR_PAST = 'chart:sandbarPast';
  const LETTERING: Record<string, { text: () => string; size: number }> = {
    story: { text: () => t('chapter.story.lines'), size: 190 },
    chapter: { text: () => t('chapter.1.number'), size: 130 },
    name: { text: () => t('chapter.1.name'), size: 120 },
  };
  const chartLabels = $derived((journey.lettered ?? []).filter((l) => l.leg === leg).map((l) => ({ key: l.key, p: l.p as Pt, text: LETTERING[l.key]?.text() ?? '', size: LETTERING[l.key]?.size ?? 120 })));
  const toLetter = $derived.by((): string[] => {
    if (leg !== 'chapter-1-upbound') return [];
    const has = (k: string) => (journey.lettered ?? []).some((l) => l.key === k);
    const past = journey.flags.includes(SANDBAR_PAST);
    return past ? ['chapter', 'name'].filter((k) => !has(k)) : has('story') ? [] : ['story'];
  });
  function letter(key: string, p: Pt) {
    if ((journey.lettered ?? []).some((l) => l.key === key)) return;
    journey = { ...journey, lettered: [...(journey.lettered ?? []), { key, leg, p: [p[0], p[1]] }] };
  }
  /**
   * A job worked under way, for the chart: its places, and whether it's past its hold yet (that share of the job's
   * steps played).
   */
  const chartWork = $derived.by(() => {
    const w = journey.work;
    if (!w) return null;
    const done = (w.steps - journey.pending.length) / Math.max(1, w.steps);
    return { key: w.key, way: w.way, pause: w.pause, hold: w.hold?.at, release: !w.hold || done >= w.hold.until };
  });
  /** Set by the backdrop once her course is known: a spot on the chart to the leg's t. */
  let project = $state<((p: Pt) => number) | null>(null);
  /**
   * At a stage of the climb (a push, or between pushes): where she is, from the chain's foot to its head (its
   * places, or the stretch it's reckoned on till they're set), as far up as its chains are worn down.
   */
  const climbAt = $derived.by((): { key: string; t: number } | null => {
    const st = step?.type === 'encounter' ? step : step?.type === 'fork' ? step.stage : null;
    if (st?.type !== 'encounter' || !st.encounter.push) return null;
    const at = CLIMB_STAGES[st.encounter.id as keyof typeof CLIMB_STAGES];
    if (!at) return null;
    const live = step?.type === 'encounter' ? journey.encounter : null;
    const left = live
      ? live.session.seats.reduce((a, p) => a + (p.obstacle ? Math.max(0, p.money) : 0), 0)
      : st.encounter.rivals === 'crew'
        ? 0
        : st.encounter.rivals.reduce((a, r) => a + (r.obstacle ? r.money : 0), 0);
    const worn = Math.max(0, Math.min(1, 1 - left / at.depth));
    const foot = placeOf(at.foot)?.at as Pt | undefined, head = placeOf(at.head)?.at as Pt | undefined;
    const [a, b] = foot && head && project ? [project(foot), project(head)] : at.span;
    return { key: st.encounter.id, t: a + worn * (b - a) };
  });
  /** Her slide up (or back down) a stage, as the chains wear: eased, never a jump; from wherever she was, on a new one. */
  const slideT = new Tween(0, { duration: 1400, easing: cubicInOut });
  let slideKey: string | null = null;
  $effect(() => {
    const c = climbAt;
    untrack(() => {
      if (!c) {
        slideKey = null;
        return;
      }
      if (slideKey !== c.key) {
        slideT.set(boatT, { duration: 0 });
        slideKey = c.key;
      }
      slideT.set(c.t);
    });
  });
  /** Skip held: she races on to wherever she's bound, or till something stops her. */
  let racing = $state(false);
  /**
   * How hard her engine's working, for the steam: upstream against the current at her pace is 1;
   * racing (Skip held) far harder; downstream, with the current, she barely has to try. (The
   * rapids' pushes are played at the table, where the steam isn't drawn.)
   */
  const EFFORT = { upstream: 1, downstream: 0.55, racing: 2.5, gentle: 0.3 };
  const engineEffort = $derived(racing ? EFFORT.racing : step?.type === 'steam' && step.gentle ? EFFORT.gentle : bound === 'downbound' ? EFFORT.downstream : EFFORT.upstream);
  $effect(() => {
    if (step?.type !== 'steam') {
      // (On the climb, where the chains have got her to; at a hand on the river she may have crept on: see `creeping`.)
      if (climbAt) boatT = slideT.current;
      else if (journey.river) boatT = journey.river.t + creptT;
      return;
    }
    if (departing) return;
    const to = step.to;
    racing = false;
    // Willie logs her getting under way (once: a reload mid-stretch doesn't log it again), after she's
    // been steaming a while: first the river, then the words.
    const settle = setTimeout(() => untrack(() => {
      // Leaving Muscatine, nothing yet: the dock fee comes after the river's second piece (`leave`). Elsewhere, a line.
      if (steamFrom === 0 && journey.place === 'muscatine') return;
      const line = steamFrom === 0 ? castOffRecord(t(`place.${journey.place}`), t(`river.${bound}`)) : UNDER_WAY_AGAIN;
      // Off a hand on the river, nothing (filler): only setting out again on a new morning, after a night stopped.
      if (steamFrom !== 0 && (journey.log?.at(-1)?.day ?? 0) >= Math.max(1, journey.mornings)) return;
      // Not if it's the last thing written (a reload).
      if (journey.log?.at(-1)?.text !== line && !step.quiet) journey = writeLog(journey, line, 'record');
    }), step.landing ? AFTER_DEPARTURE_MS : CAST_OFF_QUIET_MS);
    let last = performance.now(), raf = 0, asked = 0;
    const began = last;
    // The stream reckons upbound (t rising); downbound has no debris yet.
    const up = to >= untrack(() => boatT);
    adrift = null;
    const tick = (now: number) => {
      if (now - last < STEP_MS) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const dir = Math.sign(to - boatT);
      // From a standstill she gathers way: up to her pace over the first few seconds (eased), not all at once.
      const way = Math.min(1, (now - began) / 1000 / (step.landing ? GATHER_WAY_LANDING_S : GATHER_WAY_S));
      const gathered = way * way * (3 - 2 * way);
      // (Never slower than a real boat's pace: off a hand on the river she's under way already, at that.)
      const least = legPx ? Math.max(0.02, (REAL_PACE_PX * legSeconds) / legPx) : 0.02;
      boatT += dir * Math.min(Math.abs(to - boatT), (dt / legSeconds) * Math.max(least, gathered) * (racing ? voyage.race : 1));
      // Debris called earlier, reached: she stops for its hand.
      if (adrift && boatT >= adrift.t && willieDone()) {
        const met = adrift;
        adrift = null;
        journey = meetDebris(journey, RIVER, boatT, debrisStep(met.debris, crateAnteFor(journey, step.leg)), met.debris.kind === 'crate');
        return;
      }
      // A crate in the passage she's taken round an island, reached: she stops for it (not counted with the leg's crates: its ante doesn't climb).
      const lane = !racing && debrisAffordable(journey) ? laneCrates.find((c) => c.hers && boatT >= c.t) : undefined;
      if (lane && willieDone()) {
        const marked = { ...journey, flags: [...journey.flags, laneCrateFlag(lane.key)] };
        journey = meetDebris(marked, RIVER, boatT, debrisStep(crateAt(journey.seed, lane.key), crateAnteFor(journey, step.leg)), false);
        return;
      }
      // The event stream (stream.ts), asked twice a second: the stretch's main event now, or debris ahead?
      // (No debris while she races, or with the crew at the floor: they're never left with nothing.)
      if (!endless && now - asked > 500) {
        asked = now;
        const from = steamFrom, at = (share: number) => from + share * (to - from);
        const call = nextOnRiver({
          t: boatT,
          to,
          pace: 1 / legSeconds,
          // Every island she hasn't got past yet, the one she's rounding too: kept clear for the lane call, when
          // there are lane calls (without them, an island's no reason to keep debris away).
          forks: RIVER.laneCalls ? (legData?.islands ?? []).filter((i) => i.to_t > boatT && i.from_t < to).map((i) => ({ from: i.from_t, to: i.to_t })) : [],
          ...(step.main ? { main: { window: [at(step.main.window[0]), at(step.main.window[1])] as [number, number] } } : {}),
          // Under way again (off a landing, or after a hand): a rest before anything's in the water.
          // (Out of a town, ten seconds longer still: a moment of the river before the first of it.)
          sinceFill: (now - began) / 1000 - (step.landing ? FIRST_FILL_LATER_S : 0),
        });
        if (call.kind === 'main' && willieDone()) {
          // (Out of Muscatine, the dock fee written first if the river never brought a second piece.)
          journey = meetOnRiver(dockFeeEntry(journey), RIVER, boatT);
          return;
        }
        // A set piece first, if the stretch owes one (out of Muscatine, a crate); then the river's coin flip.
        if (call.kind === 'debris' && !step.calm && !adrift && !racing && debrisAffordable(journey) && up) {
          const key = `${step.leg}:${call.at.toFixed(4)}`;
          adrift = { t: call.at, debris: setPieceDue(step) === 'crate' ? crateAt(journey.seed, key) : debrisAt(journey.seed, key) };
        }
      }
      // Endless (development): back to where she started, and round again.
      if (boatT === to && endless) boatT = steamFrom;
      if (boatT === to) journey = proceed(journey, RIVER);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
    };
  });

  /** A table just come up on the river: its things slide in over the map (and only then: a jolt after mustn't replay it). */
  let arriving = $state(false);
  /**
   * A table just come up takes no taps for a moment: a tap meant for what was there before (Skip, on the
   * shot it replaced) mustn't land on its buttons, in the same spot, and play it on unseen.
   */
  let settling = $state(false);
  const SETTLE_TAPS_MS = 700;
  $effect(() => {
    void shownKey;
    settling = true;
    const settled = setTimeout(() => (settling = false), SETTLE_TAPS_MS);
    if (!untrack(() => onRiver && !lifting)) return () => clearTimeout(settled);
    arriving = true;
    const timer = setTimeout(() => (arriving = false), 3000);
    return () => {
      clearTimeout(timer);
      clearTimeout(settled);
    };
  });

  /** Something hit her mid-talk (a line's `jolt`): the table and the map lurch together. */
  let jolted = $state(false);
  let overEl = $state<HTMLElement>();
  /** The same lurch as `.jolt`, played on top of whatever the parts are doing (a CSS animation put in place of theirs would restart theirs after: a caption popped in again). */
  const LURCH: Keyframe[] = [
    { transform: 'none' },
    { transform: 'translate(-14px, 9px) rotate(-1.6deg)', offset: 0.12 },
    { transform: 'translate(10px, -6px) rotate(1.1deg)', offset: 0.3 },
    { transform: 'translate(-6px, 3px) rotate(-0.6deg)', offset: 0.5 },
    { transform: 'translate(3px, -1px) rotate(0.3deg)', offset: 0.72 },
    { transform: 'none' },
  ];
  function jolt() {
    // Everything but the rivals' row: a face changing as it's hit is worth seeing steady.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      for (const el of document.querySelectorAll<HTMLElement>('.over .table > :not(.rivals), .conversation > *')) el.animate(LURCH, { duration: 550, easing: 'ease-out', composite: 'add' });
    jolted = false;
    requestAnimationFrame(() => {
      jolted = true;
      setTimeout(() => (jolted = false), 600);
    });
  }

  /** Where this stretch of river began (the boat's spot when the step came up). */
  const steamFrom = $derived(step?.type === 'steam' ? (journey.river?.t ?? 0) : 0);
  // (After `steamFrom`: a pre-effect runs as the component's set up.)
  // A new stretch (its leg, its start, its end): she starts it where the voyage has her, not where the
  // map last left her (off the anchorage below Davenport, after a morning ashore at the Tri-Cities).
  let stretchKey = '';
  $effect.pre(() => {
    if (step?.type !== 'steam') return;
    const key = `${step.leg}:${steamFrom}:${step.to}`;
    if (key === stretchKey) return;
    stretchKey = key;
    boatT = steamFrom;
  });
  /** The crew's chatter on this stretch: evenly spaced along it, each up until a little before the next (or her arrival). */
  const chatterAt = $derived.by(() => {
    if (step?.type !== 'steam' || !step.chatter?.length) return [];
    const n = step.chatter.length, to = step.to, from = steamFrom;
    const gap = (voyage.chatterGap / voyage.legSeconds) * Math.sign(to - from);
    const starts = step.chatter.map((_, i) => from + ((i + 1) * (to - from)) / (n + 1));
    // Each line's caption made once: a new one every frame (as she moves) would start its words over and over.
    return step.chatter.map(({ who, text }, i) => ({
      speech: { size: 'aside', who: who ?? 'willie', text, auto: false } satisfies SpeechLine as SpeechLine,
      start: starts[i],
      end: (i + 1 < n ? starts[i + 1] : to) - gap,
    }));
  });
  /** Chatter tapped away, by its place on the stretch. */
  let hushed = $state<number[]>([]);
  $effect(() => {
    void step;
    hushed = [];
  });
  const chatterNow = $derived.by((): SpeechLine | null => {
    if (racing) return null;
    const between = (x: number, a: number, b: number) => (a <= b ? x >= a && x < b : x <= a && x > b);
    const k = chatterAt.findIndex((c) => between(boatT, c.start, c.end));
    return k < 0 || hushed.includes(k) ? null : chatterAt[k].speech;
  });
  const chatterIndex = $derived(chatterNow ? chatterAt.findIndex((c) => c.speech === chatterNow) : -1);

  const NO_LANES: Record<string, 'left' | 'right'> = {};
  /** Debris the stream has put in the water ahead on open river (stream.ts): where, and what it is. */
  let adrift = $state<{ t: number; debris: Debris } | null>(null);

  // --- Islands: port or starboard ------------------------------------------------
  let legData = $state<TravelSidecar | null>(null);
  $effect(() => {
    const id = leg;
    if (!id) return;
    loadLeg(id).then((s) => {
      if (leg === id) legData = s;
    });
  });
  /** The leg's length on the chart (map px): her real pace, as the leg's `t`. */
  const legPx = $derived(legData ? route(legData.path.px[0], legData.stops).length : 0);

  /**
   * A hand on the river, at her real pace (src/ui/map/creep.ts): she doesn't stop dead, she slows to a
   * real boat's pace and creeps on while it's played, slower the longer it goes, the view seen from her
   * deck (the map does that part). Not aground (The Sandbar holds her fast), not with motion reduced (a
   * plain stop), and never into what the stream keeps clear for (`creepRoom`). Where she's crept to
   * (`creptT`, past where she stopped) is where the rest of the stretch starts from, once she's done.
   */
  const stillMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const creeping = $derived(!stillMotion && !endless && step?.type === 'encounter' && !step.stuck && !!journey.river && legPx > 0);
  let creptT = 0;
  /** How often she's moved on while creeping (ms): four times a second, at her real pace, is under a pixel each. */
  const CREEP_MS = 250;
  $effect(() => {
    if (!creeping) return;
    const plan = untrack(() => {
      const river = journey.river!;
      const rest = journey.pending.find((p) => p.type === 'steam');
      // The stream reckons upbound (t rising), and so does the creep: downbound, she stops for now.
      if (rest?.type !== 'steam' || rest.leg !== river.leg || rest.to <= river.t) return null;
      const from = river.t, to = rest.to, at = (share: number) => from + share * (to - from);
      const room = creepRoom({
        t: from,
        to,
        pace: 1 / (rest.seconds ?? voyage.legSeconds),
        forks: (legData?.islands ?? []).filter((i) => i.to_t > from && i.from_t < to).map((i) => ({ from: i.from_t, to: i.to_t })),
        ...(rest.main ? { main: { window: [at(rest.main.window[0]), at(rest.main.window[1])] as [number, number] } } : {}),
        sinceFill: 0,
      });
      return { from, room, px: legPx };
    });
    if (!plan) return;
    const t0 = performance.now();
    const timer = setInterval(() => {
      // Hidden, no one to see her creep: reckoned from the clock, she's where she should be when it's shown again.
      if (document.hidden) return;
      creptT = Math.min(plan.room, crept((performance.now() - t0) / 1000, voyage.creepTail) / plan.px);
      boatT = plan.from + creptT;
    }, CREEP_MS);
    return () => clearInterval(timer);
  });
  // Done creeping (the hand's settled, or she's run aground): the stretch carries on from where she's got to.
  let wasCreeping = false;
  $effect.pre(() => {
    const c = creeping;
    untrack(() => {
      if (wasCreeping && !c && creptT && journey.river) journey = driftOnRiver(journey, journey.river.t + creptT);
      if (!c) creptT = 0;
      wasCreeping = c;
    });
  });
  /** The islands on this stretch, in the order she meets them. (Port or starboard picks the way round: nothing's in the passages.) */
  const isles = $derived.by(() => {
    if (step?.type !== 'steam' || !legData?.islands || endless) return [];
    const from = steamFrom, to = step.to, up = to >= from;
    return legData.islands
      // (Including one she's in the middle of: stopped in a passage for its crate, the stretch goes on from there.)
      .filter((i) => (up ? i.to_t > from && i.to_t <= to : i.from_t < from && i.from_t >= to))
      .sort((a, b) => (up ? a.from_t - b.from_t : b.from_t - a.from_t))
      .map((island) => ({ island, key: islandKey(leg, island), up }));
  });
  // (The same empty table each time: a new one would have the map work out her course again, and start a departure over.)
  const lanes = $derived(journey.lanes ?? NO_LANES);
  const passed = $derived(journey.passed ?? []);
  /**
   * The crates in a passage round the islands ahead (the stretch's `laneCrates`): where each lies (the
   * passage's middle, on the map and as the leg's t), and whether it's in the way she's going.
   */
  const laneCrates = $derived.by(() => {
    const side = laneCratesNow(step);
    if (!side) return [];
    return isles
      .filter((i) => !passed.includes(i.key) && !journey.flags.includes(laneCrateFlag(i.key)))
      .map(({ island, key, up }) => {
        const passage = sides(island, up)[side];
        const took = lanes[key] ?? island.passages.find((p) => p.kind === 'main')!.side;
        return { key, t: (island.from_t + island.to_t) / 2, px: pointAlong(passage.px, 0.5), hers: took === passage.side };
      });
  });
  /** The island she's coming up to (within warning) or rounding: the view leans towards it till she's past. */
  const islandNear = $derived.by(() => {
    if (step?.type !== 'steam') return null;
    const warn = voyage.forkWarning / voyage.legSeconds;
    const next = isles.find((i) => !passed.includes(i.key));
    if (!next) return null;
    const gap = next.up ? next.island.from_t - boatT : boatT - next.island.to_t;
    return gap < warn ? next : null;
  });
  /** That island, its way not yet chosen and the fork still ahead: the call goes up. */
  const forkAhead = $derived.by(() => {
    const near = islandNear;
    // (No calls at all in chapter one: she keeps her course round the islands.)
    if (!RIVER.laneCalls || !near || racing || lanes[near.key]) return null;
    return (near.up ? near.island.from_t > boatT : near.island.to_t < boatT) ? near : null;
  });
  /** Willie's call, made once per island (a new one every frame would start its words over). */
  const forkCalls = new Map<string, SpeechLine>();
  const forkLine = $derived.by((): SpeechLine | null => {
    if (!forkAhead) return null;
    let l = forkCalls.get(forkAhead.key);
    if (!l) {
      const name = forkAhead.island.name;
      l = { size: 'aside', who: 'willie', auto: false, text: name ? t('river.namedAhead', { name }) : t('river.islandAhead') };
      forkCalls.set(forkAhead.key, l);
    }
    return l;
  });
  function steer(way: 'port' | 'starboard') {
    if (!forkAhead) return;
    journey = chooseLane(journey, forkAhead.key, sides(forkAhead.island, forkAhead.up)[way].side);
  }
  // Round an island: the way she went is logged.
  $effect(() => {
    const t = boatT;
    const done = isles.find((i) => !passed.includes(i.key) && (i.up ? t >= i.island.to_t : t <= i.island.from_t));
    if (!done || step?.type !== 'steam') return;
    const took = lanes[done.key] ?? done.island.passages.find((p) => p.kind === 'main')!.side;
    const { port } = sides(done.island, done.up);
    const way = took === port.side ? 'port' : 'starboard';
    // (Named islands only: "kept to port of the island" is filler.)
    untrack(() => (journey = done.island.name ? writeLog(passIsland(journey, done.key), islandRecord(done.island.name, way)) : passIsland(journey, done.key)));
  });
  /** The middle of an island (between its two passages' midpoints): where the view looks as she comes up to it. */
  function islandMid(island: Island): Pt {
    const m = (px: Pt[]) => px[Math.floor(px.length / 2)];
    const [a, b] = island.passages.map((p) => m(p.px));
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }

  // Willie's musings on this stretch: each written into the log as she gets that far along it.
  $effect(() => {
    if (step?.type !== 'steam' || !step.musings?.length) return;
    const from = steamFrom, to = step.to, t = boatT;
    const due = step.musings.find((m) => {
      const at = from + m.at * (to - from);
      return (to >= from ? t >= at : t <= at) && !untrack(() => journey.log?.some((e) => e.text === m.text));
    });
    if (due) untrack(() => (journey = writeLog(journey, due.text, due.record ? 'record' : due.thought ? 'thought' : 'musing')));
  });

  /** Leaving a table for the river: the table's things slide off every which way as the felt lifts. */
  let lifting = $state(false);
  let wasPlaying = false;
  $effect.pre(() => {
    const p = playing, steaming = step?.type === 'steam' || step?.type === 'shot';
    untrack(() => {
      if (wasPlaying && !p && steaming) {
        lifting = true;
        setTimeout(() => (lifting = false), 1500);
      }
      wasPlaying = p;
    });
  });
  /** The table's key: kept as it was while it slides away, so it isn't dealt afresh. */
  let tableKey = '';
  const shownKey = $derived.by(() => {
    const k = `${journey.day}:${journey.step}:${journey.pending.length}`;
    if (playing) tableKey = k;
    return tableKey;
  });

  /** Who's speaking, by what they're called aboard (none: the title card's own words). */
  function speaker(line: StoryLine): string | null {
    if (!line.who) return null;
    if (line.who === 'you') return t('character.captain.you');
    return called(line.who);
  }

  /** Every obstacle at the table worn away (and there were some). */
  const cleared = (s: TableSession) => s.seats.some((p) => p.obstacle) && s.seats.every((p) => !p.obstacle || p.money <= 0);

  /** The table as last shown: one on its way out may still be finishing an animation, and reads it. */
  const last: { view: TableView | null } = { view: null };
  const view = $derived.by((): TableView | null => {
    if (!enc || enc.outcome) return null;
    const s = enc.session;
    const me = mySeatAt(enc);
    return (last.view = {
      round: s.round!,
      config: s.config,
      hand: s.hand,
      ids: s.seated.map((i) => s.seats[i].id),
      me,
      // (Each keeps their chair, broke or not: in the table's own order, which is the seating from your left.)
      chairs: s.seats.flatMap((p, i) => (i === 0 ? [] : [{ id: p.id, seat: seatOf(s, i) }])),
      start: enc.start,
      money: s.seated.map((i) => s.seats[i].money),
      phase: s.phase,
      currency: enc.def.stake === 'strength' ? 'buttons' : undefined,
      ...(enc.def.neat ? { neat: true } : {}),
      // Which hand of how many, where it matters (the day's in Willie's log now, not on the board).
      ...(enc.def.counted ? { rounds: { at: Math.min(s.hand, enc.def.hands), of: enc.def.hands } } : {}),
      ...(s.seats.some((p) => p.obstacle) ? { winLine: winLine(enc.def.id, s.hand) } : {}),
      ...(enc.def.proxy ? { proxy: t('river.proxy') } : {}),
      // (Over, or every chain cleared with an ally still at the table: Ellie's on your side, not one to beat.)
      ending: s.phase === 'over' || cleared(s) ? (s.seats[0].out ? 'lostAll' : 'wonAll') : undefined,
      ...(s.seats.some((p) => p.ally) ? { side: friends(s) } : {}),
    });
  });

  /**
   * A won hand against the river, said in place of "You take the pot!": a line for what she's up
   * against, in turn by the hand (a one-hand table, by where on the voyage she met it). Anything
   * without lines of its own: the old one.
   */
  const WIN_LINES: Record<string, number> = { sandbar: 6, crate: 5, sawyer: 4, deadhead: 4, driftPile: 4, rapids: 4 };
  /** The rapids' stages share the climb's lines. */
  const WIN_KIND: Record<string, string> = { molineChain: 'rapids', campbellsChain: 'rapids', longReach: 'rapids' };
  function winLine(id: string, hand: number): string {
    const kind = WIN_KIND[id] ?? id, n = WIN_LINES[kind];
    if (!n) return t('river.gainedGround');
    // Where she met it: the voyage's step and spot, so one-hand tables don't all start on the first line.
    const met = journey.step + journey.pending.length + Math.round((journey.river?.t ?? 0) * 1e4) + journey.seed;
    return t(`river.won.${kind}.${((hand - 1 + met) % n) + 1}`);
  }

  /** What's on a crew member's mind on this screen. */
  const advice = $derived.by((): StoryLine | null => {
    if (step?.type === 'hub') return RIVER.hubs?.[step.hub].advice(journey) ?? null;
    return step?.type === 'council' ? (step.advice[0] ?? null) : null;
  });
  const adviceWords = $derived(advice?.who ? `${advice.who}|${advice.text}` : null);
  let popped = $state<SpeechLine | null>(null);
  /** What went wrong, the last time Continue had to skip ahead: shown small on the page. */
  let stuckNote = $state<string | null>(null);
  function unstuck(e: unknown) {
    console.error(e);
    stuckNote = e instanceof Error ? e.message : String(e);
    journey = skipStep(journey, RIVER);
  }
  let shipOpen = $state(false);
  // It pops in when there's something new to say, and closes by itself.
  $effect(() => {
    if (!adviceWords) {
      popped = null;
      return;
    }
    const [who, text] = adviceWords.split('|');
    const line = { size: 'aside' as const, who, text };
    popped = line;
    const timer = setTimeout(() => (popped = null), autoMs(line) ?? 0);
    return () => clearTimeout(timer);
  });

  function play(action: Action | null) {
    journey = playEncounter(journey, action);
  }
  function next() {
    if (!enc || enc.outcome || enc.session.phase === 'hand') return;
    const after = handDone(journey, RIVER);
    // Nothing to read after it (all said at the table): straight on.
    const outcome = after.encounter?.outcome;
    journey = outcome && step?.type === 'encounter' && !closingLines(after, step, outcome).length ? leave(after) : after;
  }
  /** Out of Muscatine: how the dock fee went, written once, as she casts off. */
  function dockFeeEntry(j: JourneyState): JourneyState {
    if (j.place !== 'muscatine') return j;
    const text = leftMuscatine(j.flags, j.purse, DOCK_FEE_AMOUNT);
    return j.log?.some((e) => e.text === text) ? j : writeLog(j, text, 'musing');
  }
  /** Up from the table: Willie logs how it went, and on. */
  function leave(j: JourneyState): JourneyState {
    const e = j.encounter;
    // A table over (every one ends here): which, won or lost, and how many hands it took.
    if (e?.outcome) track('table', [e.def.id, e.outcome], { ...gauges(j), hands: e.session.hand });
    // Off The Sandbar: the chapter's title goes on the chart as its table lifts (see `toLetter`).
    if (e?.def.id === 'sandbar' && e.outcome === 'solved' && !j.flags.includes(SANDBAR_PAST)) j = { ...j, flags: [...j.flags, SANDBAR_PAST] };
    // Debris: what came of it (a crate's worth, or the snag it left her with).
    const obstacle = e && e.def.rivals !== 'crew' && e.def.rivals[0]?.obstacle && e.def.hands === 1;
    // Out of Muscatine the first piece is the set-piece crate: Willie on what was in it, or what losing it means.
    const met = obstacle && j.place === 'muscatine' && j.fillsMet?.leg === j.river?.leg ? (j.fillsMet?.n ?? 0) : 0;
    // (The snag it left her with: a new one, not one she sat down with.)
    const struck = e?.session.seats[0].jokers.filter((j) => !e.brought?.includes(j.id)).at(-1)?.index;
    const record = !e?.outcome
      ? undefined
      : obstacle
        ? met === 1 && e.def.id === 'crate'
          ? firstCrateRecord(j.seed, e.outcome === 'solved', crateWorth(e.def))
          : debrisRecord(e.def.id, e.outcome, crateWorth(e.def), struck)
        : e.def.push && e.outcome === 'solved'
          ? climbRecord(e.def.id, step?.type === 'encounter' ? (step.attempt ?? 1) : 1, j.coal)
          : ENCOUNTER_RECORDS[e.def.id]?.[e.outcome]?.replace('{purse}', '$' + j.purse);
    // (How it began, first: written now the first day's settled, not on a moment between tables. The Sandbar.)
    const begun = step?.type === 'encounter' && step.firstLog && (step.attempt ?? 1) === 1 && e?.outcome === 'solved' ? step.firstLog : undefined;
    // X marks the spot: a word or two on the chart where it happened (the first crate's says what was in it).
    const mark = !e?.outcome ? undefined : obstacle ? debrisMark(e.def.id, e.outcome, struck !== undefined, met === 1 ? j.seed : undefined) : ENCOUNTER_MARKS[e.def.id];
    if (mark) j = markChart(j, mark);
    // The dock fee played for: whoever holds the bill when the hands are done settles it.
    const fee = e?.def.id === 'harbourMaster' ? (j.snags.some((s) => s.index === DOCK_FEE) ? DOCK_FEE_FLAG.snagged : DOCK_FEE_FLAG.dodged) : null;
    const marked = fee ? { ...j, flags: [...j.flags, fee] } : j;
    // Debris: the same record again (another crate salvaged, the same hazard steered clear of) isn't written.
    const repeat = !!record && obstacle && j.log?.some((x) => x.text === record);
    let written = record && !repeat ? writeLog(marked, begun ? `${begun}\n${record}` : record) : begun ? writeLog(marked, begun) : marked;
    // After the first crate out of Muscatine, Willie on the run ahead.
    if (obstacle && met === 1 && e?.def.id === 'crate' && !written.log?.some((x) => x.text === SMOOTH_RUN)) written = writeLog(written, SMOOTH_RUN, 'musing');
    return leaveEncounter(written, RIVER);
  }
  /** What's said at this table, as the hand stands. */
  function talkNow() {
    // (The table lifting away after it's over: the encounter's gone already, and there's nothing more to say.)
    if (!enc) return undefined;
    const id = enc.def.id;
    const talk = RIVER_TALK[id];
    if (!talk) return undefined;
    // (The crew's lines in their moods: Gus by the engine, Willie by the rudder.)
    if (typeof talk !== 'function') return inMood(roundScript(talk, enc!.session.hand), journey.parts);
    const s = enc!.session;
    const round = s.round;
    const res = round?.result;
    const me = mySeatAt(enc!);
    const fixed = res ? (s.settled?.absorbed ?? []).map((a) => ({ id: s.seats[s.seated[a.seat]].id, snag: a.snag })) : [];
    return inMood(talk({
      hand: s.hand,
      // (Against several chains, what's left of them all.)
      pile: s.seats.reduce((a, p) => a + (p.obstacle ? Math.max(0, p.money) : 0), 0),
      seed: journey.seed,
      fixed,
      day: journey.mornings,
      trips: res ? wonWithTrips(res) : false,
      lost: enc!.lostAtShowdown + (round ? lostAtThisShowdown(round, me) : 0),
      foldedOut: !!res?.byFolds && !!round?.seats[me]?.folded,
      met: journey.flags.includes(`met:${id}`),
      attempt: step?.type === 'encounter' ? (step.attempt ?? 1) : 1,
      journey,
    }), journey.parts);
  }

  /** Quips said once a voyage, and said already (their keys, from the flags). */
  /** The crew's moods at the table, by their part of the boat (none for a neutral one). */
  const crewMoods = $derived(Object.fromEntries(['gus', 'willie'].flatMap((id) => { const m = crewMood(journey.parts, id); return m === 'neutral' ? [] : [[id, m]]; })) as Record<string, 'nervous' | 'confident'>);
  const saidOnce = $derived(journey.flags.filter((f) => f.startsWith('said:')).map((f) => f.slice(5)));
  function sayOnce(key: string) {
    if (!journey.flags.includes(`said:${key}`)) journey = { ...journey, flags: [...journey.flags, `said:${key}`] };
  }
  /** A reply that decides what happens next, at a table or in a conversation: true if it did. */
  function talked(effect: string): boolean {
    // Passing on the deck game: the evening's over, its buttons left on the table.
    if (effect === 'pass' && step?.type === 'encounter' && enc?.def.goal.type === 'evening' && !enc.outcome) {
      // (Straight on, as an evening ends: nothing to read after it.)
      track('choice', [at(), 'pass'], gauges(journey));
      journey = leave(passEvening(journey, RIVER));
      return true;
    }
    if ((step?.type !== 'encounter' && step?.type !== 'talk') || !step.choices?.[effect]) return false;
    track('choice', [at(), effect], gauges(journey));
    const record = CHOICE_RECORDS[effect];
    const marked = effect === 'pay' ? { ...journey, flags: [...journey.flags, DOCK_FEE_FLAG.paid] } : journey;
    journey = choose(record ? writeLog(marked, record) : marked, RIVER, effect);
    return true;
  }
  /** A conversation's lines (a talk step's): the story's talk by its name, what it says on the deal. */
  function conversation(id: string): SpeechLine[] {
    const talk = RIVER_TALK[id];
    if (!talk) return [];
    const lines =
      typeof talk === 'function'
        ? talk({ hand: 1, pile: 0, seed: journey.seed, fixed: [], day: journey.mornings, trips: false, lost: 0, foldedOut: false, met: journey.flags.includes(`met:${id}`), attempt: 1, journey }).deal
        : roundScript(talk, 1)?.deal;
    return inMood({ deal: lines ?? [] }, journey.parts)?.deal ?? [];
  }
  /** Who's speaking in a conversation, by name. */
  const speakerName = (who: string) => (who === 'you' ? t('character.captain.you') : who === 'willie' ? t('willie.name') : called(who));
  function onwards() {
    if (!step) return;
    stuckNote = null;
    if (step.type === 'caption') journey = proceed(journey, RIVER);
    else if (step.type === 'council' && canCastOff(journey, RIVER)) journey = castOff(journey, RIVER);
    else if (step.type === 'encounter' && enc?.outcome) {
      // (Should leaving fail, she goes on anyway, and the screen says what went wrong: a tester's screenshot
      // then tells us. A Continue that does nothing leaves her stuck for good.)
      try {
        journey = leave(journey);
      } catch (e) {
        unstuck(e);
      }
    } else if (step.type !== 'council') unstuck(new Error(`Nothing to continue from (${step.type})`));
  }
  function purchase(id: string) {
    if (canBuy(journey, RIVER, id)) journey = writeLog(buy(journey, RIVER, id), tradeRecord(t(`item.${id}.log`), itemPrice(journey, id)));
  }

  /** The Mercantile's shop open (its ad), if any: the shop list otherwise. Not saved: a reload is back at the list. */
  let shop = $state<string | null>(null);
  /** The page it opens on (the Chandlery's upgrades, from its boiler offer). */
  let shopPage = $state<string | undefined>(undefined);
  const shopOpen = $derived(step?.type === 'council' && shop ? (step.shops?.find((x) => x.id === shop) ?? null) : null);
  /** A council with shops (the Mercantile): its front page, the local paper, or a shop's own. */
  /** Odd jobs open at the hub: the paper's Help Wanted column, a page of its own. */
  const jobBoard = $derived(step?.type === 'hub' && journey.submenu === 'jobs');
  const shopping = $derived((step?.type === 'council' && !!step.shops) || jobBoard);
  $effect(() => {
    if (step?.type !== 'council') shop = null;
  });
  /** Supper ordered at the Lunch Room: the dish in Willie's log. */
  function orderSupper(dish: string) {
    if (canBuy(journey, RIVER, 'food')) journey = writeLog(buy(journey, RIVER, 'food'), t('shop.diner.log', { dish: dish.toLowerCase(), n: itemPrice(journey, 'food') }));
  }
  /** The yard mends the trouble picked. */
  function repairSnag(snag: number) {
    if (canBuy(journey, RIVER, 'repair')) journey = writeLog(buy(journey, RIVER, 'repair', { snag }), t('shop.chandlery.log', { snag: snagTitle(snag).toLowerCase(), n: itemPrice(journey, 'repair') }));
  }
  /** What a few crates are called in the log: "a crate of bourbon", or "3 crates". */
  const crates = (goods: GoodId[]) => (goods.length === 1 ? t('shop.exchange.crate', { good: t(`good.${goods[0]}`).toLowerCase() }) : t('shop.exchange.crates', { n: goods.length }));
  const loads = (n: number) => (n === 1 ? t('shop.exchange.load') : t('shop.exchange.loads', { n }));
  const and = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]);
  /** A deal closed at the Exchange: one entry in the log, what went each way and the balance. */
  function dealDone(deal: Deal) {
    if (!canDeal(journey, RIVER, deal)) return;
    const balance = dealBalance(journey, RIVER, deal);
    const sold = [...(deal.sell.length ? [crates(deal.sell.map((k) => journey.cargo![k].good))] : []), ...(deal.sellCoal ? [loads(deal.sellCoal)] : [])];
    const bought = [...(deal.buy.length ? [crates(deal.buy)] : []), ...(deal.buyCoal ? [loads(deal.buyCoal)] : [])];
    const what = [...(sold.length ? [t('shop.exchange.sold', { what: and(sold) })] : []), ...(bought.length ? [t('shop.exchange.bought', { what: and(bought) })] : [])].join(', ');
    const money = balance > 0 ? t('shop.exchange.in', { n: balance }) : balance < 0 ? t('shop.exchange.out', { n: -balance }) : t('shop.exchange.even');
    journey = writeLog(closeDeal(journey, RIVER, deal), `${capital(what)}: ${money}.`);
  }
  /** Upgrades bought together: one entry in the log, the prices added up. */
  function buyUpgrades(ids: string[]) {
    let j = journey;
    const bought: string[] = [];
    let total = 0;
    for (const id of ids) {
      if (!canBuy(j, RIVER, id)) continue;
      total += itemPrice(j, id);
      j = buy(j, RIVER, id);
      bought.push(t(`item.${id}.log`));
    }
    if (!bought.length) return;
    const list = bought.length > 1 ? `${bought.slice(0, -1).join(', ')} and ${bought.at(-1)}` : bought[0];
    journey = writeLog(j, tradeRecord(list, total));
  }

  /** What the encounter left you: troubles taken on (against an obstacle). */
  const taken = $derived.by(() => {
    if (!enc?.outcome) return [] as string[];
    const obstacle = enc.def.rivals !== 'crew' && enc.def.rivals.some((r) => r.obstacle);
    // (New ones only: not those she sat down with.)
    return obstacle ? enc.session.seats[0].jokers.filter((j) => !enc.brought?.includes(j.id)).map((j) => snagTitle(j.index)) : [];
  });
  const carried = $derived(journey.snags.map((j) => snagTitle(j.index)));
  /**
   * Lines over the chart that someone says (a caption's, a push's, a game's closing lines): played as a conversation,
   * a caption at a time, the speaker's portrait in its corner: each paragraph its own caption, closing by itself or on Next.
   * Only when every line has a speaker (narration stays on its page), and nothing else is on the page to read.
   */
  function spoken(lines: StoryLine[]): SpeechLine[] | null {
    if (!lines.length || lines.some((l) => !l.who)) return null;
    // (Each closes by itself, in a time fitted to its words, the countdown on the speaker's portrait; Next is sooner.)
    return lines.map((l): SpeechLine => ({ size: 'scene', who: l.who!, text: l.text, auto: true }));
  }
  const speech = $derived.by((): SpeechLine[] | null => {
    if (!step || stuckNote) return null;
    if (step.type === 'caption' && !step.title) return spoken(step.lines);
    if (step.type === 'fork') {
      // (Its question put on the last line: turn back, or push again.)
      const lines = spoken(step.lines);
      if (!lines) return null;
      const last = lines.at(-1)!;
      lines[lines.length - 1] = { ...last, auto: false, replies: [{ label: t('river.turnBack'), effect: 'turn back' }, { label: t('river.pushAgain'), effect: 'push again' }] };
      return lines;
    }
    if (step.type === 'encounter' && enc?.outcome && !enc.iou && !taken.length && !enc.fixed.length) return spoken(closingLines(journey, step, enc.outcome));
    return null;
  });
  /** An answer in such a conversation: the push's question. */
  function spokenAnswer(effect: string): boolean {
    if (effect !== 'turn back' && effect !== 'push again') return false;
    fork(effect);
    return true;
  }
  /** At a push's end on the rapids: turn back, or push again (counted, with the stage it's at). */
  function fork(effect: 'turn back' | 'push again') {
    track('choice', [step?.type === 'fork' && step.stage.type === 'encounter' ? step.stage.encounter.id : 'fork', effect], gauges(journey));
    journey = effect === 'turn back' ? turnBack(journey, RIVER) : pushAgain(journey, RIVER);
  }
  const troubles = $derived(journey.snags.filter((j) => snagDef(j.index).kind === 'trouble').length);
  /**
   * Docked (the hub, a council, a caption): no typing. His latest entry is simply there, whole, in a box of
   * its own height (nothing below it moves), and he's caught up: the river won't type it again. A caption
   * that's all his entries shows them all. (docs/playtest_feedback.md: typing is for the river.)
   */
  const docked = $derived(!!step && !journey.done && !(playing && view) && !lifting && step.type !== 'steam' && step.type !== 'shot');
  const dockedEntry = $derived.by(() => {
    const own = step?.type === 'caption' ? (step.log ?? []).map((e) => e.text) : [];
    return own.length ? own.join('\n\n') : (ticker.at(-1)?.text ?? null);
  });
  $effect.pre(() => {
    if (docked && seenLog < ticker.length) untrack(() => ((seenLog = ticker.length), (typedLines = 0)));
  });
</script>

<NowPlaying />
{#if onRiver && leg}
  <RiverBackdrop bind:project work={chartWork} onberthed={() => (berthed = true)} talking={step?.type === 'talk' || !!speech} labels={chartLabels} {toLetter} onletter={letter} {leg} t={boatT} {lanes} marks={legMarks} {racing} effort={engineEffort} departure={dock?.landing ?? (departing && step?.type === 'steam' ? ((placeOf(step.landing)?.at as Pt | undefined) ?? null) : ((placeOf(journey.moored)?.at as Pt | undefined) ?? null))} look={lookHeld ?? (departing ? null : ((placeOf(journey.moored)?.look as Pt | undefined) ?? null))} cast={departing} ondeparted={departed} opening={!!dock?.opening} placed={!!journey.placed} berth={placeOf(journey.moored) ? { turn: placeOf(journey.moored)!.turn, shift: placeOf(journey.moored)!.shift as Pt | undefined } : null} ahead={RIVER.laneCalls && islandNear && !racing ? islandMid(islandNear.island) : null} mode={step?.type === 'steam' || step?.type === 'shot' || step?.type === 'talk' || !!speech || (!!journey.moored && (step?.type === 'hub' || step?.type === 'caption' || step?.type === 'council' || step?.type === 'fork')) || step?.type === 'hub' ? 'steam' : 'play'} jolt={jolted || (step?.type === 'encounter' && !!step.jolt)} />
{/if}
{#snippet figures()}
  <span class="figures">
    <span>${journey.purse}</span>
    <span>{t('river.strength')} {journey.strength}</span>
    <span>{t('river.control')} {controlToday(journey)}</span>
    <span>{t('river.coal')} {t('river.coalLoads', { n: journey.coal, max: BOAT.bunker })}</span>
    <span>{t('river.hold', { n: journey.cargo?.length ?? 0, max: holdSize(journey.parts) })}</span>
  </span>
{/snippet}
<!-- Over a conversation on the chart: the day and the figures, as on the town's page (a choice made there, Push
     again or Turn back, is made knowing the coal). -->
{#snippet talkStatus()}
  <div class="talk-status">
    <div class="status">
      <span class="day">{heading}</span>
      {@render figures()}
    </div>
  </div>
{/snippet}
{#if journey.done || !step}
  <div class="page">
    <div class="panel intertitle">
      <!-- The end of the story so far: what's next, and who made it. -->
      <p class="next">{t('credits.next')}</p>
      <h2>{t('credits.title')}</h2>
      <dl class="credits">
        {#each ['madeBy', 'with', 'music', 'map', 'type', 'built', 'hosted', 'inspired'] as k (k)}
          <dt>{t(`credits.${k}`)}</dt>
          <dd>{t(`credits.${k}.who`)}</dd>
        {/each}
      </dl>
    </div>
    <div class="dock">
      <button class="ghost" onclick={() => (confirmRestart = true)}>{t('restart.button')}</button>
      <button onclick={onmenu}>{t('credits.menu')}</button>
    </div>
    {#if confirmRestart}<RestartStory onrestart={() => ((confirmRestart = false), onrestart?.())} onkeep={() => (confirmRestart = false)} />{/if}
  </div>
{:else if (playing && view) || lifting}
  <!-- Encounters may follow one another with nothing between: each sits down at a table of its own. -->
  {#key shownKey}
    <!-- Running aground: the whole picture lurches as the table comes up. On the river, the table's things slide in over the map, and off it again. -->
    <div class="over" class:river={onRiver} bind:this={overEl} class:jolt={step?.type === 'encounter' && step.jolt} class:lifting class:arriving inert={lifting || settling}>
      <Table table={view ?? last.view!} onplay={play} onnext={next} {onmenu} script={talkNow()} said={saidOnce} onsaid={sayOnce} ontalk={talked} onjolt={jolt} moods={crewMoods} {arriving} leaving={lifting} />
    </div>
  {/key}
{:else if speech}
  <!-- Lines someone says over the chart (a caption's, a push's, a game's last word): a conversation, a line at a time. -->
  {@render talkStatus()}
  {#key `${journey.day}:${journey.step}:${journey.pending.length}:${step.type}:${enc?.outcome ?? ''}`}
    <Conversation lines={speech} name={speakerName} ontalk={spokenAnswer} onjolt={jolt} ondone={onwards} />
  {/key}
{:else if step.type === 'talk'}
  <!-- A conversation, no game: said over the chart where she is, the Captain answering. -->
  {@render talkStatus()}
  {#key `${journey.day}:${journey.step}:${journey.pending.length}:${step.talk}`}
    <Conversation lines={conversation(step.talk)} name={speakerName} said={saidOnce} onsaid={sayOnce} ontalk={talked} onjolt={jolt} ondone={() => (journey = proceed(journey, RIVER))} />
  {/key}
{:else if step.type === 'bingo'}
  <!-- Noon, Gaylord at the table: Ellie's other game, set down where the Snag table was (docs/bingo.md). -->
  {@const table = bingoTable(journey, step)}
  <div class="page bingo-page">
    {#key journey.mornings}
      <Bingo
        seed={(journey.seed + journey.mornings * 7919) >>> 0}
        players={table}
        names={Object.fromEntries([...table.map((p) => [p.id, p.human ? t('character.captain.you') : tagName(p.id)]), ['ellie', tagName('ellie')]])}
        moods={{ gaylord: 'nervous' }}
        onend={(winner) => (journey = bingoOver(journey, RIVER, winner))}
      />
    {/key}
  </div>
{:else if step.type === 'steam' || step.type === 'shot'}
  <!-- Under way: the map is the picture; Pause for the menu, or hold Skip to race on. (A shot at the landing too: Skip moves it on.) -->
  <div class="page steaming">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="status opens" class:opening={step.type === 'shot' && !!step.opening} role="button" tabindex="0" aria-label={t('log.open')} onclick={() => (logOpen = !logOpen)}>
      <span class="day">{heading}</span>
      {#if lastEntry}<TypedLine text={lastEntry} fresh={freshEntry} ontyped={typed} from={typedLines} online={(n) => ((typedLines = n), (linesTypedAt = performance.now()))} paused={racing} promptly={step.type === 'shot' || departing} />{/if}
    </div>
    {#if logOpen && journey.log?.length}<LogView entries={journey.log} today={Math.max(1, journey.mornings)} onclose={() => (logOpen = false)} />{/if}
    {#if step.type === 'shot' && step.say && !logOpen}
      <!-- A word over the map, held there till the player goes on (Willie at the Davenport landing). -->
      <div class="chatter"><Speech line={step.say as SpeechLine} name={called(step.say.who)} kind="centre" top={0} bottom={0} /></div>
    {:else if forkLine && !logOpen}
      <!-- An island ahead: the call goes up, and the two buttons are the helm till she's chosen (or she keeps to the main channel). -->
      {#key forkLine}
        <div class="chatter"><Speech line={forkLine} name={called('willie')} kind="centre" top={0} bottom={0} /></div>
      {/key}
    {:else if chatterNow && !logOpen}
      <!-- The crew passing the time as she steams: it closes by itself before the next, or with a tap. -->
      {#key chatterIndex}
        <div class="chatter"><Speech line={chatterNow} name={called(chatterNow.who)} kind="centre" top={0} bottom={0} onnext={() => (hushed = [...hushed, chatterIndex])} /></div>
      {/key}
    {/if}
    <div class="dock" use:heavy bind:this={steamDockEl}>
      {#if holdHint}<p class="hold-hint" role="status">{holdHint}</p>{/if}
      {#if forkAhead}
        <button class="ghost" onclick={() => steer('port')}>{t('river.port')}</button>
        <button onclick={() => steer('starboard')}>{t('river.starboard')}</button>
      {:else if chatterNow}
        <!-- The crew talking: the white button answers them (and closes it), it doesn't skip the river. -->
        {#if reading}<button class="ghost" onclick={() => (logOpen = false)}>{t('draw.close')}</button>{:else}<button class="ghost" data-heavy="true" onclick={onmenu}>{t('river.pause')}</button>{/if}
        <button onclick={() => (hushed = [...hushed, chatterIndex])}>{t('river.aye')}</button>
      {:else}
        {#if reading}<button class="ghost" onclick={() => (logOpen = false)}>{t('draw.close')}</button>{:else}<button class="ghost" data-heavy="true" onclick={onmenu}>{t('river.pause')}</button>{/if}
        {#if step.type === 'shot' && step.hold}
          <!-- (Held: on when the player says, once Willie's written it.) -->
          <button onclick={skipShot}>{step.next ?? t('river.next')}</button>
        {:else if step.type === 'shot'}
          <button onclick={skipShot}>{t('river.skip')}</button>
        {:else}
          <button data-heavy="true" disabled={racing} onclick={() => (racing = true)}>{t('river.skip')}</button>
        {/if}
      {/if}
    </div>
  </div>
{:else}
  <div class="page" class:charted={onRiver}>
    <!-- Where the boat stands: the day, the place, the purse, the crew's strength, the coal. -->
    {#if shipOpen}<ShipPage {journey} onrehire={(id, on) => (journey = setRehire(journey, id, on))} onstation={(id, station) => (journey = setStation(journey, id, station))} onclose={() => (shipOpen = false)} />{/if}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="status opens" class:unseen={!journey.mornings} role="button" tabindex="0" aria-label={t('log.open')} onclick={() => journey.log?.length && (logOpen = !logOpen)}>
      <span class="day">{heading}{#if step.type === 'hub'}&nbsp;· {t(`river.slot.${journey.time}`)}{/if}</span>
      <!-- The figures, on one line, under the title (above Willie's typing: a wrapped line of his moves nothing). -->
      {@render figures()}
      <span class="entry">{dockedEntry ?? ''}</span>

      <button class="ghost wheel" aria-label={t('ship.open')} onclick={() => (shipOpen = true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="2.5" />
          {#each [0, 45, 90, 135] as turn}<line x1="12" y1="2" x2="12" y2="22" transform="rotate({turn} 12 12)" />{/each}
        </svg>
      </button>
    </div>

    {#if jobBoard}
      <div class="shopping">
        <JobBoard
          jobs={hubOptions(journey, RIVER).map(({ option, open }) => ({ id: option.id, open, coal: option.coal }))}
          onjob={(id) => order(id)}
          onback={() => (journey = closeMenu(journey))}
        />
      </div>
    {:else if shopping && step.type === 'council'}
      {@const owned = (id: string) => journey.upgrades.includes(id)}
      <div class="shopping">
      {#if !shopOpen}
        <FrontPage
          news={RIVER_NEWS[journey.place]?.(journey) ?? null}
          shops={(step.shops ?? []).map((x) => x.id)}
          purse={journey.purse}
          leave={step.leave ?? t('river.castOff')}
          onshop={(id, page) => ((shop = id), (shopPage = page))}
          onmenu={onmenu}
          onleave={onwards}
        />
      {:else if shopOpen.id === 'diner'}        <Diner purse={journey.purse} price={itemPrice(journey, 'food')} strength={ITEMS.food.effect.tomorrow ?? 0} can={canBuy(journey, RIVER, 'food')} onorder={orderSupper} onback={() => (shop = null)} />
      {:else if shopOpen.id === 'chandlery'}
        <Chandlery
          start={shopPage === 'upgrades' ? 'upgrades' : 'repairs'}
          purse={journey.purse}
          snags={journey.snags}
          upgrades={shopOpen.items.filter((id) => id !== 'repair')}
          repairPrice={itemPrice(journey, 'repair')}
          canRepair={canBuy(journey, RIVER, 'repair')}
          price={(id) => itemPrice(journey, id)}
          {owned}
          onrepair={repairSnag}
          onupgrade={buyUpgrades}
          onback={() => (shop = null)}
        />
      {:else}
        <Exchange
          market={step.market ?? ''}
          cargo={journey.cargo ?? []}
          hold={holdSize(journey.parts)}
          coal={journey.coal}
          bunker={BOAT.bunker}
          purse={journey.purse}
          coalPrice={shopOpen.items.includes('coal') ? ITEMS.coal.price : null}
          coalFetches={shopOpen.items.includes('sellCoal') ? -ITEMS.sellCoal.price : null}
          ondeal={dealDone}
          onback={() => (shop = null)}
        />
      {/if}
      </div>
    {:else}
    {#if step.type === 'hub' || step.type === 'council' || step.type === 'caption' || step.type === 'fork'}
      <div class="scene">
        <!-- (On the chart, the map is the picture: she's on it, moored.) -->
        {#if !onRiver}<div class="boat"><BoatScene /></div>{/if}
        <!-- A word from the crew pops in over her, and goes by itself (or at a tap). -->
        {#if popped}<Speech line={popped} name={called(popped.who)} kind="centre" top={24} bottom={24} fit={onRiver} onnext={() => (popped = null)} />{/if}
      </div>
    {/if}

    <!-- (A page with nothing to say but Willie's entries: no empty box, just the boat and his typing.) -->
    <div class="panel intertitle" class:empty={step.type === 'caption' && !step.title && !step.lines.length && !stuckNote}>
      {#if step.type === 'hub'}
        <ul class="trader">
          {#each hubOptions(journey, RIVER) as { option, open } (option.id)}
            <!-- (Short of coal it would be wise to have, the Pilot Games' full bunker: its description says so, on a line of its own.) -->
            {@const short = open && !!option.recommendCoal && journey.coal < option.recommendCoal}
            <li>
              <span class="item"><strong>{t(`hub.${option.id}.name`)}</strong><small>{t(`hub.${option.id}.desc`, { n: journey.coal, max: BOAT.bunker })}{#if short}<br />{t('river.fullBunker')}{/if}</small></span>
              <button class="ghost" class:needs={!open && !option.cost && !!option.coal} disabled={!open} onclick={() => order(option.id)}>{#if option.cost || option.stake}<CostStack amount={(option.cost ?? 0) + (option.stake ?? 0)} snug />{:else}{!open && option.coal ? t('river.needsCoal', { n: option.coal }) : t('river.go')}{/if}</button>
            </li>
          {/each}
        </ul>
      {:else if step.type === 'fork'}
        {#each step.lines as line}
          {@const who = speaker(line)}
          <p class:said={!!who}>{#if who}<span class="who">{who}:</span>{' '}{/if}{line.text}</p>
        {/each}
      {:else if step.type === 'caption'}
        {#if step.title}<h2>{step.title}</h2>{/if}
        {#each step.lines as line}
          {@const who = speaker(line)}
          <p class:said={!!who}>{#if who}<span class="who">{who}:</span>{' '}{/if}{line.text}</p>
        {/each}
      {:else if step.type === 'council'}
        <h2>{t(step.title ?? 'river.council')}</h2>
        <ul class="trader">
          {#each step.trader as id}
            {@const item = ITEMS[id]}
            {@const owned = item.once && journey.upgrades.includes(id)}
            <li>
              <span class="item"><strong>{t(`item.${id}.name`)}</strong><small>{t(`item.${id}.desc`)}</small></span>
              <button class="ghost" disabled={!canBuy(journey, RIVER, id)} onclick={() => purchase(id)}>{owned ? t('river.owned') : itemPrice(journey, id) < 0 ? `+$${-itemPrice(journey, id)}` : `$${itemPrice(journey, id)}`}</button>
            </li>
          {/each}
        </ul>
        {#if !canCastOff(journey, RIVER)}<p class="warn">{t('river.needCoal', { n: step.coal })}</p>{/if}
      {:else if step.type === 'encounter' && enc?.outcome}
        {@const lines = closingLines(journey, step, enc.outcome)}
        {#if enc.iou}<p class="note">{t('river.iou', { n: enc.iou })}</p>{/if}
        {#each lines as line}
          {@const who = speaker(line)}
          <p class:said={!!who}>{#if who}<span class="who">{who}:</span>{' '}{/if}{line.text}</p>
        {/each}
        {#if taken.length}<p class="note">{t('river.troublesTaken', { list: taken.join(', ') })}</p>{/if}
        {#if enc.fixed.length}<p class="note">{t('river.absorbed', { list: enc.fixed.map(snagTitle).join(', ') })}</p>{/if}
      {/if}
      {#if stuckNote}<p class="note">{t('river.unstuck', { what: stuckNote })}</p>{/if}
      {#if carried.length && step.type !== 'caption'}
        <p class="carried" class:troubled={troubles > 0}>{t('river.snags')}: {carried.join(', ')}</p>
      {/if}
    </div>

    {/if}
    {#if logOpen && journey.log?.length}<LogView entries={journey.log} today={Math.max(1, journey.mornings)} onclose={() => (logOpen = false)} />{/if}
    {#if !shopping}
    <!-- (Pause, to the title, is held, as a move at the table is: a tap there by mistake would take her out of the game.) -->
    <div class="dock" use:heavy bind:this={dockEl}>
      {#if holdHint}<p class="hold-hint" role="status">{holdHint}</p>{/if}
      {#if step.type === 'fork'}
        <button class="ghost" onclick={() => fork('turn back')}>{t('river.turnBack')}</button>
        <button onclick={() => fork('push again')}>{t('river.pushAgain')}</button>
      {:else if journey.submenu}
        <button class="ghost" onclick={() => (journey = closeMenu(journey))}>{t('river.back')}</button>
      {:else}
        {#if reading}<button class="ghost" onclick={() => (logOpen = false)}>{t('draw.close')}</button>{:else}<button class="ghost" data-heavy="true" onclick={onmenu}>{t('river.pause')}</button>{/if}
      {/if}
      {#if step.type !== 'hub' && step.type !== 'fork'}
        <!-- (A page with Willie's entries on it waits till he's typed them: his last word isn't skipped.) -->
        <button disabled={step.type === 'council' && !canCastOff(journey, RIVER)} onclick={onwards}>
          {step.type === 'council' ? (step.leave ?? t('river.castOff')) : t('river.continue')}
        </button>
      {/if}
    </div>
    {/if}
  </div>
{/if}

<style>
  .over {
    position: relative;
    z-index: 1;
  }
  /* On the river, the board comes in when the round begins, not under the talk before it. */
  .river :global(.table > .felt) {
    transition:
      translate 0.8s ease-out,
      opacity 0.8s ease-out;
  }
  .river :global(.table.preamble > .felt) {
    translate: -120vw 0;
    opacity: 0;
  }
  .lifting :global(.table > .rivals) {
    animation: off-top 1.1s ease-in both;
  }
  .lifting :global(.table > .felt) {
    animation: off-left 1.1s ease-in 0.15s both;
  }
  .lifting :global(.table > .mine) {
    animation: off-right 1.1s ease-in 0.3s both;
  }
  .lifting :global(.table > .actions) {
    animation: off-bottom 0.9s ease-in 0.05s both;
  }
  .lifting :global(.table > :not(.rivals, .felt, .mine, .actions)) {
    animation: fade-out 0.5s both;
  }
  /* (Forward, easing out: run in reverse, the old drop also reversed its easing and landed with a thump.) */
  .arriving :global(.table > .rivals) {
    animation: rivals-in 1.4s cubic-bezier(0.22, 0.8, 0.3, 1) 0.4s both;
  }
  @keyframes rivals-in {
    from {
      transform: translateY(-14vh);
      opacity: 0;
    }
  }
  /* The first thing said waits till they're down, then comes in softly. */
  .arriving :global(.speech-slot) {
    animation: caption-in 0.8s ease-out 1.7s both;
    /* Its beats (a line said in parts) counted from when it comes in, not from when it's made: still in turn. */
    --beats-after: 1.7s;
  }
  @keyframes caption-in {
    from {
      transform: translateY(1.5vh);
      opacity: 0;
    }
  }
  .arriving :global(.table > .felt) {
    animation: off-left 0.8s ease-out 0.8s reverse both;
  }
  .arriving :global(.table > .mine) {
    animation: off-right 0.8s ease-out 0.9s reverse both;
  }
  .arriving :global(.table > .actions) {
    animation: off-bottom 0.7s ease-out 1s reverse both;
  }
  @keyframes off-top {
    to {
      transform: translate(-6vw, -110vh) rotate(-9deg);
    }
  }
  @keyframes off-left {
    to {
      transform: translate(-120vw, 4vh) rotate(6deg);
    }
  }
  @keyframes off-right {
    to {
      transform: translate(120vw, 6vh) rotate(-5deg);
    }
  }
  @keyframes off-bottom {
    to {
      transform: translateY(60vh);
    }
  }
  @keyframes fade-out {
    to {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .over :global(.table > *) {
      animation: none !important;
    }
  }
  /* Low on the screen, over the river below the boat, clear of her. */
  .chatter {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 6.5rem;
  }
  .chatter :global(.speech) {
    top: auto !important;
    bottom: 0;
  }
  /* The heading opens the log. */
  .opens {
    cursor: pointer;
  }
  .steaming .dock {
    animation: fade-in 0.6s ease 0.4s both;
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
  /* Everything but the rivals' row: a face changing as it's hit is worth seeing steady. */
  .jolt :global(.table > :not(.rivals)) {
    animation: jolt 0.55s ease-out;
  }
  @keyframes jolt {
    0% {
      transform: translate(0, 0) rotate(0);
    }
    12% {
      transform: translate(-14px, 9px) rotate(-1.6deg);
    }
    30% {
      transform: translate(10px, -6px) rotate(1.1deg);
    }
    50% {
      transform: translate(-6px, 3px) rotate(-0.6deg);
    }
    72% {
      transform: translate(3px, -1px) rotate(0.3deg);
    }
    100% {
      transform: none;
    }
  }
  /* A container, like the table: a caption here (the crew's chatter, a word of advice) is sized by the page, not the screen. */
  .page {
    container-type: inline-size;
    min-height: 100svh;
    display: grid;
    align-content: space-between;
    gap: 1rem;
    max-width: 480px;
    margin: 0 auto;
    padding: 1rem 1rem calc(1rem + var(--foot));
    position: relative;
    z-index: 51;
  }
  .page > :global(*) {
    --u: clamp(1rem, 3.7cqw, 1.7rem);
  }
  /* The figures over a conversation on the chart: where the town's page has them, above the conversation's layer. */
  .talk-status {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 52;
    max-width: 480px;
    margin: 0 auto;
    padding: 1rem;
    pointer-events: none;
  }
  /* In a shop: its page fills the screen under the heading, the ad at the top and the buttons at the bottom (a pick, or the other page, moves nothing). */
  .page:has(> .shopping) {
    grid-template-rows: auto minmax(0, 1fr);
    align-content: stretch;
    height: 100svh;
  }
  .shopping {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
  /* The opening shot: the heading ("Muscatine") comes up early, out of the black, so Willie's typing is seen as the view pans in. */
  .status.opening {
    animation: heading-in 2s ease 3s both;
  }
  @keyframes heading-in {
    from {
      opacity: 0;
    }
  }
  /* The figures on one line, the width of the page (up to the wheel: it's beside them now). */
  .figures {
    flex-basis: 100%;
    display: flex;
    justify-content: space-between;
    gap: 0.6rem;
    white-space: nowrap;
    font-size: min(0.85rem, 3.4vw);
  }
  .status {
    min-width: 0;
    padding-right: 3rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1rem;
    font-size: 0.85rem;
    color: var(--grey);
  }
  .scene {
    position: relative;
  }
  .boat {
    --boat-width: 100%;
    max-width: 280px;
    width: 100%;
    margin: 0 auto;
  }
  /* Before the first morning there's nothing to show yet; the row keeps its room. */
  .status.unseen {
    visibility: hidden;
  }
  /* The way into The Best Intentions: her paddle wheel, gently turning. */
  .wheel {
    position: absolute;
    top: 0.8rem;
    right: 1rem;
    width: 2.6rem;
    height: 2.6rem;
    padding: 0.2rem;
    border: none;
  }
  .wheel svg {
    width: 100%;
    height: 100%;
    fill: none;
    stroke: var(--paper);
    stroke-width: 1.3;
    animation: wheel 9s linear infinite;
  }
  @keyframes wheel {
    to {
      transform: rotate(360deg);
    }
  }
  /* His latest entry, docked: there at once, in a box the same height whatever he wrote (a long one scrolls). */
  .entry {
    flex-basis: 100%;
    display: block;
    min-width: 0;
    height: calc(4 * 1.4em + 0.4rem);
    overflow-y: auto;
    font-family: 'Special Elite', monospace;
    font-size: 0.85rem;
    line-height: 1.4;
    color: var(--paper);
    opacity: 0.85;
    white-space: pre-line;
    overflow-wrap: anywhere;
    border-top: 1px solid rgba(242, 239, 230, 0.4);
    margin-top: -0.05rem;
    padding-top: 0.4rem;
  }
  .status .day {
    flex-basis: 100%;
    font-family: var(--title-font);
    color: var(--paper);
    font-size: 1rem;
  }
  /* On the chart, the town's list (and the like) sits down on the buttons; the room above it is the scene's, where a
     word from the crew pops in, at its foot, as wide as the list: never over it. */
  .page.charted:has(> .scene) {
    grid-template-rows: auto minmax(0, 1fr) auto auto;
    align-content: stretch;
  }
  .page.charted > .scene {
    display: grid;
    align-content: end;
    padding-bottom: 0.5rem;
  }
  /* Edge to edge, as wide as the buttons below and a caption above (the card's auto margins would shrink it to its words). */
  .panel {
    align-self: center;
    width: 100%;
    box-sizing: border-box;
    box-shadow: none;
    padding: 1.5rem 1.25rem;
    text-align: left;
  }
  /* A list to pick from (the town's, the trader's): one line round it, not the card's two. */
  .panel:has(> .trader) {
    outline: none;
  }
  .panel h2 {
    text-align: center;
  }
  .panel.empty {
    visibility: hidden;
  }
  .panel p {
    margin: 0 0 0.7rem;
    line-height: 1.4;
  }
  .panel p:not(.said) {
    text-align: center;
  }
  .who {
    font-family: var(--title-font);
  }
  .trader {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.6rem;
  }
  .trader li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.75rem;
    align-items: center;
  }
  .item {
    display: grid;
  }
  .item small {
    color: var(--grey);
  }
  /* Every button on the list the same size (Go, the Mercantile's coins, "Needs coal"): a column, all aligned. */
  .trader button {
    font-size: 0.95rem;
    width: 4.5rem;
    height: 2.2rem;
    padding: 0 0.3rem;
    display: inline-grid;
    place-items: center;
  }
  /* Shut for want of coal: says so small, in two short lines, in the same size of button. */
  .trader button.needs {
    font-size: 0.64rem;
    letter-spacing: 0;
    line-height: 1.15;
    white-space: normal;
  }
  .warn,
  .note,
  .carried {
    color: var(--grey);
    font-size: 0.9rem;
  }
  .panel p.carried {
    margin-top: 1.1rem;
    text-align: left;
  }
  .carried.troubled {
    color: var(--paper);
  }
  .dock {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .next {
    margin-bottom: 1.6rem !important;
    text-wrap: balance;
  }
  .credits {
    margin: 0;
    display: grid;
    gap: 0.15rem;
    text-align: center;
  }
  .credits dt {
    margin-top: 0.8rem;
    color: var(--grey);
    font-size: 0.85rem;
  }
  .credits dd {
    margin: 0;
    line-height: 1.35;
    text-wrap: balance;
  }
  .dock {
    position: relative;
  }
  /* How to press a held button let go too soon: over the row, as at the table (ActionBar). */
  .dock > .hold-hint {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 0.6rem);
    z-index: 60;
    transform: translateX(-50%);
    width: max-content;
    max-width: 92%;
    margin: 0;
    padding: 0.45em 0.8em;
    background: var(--paper);
    color: var(--ink);
    font-size: 0.85rem;
    line-height: 1.3;
    text-align: center;
    text-wrap: balance;
    pointer-events: none;
    box-shadow: 0 0 0 2px #0c0c0b;
  }
  .dock > :only-child,
  .dock > .hold-hint + :last-child {
    grid-column: 1 / -1;
  }
  .dock button {
    padding: 0.6em 0.5em;
  }
</style>

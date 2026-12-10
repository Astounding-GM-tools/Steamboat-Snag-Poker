<script lang="ts">
  import { untrack } from 'svelte';
  import { DEFAULT_CONFIG, ROSTER, Rng, finaleSetup, finishFinale, newGame, nextMonth, submitAction, type Action, type GameState, type HighRollersResult, type HighRollersState, type SessionPlayer } from '../engine';
  import CardZoom from './CardZoom.svelte';
  import HandLadder from './HandLadder.svelte';
  import LeagueTable from './LeagueTable.svelte';
  import PassAndPlay from './PassAndPlay.svelte';
  import HighRollersTable from './HighRollersTable.svelte';
  import Journey from './Journey.svelte';
  import MonthEnd from './MonthEnd.svelte';
  import Title from './Title.svelte';
  import { loadBest, loadGame, loadJourney, recordResult, saveGame, saveJourney, setOnRiver, wasOnRiver } from './storage';
  import { SCENES } from '../story/dev';
  import { bigHand, setWhere, track } from '../report';
  import { giveButtons, newTutorial, rematch, skipToButtons, skipToHands, tutorialScript, TUTORIAL } from '../story/chapters/00_tutorial/tutorial';
  import { roundScript, type Script } from '../story/mechanics/script';

  /** Lessons and story encounters, by the id a game carries. */
  const scripts: Record<string, Script> = { [TUTORIAL]: tutorialScript };

  let best = $state(loadBest());
  /** Paused or saved voyage, shown as "Continue" on the title screen. */
  let saved = $state.raw<GameState | null>(loadGame());
  // Engine state is replaced wholesale on every move, so keep it out of deep reactivity.
  let game = $state.raw<GameState | null>(null);
  /** The voyage is over (broke, or the last afloat): its ending card is up. */
  let ended = $state(false);

  /** Which voyage this is: a new one (or one picked up again) gets a fresh table. */
  let voyage = $state(0);
  function newVoyage(g: GameState) {
    voyage++;
    ended = false;
    setGame(g);
  }

  function setGame(g: GameState | null) {
    game = g;
    // A lesson is played, not saved: it never takes the place of your voyage.
    if (g && !g.story) {
      saveGame(g);
      saved = loadGame();
    }
  }

  // Events from the League and the lessons (report.ts: anonymous counts, the live site only). Which mode it is
  // (`league`, or the lesson's script id), the crossing it's at, and your purse.
  const mode = (g: GameState) => g.story ?? 'league';
  const you = (g: GameState) => g.players.find((p) => p.ai === null);
  const gaugesOf = (g: GameState) => ({ day: g.month, purse: you(g)?.money });

  function start() {
    track('league start');
    ended = false;
    newVoyage(newGame(Date.now() >>> 0, DEFAULT_CONFIG));
  }

  function startTutorial() {
    track('tutor start');
    ended = false;
    newVoyage(newTutorial(Date.now() >>> 0));
  }
  /**
   * In development: a League of four (you and three rivals, drawn), whose first crossing ends at the final
   * table, for trying the finale without a whole League (finaleSoon() in the console). It's a voyage like any
   * other: it replaces the one in progress.
   */
  function finaleSoon() {
    const drawn = new Rng(Date.now() >>> 0).shuffle(ROSTER.filter((c) => !c.follows && c.tier !== 'rascal')).slice(0, 3);
    ended = false;
    newVoyage(newGame(Date.now() >>> 0, DEFAULT_CONFIG, drawn.map((def) => ({ def, joins: 'start' as const }))));
  }
  /** In development, the High Rollers table on its own (highRollers() in the console; highRollers(40) seats everyone with $40, quicker to an ending; highRollers(40, 2) with two rivals). */
  let highRollers = $state<{ purse?: number; rivals?: number } | null>(null);
  /** The story: playing it (`fresh`: a new voyage, not the one saved). */
  let river = $state<{ fresh: boolean } | null>(null);
  let riverSaved = $state(!!loadJourney());
  /** In development: straight to a scene of the story (it replaces the one saved). */
  function jump(scene: number) {
    saveJourney(SCENES[scene].state());
    river = { fresh: false };
  }
  function leaveRiver() {
    river = null;
    riverSaved = !!loadJourney();
  }
  /** In development, pass-and-play on this device (passAndPlay(2) in the console: two people; passAndPlay(2, 1) and an AI). */
  let passPlay = $state<SessionPlayer[] | null>(null);
  function devTable({ purse, rivals }: { purse?: number; rivals?: number }) {
    const drawn = rivals ? new Rng(Date.now() >>> 0).shuffle(ROSTER.filter((c) => !c.follows && c.tier !== 'rascal')).slice(0, rivals).map((c) => c.id) : undefined;
    return { ...(purse ? { money: purse } : {}), ...(drawn ? { rivals: drawn } : {}) };
  }
  // A voyage in progress opens where it was left (a phone that slept, a page reloaded): the title is a Menu away.
  // The story first, if that's where you were (however you got there: the dev menu's jumps are saved like any voyage).
  if (wasOnRiver() && loadJourney()) river = { fresh: false };
  else if (untrack(() => saved)) resume();
  $effect(() => setOnRiver(!!river));
  // Where we are, for an error report: the League or a lesson, and its crossing (the story keeps its own).
  $effect(() => {
    if (river) return;
    const g = game;
    setWhere(g ? { game: mode(g), crossing: g.month, phase: g.phase } : { game: passPlay ? 'pass and play' : highRollers ? 'high rollers' : 'title' });
  });
  if (import.meta.env.DEV) {
    const w = window as unknown as Record<string, unknown>;
    w.startTutorial = startTutorial;
    // Straight to Morag's lesson on the hands (the tutorial's round three, if you don't know them).
    w.handsLesson = () => {
      ended = false;
      newVoyage(skipToHands(Date.now() >>> 0));
    };
    w.highRollers = (purse?: number, rivals?: number) => (highRollers = { purse, rivals });
    w.passAndPlay = (people = 2, ais = 0) => {
      const drawn = new Rng(Date.now() >>> 0).shuffle(ROSTER.filter((c) => !c.follows && c.tier !== 'rascal'));
      passPlay = [
        ...drawn.slice(0, people).map((c) => ({ id: c.id })),
        ...drawn.slice(people, people + ais).map((c) => ({ id: c.id, ai: c.ai })),
      ];
    };
    w.finaleSoon = finaleSoon;
    // The story from its start (river() in the console; river(false) picks up the one saved).
    w.river = (fresh = true) => (river = { fresh });
    // A story's full table: you and n rivals at the first crossing (a story, so never saved; fullTable(2) in the console).
    w.fullTable = (n = 2) => {
      const drawn = new Rng(Date.now() >>> 0).shuffle(ROSTER.filter((c) => !c.follows && c.tier !== 'rascal')).slice(0, 5);
      newVoyage(newGame(Date.now() >>> 0, DEFAULT_CONFIG, drawn.map((def) => ({ def, joins: 'start' as const })), { story: 'fullTable', tables: [drawn.slice(0, n).map((d) => d.id)] }));
    };
    // Straight to the first hand for buttons; give purses (yours, hers) to try an ending.
    w.tutorialButtons = (mine?: number, hers?: number) => {
      const g = skipToButtons(Date.now() >>> 0);
      if (mine) g.players[0].money = mine;
      if (hers) g.players[1].money = hers;
      newVoyage(g);
    };
  }

  /** Something an answer in a conversation set going. */
  function talkEffect(effect: string) {
    // (A lesson's steps: the rematch, out come the buttons, done.)
    if (game?.story) track('tutor step', [effect], gaugesOf(game));
    if (effect === 'end') pause();
    else if (effect === 'next') next();
    else if (effect === 'rematch' && game) {
      // Another knockout, for buttons, from the start.
      ended = false;
      setGame(rematch(game));
    } else if (effect === 'buttons' && game) {
      // The lesson's last arranged round is over: out come the buttons, and on to a real game.
      game = giveButtons(game);
      next();
    }
    else if (import.meta.env.DEV) console.info('talk effect:', effect);
  }

  function resume() {
    if (!saved) return;
    voyage++;
    ended = false;
    game = saved;
  }

  function act(action: Action) {
    if (!game) return;
    const was = game;
    const g = submitAction(game, action);
    // A hand settled: a big one laid (four of a kind or better), and the crossing or the voyage over.
    const result = g.round?.result;
    if (result && result !== was.round?.result) {
      const me = g.round!.seats.findIndex((seat) => seat.playerId === you(g)?.id);
      const name = bigHand(me >= 0 ? result.hands[me] : null);
      if (name) track('big hand', [name, mode(g)], gaugesOf(g));
    }
    if (g.phase !== was.phase && (g.phase === 'monthEnd' || g.phase === 'gameOver' || g.phase === 'victory')) track(g.phase === 'monthEnd' ? 'crossing end' : `${mode(g)} ${g.phase === 'victory' ? 'won' : 'lost'}`, [mode(g)], gaugesOf(g));
    if (!g.story && (g.phase === 'gameOver' || g.phase === 'victory')) best = recordResult(g.month, g.phase === 'victory');
    setGame(g);
  }

  function next() {
    if (!game) return;
    ended = false;
    setGame(nextMonth(game));
  }

  /** The final table, saved with the voyage at every move. */
  function saveTable(table: HighRollersState) {
    if (game?.phase === 'finale') setGame({ ...game, finaleTable: table });
  }

  /** The final table is over: the voyage is finished, recorded, and it's back to the title. */
  function finished(result: HighRollersResult) {
    if (!game) return;
    track('league finale', [String(result.place)], { day: game.month, purse: result.score });
    const g = finishFinale(game, result);
    best = recordResult(g.month, result.place === 0, result.score);
    setGame(g);
    game = null;
  }

  function pause() {
    ended = false;
    game = null;
  }
</script>

<div class="film">
  {#if river}
    {#key river}<Journey fresh={river.fresh} onmenu={leaveRiver} onrestart={() => (river = { fresh: true })} />{/key}
  {:else if passPlay}
    <PassAndPlay players={passPlay} onmenu={() => (passPlay = null)} />
  {:else if highRollers}
    {#key highRollers}<HighRollersTable onmenu={() => (highRollers = null)} setup={devTable(highRollers)} />{/key}
  {:else if game?.phase === 'finale'}
    <!-- The League's last four at the final table (the same deal again if a voyage is picked up here). -->
    {#key game.rngState}<HighRollersTable onmenu={pause} setup={finaleSetup(game)} saved={game.finaleTable} onsave={saveTable} onfinish={finished} />{/key}
  {:else if game}
    {#key voyage}<LeagueTable {game} onaction={act} onnext={next} onend={() => (ended = true)} onmenu={pause} script={game.story ? roundScript(scripts[game.story], game.month) : undefined} ontalk={talkEffect} />{/key}
    {#if ended}
      <MonthEnd {game} onpause={pause} onagain={() => start()} />
    {/if}
  {:else}
    <Title savedMonth={saved?.month ?? null} onstart={() => start()} oncontinue={resume} ontutorial={startTutorial} onstory={(afresh) => (river = { fresh: afresh || !riverSaved })} storySaved={riverSaved} scenes={import.meta.env.DEV ? SCENES.map((s) => s.label) : []} onscene={jump} />
  {/if}
</div>
<CardZoom />
<HandLadder />

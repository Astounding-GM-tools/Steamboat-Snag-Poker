/**
 * The rapids' stages in isolation: each from its dev scene, the boat as a careful captain brings her (both
 * overhauls, supper the night before), and coal enough never to turn back. Each player type pushes until
 * the stage is cleared: how many loads it took is the number that matters (nobody's expected up on the
 * first push, so failing it tells nothing). Molly, Campbell and Duckie, then the Long Reach.
 *   npm run sim -- scripts/stages.sim.ts
 *   STAGES_SEEDS=200 npm run sim -- scripts/stages.sim.ts
 *   STAGES_ONLY=Louie STAGES_HELM=2 npm run sim -- scripts/stages.sim.ts (one stage; the helm overhauled)
 */
import { it } from 'vitest';
import { chooseAction, viewFor } from '../src/engine/ai';
import type { AiId } from '../src/engine/characters';
import { Rng } from '../src/engine/rng';
import { SCENES } from '../src/story/dev';
import { RIVER } from '../src/story/river';
import { currentStep, handDone, leaveEncounter, myMoveOwed, mySeatAt, playEncounter, proceed, pushAgain, type JourneyState } from '../src/story/mechanics';

const SEEDS = Number(process.env.STAGES_SEEDS ?? 100);
/** The players, by the AI that plays their seat (the playtest's personas: careful, loose, novice, reckless). */
const PLAYERS: Record<string, AiId> = { careful: 'careful', loose: 'loose', novice: 'stubborn', reckless: 'swashbuckler' };
const STAGES = [
  { label: 'Molly', scene: 'The Rapids: Moline Chain' },
  { label: 'Campbell & Duckie', scene: 'The Rapids: Campbell’s Chain' },
  { label: 'Louie & Smith (+ Ellie)', scene: 'The Rapids: the Long Reach' },
];
/** A careful captain's boat at the rapids, as the dev jumps have it, with coal enough never to turn back. */
// (STAGES_HELM=2: the Hydraulic Control System bought too, the rudder at its second tier: Ellie twice the help on the Long Reach.)
const HELM = Number(process.env.STAGES_HELM ?? 1);
const fit = (s: JourneyState): JourneyState => ({ ...s, parts: { ...s.parts, boiler: 2, engine: 2, rudder: HELM }, upgrades: ['boilerOverhaul', 'engineOverhaul', ...(HELM > 1 ? ['helmOverhaul'] : [])], tomorrow: 4, coal: 99 });

/** Pushes until it's cleared (null: not in 30). */
function pushesToClear(scene: string, ai: AiId, seed: number): { pushes: number | null; strength: number } {
  const rng = new Rng(seed);
  let s = fit({ ...SCENES.find((x) => x.label === scene)!.state(), seed: seed * 7919, rngState: seed * 104729 });
  let stage: string | null = null;
  let pushes = 0;
  let strength = 0;
  for (let n = 0; n < 200000; n++) {
    const step = currentStep(s, RIVER);
    if (!step) break;
    if (step.type === 'encounter') {
      const e = s.encounter;
      if (!e) {
        s = proceed(s, RIVER);
        continue;
      }
      if (!stage) {
        stage = e.def.id;
        strength = e.session.seats[0].money;
      }
      if (e.outcome) {
        pushes++;
        if (e.outcome === 'solved') return { pushes, strength };
        if (pushes >= 30) return { pushes: null, strength };
        s = leaveEncounter(s, RIVER);
        continue;
      }
      if (e.session.phase === 'hand') {
        const me = mySeatAt(e);
        s = playEncounter(s, myMoveOwed(s) ? chooseAction(ai, viewFor(e.session.round!, me, e.session.config), e.session.config, rng) : null);
      } else s = handDone(s, RIVER);
    } else if (step.type === 'fork') s = pushAgain(s, RIVER);
    else if (stage) break;
    else s = proceed(s, RIVER);
  }
  return { pushes: null, strength };
}

it('counts the loads each stage takes', { timeout: 3_600_000 }, () => {
  const rows: string[] = ['| stage | player | 1st push | ≤2 | ≤3 | ≤5 | median | not in 30 |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const stage of STAGES.filter((x) => !process.env.STAGES_ONLY || x.label.startsWith(process.env.STAGES_ONLY))) {
    for (const [player, ai] of Object.entries(PLAYERS)) {
      const runs = Array.from({ length: SEEDS }, (_, k) => pushesToClear(stage.scene, ai, k + 1));
      const got = runs.map((r) => r.pushes).filter((p): p is number => p !== null).sort((a, b) => a - b);
      const within = (k: number) => `${Math.round((100 * got.filter((p) => p <= k).length) / SEEDS)}%`;
      const median = got.length >= SEEDS / 2 ? String(got[Math.floor(SEEDS / 2)]) : '–';
      rows.push(`| ${stage.label} (strength ${runs[0].strength}) | ${player} | ${within(1)} | ${within(2)} | ${within(3)} | ${within(5)} | ${median} | ${SEEDS - got.length} |`);
    }
  }
  process.stdout.write('\n' + rows.join('\n') + '\n');
});

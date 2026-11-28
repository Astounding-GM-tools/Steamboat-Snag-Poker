/**
 * Walking every conversation in a cue file: every way its place's conditions can fall, every outcome of a
 * hand, whoever holds its snags, whichever speech a `one of` picks and however far an `in turn` has got;
 * and in each, every answer, every move made early or in its time, every tap on. The way through is the
 * table's own (Table.svelte: fire, nextLine, answer, go), so what the walk finds is what a player would.
 *
 * What it says is wrong: a line never said, whatever happens; a conversation you can't get out of; an
 * answer whose effect its place doesn't act on, or an effect its place acts on that no answer has; a
 * condition or a value its place gives that its file never uses, or one its file needs that it doesn't give.
 */
import type { Outcome, SpeechLine } from '../ui/Speech.svelte';
import { NAMED_LINE, OVER_THE_MAP, cueRound, mapLines, namedLine, readPlace, type CuePlace } from './cue';
import type { Trigger } from './mechanics';

/** How a hand can end, as the table counts it (fire): the game over either way, or a win (a snag dumped, or kept), or a loss. */
const ENDINGS: Outcome[][] = [['wonAll'], ['lostAll'], ['won', 'dumped'], ['won', 'kept'], ['lost']];
const END = -1;

/** Every way a list of things can fall: each of `n` choices from `of`. */
function* every<T>(n: number, of: readonly T[]): Generator<T[]> {
  if (n === 0) {
    yield [];
    return;
  }
  for (const rest of every(n - 1, of)) for (const x of of) yield [...rest, x];
}

/** The lines said when a moment comes, as the table filters them (fire): for this outcome, these snags where they are. */
function said(lines: SpeechLine[], outcomes: Outcome[], holders: Record<number, 'you' | 'them' | null>): SpeechLine[] {
  return lines.filter((l) => (!l.when || [l.when].flat().some((w) => outcomes.includes(w))) && (l.holding ?? []).every((h) => holders[h.snag] === h.by));
}

/** Where the talk goes from line `i` (nextLine): to `go`, or the line's own next, or the next in order that isn't in a part. */
function onFrom(lines: SpeechLine[], i: number, go?: string): number {
  const to = go ?? lines[i].next;
  const k = to ? lines.findIndex((l) => l.id === to) : lines.findIndex((l, j) => j > i && !l.branch);
  return k < 0 ? END : k;
}

/** Everywhere the talk can go from line `i`: each answer (answer), the move made early (go's skip), or on (a tap, the timer, the move). */
function ways(lines: SpeechLine[], i: number): number[] {
  const l = lines[i];
  if (!l.replies) return [onFrom(lines, i)];
  const out = l.replies.map((r) => (r.end ? END : onFrom(lines, i, r.go)));
  if (l.require) {
    // The move tapped while the answers still stood: on past this line, and past the next if it asks for a move (or is an aside with nothing to answer).
    let j = onFrom(lines, i);
    if (j !== END && (lines[j].require || (!lines[j].replies && lines[j].size === 'aside'))) j = onFrom(lines, j);
    out.push(j);
  }
  return out;
}

/** One conversation walked: the lines it can reach, and those it can reach but never leave. */
function walk(lines: SpeechLine[]): { reached: Set<number>; traps: number[] } {
  const reached = new Set<number>();
  const todo = lines.length ? [0] : [];
  while (todo.length) {
    const i = todo.pop()!;
    if (i === END || reached.has(i)) continue;
    reached.add(i);
    todo.push(...ways(lines, i));
  }
  // Those that can get out: the end, then anything that goes to one that can, until nothing more joins.
  const out = new Set<number>([END]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const i of reached) if (!out.has(i) && ways(lines, i).some((j) => out.has(j))) out.add(i), (grew = true);
  }
  return { reached, traps: [...reached].filter((i) => !out.has(i)) };
}

/** Everything wrong with a place's file, by its line (empty if nothing is). */
export function walkPlace(place: CuePlace): string[] {
  const problems: string[] = [];
  const at = (n: number) => `${place.file}.cue:${n}`;
  let script;
  try {
    script = readPlace(place).script;
  } catch (e) {
    return [(e as Error).message];
  }
  // Each line's id as the table knows it, and where it's written.
  const written = new Map<string, number>();
  for (const s of script.sections) s.lines.forEach((l, i) => written.set(`${place.file}:${s.line}:${l.starts ?? i}`, l.line));
  const reached = new Set<string>();
  const traps = new Set<string>();
  const effects = new Set<string>();
  const snags = Object.values(place.snags ?? {});
  const values = Object.fromEntries((place.values ?? []).map((v) => [v, '1']));
  // (Picks and turns only where a section has them: a file without costs nothing for them.)
  const varied = script.sections.filter((s) => s.tags.length);
  const picks = Math.max(1, ...varied.map((s) => s.lines.filter((l) => !l.inPart).length));
  const turns = varied.some((s) => s.tags.some((t) => t.name === 'in')) ? [undefined, ...Array.from({ length: picks }, (_, k) => k)] : [undefined];

  for (const fall of every(place.conditions.length, [true, false])) {
    const now = Object.fromEntries(place.conditions.map((c, k) => [c, fall[k]]));
    for (let pick = 0; pick < picks; pick++)
      for (const turn of turns) {
        let round;
        try {
          round = cueRound(script, place.file, now, { pick: () => pick, turn, values, snags: place.snags });
        } catch (e) {
          problems.push((e as Error).message);
          continue;
        }
        for (const [trigger, lines] of Object.entries(round) as [Trigger, SpeechLine[]][])
          for (const outcomes of trigger === 'verdict' ? ENDINGS : [['lost'] as Outcome[]])
            for (const where of every(snags.length, ['you', 'them', null] as const)) {
              const holders = Object.fromEntries(snags.map((n, k) => [n, where[k]]));
              const these = said(lines, outcomes, holders);
              const w = walk(these);
              for (const i of w.reached) {
                reached.add(these[i].id!);
                for (const r of these[i].replies ?? []) if (r.effect) effects.add(r.effect);
              }
              for (const i of w.traps) traps.add(these[i].id!);
            }
      }
  }

  // Captions over the map: said whenever their place calls for them (and every one it calls for is there: reading checked).
  for (const s of script.sections.filter((x) => x.moment === OVER_THE_MAP)) {
    s.lines.forEach((_, i) => reached.add(`${place.file}:${s.line}:${i}`));
    try {
      mapLines(readPlace(place), s.conditions[0].name, values);
    } catch (e) {
      problems.push((e as Error).message);
    }
  }
  // Named lines: said whenever their place calls for them.
  for (const s of script.sections.filter((x) => x.moment === NAMED_LINE)) {
    reached.add(`${place.file}:${s.line}:0`);
    try {
      namedLine(readPlace(place), s.conditions[0].name, values, 'willie');
    } catch (e) {
      problems.push((e as Error).message);
    }
  }
  for (const [id, n] of written) if (!reached.has(id)) problems.push(`${at(n)}: never said, whatever happens`);
  for (const id of traps) problems.push(`${at(written.get(id) ?? 0)}: a conversation can get stuck here, with no way on`);
  const answered = new Set(script.sections.flatMap((s) => s.lines.flatMap((l) => l.choices.flatMap((c) => c.tags.map((t) => t.name)))));
  for (const e of answered) if (!place.effects.includes(e)) problems.push(`${place.file}.cue: an answer does "${e}", which its place doesn't act on (${place.effects.join(', ') || 'nothing'})`);
  for (const e of place.effects) if (!effects.has(e)) problems.push(`${place.file}.cue: its place acts on "${e}", but no answer that can be given does it`);
  const named = new Set(script.sections.flatMap((s) => s.conditions.map((c) => c.name)));
  for (const c of place.conditions) if (!named.has(c)) problems.push(`${place.file}.cue: its place gives "${c}", but no section turns on it`);
  for (const v of place.values ?? []) if (!place.text.includes(`{${v}}`)) problems.push(`${place.file}.cue: its place fills {${v}}, but no line has it`);
  return [...new Set(problems)];
}

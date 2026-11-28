/**
 * Cue scripts at this game's tables (docs/cue-format.md): what a section's moment means here (on the
 * deal, on a street, after the hand), what this game's tags do to a line, and who a speaker is. The
 * conditions are each place's own, named by the code that knows them (the Derry Belle knows whether
 * the in-laws have warmed to you); a section is said when all of its hold.
 */
import { checkJumps, CueError, parseCue, type CueLine, type CueScript, type CueSection } from '../cue/parse';
import type { Outcome, Reply, SpeechLine } from '../ui/Speech.svelte';
import type { RoundScript, Trigger } from './mechanics';

/** The moments a section can be said at the table. */
export const MOMENTS: Record<string, Trigger> = {
  'on the deal': 'deal',
  'on the flop': 'flop',
  'on the turn': 'turn',
  'on the river': 'river',
  'after the hand': 'verdict',
};

/**
 * What a line's tags do: `aside` a short remark; `once` said once a voyage (`once: key`, or `once tonight`);
 * `when: lost` only after that outcome of the hand (won, lost, dumped, kept, wonAll, lostAll); the rest, as their names say.
 */
const LINE_TAGS = ['aside', 'once', 'when', 'jolt', 'show', 'dealing'] as const;
const OUTCOMES: readonly Outcome[] = ['won', 'dumped', 'kept', 'lost', 'wonAll', 'lostAll'];
/** What a section's tags do: `one of` says one of its speeches (the game picks which), not all of them. */
const SECTION_TAGS = ['one of'] as const;
/** What a direction can be: the same line, said nervous or confident (the crew's moods). */
const DIRECTIONS = ['nervous', 'confident'] as const;

/** `MORAG` is `morag`, `STEAMBOAT BILL` is `steamboatBill`, `YOU` is you. */
export const speakerId = (name: string): string =>
  name
    .toLowerCase()
    .split(/[\s.'’-]+/)
    .filter(Boolean)
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w))
    .join('');

/** A cue file read and checked: its moments known, its tags this game's, its jumps landing, its conditions the ones its place knows (if it says). */
export function readCue(text: string, file: string, conditions?: readonly string[]): CueScript {
  const script = parseCue(text, file);
  checkJumps(script, file);
  for (const s of script.sections) {
    if (!(s.moment in MOMENTS)) throw new CueError(`"${s.moment}" isn't a moment (${Object.keys(MOMENTS).join(', ')})`, file, s.line);
    for (const t of s.tags) if (!(SECTION_TAGS as readonly string[]).includes(tagName(t))) throw new CueError(`"${tagName(t)}" isn't a section's tag (${SECTION_TAGS.join(', ')})`, file, s.line);
    for (const c of s.conditions) if (conditions && !conditions.includes(c.name)) throw new CueError(`"${c.name}" isn't a condition here (${conditions.join(', ')})`, file, s.line);
    for (const l of s.lines) {
      if (!l.speaker) throw new CueError('Narration isn’t said at the table', file, l.line);
      for (const t of l.tags) if (!(LINE_TAGS as readonly string[]).includes(t.name)) throw new CueError(`"${t.name}" isn't a tag (${LINE_TAGS.join(', ')})`, file, l.line);
      const when = l.tags.find((t) => t.name === 'when');
      if (when && !OUTCOMES.includes(when.value as Outcome)) throw new CueError(`"when: ${when.value ?? ''}" isn't an outcome (${OUTCOMES.join(', ')})`, file, l.line);
      for (const d of l.directions)
        if (!(DIRECTIONS as readonly string[]).includes(d.direction)) throw new CueError(`"(${d.direction})" isn't a direction (${DIRECTIONS.join(', ')})`, file, l.line);
      for (const c of l.choices) if (c.tags.length > 1) throw new CueError('An answer does one thing at most', file, c.line);
      if (l.jump === 'end' && !l.inPart) throw new CueError('`-> end` after a line ends a part; here, the talk just goes on (an answer can end it)', file, l.line);
    }
  }
  return script;
}

/** A tag's whole name: `[one of]` is one tag, its name `one`, its value `of`. */
const tagName = (t: { name: string; value?: string }) => (t.value ? `${t.name} ${t.value}` : t.name);

/** Which of a place's conditions hold right now, by name. */
export type Holds = Record<string, boolean>;

const holds = (s: CueSection, now: Holds) => s.conditions.every((c) => !!now[c.name] !== c.not);

/** A section's lines as the table says them. `day` makes a `once tonight` once a day. */
export function cueLines(section: CueSection, file: string, day = 0): SpeechLine[] {
  const lines = section.lines;
  // (Ids are the section's own: two sections said together may both have a part called `no`.)
  const own = (name: string | number) => `${file}:${section.line}:${name}`;
  const idOf = (l: CueLine, i: number) => own(l.starts ?? i);
  const to = (target: string) => (target === 'start' ? idOf(lines[0], 0) : own(target));
  return lines.map((l, i): SpeechLine => {
    const tag = (name: string) => l.tags.find((t) => t.name === name);
    const once = tag('once');
    const when = tag('when');
    const alt = Object.fromEntries(l.directions.map((d) => [d.direction, d.beats.length === 1 ? d.beats[0] : d.beats]));
    // In a part, each line runs on to the next in the part (the last ends it), unless it says where.
    const following = l.inPart && lines[i + 1]?.inPart && !lines[i + 1].starts ? idOf(lines[i + 1], i + 1) : undefined;
    const next = l.jump && l.jump !== 'end' ? to(l.jump) : l.jump === 'end' ? undefined : following;
    const replies: Reply[] = l.choices.map((c) => ({
      label: c.label,
      ...(c.to === 'end' ? { end: true } : c.to ? { go: to(c.to) } : {}),
      ...(c.tags[0] ? { effect: c.tags[0].name } : {}),
    }));
    return {
      id: idOf(l, i),
      size: tag('aside') ? 'aside' : 'scene',
      who: speakerId(l.speaker!),
      text: l.beats.length === 1 ? l.beats[0] : l.beats,
      ...(l.directions.length ? { alt } : {}),
      ...(replies.length ? { replies } : {}),
      ...(l.inPart ? { branch: true } : {}),
      ...(next ? { next } : {}),
      ...(once ? { once: once.value === 'tonight' ? `${file}:${day}` : (once.value ?? own(i)) } : {}),
      ...(when ? { when: when.value as Outcome } : {}),
      ...(tag('jolt') ? { jolt: true } : {}),
      ...(tag('show') ? { show: true } : {}),
      ...(tag('dealing') ? { dealing: true } : {}),
    };
  });
}

/** How a round's talk is told: the day (for `once tonight`), and which of several a `one of` section says (an index under `n`). */
export interface CueRoundOptions {
  day?: number;
  pick?: (n: number) => number;
}

/** A round's talk from a cue file: every section whose conditions hold, by its moment, in the file's order. */
export function cueRound(script: CueScript, file: string, now: Holds, { day = 0, pick = () => 0 }: CueRoundOptions = {}): RoundScript {
  const round: RoundScript = {};
  for (const s of script.sections) {
    if (!holds(s, now)) continue;
    const trigger = MOMENTS[s.moment];
    let lines = cueLines(s, file, day);
    // One of its speeches (the parts it jumps to stay, reached only by a jump).
    if (s.tags.some((t) => tagName(t) === 'one of')) {
      const said = lines.filter((l) => !l.branch);
      const one = said[pick(said.length) % said.length];
      lines = lines.filter((l) => l === one || l.branch);
    }
    round[trigger] = [...(round[trigger] ?? []), ...lines];
  }
  return round;
}

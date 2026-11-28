/**
 * Cue scripts at this game's tables (docs/cue-format.md): what a section's moment means here (on the
 * deal, on a street, after the hand), what this game's tags do to a line, and who a speaker is. The
 * conditions are each place's own, named by the code that knows them (the Derry Belle knows whether
 * the in-laws have warmed to you); a section is said when all of its hold.
 */
import { checkJumps, CueError, parseCue, type CueLine, type CueScript, type CueSection } from '../cue/parse';
import type { Reply, SpeechLine } from '../ui/Speech.svelte';
import type { RoundScript, Trigger } from './mechanics';

/** The moments a section can be said at the table. */
export const MOMENTS: Record<string, Trigger> = {
  'on the deal': 'deal',
  'on the flop': 'flop',
  'on the turn': 'turn',
  'on the river': 'river',
  'after the hand': 'verdict',
};

/** What a line's tags do: `aside` a short remark; `once` said once a voyage (`once: key`, or `once tonight`); the rest, as their names say. */
const LINE_TAGS = ['aside', 'once', 'jolt', 'show', 'dealing'] as const;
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
    for (const c of s.conditions) if (conditions && !conditions.includes(c.name)) throw new CueError(`"${c.name}" isn't a condition here (${conditions.join(', ')})`, file, s.line);
    for (const l of s.lines) {
      if (!l.speaker) throw new CueError('Narration isn’t said at the table', file, l.line);
      for (const t of l.tags) if (!(LINE_TAGS as readonly string[]).includes(t.name)) throw new CueError(`"${t.name}" isn't a tag (${LINE_TAGS.join(', ')})`, file, l.line);
      for (const d of l.directions)
        if (!(DIRECTIONS as readonly string[]).includes(d.direction)) throw new CueError(`"(${d.direction})" isn't a direction (${DIRECTIONS.join(', ')})`, file, l.line);
      for (const c of l.choices) if (c.tags.length > 1) throw new CueError('An answer does one thing at most', file, c.line);
      if (l.jump === 'end' && !l.inPart) throw new CueError('`-> end` after a line ends a part; here, the talk just goes on (an answer can end it)', file, l.line);
    }
  }
  return script;
}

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
      ...(tag('jolt') ? { jolt: true } : {}),
      ...(tag('show') ? { show: true } : {}),
      ...(tag('dealing') ? { dealing: true } : {}),
    };
  });
}

/** A round's talk from a cue file: every section whose conditions hold, by its moment, in the file's order. */
export function cueRound(script: CueScript, file: string, now: Holds, day = 0): RoundScript {
  const round: RoundScript = {};
  for (const s of script.sections) {
    if (!holds(s, now)) continue;
    const trigger = MOMENTS[s.moment];
    round[trigger] = [...(round[trigger] ?? []), ...cueLines(s, file, day)];
  }
  return round;
}

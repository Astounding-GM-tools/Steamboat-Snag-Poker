/**
 * Cue scripts (docs/cue-format.md): conversations written as a play, read as they are. This knows
 * nothing of any game: it turns the text into sections of lines, with their speakers, beats,
 * directions, tags, choices and jumps, and says where the text is wrong (by line number). What a
 * section's moment and conditions mean, and what a tag does, is the game's.
 */

/** A tag, `[once]`, `[once tonight]` or `[you hold: dock fee]` (its name before a colon, or its first word): the game's to act on. */
export interface CueTag {
  name: string;
  value?: string;
}

/** An answer under a line: `+ Passengers -> offer`. `to` is a part's name, `start`, `end`, or none (on in order). */
export interface CueChoice {
  label: string;
  tags: CueTag[];
  to?: string;
  line: number;
}

/** A speech (or narration, with no speaker): its beats, the same said otherwise under a direction, its answers, where it goes. */
export interface CueLine {
  /** As written (`MORAG`); null for narration. */
  speaker: string | null;
  tags: CueTag[];
  /** Paragraphs, said a moment apart; lines within one are kept as line breaks. */
  beats: string[];
  /** `(nervous)` alone under the name, before the words (Fountain's parenthetical): how the whole speech is said. */
  manner?: string;
  /** `(nervous) She runs. I think.`: the direction, and its beats. */
  directions: { direction: string; beats: string[] }[];
  choices: CueChoice[];
  /** `-> really` after it: where it goes next. */
  jump?: string;
  /** The part it's the first line of (`=== offer`). */
  starts?: string;
  /** In a part (after the section's first `===`): reached only by a jump. */
  inPart: boolean;
  line: number;
}

/** `## After the hand: in-laws won`: said at a moment, when its conditions hold. */
export interface CueSection {
  heading: string;
  /** `## On the Flop [one of]`: the game's, for the whole section. */
  tags: CueTag[];
  moment: string;
  conditions: { name: string; not: boolean }[];
  lines: CueLine[];
  line: number;
}

export interface CueScript {
  title: string;
  sections: CueSection[];
}

/** What's wrong in a cue file, and where. */
export class CueError extends Error {
  constructor(
    message: string,
    readonly file: string,
    readonly line: number,
  ) {
    super(`${file}:${line}: ${message}`);
  }
}

/** A speaker's name: capitals (and spaces, dots, apostrophes, hyphens) alone on a line, tags after it. */
const SPEAKER = /^([A-Z][A-Z0-9 .'’-]*[A-Z0-9.])\s*(?:\[([^\]]*)\])?$/;
const CHOICE = /^\+\s*(.+?)\s*(?:\[([^\]]*)\])?\s*(?:->\s*(\S+))?$/;
const DIRECTION = /^\(([^)]+)\)\s*(.*)$/;

const tagsOf = (text?: string): CueTag[] =>
  (text ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const at = t.includes(':') ? t.indexOf(':') : t.search(/\s/);
      const [name, value] = at < 0 ? [t, ''] : [t.slice(0, at).trim(), t.slice(at + 1).trim()];
      return value ? { name, value } : { name };
    });

/** Reads a cue file. Throws a CueError at the first thing it can't make sense of. */
export function parseCue(text: string, file = 'cue'): CueScript {
  const script: CueScript = { title: '', sections: [] };
  let section: CueSection | null = null;
  /** The line being written, and what its next words go to (a new beat, a direction's, or the same paragraph). */
  let cur: CueLine | null = null;
  let into: string[] | null = null;
  let blank = true;
  let part: string | null = null;
  let inPart = false;
  const fail = (message: string, n: number): never => {
    throw new CueError(message, file, n);
  };
  const newLine = (speaker: string | null, tags: CueTag[], n: number) => {
    if (!section) fail('A line before any section (## …)', n);
    cur = { speaker, tags, beats: [], directions: [], choices: [], inPart, line: n, ...(part ? { starts: part } : {}) };
    part = null;
    section!.lines.push(cur);
    into = cur.beats;
  };
  const finish = (n: number) => {
    if (part) fail(`The part "${part}" has no lines`, n);
    for (const l of section?.lines ?? []) if (!l.beats.length && !l.directions.length) fail(`${l.speaker ?? 'Narration'} says nothing`, l.line);
  };

  text.split(/\r?\n/).forEach((raw, k) => {
    const n = k + 1;
    const line = raw.replace(/\s+\/\/.*$/, '').trim();
    if (line.startsWith('//')) return;
    if (!line) {
      blank = true;
      return;
    }
    const wasBlank = blank;
    blank = false;
    if (line.startsWith('## ')) {
      finish(n);
      const [, heading, tagText] = /^(.*?)\s*(?:\[([^\]]*)\])?$/.exec(line.slice(3).trim())!;
      const [moment, rest = ''] = heading.split(/:(.*)/s);
      const conditions = rest
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean)
        .map((c) => (c.startsWith('not ') ? { name: c.slice(4).trim(), not: true } : { name: c, not: false }));
      section = { heading, tags: tagsOf(tagText), moment: moment.trim().toLowerCase(), conditions, lines: [], line: n };
      script.sections.push(section);
      cur = null;
      into = null;
      inPart = false;
      return;
    }
    if (line.startsWith('# ')) {
      if (script.title || section) fail('A second title (# …): sections are ## …', n);
      script.title = line.slice(2).trim();
      return;
    }
    if (line.startsWith('===')) {
      if (!section) fail('A part before any section', n);
      if (part) fail(`The part "${part}" has no lines`, n);
      part = line.replace(/^=+/, '').trim();
      if (!/^[\w-]+$/.test(part)) fail(`A part's name is one word: "${part}"`, n);
      inPart = true;
      cur = null;
      into = null;
      return;
    }
    if (line.startsWith('->')) {
      const last = section?.lines.at(-1);
      if (!last) fail('A jump with nothing before it', n);
      if (last!.jump) fail('Two jumps after one line', n);
      last!.jump = line.slice(2).trim();
      cur = null;
      into = null;
      return;
    }
    if (line.startsWith('+')) {
      const m = CHOICE.exec(line);
      if (!m || !cur) fail('A choice (+ …) belongs under a line', n);
      cur!.choices.push({ label: m![1], tags: tagsOf(m![2]), ...(m![3] ? { to: m![3] } : {}), line: n });
      into = null;
      return;
    }
    const speaker = SPEAKER.exec(line);
    if (speaker && line.replace(/\[.*\]$/, '').length >= 2 && /[A-Z]{2}/.test(speaker[1])) {
      newLine(speaker[1].trim(), tagsOf(speaker[2]), n);
      return;
    }
    if (line.startsWith('!')) {
      newLine(null, [], n);
      into!.push(line.slice(1).trim());
      return;
    }
    const direction = DIRECTION.exec(line);
    // Alone under the name, before any words: how it's said.
    if (direction && !direction[2] && cur && !cur.beats.length && !cur.directions.length && !cur.manner && cur.speaker) {
      cur.manner = direction[1].trim().toLowerCase();
      return;
    }
    if (direction && cur && !cur.choices.length) {
      const d = { direction: direction[1].trim().toLowerCase(), beats: direction[2] ? [direction[2]] : [] };
      cur.directions.push(d);
      into = d.beats;
      return;
    }
    // Words: a new beat after a blank line, on in the same paragraph otherwise; with no speech under way, narration.
    if (!cur || cur.choices.length || cur.jump || !into) {
      if (cur && !wasBlank) fail('Words after a choice or a jump: a new speaker, or a blank line and ! for narration', n);
      newLine(null, [], n);
    }
    if (wasBlank || !into!.length) into!.push(line);
    else into![into!.length - 1] += `\n${line}`;
  });
  finish(text.split(/\r?\n/).length);
  return script;
}

/** Every jump and choice in a section goes somewhere that's there: a part, `start` or `end`. */
export function checkJumps(script: CueScript, file = 'cue'): void {
  for (const s of script.sections) {
    const parts = new Set(s.lines.flatMap((l) => (l.starts ? [l.starts] : [])));
    const ok = (to: string) => to === 'end' || to === 'start' || parts.has(to);
    for (const l of s.lines) {
      if (l.jump && !ok(l.jump)) throw new CueError(`No part "${l.jump}" in this section`, file, l.line);
      for (const c of l.choices) if (c.to && !ok(c.to)) throw new CueError(`No part "${c.to}" in this section`, file, c.line);
    }
  }
}

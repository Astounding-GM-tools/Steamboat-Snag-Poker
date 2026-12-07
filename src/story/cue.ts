/**
 * Cue scripts at this game's tables (docs/cue-format.md): what a section's moment means here (on the
 * deal, on a street, after the hand), what this game's tags do to a line, and who a speaker is. The
 * conditions are each place's own, named by the code that knows them (the Derry Belle knows whether
 * the in-laws have warmed to you); a section is said when all of its hold.
 */
import { checkJumps, CueError, parseCue, type CueLine, type CueScript, type CueSection } from '../cue/parse';
import type { Outcome, Reply, SpeechLine } from '../ui/Speech.svelte';
import { MOODS, type Mood } from '../ui/portrait/rig';
import { en } from '../i18n/en';
import type { RoundScript, StoryLine, Trigger } from './mechanics';

/** The moments a section can be said at the table. */
export const MOMENTS: Record<string, Trigger> = {
  'on the deal': 'deal',
  'on the flop': 'flop',
  'on the turn': 'turn',
  'on the river': 'river',
  'after the hand': 'verdict',
  'when you stand pat': 'pat',
};

/**
 * What a line's tags do: `aside` a short remark; `once` said once a voyage (`once: key`), or `once tonight` (that line, once an evening);
 * `when: lost` only after that outcome of the hand (won, lost, dumped, kept, wonAll, lostAll); the rest, as their names say.
 */
const LINE_TAGS = ['aside', 'quip', 'once', 'when', 'you hold', 'they hold', 'move', 'show me', 'stays', 'jolt', 'show', 'dealing'] as const;
/**
 * `move: J K` waits for those cards tapped and the white button (a rank any suit, `4c` only itself); `move: pat`
 * for standing pat; `move: fold` the black button; `move: help` How it works opened and closed again.
 * `show me: Ah 5h`: tap those to see what they make, without playing them. `stays`: no timer, it waits.
 * `quip`: a rival's line with answers said as a quip (under their cards, the board in view, its last sentence standing).
 */
const cards = (value = '') => value.split(/\s+/).filter(Boolean);
const move = (value = ''): SpeechLine['require'] => (value === 'pat' ? [] : value === 'fold' || value === 'help' ? value : cards(value));
const OUTCOMES: readonly Outcome[] = ['won', 'dumped', 'kept', 'lost', 'wonAll', 'lostAll'];
/**
 * What a section's tags do: `one of` says one of its speeches (the game picks which), not all of them;
 * `in turn` says its first the first time, its second the next, and so on (the game counting), and none past the last.
 */
const SECTION_TAGS = ['one of', 'in turn'] as const;
/** What a direction can be: the same line, said nervous or confident (the crew's moods); and how a whole speech is said, its face. */
const DIRECTIONS = ['nervous', 'confident'] as const;
const MANNERS: readonly Mood[] = MOODS;

/** A name as a file writes it: capitals, one kind of apostrophe, no "The" in front. */
const normal = (name: string) => name.toUpperCase().replace(/’/g, "'").replace(/\s+/g, ' ').replace(/^THE /, '').trim();
/**
 * Who a name in a file is, by the names the player sees: what a character is called (`MICK`, `BILL`), their
 * name (`MORAG`), or its first word (`LENNY`); or the game's id. A name two characters could answer to is
 * no one's (the file says which by another).
 */
const NAMES: Map<string, string | null> = (() => {
  const names = new Map<string, string | null>();
  const add = (name: string, id: string) => {
    const key = normal(name);
    if (!key) return;
    const had = names.get(key);
    names.set(key, had === undefined || had === id ? id : null);
  };
  for (const [key, value] of Object.entries(en)) {
    const m = /^character\.(\w+)\.(called|name)$/.exec(key);
    if (!m) continue;
    add(value, m[1]);
    if (m[2] === 'name') add(value.split(' ')[0], m[1]);
  }
  add(en['willie.name'], 'willie');
  names.set('YOU', 'you');
  return names;
})();

/** `MICK` is `foreman`, `MORAG` is `morag`, `YOU` is you; and an id written out is that id. */
export function speakerId(name: string): string {
  const id = NAMES.get(normal(name));
  if (id) return id;
  if (id === null) throw new Error(`"${name}" could be more than one character: write another of their names`);
  return name
    .toLowerCase()
    .split(/[\s.'’-]+/)
    .filter(Boolean)
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w))
    .join('');
}
/** Everyone a file can have speak: the characters, Willie, and you. */
const SPEAKERS = new Set([...NAMES.values()].filter((id): id is string => !!id));

/** A cue file read and checked: its moments known, its tags this game's, its jumps landing, its conditions the ones its place knows (if it says). */
/** Said over the map, between tables: `## Over the map: swept back`, a caption by its name, its place's code calling for it. */
export const OVER_THE_MAP = 'over the map';
const overTheMap = (s: CueSection) => s.moment === OVER_THE_MAP;
/**
 * A line for the table by its name, `## Line: gossip coal`, its place's code calling for it and putting it
 * where it goes: one speech, its tags and moods its own, its speaker left out where the code says who.
 */
export const NAMED_LINE = 'line';
const named = (s: CueSection) => s.moment === NAMED_LINE;

/** A named line: its name, and one speech (no answers, parts or jumps: the code says what it's for). */
function checkNamed(s: CueSection, file: string, names?: readonly string[]) {
  const [name, ...more] = s.conditions;
  if (!name || name.not || more.length) throw new CueError('A named line’s heading names it, and only that ("## Line: gossip coal")', file, s.line);
  if (names && !names.includes(name.name)) throw new CueError(`"${name.name}" isn't a line here (${names.join(', ') || 'none'})`, file, s.line);
  if (s.tags.length) throw new CueError('A named line’s heading takes no tags (the line itself may)', file, s.line);
  if (s.lines.length !== 1) throw new CueError('A named line is one speech', file, s.line);
  const [l] = s.lines;
  if (l.choices.length || l.jump || l.inPart) throw new CueError('A named line has no answers, parts or jumps: the code says what it leads to', file, l.line);
  if (l.speaker) checkSpeaker(l.speaker, file, l.line);
  for (const t of l.tags) if (!(LINE_TAGS as readonly string[]).includes(t.name)) throw new CueError(`"${t.name}" isn't a tag (${LINE_TAGS.join(', ')})`, file, l.line);
  for (const d of l.directions) if (!(DIRECTIONS as readonly string[]).includes(d.direction)) throw new CueError(`"(${d.direction})" isn't a direction (${DIRECTIONS.join(', ')})`, file, l.line);
  if (l.manner && !MANNERS.includes(l.manner as Mood)) throw new CueError(`"(${l.manner})" isn't how a speech is said (${MANNERS.join(', ')})`, file, l.line);
}

/** A caption over the map: its name, and nothing more (no answers, nor anything the table does). */
function checkCaption(s: CueSection, file: string, captions?: readonly string[]) {
  const [named, ...more] = s.conditions;
  if (!named || named.not || more.length) throw new CueError('Over the map, the heading names the caption, and only that ("## Over the map: swept back")', file, s.line);
  if (captions && !captions.includes(named.name)) throw new CueError(`"${named.name}" isn't a caption here (${captions.join(', ') || 'none'})`, file, s.line);
  if (s.tags.length) throw new CueError('A caption over the map takes no tags', file, s.line);
  for (const l of s.lines) {
    if (l.choices.length || l.jump || l.inPart) throw new CueError('Over the map there’s nothing to answer: no answers, parts or jumps', file, l.line);
    if (l.tags.length || l.directions.length || l.manner) throw new CueError('Over the map, a line is its words: no tags or directions', file, l.line);
    if (l.speaker) checkSpeaker(l.speaker, file, l.line);
  }
}

function checkSpeaker(name: string, file: string, line: number) {
  let who: string;
  try {
    who = speakerId(name);
  } catch (e) {
    throw new CueError((e as Error).message, file, line);
  }
  if (!SPEAKERS.has(who)) throw new CueError(`No one here is called "${name}"`, file, line);
}

export function readCue(text: string, file: string, conditions?: readonly string[], captions?: readonly string[], names?: readonly string[]): CueScript {
  const script = parseCue(text, file);
  checkJumps(script, file);
  for (const s of script.sections) {
    if (overTheMap(s)) {
      checkCaption(s, file, captions);
      continue;
    }
    if (named(s)) {
      checkNamed(s, file, names);
      continue;
    }
    if (s.lines[0]?.inPart) throw new CueError('A section starts with what’s said in turn, not a part (=== …)', file, s.line);
    for (const l of s.lines) if (l.starts === 'start' || l.starts === 'end') throw new CueError(`A part can’t be called "${l.starts}": it’s where a jump already goes`, file, l.line);
    if (!(s.moment in MOMENTS)) throw new CueError(`"${s.moment}" isn't a moment (${[...Object.keys(MOMENTS), OVER_THE_MAP, NAMED_LINE].join(', ')})`, file, s.line);
    for (const t of s.tags) if (!(SECTION_TAGS as readonly string[]).includes(tagName(t))) throw new CueError(`"${tagName(t)}" isn't a section's tag (${SECTION_TAGS.join(', ')})`, file, s.line);
    for (const c of s.conditions) if (conditions && !conditions.includes(c.name)) throw new CueError(`"${c.name}" isn't a condition here (${conditions.join(', ')})`, file, s.line);
    for (const l of s.lines) {
      if (!l.speaker) throw new CueError('Narration isn’t said at the table (over the map, it is)', file, l.line);
      checkSpeaker(l.speaker, file, l.line);
      for (const t of l.tags) if (!(LINE_TAGS as readonly string[]).includes(t.name)) throw new CueError(`"${t.name}" isn't a tag (${LINE_TAGS.join(', ')})`, file, l.line);
      if (l.manner && !MANNERS.includes(l.manner as Mood)) throw new CueError(`"(${l.manner})" isn't how a speech is said (${MANNERS.join(', ')})`, file, l.line);
      const moved = l.tags.find((t) => t.name === 'move');
      if (moved && !moved.value) throw new CueError('`move:` says what: cards (J K), pat, fold or help', file, l.line);
      const when = l.tags.find((t) => t.name === 'when');
      for (const o of outcomesOf(when?.value)) if (!OUTCOMES.includes(o)) throw new CueError(`"when: ${when!.value}" isn't an outcome (${OUTCOMES.join(', ')}; or two, "won or lost")`, file, l.line);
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
/** `when: won or lost`: the outcomes it's said after. */
const outcomesOf = (value?: string) => (value ?? '').split(/\s+/).filter((w) => w && w !== 'or') as Outcome[];

/** Which of a place's conditions hold right now, by name. */
export type Holds = Record<string, boolean>;

const holds = (s: CueSection, now: Holds) => s.conditions.every((c) => !!now[c.name] !== c.not);

/**
 * A section's lines as the table says them. `day` makes a `once tonight` once a day; `snags` names the snags a
 * `you hold:` tag can mean; `values` fills the `{placeholders}` in the words (without them, they're left as written).
 */
export function cueLines(section: CueSection, file: string, day = 0, snags?: Record<string, number>, values?: Record<string, string | number>): SpeechLine[] {
  const lines = section.lines;
  // (Ids are the section's own: two sections said together may both have a part called `no`.)
  const own = (name: string | number) => `${file}:${section.line}:${name}`;
  const idOf = (l: CueLine, i: number) => own(l.starts ?? i);
  const to = (target: string) => (target === 'start' ? idOf(lines[0], 0) : own(target));
  const fill = (text: string, at: number) =>
    values
      ? text.replace(/\{(\w+)\}/g, (_, name: string) => {
          if (!(name in values)) throw new CueError(`Nothing to put in {${name}} here (${Object.keys(values).join(', ') || 'no values'})`, file, at);
          return String(values[name]);
        })
      : text;
  const words = (beats: string[], at: number) => (beats.length === 1 ? fill(beats[0], at) : beats.map((b) => fill(b, at)));
  return lines.map((l, i): SpeechLine => {
    const tag = (name: string) => l.tags.find((t) => t.name === name);
    const once = tag('once');
    const when = tag('when');
    // Said only while a snag is with you, or with them (as the table sees it when the line comes).
    const holding = (['you', 'they'] as const).flatMap((by) => {
      const held = tag(`${by} hold`);
      if (!held || !snags) return [];
      if (!(held.value! in snags)) throw new CueError(`No snag "${held.value}" here (${Object.keys(snags).join(', ')})`, file, l.line);
      return [{ snag: snags[held.value!], by: by === 'you' ? ('you' as const) : ('them' as const) }];
    });
    const alt = Object.fromEntries(l.directions.map((d) => [d.direction, words(d.beats, l.line)]));
    // In a part, each line runs on to the next in the part, unless it says where; the last ends the talk (an id
    // no line has: without it, the table would go on to whatever's next in order, another section's lines).
    const following = l.inPart ? (lines[i + 1]?.inPart && !lines[i + 1].starts ? idOf(lines[i + 1], i + 1) : own('end')) : undefined;
    const next = l.jump && l.jump !== 'end' ? to(l.jump) : l.jump === 'end' ? undefined : following;
    const replies: Reply[] = l.choices.map((c) => ({
      label: fill(c.label, c.line),
      ...(c.to === 'end' ? { end: true } : c.to ? { go: to(c.to) } : {}),
      ...(c.tags[0] ? { effect: c.tags[0].name } : {}),
    }));
    return {
      id: idOf(l, i),
      size: tag('aside') ? 'aside' : 'scene',
      who: l.speaker ? speakerId(l.speaker) : '',
      text: words(l.beats, l.line),
      ...(l.directions.length ? { alt } : {}),
      ...(replies.length ? { replies } : {}),
      ...(l.inPart ? { branch: true } : {}),
      ...(next ? { next } : {}),
      ...(once ? { once: once.value === 'tonight' ? `${own(i)}:${day}` : (once.value ?? own(i)) } : {}),
      ...(when ? { when: outcomesOf(when.value).length > 1 ? outcomesOf(when.value) : outcomesOf(when.value)[0] } : {}),
      ...(tag('move') ? { require: move(tag('move')!.value) } : {}),
      ...(tag('show me') ? { names: cards(tag('show me')!.value) } : {}),
      ...(tag('stays') ? { auto: false } : {}),
      ...(tag('quip') ? { quip: true } : {}),
      ...(holding.length ? { holding } : {}),
      ...(l.manner ? { mood: l.manner as Mood } : {}),
      ...(tag('jolt') ? { jolt: true } : {}),
      ...(tag('show') ? { show: true } : {}),
      ...(tag('dealing') ? { dealing: true } : {}),
    };
  });
}

/**
 * A place's cue file and what its code gives it (cues.ts): the conditions it says hold (its own names: the
 * compiler holds the code to them), the effects of answers it acts on, its snags, the values for its words.
 */
export interface CuePlace<C extends string = string, K extends string = string, L extends string = string> {
  file: string;
  text: string;
  conditions: readonly C[];
  effects: readonly string[];
  snags?: Record<string, number>;
  values?: readonly string[];
  /** Its captions over the map, by name: each one a section of the file, the code calling for it. */
  captions?: readonly K[];
  /** Its named lines for the table: each one a section of the file, the code calling for it. */
  lines?: readonly L[];
}
export const cuePlace = <const C extends string, const K extends string = never, const L extends string = never>(place: CuePlace<C, K, L>): CuePlace<C, K, L> => place;

/** A place's file, read and checked against what its code gives it. */
export interface PlaceTalk<C extends string, K extends string = string, L extends string = string> {
  place: CuePlace<C, K, L>;
  script: CueScript;
}
export function readPlace<C extends string, K extends string, L extends string>(place: CuePlace<C, K, L>): PlaceTalk<C, K, L> {
  const script = readCue(place.text, place.file, place.conditions, place.captions ?? [], place.lines ?? []);
  for (const k of place.captions ?? [])
    if (!script.sections.some((s) => overTheMap(s) && s.conditions[0].name === k)) throw new CueError(`No caption "${k}" over the map, which its place calls for`, place.file, 1);
  for (const k of place.lines ?? [])
    if (!script.sections.some((s) => named(s) && s.conditions[0].name === k)) throw new CueError(`No line "${k}", which its place calls for`, place.file, 1);
  return { place, script };
}

/** A named line, as the table says it: its `{placeholders}` filled, and its speaker the file's (or `who`, the code's, where the file leaves it out). */
export function namedLine<C extends string, K extends string, L extends string>(
  talk: PlaceTalk<C, K, L>,
  name: L,
  values?: Record<string, string | number>,
  who?: string,
): SpeechLine {
  const s = talk.script.sections.find((x) => named(x) && x.conditions[0].name === name)!;
  // (No id: a named line stands alone, nothing jumps to it, and the same one may be said twice in a hand.)
  const [{ id: _, ...line }] = cueLines(s, talk.place.file, 0, undefined, values ?? {});
  const speaker = line.who || who;
  if (!speaker) throw new CueError(`"${name}" says nobody says it: the file or the code must`, talk.place.file, s.line);
  return { ...line, who: speaker };
}

/** A caption's section, and its words with the `{placeholders}` filled. */
function caption<C extends string, K extends string>(talk: PlaceTalk<C, K>, name: K, values: Record<string, string | number> = {}) {
  const s = talk.script.sections.find((x) => overTheMap(x) && x.conditions[0].name === name)!;
  const fill = (text: string, at: number) =>
    text.replace(/\{(\w+)\}/g, (_, v: string) => {
      if (!(v in values)) throw new CueError(`Nothing to put in {${v}} here (${Object.keys(values).join(', ') || 'no values'})`, talk.place.file, at);
      return String(values[v]);
    });
  return s.lines.map((l) => ({ who: l.speaker ? speakerId(l.speaker) : undefined, beats: l.beats.map((b) => fill(b, l.line)) }));
}

/** A caption over the map, by its name: each paragraph a line (narration, with no one saying it), its `{placeholders}` filled. */
export function mapLines<C extends string, K extends string>(talk: PlaceTalk<C, K>, name: K, values?: Record<string, string | number>): StoryLine[] {
  return caption(talk, name, values).flatMap(({ who, beats }) => beats.map((text): StoryLine => (who ? { who, text } : { text })));
}

/** A caption over the map said as one line, its paragraphs its beats (a word over the map while it waits). */
export function mapSay<C extends string, K extends string>(talk: PlaceTalk<C, K>, name: K, values?: Record<string, string | number>): SpeechLine {
  const [{ who, beats }] = caption(talk, name, values);
  return { size: 'scene', who: who ?? 'willie', text: beats.length === 1 ? beats[0] : beats };
}

/** A round's talk at a place: every one of its conditions said (true or false), its snags known. */
export function placeRound<C extends string>(talk: PlaceTalk<C>, now: Record<C, boolean>, options: Omit<CueRoundOptions, 'snags'> = {}): RoundScript {
  return cueRound(talk.script, talk.place.file, now, { ...options, snags: talk.place.snags });
}

/** How a round's talk is told: the day (for `once tonight`), and which of several a `one of` section says (an index under `n`, for the moment it's said at). */
export interface CueRoundOptions {
  day?: number;
  /** The snags a `you hold:` or `they hold:` tag can name, by name. */
  snags?: Record<string, number>;
  /** What goes in the words' `{placeholders}`, by name. */
  values?: Record<string, string | number>;
  /** How far an `in turn` section has got: its first speech at 0. */
  turn?: number;
  pick?: (n: number, moment: Trigger) => number;
}

/** A round's talk from a cue file: every section whose conditions hold, by its moment, in the file's order. */
export function cueRound(script: CueScript, file: string, now: Holds, { day = 0, pick = () => 0, snags = {}, values = {}, turn }: CueRoundOptions = {}): RoundScript {
  const round: RoundScript = {};
  for (const s of script.sections) {
    if (overTheMap(s) || named(s) || !holds(s, now)) continue;
    const trigger = MOMENTS[s.moment];
    let lines = cueLines(s, file, day, snags, values);
    // One of its speeches, picked or in turn (the parts it jumps to stay, reached only by a jump).
    const one = s.tags.some((t) => tagName(t) === 'one of');
    const inTurn = s.tags.some((t) => tagName(t) === 'in turn');
    if (one || inTurn) {
      const said = lines.filter((l) => !l.branch);
      const k = one ? pick(said.length, trigger) % said.length : turn;
      const chosen = k === undefined ? undefined : said[k];
      if (!chosen) continue;
      lines = lines.filter((l) => l === chosen || l.branch);
    }
    round[trigger] = [...(round[trigger] ?? []), ...lines];
  }
  return round;
}

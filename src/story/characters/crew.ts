/**
 * The crew of the Best Intentions: the deck game round the lantern, Lars's
 * songs, and what they have to say about the boat. Their words are in crew.cue; this chooses which.
 */
import { Rng, deckCrew, snagDef, type EncounterDef, type Rival, type RoundScript, type Step, type StoryLine, type TalkContext, FIXABLE } from '../mechanics';
import { t } from '../../i18n';
import type { SpeechLine } from '../../ui/Speech.svelte';
import { called, capital } from '../lines';
import { namedLine, placeRound, readPlace } from '../cue';
import { CUES } from '../cues';
import { A_WEEK } from '../numbers';
import { FLAG } from '../flags';
import { sandbar } from './sandy';

/** The evening's game aboard: crew and lantern, for buttons. */
export const deckGame: EncounterDef = { id: 'deck', stake: 'strength', rivals: 'crew', goal: { type: 'evening' }, hands: 3 };

export const deckLines: Step = {
  type: 'encounter',
  encounter: deckGame,
  solved: [],
  // How an evening ends, in Willie's log: one a day, in turn, and some days nothing worth the ink.
  log: [
    null,
    'Kerosene running short.',
    'A fine moon tonight. After cards, Lars sang songs from his homeland.',
    null,
    'Frogs along the bank complain about the weather.',
    'Light rain. Pilot house roof has a leak.',
  ],
};

/** Stranded, or anchored: the deck game (its entry in the log says the evening). */
export const stuckNight: Step[] = [deckLines];


/** What the crew say (crew.cue): its lines by name, chosen here. */
const CREW = readPlace(CUES.crew);
type CrewLine = NonNullable<typeof CUES.crew.lines>[number];
const said = (name: CrewLine, values?: Record<string, string>, who?: string) => namedLine(CREW, name, values, who);

/**
 * Lars sings: the language is beyond him, and his own is half a tune anyway,
 * so he speaks in musical notes. After a week or so he has a word or two.
 */
const lars = (day: number, what: string) => `lars ${day > A_WEEK ? 'says' : 'sings'} ${what}` as CrewLine;

/** Round the lantern, after supper. */
const deckQuips = (day: number): SpeechLine[] => [
  said('quip engine sand'),
  said('quip cold beans'),
  said('quip burnt beans'),
  said(`quip ${lars(day, 'check')}` as CrewLine),
  said('quip mathilda'),
  said('quip derry belle'),
  said('quip too early'),
  said(`quip ${lars(day, 'fold')}` as CrewLine),
];

/** How each hand aboard takes on what they fix. */
const FIXING: Record<string, (snag: string, day: number) => SpeechLine> = {
  gus: (snag) => said('gus fixes', { snag }),
  lars: (_, day) => said(lars(day, 'fixing')),
  willie: () => said('willie fixes'),
};

/** And how they hand on what's better fixed by someone else. */
const PASSING: Record<string, (snag: string, fixer: string, day: number) => SpeechLine> = {
  gus: (snag, fixer) => said('gus passes', { snag, fixer }),
  lars: (_, __, day) => said(lars(day, 'passing')),
  willie: (snag, fixer) => said('willie passes', { snag, fixer }),
  fireman: (_, fixer) => said('flood passes', { fixer }),
};

/**
 * The Captain's questions, as the cards come round: each of the crew once an evening, or just Deal.
 * Nobody reports unasked. Gus answers for the engine, in his mood (by its level); Willie with what he's
 * heard; Lars about the coal, in notes or Norwegian. (docs/crew_questions.md. Drafts, for the author.)
 */
/** A night aground (The Sandbar's table waiting for her in the morning): the talk's of the bar, not the town ahead. */
const aground = (journey: TalkContext['journey']) => journey.pending.some((p) => p.type === 'encounter' && !!p.stuck);

/** How much of the bar's been shifted, by what's left of its pile: Willie's word on the day's work. */
function progress({ journey }: TalkContext): SpeechLine {
  const stuck = journey.pending.find((p): p is Extract<Step, { type: 'encounter' }> => p.type === 'encounter' && !!p.stuck);
  const rivals = stuck && stuck.encounter.rivals !== 'crew' ? stuck.encounter.rivals : [];
  const pile = (rs: Rival[]) => rs.reduce((a, r) => a + (r.obstacle ? r.money : 0), 0);
  const full = pile(sandbar.rivals as Rival[]) || 1;
  const gone = 1 - pile(rivals) / full;
  return said(gone < 0.3 ? 'progress barely' : gone < 0.65 ? 'progress some' : 'progress most');
}

/**
 * What the Captain can ask about at the deck game, the same three always: Engine (the engine room: Gus), Helm
 * (handling, charts, planning: Willie, as a rule), and Toil (the day's work, and tomorrow's: whoever's in the
 * thick of it). The question, and who answers, by where they are: aground, the bar; in town, the town.
 */
interface Topic {
  id: 'engine' | 'helm' | 'toil';
  /** The Captain's question (crew.cue). */
  ask: CrewLine;
  /** Who knows best: asked of the crew, answered by them (they must be at the table). */
  who: string;
  answer: (c: TalkContext) => SpeechLine;
}
const TOPICS_AGROUND: Topic[] = [
  { id: 'engine', ask: 'ask engine', who: 'gus', answer: () => said('engine aground') },
  { id: 'helm', ask: 'ask progress', who: 'willie', answer: progress },
  { id: 'toil', ask: 'ask digging', who: 'lars', answer: () => said('lars aground') },
];
const TOPICS: Topic[] = [
  { id: 'engine', ask: 'ask engine', who: 'gus', answer: () => said('engine') },
  { id: 'helm', ask: 'ask helm', who: 'willie', answer: (c) => said(gossip(c)) },
  { id: 'toil', ask: 'ask coal', who: 'lars', answer: ({ journey, day }) => said(lars(day, journey.coal === 0 ? 'furnace empty' : journey.coal <= 2 ? 'furnace low' : 'furnace fine')) },
];

/**
 * "Cards, Captain?" on the deal: a button for each topic there's someone at the table to answer and not asked
 * tonight (the question in the Captain's words, then the answer), and Pass or Deal. After an answer it's asked
 * again, with what's left to ask about, till the Captain passes or deals. The first hand always; after it,
 * only while there's something left to ask.
 */
function questions(context: TalkContext): SpeechLine[] {
  const asked = (id: string) => context.journey.flags.includes(`said:ask:${id}:${context.day}`);
  const here = deckCrew(context.journey);
  const open = (aground(context.journey) ? TOPICS_AGROUND : TOPICS).filter((q) => here.includes(q.who) && !asked(q.id));
  if (!open.length && context.hand !== 1) return [];
  // Each menu by what's been asked so far this evening (its id says which): every way through, written out.
  const key = (done: Topic[]) => open.filter((q) => done.includes(q)).map((q) => q.id).join('+');
  const subsets = open.reduce<Topic[][]>((all, q) => [...all, ...all.map((set) => [...set, q])], [[]]);
  return subsets.flatMap((done, k): SpeechLine[] => {
    const left = open.filter((q) => !done.includes(q));
    const menu: SpeechLine = {
      ...said('cards', undefined, here[0]),
      id: `cards:${key(done)}`,
      // (The first menu's said as the hand's dealt; the others only when an answer leads back to them.)
      ...(k ? { branch: true } : {}),
      // (Pass: no game tonight, and no buttons for tomorrow. Deal: to the cards.)
      replies: [...left.map((q) => ({ label: t(`deck.topic.${q.id}`), go: `ask:${key(done)}:${q.id}` })), { label: 'Pass', effect: 'pass', end: true }, { label: 'Deal', end: true }],
    };
    return [
      menu,
      ...left.flatMap((q): SpeechLine[] => [
        { ...said(q.ask), id: `ask:${key(done)}:${q.id}`, branch: true, next: `answer:${key(done)}:${q.id}`, once: `ask:${q.id}:${context.day}` },
        { ...q.answer(context), id: `answer:${key(done)}:${q.id}`, branch: true, next: `cards:${key([...done, q])}` },
      ]),
    ];
  });
}

/** The deck game: someone says something on each Flop, and whatever you lay down, they sort out among themselves. */
export function deckTalk(context: TalkContext): RoundScript {
  const { hand, seed, fixed, day } = context;
  const quips = deckQuips(day);
  const broken = context.journey.snags.some((j) => FIXABLE.includes(j.index));
  // What the file has for this evening (crew.cue): Willie's word on bingo, the once, after the Captain's first bingo noon.
  const flags = context.journey.flags;
  const evening = placeRound(CREW, {
    'pilot news': false,
    'first hand': hand === 1,
    'bingo news': flags.includes(FLAG.bingo) && !flags.includes('said:beano'),
  });
  return {
    // Something broken aboard: Gus says where it goes, the first hand. Then the Captain's questions, if any.
    // (The first deck game of the voyage, once: what you win off them tonight, they give back tomorrow.)
    deal: [
      ...(hand === 1 ? [{ ...said('buttons tomorrow'), once: 'buttonsTomorrow' }] : []),
      ...(hand === 1 && broken ? [said('anything broken')] : []),
      ...questions(context),
    ],
    // Someone says something, or Willie asks his question instead. (Aground, nothing: they're beat.)
    flop: evening.flop ?? (aground(context.journey) ? [] : [new Rng(seed).shuffle(quips)[hand % quips.length]]),
    verdict: fixed.flatMap(({ id, snag }): SpeechLine[] => {
      const name = t(`joker.${snag}`);
      const fixer = snagDef(snag).fixer ?? id;
      const fixing = FIXING[fixer]?.(name, day) ?? said('anyone fixes', undefined, fixer);
      if (fixer === id) return [fixing];
      return [PASSING[id]?.(capital(name), called(fixer), day) ?? said('anyone passes', undefined, id), fixing];
    }),
  };
}

/**
 * What Willie heard ashore, the nights after the first: whatever's true just now, one a night in turn
 * (the words in crew.cue, "gossip …"). Each is a hint for a captain going round in circles.
 */
export const GOSSIP: { when: (j: TalkContext['journey']) => boolean; line: CrewLine }[] = [
  { when: (j) => !j.upgrades.includes('boilerOverhaul'), line: 'gossip coal price' },
  { when: (j) => j.coal < 6, line: 'gossip strike chest' },
  { when: (j) => j.purse < 15 && j.flags.includes('met:triCities'), line: 'gossip esquire' },
  { when: (j) => j.flags.includes('met:morning'), line: 'gossip davenport' },
  { when: () => true, line: 'gossip salvage' },
  { when: (j) => !j.upgrades.includes('boilerOverhaul') && j.mornings >= 5, line: 'gossip overhaul' },
  // (The rudder as it came out of winter dock: heavy on the wheel. A hint, no more.)
  { when: (j) => j.parts.rudder < 2, line: 'gossip helm' },
];

/** Tonight's gossip: the true ones in turn, by the day. */
export function gossip({ journey, day }: TalkContext): CrewLine {
  const now = GOSSIP.filter((g) => g.when(journey));
  return now[day % now.length].line;
}

/** The evening Willie comes back from ashore: the pilot, the first time. */
export const deckIntelTalk = (context: TalkContext): RoundScript => {
  const news = placeRound(CREW, { 'pilot news': context.hand === 1 && !context.met, 'first hand': context.hand === 1, 'bingo news': false });
  return { ...deckTalk(context), ...(news.deal ? { deal: news.deal } : {}) };
};

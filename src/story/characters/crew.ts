/**
 * The crew of the Best Intentions: the deck game round the lantern, Lars's
 * songs, and what they have to say about the boat.
 */
import { Rng, deckCrew, snagDef, type EncounterDef, type RoundScript, type Step, type StoryLine, type TalkContext, FIXABLE } from '../mechanics';
import { t } from '../../i18n';
import type { SpeechLine } from '../../ui/Speech.svelte';
import { aside, called, capital, say, you } from '../lines';
import { A_WEEK } from '../numbers';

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


/**
 * Lars sings: the language is beyond him, and his own is half a tune anyway,
 * so he speaks in musical notes. After a week or so he has a word or two.
 */
const larsSays = (day: number, tune: string, word: string) => (day > A_WEEK ? word : tune);

/** Round the lantern, after supper. */
const deckQuips = (day: number) => [
  // (Gus doesn't ask for things: it's his engine, and he's at a loss with it.)
  aside('gus', 'The engine does not care much for sand.'),
  aside('willie', 'Cold beans for supper, Captain! Woulda been warm beans, if’n we had a stove.'),
  aside('willie', 'Burnt beans today, Captain. Tried cooking on the furnace. Won’t try that again.'),
  aside('lars', larsSays(day, '♪ ♪ ♫', 'Sjekk.')),
  aside('gus', 'She’s a good boat, the Best Intentions.'),
  aside('willie', 'I think he liked us, Captain. That Sandy.'),
  aside('willie', 'The Mathilda tried the rapids without a pilot, Captain. Came back down by evening, all washed up, cargo lost.'),
  aside('willie', 'They say the Thierry Belle is queued up at Davenport.'),
  aside('gus', 'Bit too early on the thaw to go up. Current’s too strong for our boiler.'),
  aside('lars', larsSays(day, '♫ ♪ ♫ ♪', 'Fåld.')),
];

/** How each hand aboard takes on what they fix. */
const FIXING: Record<string, (snag: string, day: number) => string> = {
  gus: (snag) => `I think I can fix ${snag}, Captain.`,
  lars: (_, day) => larsSays(day, '♪ ♫ ♫ ♪', 'Ja. Jeg fikser.'),
  willie: () => 'Leave that one with me, Captain!',
};

/** And how they hand on what's better fixed by someone else. */
const PASSING: Record<string, (snag: string, fixer: string, day: number) => string> = {
  gus: (snag, fixer) => `${snag}? Not really my trade. ${fixer}?`,
  lars: (_, __, day) => larsSays(day, '♪ ♪ ?', 'Nei, nei.'),
  willie: (snag, fixer) => `${snag}? That’s one for ${fixer}, Captain.`,
  fireman: (_, fixer) => `Union says that’s ${fixer}’s job.`,
};

/**
 * The Captain's questions, as the cards come round: each of the crew once an evening, or just Deal.
 * Nobody reports unasked. Gus answers for the engine, in his mood (by its level); Willie with what he's
 * heard; Lars about the coal, in notes or Norwegian. (docs/crew_questions.md. Drafts, for the author.)
 */
const QUESTIONS: { who: string; label: string; answer: (c: TalkContext) => SpeechLine }[] = [
  { who: 'willie', label: 'Willie, any news?', answer: (c) => say('willie', gossip(c)) },
  {
    who: 'gus',
    label: 'Mr. Klemm, the engine?',
    answer: () =>
      say('gus', 'Right as rain, Captain. Hear her?', {
        nervous: 'Grinding itself to death with each turn of the crankshaft. Grease and sand, Captain.',
        confident: 'She purrs, Captain. New bearings, a true shaft. I could weep.',
      }),
  },
  {
    who: 'lars',
    label: 'Lars, the furnace?',
    answer: ({ journey, day }) =>
      say('lars', journey.coal === 0 ? larsSays(day, '♪ …', 'Ovnen er sulten.') : journey.coal <= 2 ? larsSays(day, '♫ ♪ ?', 'Lite kull, kaptein.') : larsSays(day, '♪ ♫ ♪', 'Det går fint.')),
  },
];

/** The question chips at a hand's deal: whoever's at the table and not yet asked tonight, and Deal. */
function questions(context: TalkContext): SpeechLine[] {
  const asked = (who: string) => context.journey.flags.includes(`said:ask:${who}:${context.day}`);
  const here = deckCrew(context.journey);
  const open = QUESTIONS.filter((q) => here.includes(q.who) && !asked(q.who));
  if (!open.length) return [];
  return [
    { ...say(here[0], 'Cards, Captain?'), replies: [...open.map((q) => ({ label: q.label, go: `ask:${q.who}` })), { label: 'Deal', end: true }] },
    ...open.map((q): SpeechLine => ({ ...q.answer(context), id: `ask:${q.who}`, branch: true, once: `ask:${q.who}:${context.day}` })),
  ];
}

/** The deck game: someone says something on each Flop, and whatever you lay down, they sort out among themselves. */
export function deckTalk(context: TalkContext): RoundScript {
  const { hand, seed, fixed, day } = context;
  const quips = deckQuips(day);
  const broken = context.journey.snags.some((j) => FIXABLE.includes(j.index));
  return {
    // Something broken aboard: Gus says where it goes, the first hand. Then the Captain's questions, if any.
    deal: [...(hand === 1 && broken ? [say('gus', 'Anything broken, Captain, play it on the table.')] : []), ...questions(context)],
    flop: [new Rng(seed).shuffle(quips)[hand % quips.length]],
    verdict: fixed.flatMap(({ id, snag }): SpeechLine[] => {
      const name = t(`joker.${snag}`);
      const fixer = snagDef(snag).fixer ?? id;
      const fixing: SpeechLine = { size: 'scene', who: fixer, text: FIXING[fixer]?.(name, day) ?? 'Leave it with me, Captain.' };
      if (fixer === id) return [fixing];
      return [{ size: 'scene', who: id, text: PASSING[id]?.(capital(name), called(fixer), day) ?? 'Not mine, Captain.' }, fixing];
    }),
  };
}

/**
 * What Willie heard ashore, the nights after the first: whatever's true just now, one a night in
 * turn. Each is a hint for a captain going round in circles (docs/playtest-2026-11-17.md: the ones who
 * do odd jobs all week and leave the money at Bettendorf). Drafts, for review.
 */
export const GOSSIP: { when: (j: TalkContext['journey']) => boolean; text: string }[] = [
  {
    // Coal's dear: sell it. The strikers' heap is the cheap end of that.
    when: (j) => !j.upgrades.includes('boilerOverhaul'),
    text: 'Coal’s fetching eight dollars a load at the Mercantile, Captain. Funny thing, how the strikers’ heap keeps spilling over.',
  },
  {
    // The depot: what the foreman never says.
    when: (j) => j.coal < 6,
    text: 'Rourke says the strike chest is running low. Anyone who loses a dozen dollars at their table is a friend of the union, he says.',
  },
  {
    when: (j) => j.purse < 15 && j.flags.includes('met:triCities'),
    text: 'They say the house always used to win in Bettendorf, until that Card Sharp came along. The one they call the Esquire.',
  },
  {
    // The Games: what the playtest found works at a crowded table.
    when: (j) => j.flags.includes('met:morning'),
    text: 'The captains who win at Davenport, they hardly swap a card when the table’s full. They just sit there looking stubborn, and let the others throw their money about.',
  },
  {
    when: () => true,
    text: 'Most boats that try the rapids lose cargo going up, and more coming back down. Some folks anchor below and fish out whatever comes floating along.',
  },
  {
    when: (j) => !j.upgrades.includes('boilerOverhaul') && j.mornings >= 5,
    text: 'The Chandlery sells a boiler overhaul for forty dollars, Captain. Mr. Klemm says it’s a good deal.',
  },
];

/** Tonight's gossip: the true ones in turn, by the day. */
export function gossip({ journey, day }: TalkContext): string {
  const now = GOSSIP.filter((g) => g.when(journey));
  return now[day % now.length].text;
}

/** The evening Willie comes back from ashore: the pilot, the first time. */
export const deckIntelTalk = (context: TalkContext): RoundScript => ({
    ...deckTalk(context),
    ...(context.hand === 1 && !context.met
      ? {
          deal: [
            { ...say('willie', 'I asked around, Captain. There’s only one pilot for the rapids this early: Ellie Sawyer, out of Cordova. She takes one boat up each day.'), replies: [{ label: 'One?' }] },
            you('One boat? With half the river lined up at Davenport?'),
            say('willie', 'They play for it, Captain. Snag, of course. Five dollars in the morning, and the winners sit down with her at noon. She’ll take whoever wins, and their winnings.'),
          ],
        }
      : {}),
  });

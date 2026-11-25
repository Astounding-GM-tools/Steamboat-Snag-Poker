/**
 * The crew of the Best Intentions: the deck game round the lantern, Lars's
 * songs, and what they have to say about the boat.
 */
import { Rng, snagDef, type EncounterDef, type RoundScript, type Step, type StoryLine, type TalkContext } from '../mechanics';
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

/** What Gus has been saying all along, and Willie's apologies: each till what it's about is aboard (`unless`, an upgrade). */
export const NAGS: { who: string; text: string; unless?: string }[] = [
  { who: 'gus', text: 'A boiler overhaul would get us the steam for the rapids, Captain.', unless: 'boilerOverhaul' },
  { who: 'willie', text: 'Beans again, Captain. I’m sorry. I’m no real cook, and there’s no stove.', unless: 'stove' },
  { who: 'gus', text: 'A real cook in a real galley would double our strength, Captain. No offence to the boy’s beans.', unless: 'stove' },
  { who: 'gus', text: 'We should upgrade the boiler before even thinking about those rapids, Captain.', unless: 'boilerOverhaul' },
];
/** What's still worth nagging about, as things stand: nothing at all once the boiler's done (he's had his way). */
export const nagsFor = (upgrades: string[]) => (upgrades.includes('boilerOverhaul') ? [] : NAGS.filter((n) => !n.unless || !upgrades.includes(n.unless)));

/**
 * Lars sings: the language is beyond him, and his own is half a tune anyway,
 * so he speaks in musical notes. After a week or so he has a word or two.
 */
const larsSays = (day: number, tune: string, word: string) => (day > A_WEEK ? word : tune);

/** Round the lantern, after supper. */
const deckQuips = (day: number) => [
  aside('gus', 'The engine does not care much for sand, Captain. Needs an overhaul.'),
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

/** The deck game: someone says something on each Flop, and whatever you lay down, they sort out among themselves. */
export function deckTalk({ hand, seed, fixed, day }: TalkContext): RoundScript {
  const quips = deckQuips(day);
  return {
    ...(hand === 1 ? { deal: [{ size: 'scene', who: 'gus', text: 'Anything broken, Captain, play it on the table.' } as SpeechLine] } : {}),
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
    // The news about Ellie the first night; after that, the same town, the same work going.
    ...(context.hand === 1 && context.met
      ? {
          deal: [
            say('willie', gossip(context)),
            say('willie', 'There’s work ashore, too: a timber raft to herd off the bridge piers, cattle to ferry across, and the mail to Moline, up Rock River. And there’s salvage coming down the rapids, for anyone with a boat hook.'),
            say('gus', 'Anything broken? Play it on the table.'),
          ],
        }
      : {}),
    ...(context.hand === 1 && !context.met
      ? {
          deal: [
            { ...say('willie', 'I asked around, Captain. There’s only one pilot for the rapids this early: Ellie Sawyer, out of Cordova. She takes one boat up each day.'), replies: [{ label: 'One?' }] },
            you('One boat? With half the river lined up at Davenport?'),
            say('willie', 'They play for it, Captain. Snag, of course. Five dollars in the morning, and the winners sit down with her at noon. She’ll take whoever wins, and their winnings.'),
            say('gus', 'Anything broken, Captain, play it on the table. We’ll see to it.'),
          ],
        }
      : {}),
  });

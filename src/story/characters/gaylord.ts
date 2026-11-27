/**
 * Gaylord Montague, Esquire. At Davenport's noon for the Thierry Belle's captain, bound by his word and
 * stuck at bingo till someone gets him out of it (docs/bingo.md); Bettendorf of an evening, and breakfast.
 */
import { staying, type JourneyState, type RoundScript, type Stay, type TalkContext } from '../mechanics';
import type { SpeechLine } from '../../ui/Speech.svelte';
import { FLAG, isGaylordFree } from '../flags';
import { say, you } from '../lines';
import { GAYLORD_BINGO_DAYS, LOAN } from '../numbers';

/** His ten days in the Tri-Cities: from the Captain's first noon at the Pilot Games (bingo at noon, Bettendorf of an evening, breakfast). */
export const GAYLORD_STAY: Stay = { since: 'bingoFrom', days: GAYLORD_BINGO_DAYS };
/** He's in town (at the saloon's table, at breakfast). */
export const gaylordInTown = (state: JourneyState) => staying(state, GAYLORD_STAY);

/**
 * Gaylord at the Pilot Games' noon, for the Thierry Belle's captain (docs/bingo.md): the day Ellie finds him
 * there, she switches the game to bingo, the Snag table dealt (your hand and all) and the Turn never coming;
 * every day after, a word before the deal and it's bingo again. He's no good at it, and nervous with it.
 * The last line's answer sets the bingo table (the `bingo` choice). The author's lines.
 */
export function bingoTalk(met: boolean): RoundScript {
  const eyesDown = { label: 'Bingo', effect: 'bingo', end: true };
  if (!met)
    return {
      flop: [
        say('ellie', ['A renowned player graces our table!', 'Have you acquired a riverboat in a particularly rich pot, Mr. Montague?']),
        say('gaylord', 'Not quite. I represent the captain of the Thierry Belle.'),
        say('ellie', 'I see. Not how I interpret the River Code, exactly.'),
        say('gaylord', 'The code is silent on the matter of representation, ma’am.'),
        say('ellie', ['It is also silent on the name of the game. Most captains prefer Snag, but I do carry an alternate game for just such occasions.', 'I do hope you like Bingo.']),
        { ...say('gaylord', 'Bingo?'), mood: 'nervous', replies: [eyesDown] },
      ],
    };
  return {
    deal: [
      say('ellie', 'Back for more bingo, Mr. Montague? I think this is not your game.'),
      { ...say('gaylord', ['That does not change the nature of my contract.', 'Hand me that cursed card.']), mood: 'nervous', replies: [eyesDown] },
    ],
  };
}

/** Over breakfast: he only brings up what he'd offer you. */
export function breakfastTalk({ journey }: TalkContext): RoundScript {
  const { flags } = journey;
  // (He no longer plays your seat for you: he's at noon for the Thierry Belle, at bingo.)
  const pass = { label: 'Good day', effect: 'pass', end: true };
  const owes = flags.includes(FLAG.owesGaylord);
  if (flags.includes(FLAG.beatGaylord) && !owes)
    return {
      deal: [
        {
          ...say('gaylord', ['Fearless and audacious. I do see myself in you, Captain.', `${LOAN} dollars now, twice that back in two weeks. Should a third week begin, twice that again.`]),
          replies: [pass, { label: 'Done', effect: 'take', end: true }],
        },
      ],
    };
  return { deal: [{ ...say('gaylord', 'The eggs are adequate, Captain. Good morning.'), replies: [pass] }] };
}

/**
 * Gaylord at the saloon of an evening, by how things stand at noon; `known`: he's sat at a table with you
 * before. (Placeholders, till Bettendorf's turn in docs/bingo.md: the talk about his contract, the quest.)
 */
export function gaylordAtTheSaloon(journey: JourneyState, known = false): SpeechLine[] {
  if (!gaylordInTown(journey)) return [];
  const { flags } = journey;
  // Out of his contract: thanks, the once (a draft), and after that his old self.
  if (isGaylordFree(flags))
    return flags.includes('said:gaylordThanks')
      ? [say('gaylord', ['My clients? Pitiful men, lacking the skill and courage even to lose convincingly at poker. Bah, good riddance.', 'They’ll come back down past here soon enough, and then I will fleece them again, and they deserve it, the parasites.'])]
      : [{ ...say('gaylord', 'I am in your debt, Captain. It’s not a sentence I say often.'), once: 'gaylordThanks' }];
  if (flags.includes(FLAG.bingo)) return flags.includes(FLAG.inLawsTip) ? [say('gaylord', 'Bingo, Captain. She said bingo. To me.')] : contractTalk();
  if (known) return [say('gaylord', 'Captain. Breakfast is still served, and I am still at it.')];
  return [say('gaylord', 'Gaylord Montague, Esquire, Captain. I play at Davenport of a noon, on behalf of those who’d rather not. You’ll find me at breakfast.')];
}

/**
 * Bettendorf, of an evening, while he's bound to the bingo table: the author's conversation. He can't get
 * out of his contract; but Voss is only going up for his in-laws, and the President's rally at Dubuque. Said
 * to the end ("Teddy"), it's remembered (`said:inLaws`), and the Thierry Belle's open of an evening.
 */
function contractTalk(): SpeechLine[] {
  return [
    { ...say('gaylord', 'Ah, finally! A proper game, at last.'), replies: [{ label: 'Bingo', go: 'beats' }, { label: 'Contract', go: 'travesty' }] },
    { ...you('Sure beats bingo, that’s for sure.'), id: 'beats', branch: true, next: 'vile' },
    { ...you('Yet you are under contract to continue the travesty tomorrow?'), id: 'travesty', branch: true, next: 'vile' },
    {
      ...say('gaylord', ['Ugh, don’t mention that vile game. My contract with Captain Voss stands.', 'For now, let’s enjoy our respite.']),
      id: 'vile',
      branch: true,
      replies: [{ label: 'Snag', go: 'wayOut' }, { label: 'Deal', go: 'wellSaid' }],
    },
    { ...you('Well said. Let’s play.'), id: 'wellSaid', branch: true },
    { ...you('No way out of that contract?'), id: 'wayOut', branch: true, next: 'wiggle' },
    {
      ...say('gaylord', ['Can’t wiggle out of it, I’m afraid.', 'But there might be a way, still: he’s only going up the rapids to get his In-Laws up to Dubuque, for the President’s rally.']),
      id: 'wiggle',
      branch: true,
      replies: [{ label: 'Deal', go: 'hm' }, { label: 'Teddy', go: 'teddy' }],
    },
    { ...you('Hm. Deal the cards, Mr. Montague.'), id: 'hm', branch: true },
    { ...you('President Roosevelt? In Dubuque?'), id: 'teddy', branch: true, next: 'rally' },
    {
      ...say('gaylord', 'That’s the one. Big supporters, his In-Laws. If someone were to take them up, he’d have no reason to hold me to the contract.'),
      id: 'rally',
      branch: true,
      once: 'inLaws',
    },
  ];
}

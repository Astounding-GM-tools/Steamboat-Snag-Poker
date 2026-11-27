/**
 * Gaylord Montague, Esquire. At Davenport's noon for the Thierry Belle's captain, bound by his word and
 * stuck at bingo till someone gets him out of it (docs/bingo.md); Bettendorf of an evening, and breakfast.
 */
import { type RoundScript, type TalkContext } from '../mechanics';
import type { SpeechLine } from '../../ui/Speech.svelte';
import { FLAG } from '../flags';
import { say } from '../lines';
import { GAYLORD_FIRST_HIRE, LOAN } from '../numbers';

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
export function gaylordAtTheSaloon(day: number, flags: string[], known = false): SpeechLine[] {
  if (day < GAYLORD_FIRST_HIRE) return [];
  if (flags.includes(FLAG.gaylordFree))
    return [say('gaylord', ['My clients? Pitiful men, lacking the skill and courage even to lose convincingly at poker. Bah, good riddance.', 'They’ll come back down past here soon enough, and then I will fleece them again, and they deserve it, the parasites.'])];
  if (flags.includes(FLAG.bingo)) return [say('gaylord', 'Bingo, Captain. She said bingo. To me.')];
  if (known) return [say('gaylord', 'Captain. Breakfast is still served, and I am still at it.')];
  return [say('gaylord', 'Gaylord Montague, Esquire, Captain. I play at Davenport of a noon, on behalf of those who’d rather not. You’ll find me at breakfast.')];
}

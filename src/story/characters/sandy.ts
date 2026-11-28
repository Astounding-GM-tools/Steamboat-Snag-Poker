/**
 * Sandy, the Sandbar, keeps bar. Met above Muscatine, and on the way back down. What Sandy says is in sandbar.cue.
 */
import { Rng, TROUBLE, type EncounterDef, type RoundScript, type TalkContext } from '../mechanics';
import { placeRound, readPlace } from '../cue';
import { CUES } from '../cues';
import { SANDBAR_HANDS, SANDBAR_MORNING_HANDS, SANDBAR_PILE } from '../numbers';

export const sandbar: EncounterDef = {
  id: 'sandbar',
  stake: 'strength',
  rivals: [{ id: 'sandbar', ai: 'stubborn', money: SANDBAR_PILE, jokers: [TROUBLE.onTheRocks, TROUBLE.brokenPaddle, TROUBLE.twistedCrankshaft], obstacle: true }],
  goal: { type: 'clear' },
  hands: SANDBAR_HANDS,
  counted: true,
  // (An attrition game, the river's: each pot goes down the river.)
  rules: { antePast: -3, attrition: true },
};

/** What Sandy says (sandbar.cue; what it turns on, in cues.ts). */
export const SANDY_TALK = readPlace(CUES.sandbar);
/** How many of each the file has: mornings in order (the last repeats), rounds in rotation, quips from a shuffle. */
const count = (moment: string, condition: string) =>
  SANDY_TALK.script.sections.find((s) => s.moment === moment && s.conditions.some((c) => c.name === condition) && s.tags.length)!.lines.filter((l) => !l.inPart).length;
export const QUIPS = count('after the hand', 'quips left');

export function sandbarTalk({ hand, pile, seed, attempt }: TalkContext): RoundScript {
  const hands = attempt > 1 ? SANDBAR_MORNING_HANDS : SANDBAR_HANDS;
  const first = attempt === 1;
  // The one-liners, a slot a hand (a hand that opens the first day has the welcome after it): from one shuffle
  // of the voyage, never twice in a day, each day starting somewhere new; none once the day's had them all.
  const slot = first ? hand - 2 : hand - 1;
  const quip = new Rng(seed).shuffle([...Array(QUIPS).keys()])[((attempt - 1) * 5 + slot) % QUIPS];
  return placeRound(
    SANDY_TALK,
    {
      'first day': first,
      'first hand': hand === 1,
      'third hand': hand === 3,
      'fourth hand': hand === 4,
      'last hand': hand === hands,
      'still aground': pile > 0,
      'quips left': slot >= 0 && slot < QUIPS,
    },
    // Mornings in order, the last repeating; the day's round in rotation; and the quip.
    { pick: (n, moment) => (moment === 'verdict' ? quip : hand === 1 ? Math.min(attempt - 2, n - 1) : (attempt - 1) % n) },
  );
}

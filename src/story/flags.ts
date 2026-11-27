/** The voyage's flags, by name, so a typo won't compile. */
export const FLAG = {
  /** Willie has been ashore, and found work. */
  jobFound: 'jobFound',
  /** Willie has written down Mr. Klemm's tale of The River Marshall (once, the second night at anchor). */
  riverMarshall: 'told:riverMarshall',
  /** Willie has told you about the pilot (you've been at the deck game where he did). */
  heardOfPilot: 'met:deckIntel',
  owesGaylord: 'owesGaylord',
  /** You've finished a table ahead of him: he only lends to people who can play. */
  beatGaylord: 'beatGaylord',
  /** You've played bingo at the Pilot Games' noon: Ellie switched the game the day she found Gaylord there. */
  bingo: 'met:bingo',
  /** Gaylord's let slip at Bettendorf why Voss holds him to it (his in-laws, Dubuque): the Thierry Belle's open of an evening. */
  inLawsTip: 'said:inLaws',
  /** Captain Voss's in-laws, Finlay and Morag, aboard as passengers for Dubuque (they chip in, from chapter two). */
  inLaws: 'passengers:inLaws',
  /** Gaylord's won at bingo at last (his tenth day at it, unless the Captain beat him to it): out of his contract. */
  gaylordFree: 'gaylordFree',
} as const;

/** Gaylord's out of his contract with Captain Voss: he's won at last, or someone else is taking the in-laws up. Noon is Snag again. */
export const isGaylordFree = (flags: string[]) => flags.includes(FLAG.gaylordFree) || flags.includes(FLAG.inLaws);

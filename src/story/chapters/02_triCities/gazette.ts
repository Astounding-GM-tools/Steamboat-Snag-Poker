/**
 * Tri-City Times: the Tri-Cities' paper, the Mercantile's front page. A headline a day from the
 * stories that fit (what's known by then, Gaylord at the Pilot Games), two more below it, and the
 * rapids report: how many boats tried the chains yesterday, and how many came back down (this
 * voyage's own, the same for a reload). All the copy is a draft for the author to rewrite.
 */
import { Rng } from '../../../engine/rng';
import type { JourneyState } from '../../mechanics';
import { FLAG, isGaylordFree } from '../../flags';
import { gaylordInTown } from '../../characters/gaylord';

export interface NewsItem {
  head: string;
  deck: string;
}
export interface FrontPage {
  paper: string;
  dateline: string;
  lead: NewsItem;
  briefs: NewsItem[];
}

interface Story extends NewsItem {
  when?: (s: JourneyState) => boolean;
}

/** The stories, in the order they take the headline (each day the next that fits). */
const STORIES: Story[] = [
  // (News is news: the paper may print it before Willie brings it, or after.)
  { head: 'Boats Line Up at Davenport', deck: 'Captains come from three states for the Pilot Games; a pilot up the rapids for the winner.' },
  { head: 'Miners Strike Drags On', deck: 'Coal dear at every landing. Strikers pass the hat on the levee.' },
  { head: 'Timber Rafts Scratch Up Docks', deck: 'City Council does nothing.' },
  { head: 'No Mail for Rock River Residents', deck: 'Coal too dear to make the mail run pay, says captain.' },
  { head: 'Salvagers Camp Rapids', deck: 'Crates fished out below the chains fetch good money at the Exchange.' },
  {
    head: 'Card Sharp Enters Pilot Games',
    deck: 'Gaylord Montague, Esq. represents captains lacking game in Davenport’s Pilot Games.',
    // (News is news: he's at noon for the Thierry Belle from the Captain's first day there, till he's out of it.)
    when: (s) => gaylordInTown(s) && !isGaylordFree(s.flags),
  },
  {
    head: 'Card Sharp Curses Pilot Games',
    deck: '"Bingo is vile, despicable", says Gaylord Montague, Esq.',
    when: (s) => gaylordInTown(s) && s.flags.includes(FLAG.bingo) && !isGaylordFree(s.flags),
  },
];

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

const hash = (seed: number, key: string) => {
  let h = seed >>> 0;
  for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return h;
};

/** Yesterday at the rapids: some boats braved the chains; some made it. */
function rapidsReport(s: JourneyState): NewsItem {
  const rng = new Rng(hash(s.seed, `rapids:${s.mornings}`));
  const tried = 1 + rng.int(4);
  const made = rng.int(tried + 1);
  const braved = `${NUMBERS[tried]} ${tried === 1 ? 'boat' : 'boats'} braved the chains.`;
  const news = made === 0 ? (tried === 1 ? 'She didn’t make it.' : 'None made it.') : made === tried ? (tried === 1 ? 'The good news: she made it.' : 'The good news: all made it.') : `The good news: ${NUMBERS[made]} made it.`;
  return { head: 'Spring Flow Wreckage', deck: `${braved} ${news}` };
}

/** Today's front page. */
export function levee(s: JourneyState): FrontPage {
  const fit = STORIES.filter((x) => !x.when || x.when(s));
  const day = Math.max(1, s.mornings);
  const at = (k: number) => fit[(day + k) % fit.length];
  return {
    paper: 'Tri-City Times',
    dateline: `Moline, Ill. · Day ${day} · One Cent`,
    lead: at(0),
    briefs: [at(1), rapidsReport(s)],
  };
}

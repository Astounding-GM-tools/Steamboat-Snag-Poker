/**
 * The Tri-Cities Herald: the Tri-Cities' paper, the Mercantile's front page. A headline a day from the
 * stories that fit (what's known by then, the week Gaylord's in town), two more below it, and the
 * rapids report: how many boats tried the chains yesterday, and how many came back down (this
 * voyage's own, the same for a reload). All the copy is a draft for the author to rewrite.
 */
import { Rng } from '../../../engine/rng';
import { FLAG } from '../../flags';
import type { JourneyState } from '../../mechanics';
import { GAYLORD_FIRST_HIRE, GAYLORD_LEAVES } from '../../numbers';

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
  {
    head: 'Boats Line Up at Davenport',
    deck: 'Captains from three states for the Pilot Games; a pilot up the rapids for the winner.',
    when: (s) => s.flags.includes(FLAG.heardOfPilot),
  },
  { head: 'Miners Stay Out', deck: 'Coal dear at every landing. The strikers pass the hat on the levee.' },
  { head: 'Timber Rafts Scratch Up the Docks', deck: 'City Council does nothing.' },
  { head: 'Rock River Residents Receive No Mail', deck: 'Coal too dear to make the mail run pay, says one captain.' },
  { head: 'Salvagers Camp at the Foot of the Rapids', deck: 'Crates fished out below the chains fetch good money at the Exchange, no questions asked.' },
  {
    head: 'A Pilot Takes Rooms at Bettendorf',
    deck: 'Mr. Gaylord Montague breakfasts at the saloon, and will hear offers.',
    when: (s) => s.mornings >= GAYLORD_FIRST_HIRE && s.mornings < GAYLORD_LEAVES,
  },
];

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

const hash = (seed: number, key: string) => {
  let h = seed >>> 0;
  for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return h;
};

/** Yesterday at the rapids: some boats tried the chains; some came back down. */
function rapidsReport(s: JourneyState): NewsItem {
  const rng = new Rng(hash(s.seed, `rapids:${s.mornings}`));
  const tried = 1 + rng.int(4);
  const back = rng.int(tried + 1);
  const boats = tried === 1 ? 'boat' : 'boats';
  const after = back === 0 ? (tried === 1 ? 'she went through.' : 'all went through.') : back === tried ? (tried === 1 ? 'she came back down.' : 'every one came back down.') : `${NUMBERS[back].toLowerCase()} came back down.`;
  return { head: 'At the Rapids Yesterday', deck: `${NUMBERS[tried]} ${boats} tried the chains; ${after}` };
}

/** Today's front page. */
export function levee(s: JourneyState): FrontPage {
  const fit = STORIES.filter((x) => !x.when || x.when(s));
  const day = Math.max(1, s.mornings);
  const at = (k: number) => fit[(day + k) % fit.length];
  return {
    paper: 'The Tri-Cities Herald',
    dateline: `Moline, Ill. · Day ${day} · One Cent`,
    lead: at(0),
    briefs: [at(1), rapidsReport(s)],
  };
}

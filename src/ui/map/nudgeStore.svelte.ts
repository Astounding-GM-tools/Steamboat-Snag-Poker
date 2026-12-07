/**
 * The nudges in play (see nudges.ts): the file's, kept in the game's code. In a build they never
 * change. In development the nudge overlay (`?nudge`) edits them live, and saves them back to the
 * file through the dev server (vite.config.ts, `nudgeFile`).
 */
import saved from '../../story/map/nudges.json';
import savedCrossings from '../../story/map/crossings.json';
import { parseNudges, type Nudge } from './nudges';
import type { Pt } from './route';

export const nudges = $state<{ list: Nudge[]; hold: Pt | null }>({
  list: parseNudges(saved),
  /** Development: the view frozen here (map px), not following her, while the nudge overlay says so. */
  hold: null,
});

if (import.meta.hot) {
  // The overlay's own save comes back as an update to the file: taken in quietly, no reload. An edit
  // made by hand to the file comes in the same way.
  import.meta.hot.accept('../../story/map/nudges.json', (m) => {
    if (m) nudges.list = parseNudges(m.default);
  });
}

/**
 * The crossings' own nudges (crossing.ts): where the way across a town from berth to berth would cut over land.
 * Kept apart from the course's (src/story/map/crossings.json), so bending a crossing never bends her course.
 */
export const crossingNudges = $state<{ list: Nudge[] }>({ list: parseNudges(savedCrossings) });

if (import.meta.hot) {
  import.meta.hot.accept('../../story/map/crossings.json', (m) => {
    if (m) crossingNudges.list = parseNudges(m.default);
  });
}

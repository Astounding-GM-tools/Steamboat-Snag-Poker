/**
 * Places on the chart, by name (places.json): where she ties up, and where the view looks. The story
 * names them (`moor: 'davenport landing'`, `look: 'harbour office'`), and so does a saved voyage, so a
 * place moved is moved everywhere. In development the place editor (`?places`) moves them over the
 * chart and saves them back to the file (vite.config.ts); a place not yet set is `null`.
 *
 * All in the chart's global pixels (a pixel is 2 m).
 */
import saved from './places.json';
import { formatPlaces, parsePlaces as parseAny, type Place, type Pt } from './placeFormat';

export { formatPlaces, type Place, type Pt };
export type PlaceName = keyof typeof saved;
export const PLACE_NAMES = Object.keys(saved) as PlaceName[];

/** The file's places, each well formed or not set (`null`). */
export const parsePlaces = (data: unknown) => parseAny(data) as Record<PlaceName, Place | null>;

/** The places as the story was built with them (a build's never change). */
export const PLACES = parsePlaces(saved);

// (In development the place editor's save rewrites the file: the live places are the editor's store's
// (src/ui/map/placeStore.svelte.ts), so this takes the update quietly rather than reloading the game.)
if (import.meta.hot) import.meta.hot.accept(() => {});

/**
 * The places on the chart in play (src/story/map/places.ts): the file's, looked up by name. In a build
 * they never change. In development the place editor (`?places`) moves them live and saves them back
 * to the file through the dev server (vite.config.ts); while it's open, it may hold the view too.
 */
import saved from '../../story/map/places.json';
import { parsePlaces, type Place, type PlaceName, type Pt } from '../../story/map/places';

export const places = $state<{ list: Record<PlaceName, Place | null>; view: { center: Pt; zoom: number } | null }>({
  list: parsePlaces(saved),
  /** Development: the view held here (map px, and its zoom as log2 of the scale) while the place editor says so. */
  view: null,
});

/** A place by its name: null if it isn't set yet (or there's no name). */
export const placeOf = (name?: PlaceName | null): Place | null => (name ? (places.list[name] ?? null) : null);

if (import.meta.hot) {
  // The editor's own save comes back as an update to the file: taken in quietly. A hand edit too.
  import.meta.hot.accept('../../story/map/places.json', (m) => {
    if (m) places.list = parsePlaces(m.default);
  });
}

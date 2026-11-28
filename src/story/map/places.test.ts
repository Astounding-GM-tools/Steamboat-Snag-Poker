import { describe, expect, it } from 'vitest';
import { PLACES, PLACE_NAMES, formatPlaces, parsePlaces } from './places';
import saved from './places.json';
import { RIVER } from '../river';
import type { Step } from '../mechanics';

describe('places on the chart', () => {
  it('reads the file as it writes it, and back', () => {
    expect(parsePlaces(JSON.parse(formatPlaces(PLACES)))).toEqual(PLACES);
    expect(PLACES['davenport landing']).toEqual({ at: [46218, 70410], look: [46200, 70290], turn: -1.5708, shift: [20, -20] });
    expect(PLACES.mercantile).toBeNull();
  });

  it('takes only well-formed places, and leaves the rest unset', () => {
    expect(parsePlaces({ a: { at: [1, 2], look: 'x', turn: 0, shift: [0, 0] }, b: { at: [1] }, c: null })).toEqual({ a: { at: [1, 2] }, b: null, c: null });
  });

  it('has every place the story sails to, or looks at, set', () => {
    const named = new Set<string>();
    const visit = (steps: Step[]) => {
      for (const s of steps) {
        if (s.type === 'steam') [s.landing, s.moor].forEach((p) => p && named.add(p));
        if (s.type === 'shot' && s.look) named.add(s.look);
        if (s.type === 'steam' && s.main) visit(s.main.steps);
        if (s.type === 'scene') visit(s.steps);
      }
    };
    for (const day of RIVER.days) visit(day.steps);
    for (const hub of Object.values(RIVER.hubs ?? {}))
      for (const o of hub.options) if (Array.isArray(o.steps)) visit(o.steps);
    expect([...named].sort()).toEqual(expect.arrayContaining(['harbour office', 'muscatine levee']));
    for (const name of named) {
      expect(PLACE_NAMES, `"${name}" isn't in places.json`).toContain(name);
      expect(PLACES[name as keyof typeof saved], `"${name}" isn't set yet`).not.toBeNull();
    }
  });
});

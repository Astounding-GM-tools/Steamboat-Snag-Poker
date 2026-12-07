import { describe, expect, it } from 'vitest';
import { smoothedBetween, type Pt } from './route';

/** How far a line strays from the straight line y = 0, at its worst. */
const wobble = (line: Pt[]) => Math.max(...line.map((p) => Math.abs(p[1])));

describe('a stretch smoothed', () => {
  // Along y = 0 every 50 px, wobbling 20 px up and down between x = 1000 and 3000; straight outside it.
  const line: Pt[] = Array.from({ length: 81 }, (_, i): Pt => [i * 50, i * 50 > 1000 && i * 50 < 3000 ? (i % 2 ? 20 : -20) : 0]);
  const smooth = smoothedBetween(line, [1000, 0], [3000, 0], 600);

  it('irons out wobbles shorter than its window', () => {
    const inside = smooth.filter((p) => p[0] > 1300 && p[0] < 2700);
    expect(wobble(inside)).toBeLessThan(4);
  });

  it('keeps its ends, and the line either side, where they were', () => {
    expect(smooth.filter((p) => p[0] <= 1000)).toEqual(line.filter((p) => p[0] <= 1000));
    expect(smooth.filter((p) => p[0] >= 3000)).toEqual(line.filter((p) => p[0] >= 3000));
  });

  it('leaves a line alone when its ends are the same point', () => {
    expect(smoothedBetween(line, [500, 0], [500, 0], 600)).toEqual(line);
  });
});

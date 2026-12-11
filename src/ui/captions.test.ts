import { describe, expect, it } from 'vitest';
import { placeCaption, type Anchors } from './captions';

// A phone's table, top to bottom (page px): the rival's cards, the heading (with How it works' "?"), the board, your side, the buttons.
const at: Anchors = {
  layer: { top: 0, bottom: 800, left: 0, right: 375 },
  top: 10,
  buttons: 740,
  speaker: { below: 120 },
  heading: 300,
  board: { top: 340, bottom: 440 },
  yourName: 560,
  yourPurse: 600,
};
/** Where a box's foot lands on the page. */
const foot = (box: { bottom: number }) => at.layer.bottom - box.bottom;

describe('a caption at the table', () => {
  it('runs down past the board when it can', () => {
    expect(foot(placeCaption('long', at))).toBeGreaterThan(at.board.bottom);
  });

  it('goes under what its line points at, never over it, whatever its kind', () => {
    const heading = { top: at.heading, bottom: at.heading + 40 };
    for (const kind of ['long', 'quip', 'centre'] as const) {
      const box = placeCaption(kind, { ...at, keep: heading });
      expect(box.top + at.layer.top, kind).toBeGreaterThan(heading.bottom);
      expect(foot(box), kind).toBeLessThan(at.buttons);
    }
  });
});

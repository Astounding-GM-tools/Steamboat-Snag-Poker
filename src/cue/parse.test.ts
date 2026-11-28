import { describe, expect, it } from 'vitest';
import { CueError, checkJumps, parseCue } from './parse';

const BELLE = `# The Derry Belle

## On the deal: first hand, first visit

VOSS
Captain! Jack Voss, of the Belle. Come aboard.

These are my wife’s people.

## After the hand: in-laws won, not last hand

MORAG [once tonight]
You’re good company, Captain.
+ Good night -> end
+ Passengers -> offer

=== offer
YOU
Matter of fact, I am going up myself.

MORAG
Do you really mean that, Captain?
+ No -> no
+ Yes [passengers] -> end

=== no
YOU
Forget I said anything.
`;

describe('parseCue', () => {
  it('reads sections, their moments and conditions', () => {
    const s = parseCue(BELLE);
    expect(s.title).toBe('The Derry Belle');
    expect(s.sections.map((x) => x.moment)).toEqual(['on the deal', 'after the hand']);
    expect(s.sections[1].conditions).toEqual([
      { name: 'in-laws won', not: false },
      { name: 'last hand', not: true },
    ]);
  });

  it('reads speakers, beats, tags, choices and parts', () => {
    const [deal, after] = parseCue(BELLE).sections;
    expect(deal.lines[0]).toMatchObject({ speaker: 'VOSS', beats: ['Captain! Jack Voss, of the Belle. Come aboard.', 'These are my wife’s people.'], inPart: false });
    const [morag, offer, really, no] = after.lines;
    expect(morag.tags).toEqual([{ name: 'once', value: 'tonight' }]);
    expect(morag.choices).toEqual([
      { label: 'Good night', tags: [], to: 'end', line: 14 },
      { label: 'Passengers', tags: [], to: 'offer', line: 15 },
    ]);
    expect(offer).toMatchObject({ speaker: 'YOU', starts: 'offer', inPart: true });
    expect(really).toMatchObject({ speaker: 'MORAG', inPart: true });
    expect(really.starts).toBeUndefined();
    expect(really.choices[1]).toMatchObject({ label: 'Yes', tags: [{ name: 'passengers' }], to: 'end' });
    expect(no).toMatchObject({ starts: 'no', beats: ['Forget I said anything.'] });
  });

  it('reads a play: narration, and lines within a paragraph', () => {
    const s = parseCue(`# Hamlet
## Act 1, scene 1: Elsinore

Francisco at his post. Enter to him Bernardo.

BERNARDO
Who’s there?

FRANCISCO
Nay, answer me.
Stand and unfold yourself.

!Bernardo comes closer.
`);
    const lines = s.sections[0].lines;
    expect(lines.map((l) => l.speaker)).toEqual([null, 'BERNARDO', 'FRANCISCO', null]);
    expect(lines[2].beats).toEqual(['Nay, answer me.\nStand and unfold yourself.']);
    expect(lines[3].beats).toEqual(['Bernardo comes closer.']);
    expect(s.sections[0]).toMatchObject({ moment: 'act 1, scene 1', conditions: [{ name: 'elsinore', not: false }] });
  });

  it('reads directions as the same said otherwise', () => {
    const [line] = parseCue('## On the deal\nGUS\nShe runs.\n(nervous) She runs. I think.\n').sections[0].lines;
    expect(line.beats).toEqual(['She runs.']);
    expect(line.directions).toEqual([{ direction: 'nervous', beats: ['She runs. I think.'] }]);
  });

  it('skips notes', () => {
    const [line] = parseCue('// a note\n## On the deal\nGUS // who\nShe runs. // the engine\n').sections[0].lines;
    expect(line).toMatchObject({ speaker: 'GUS', beats: ['She runs.'] });
  });

  it('says where it’s wrong', () => {
    const at = (text: string) => {
      try {
        checkJumps(parseCue(text, 'x.cue'), 'x.cue');
      } catch (e) {
        return (e as CueError).message;
      }
      return 'fine';
    };
    expect(at('GUS\nShe runs.')).toBe('x.cue:1: A line before any section (## …)');
    expect(at('## On the deal\nGUS\n\nVOSS\nHello.')).toBe('x.cue:2: GUS says nothing');
    expect(at('## On the deal\n+ Yes')).toBe('x.cue:2: A choice (+ …) belongs under a line');
    expect(at('## On the deal\nGUS\nShe runs.\n+ Yes -> nowhere')).toBe('x.cue:4: No part "nowhere" in this section');
    expect(at('## On the deal\n=== empty\n## On the flop\nGUS\nHi.')).toBe('x.cue:3: The part "empty" has no lines');
    expect(at('## On the deal\nGUS\nShe runs.\n+ Yes\nAnd more.')).toBe('x.cue:5: Words after a choice or a jump: a new speaker, or a blank line and ! for narration');
  });
});

import { describe, expect, it } from 'vitest';
import { cuePlace } from './cue';
import { CUES } from './cues';
import { walkPlace } from './cueWalk';

const FILES = import.meta.glob('./**/*.cue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('every conversation, every way', () => {
  it('knows every cue file in the story', () => {
    const listed = Object.values(CUES).map((p) => p.text);
    const missing = Object.keys(FILES).filter((path) => !listed.includes(FILES[path]));
    expect(missing, 'cue files not in cues.ts').toEqual([]);
  });

  for (const place of Object.values(CUES))
    it(`${place.file}.cue: every line said, no way stuck, every answer acted on`, () => {
      expect(walkPlace(place)).toEqual([]);
    });
});

describe('the walk itself', () => {
  const place = (text: string, more: Partial<Parameters<typeof cuePlace>[0]> = {}) =>
    walkPlace(cuePlace({ file: 'x', text, conditions: [], effects: [], ...more }));

  it('finds a line never said', () => {
    expect(place('## On the deal\nGUS\nHi.\n+ Yes -> end\n\n=== lost\nGUS\nNobody comes here.')).toEqual(['x.cue:7: never said, whatever happens']);
  });

  it('finds a conversation with no way out', () => {
    expect(place('## On the deal\nGUS\nAround?\n+ Yes -> a\n+ No -> end\n\n=== a\nGUS\nAgain.\n+ Again -> b\n\n=== b\nGUS\nAnd again.\n+ Again -> a')).toEqual([
      'x.cue:8: a conversation can get stuck here, with no way on',
      'x.cue:13: a conversation can get stuck here, with no way on',
    ]);
  });

  it('finds answers its place doesn’t act on, and effects no answer has', () => {
    expect(place('## On the deal\nGUS\nGo?\n+ Yes [go] -> end', { effects: ['stay'] })).toEqual([
      'x.cue: an answer does "go", which its place doesn\'t act on (stay)',
      'x.cue: its place acts on "stay", but no answer that can be given does it',
    ]);
  });

  it('finds what its place gives that the file never uses, and what the file needs that isn’t given', () => {
    expect(place('## On the deal\nGUS\n{coal} left.', { conditions: ['raining'] })).toEqual([
      expect.stringContaining('Nothing to put in {coal} here'),
      'x.cue:2: never said, whatever happens',
      'x.cue: its place gives "raining", but no section turns on it',
    ]);
    expect(place('## On the deal\nGUS\nHi.', { values: ['coal'] })).toEqual(['x.cue: its place fills {coal}, but no line has it']);
  });

  it('finds a section that can never be said', () => {
    expect(place('## On the deal: raining, not raining\nGUS\nWet and dry.', { conditions: ['raining'] })).toEqual(['x.cue:2: never said, whatever happens']);
  });
});

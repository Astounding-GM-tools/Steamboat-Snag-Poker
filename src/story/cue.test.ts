import { describe, expect, it } from 'vitest';
import { cueRound, readCue, speakerId } from './cue';
import BELLE_CUE from './chapters/02_triCities/derryBelle.cue?raw';
import { BELLE_CONDITIONS } from './chapters/02_triCities/derryBelle';
import DEPOT_CUE from './chapters/02_triCities/depot.cue?raw';
import { DEPOT_CONDITIONS } from './chapters/02_triCities/depot';

const belle = readCue(BELLE_CUE, 'derryBelle', BELLE_CONDITIONS);
const all = { 'first hand': false, 'first visit': false, 'finlay aboard': false, 'in-laws won': false, 'last hand': false };

describe('cue scripts at the table', () => {
  it('says every section whose conditions hold, in order, by moment', () => {
    const first = cueRound(belle, 'derryBelle', { ...all, 'first hand': true, 'first visit': true, 'finlay aboard': true });
    expect(first.deal?.map((l) => l.who)).toEqual(['voss', 'morag', 'finlay']);
    expect(first.verdict).toBeUndefined();
    const again = cueRound(belle, 'derryBelle', { ...all, 'first hand': true });
    expect(again.deal?.map((l) => l.text)).toEqual(['Finlay has gone to bed early. Again.']);
    expect(cueRound(belle, 'derryBelle', { ...all, 'last hand': true }).verdict?.[0].who).toBe('voss');
  });

  it('runs a branch: an answer to a part, its lines in turn, the last ending it', () => {
    const [asked, offer, really, sorry] = cueRound(belle, 'derryBelle', { ...all, 'in-laws won': true, 'last hand': true }, { day: 4 }).verdict!;
    expect(asked).toMatchObject({ who: 'morag', once: 'derryBelle:4' });
    expect(asked.branch).toBeUndefined();
    expect(asked.replies).toEqual([
      { label: 'Good night', end: true },
      { label: 'Passengers', go: offer.id },
    ]);
    expect(offer).toMatchObject({ who: 'you', branch: true, next: really.id });
    expect(really.replies).toEqual([
      { label: 'No', go: sorry.id },
      { label: 'Yes', end: true, effect: 'passengers' },
    ]);
    expect(sorry).toMatchObject({ who: 'you', branch: true });
    expect(sorry.next).toBeUndefined();
  });

  it('says one of a section’s speeches, the one picked; and keeps a line for its outcome', () => {
    const depot = readCue(DEPOT_CUE, 'depot', DEPOT_CONDITIONS);
    const none = { 'at the gate': false, 'first visit': false, 'even hand': false, paid: false, 'last hand': false, folded: false };
    const chat = (k: number) => cueRound(depot, 'depot', { ...none, 'even hand': true }, { pick: () => k }).flop!;
    expect(chat(0)).toMatchObject([{ who: 'foreman', size: 'aside', once: 'sixteenTons' }]);
    expect(chat(1)).toMatchObject([{ who: 'rourke', replies: [{ label: 'Good' }, { label: 'Striking' }] }]);
    expect(chat(2)[0].text).toBe('Coal’s getting expensive, I hear. No better upriver.');
    // After a hand: one for a loss and one for a win; the table says the one that fits.
    const after = cueRound(depot, 'depot', none, { pick: () => 2 }).verdict!;
    expect(after.map((l) => [l.who, l.when, l.text])).toEqual([
      ['rourke', 'lost', 'The union thanks you, Captain.'],
      ['foreman', 'won', 'Easy come, easy go.'],
    ]);
    expect(cueRound(depot, 'depot', { ...none, 'at the gate': true, 'first visit': true }).deal?.[2].replies).toMatchObject([
      { label: 'Leave', effect: 'leave', end: true },
      { label: 'Snag?', go: expect.stringContaining('friendly') },
    ]);
  });

  it('knows a speaker by their name', () => {
    expect(speakerId('MORAG')).toBe('morag');
    expect(speakerId('STEAMBOAT BILL')).toBe('steamboatBill');
    expect(speakerId('YOU')).toBe('you');
  });

  it('says what’s wrong in a file, and where', () => {
    expect(() => readCue('## On the deal: tuesday\nVOSS\nHello.', 'x', ['first hand'])).toThrow('x:1: "tuesday" isn\'t a condition here (first hand)');
    expect(() => readCue('## At dawn\nVOSS\nHello.', 'x', [])).toThrow('x:1: "at dawn" isn\'t a moment');
    expect(() => readCue('## On the deal\nVOSS [loud]\nHello.', 'x', [])).toThrow('x:2: "loud" isn\'t a tag');
    expect(() => readCue('## On the deal\nVOSS\n(drunk) Hello.', 'x', [])).toThrow('x:2: "(drunk)" isn\'t a direction');
  });
});

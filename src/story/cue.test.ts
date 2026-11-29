import { describe, expect, it } from 'vitest';
import { cueRound, readCue, speakerId } from './cue';
import { CUES } from './cues';
import { mapLines, mapSay, placeRound, readPlace } from './cue';
import type { SpeechLine } from '../ui/Speech.svelte';
import { pushReading } from './chapters/03_rapids';
import CLIMB_CUE from './chapters/03_rapids/climb.cue?raw';
import HARBOUR_CUE from './chapters/01_muscatine/harbour.cue?raw';
import UNDERWAY_CUE from './chapters/01_muscatine/underway.cue?raw';

const belle = readCue(CUES.derryBelle.text, 'derryBelle', CUES.derryBelle.conditions);
const all = { 'first hand': false, 'first visit': false, 'in-laws won': false, 'last hand': false };

describe('cue scripts at the table', () => {
  it('says every section whose conditions hold, in order, by moment', () => {
    const first = cueRound(belle, 'derryBelle', { ...all, 'first hand': true, 'first visit': true });
    expect(first.deal?.map((l) => l.who)).toEqual(['voss']);
    expect(first.verdict).toBeUndefined();
    const again = cueRound(belle, 'derryBelle', { ...all, 'first hand': true });
    expect(again.deal?.map((l) => l.who)).toEqual(['voss']);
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
    // Its next is no line at all: the talk ends there, not on into another section's lines.
    expect(sorry.next).toBeDefined();
    expect([asked, offer, really, sorry].some((l) => l.id === sorry.next)).toBe(false);
  });

  it('says one of a section’s speeches, the one picked; and keeps a line for its outcome', () => {
    const depot = readCue(CUES.depot.text, 'depot', CUES.depot.conditions);
    const none = { 'at the gate': false, 'first visit': false, 'even hand': false, paid: false, 'last hand': false, folded: false };
    const chat = (k: number) => cueRound(depot, 'depot', { ...none, 'even hand': true }, { pick: () => k }).flop!;
    // The picked speech, and only it: each of the three a different one (their words are the author's).
    const picked = [0, 1, 2].map((k) => chat(k).filter((l) => !l.branch));
    expect(picked.every((p) => p.length === 1)).toBe(true);
    expect(new Set(picked.map((p) => p[0].id)).size).toBe(3);
    expect(picked[0][0]).toMatchObject({ who: 'foreman', size: 'aside', once: 'sixteenTons' });
    expect(picked[1][0].replies).toHaveLength(2);
    // After a hand: one for a loss and one for a win; the table says the one that fits.
    const after = cueRound(depot, 'depot', none, { pick: () => 2 }).verdict!;
    expect(after.map((l) => [l.who, l.when])).toEqual([
      ['rourke', 'lost'],
      ['foreman', 'won'],
    ]);
    // At the gate the first time: leave (and that's it), or play, by way of the foreman's friendly game.
    expect(cueRound(depot, 'depot', { ...none, 'at the gate': true, 'first visit': true }).deal?.[2].replies).toMatchObject([
      { effect: 'leave', end: true },
      { go: expect.stringContaining('friendly') },
    ]);
  });

  it('says a section in turn, and fills in what the code knows', () => {
    const climb = readCue(CLIMB_CUE, 'climb');
    const at = { 'moline chain': true, 'campbell’s chain': false, 'long reach': false, 'first push': false, 'out of coal': false };
    const mark = (turn?: number) => cueRound(climb, 'climb', at, { turn, values: { coal: 3 } }).flop?.[0]?.text;
    // (The marks as the file has them, in its order: the words are the author's to change.)
    const marks = climb.sections.find((s) => s.moment === 'on the flop' && s.conditions[0].name === 'moline chain')!.lines.map((l) => l.beats.join('\n'));
    const n = marks.length;
    expect(n).toBeGreaterThan(1);
    expect(mark(0)).toBe(marks[0]);
    expect(mark(n - 1)).toBe(marks[n - 1]);
    expect(mark(n)).toBeUndefined();
    expect(mark()).toBeUndefined();
    const after = cueRound(climb, 'climb', at, { values: { coal: 3 } }).verdict!;
    expect(after.map((l) => [l.who, l.when])).toEqual([
      ['ellie', 'wonAll'],
      ['gus', 'lostAll'],
    ]);
    expect(String(after[1].text)).toContain('3');
    expect(String(after[1].text)).not.toContain('{coal}');
    expect(() => cueRound(climb, 'climb', at, { values: {} })).toThrow('Nothing to put in {coal} here');
  });

  it('says how a speech is said, and turns a line on who holds a snag', () => {
    const [, aground, gus] = cueRound(readCue(UNDERWAY_CUE, 'underway'), 'underway', {}).deal!;
    expect(aground).toMatchObject({ who: 'willie', mood: 'nervous', jolt: true, text: ['Snag! We are aground, Captain!', 'Stuck fast!'] });
    expect(gus.mood).toBe('nervous');
    const settled = cueRound(readCue(HARBOUR_CUE, 'harbour'), 'harbour', { 'at the door': false, 'last hand': true }, { snags: { 'dock fee': 7 } }).verdict!;
    expect(settled.map((l) => l.holding)).toEqual([[{ snag: 7, by: 'you' }], [{ snag: 7, by: 'them' }]]);
  });

  it('says captions over the map as their places call for them, as they were', () => {
    const climb = readPlace(CUES.climb);
    expect(mapLines(climb, 'swept back').map((l) => l.who)).toEqual(['ellie', 'gus']);
    // Gus's readings of a push: four, his, one for each quarter of the stage taken.
    const readings = [0.1, 0.3, 0.6, 0.9].map((t) => pushReading(t));
    expect(readings.every((r) => r.who === 'gus')).toBe(true);
    expect(new Set(readings.map((r) => r.text)).size).toBe(4);
    expect(mapSay(readPlace(CUES.noon), 'at the landing')).toMatchObject({ size: 'scene', who: 'willie' });
    const [trouble] = mapLines(readPlace(CUES.triCities), 'trouble aboard', { snag: 'A busted boiler' });
    expect(trouble.who).toBe('gus');
    expect(trouble.text).toContain('A busted boiler');
    expect(mapLines(readPlace(CUES.derryBelle), 'passengers').map((l) => l.who)).toEqual(['you']);
  });

  it('says Gaylord’s lines at the saloon by how things stand, and walks his conversation to the in-laws', () => {
    const saloon = readPlace(CUES.bettendorf);
    const none = Object.fromEntries(CUES.bettendorf.conditions.map((c) => [c, false])) as Record<(typeof CUES.bettendorf.conditions)[number], boolean>;
    const at = (more: Partial<typeof none>) => (placeRound(saloon, { ...none, 'first hand': true, 'gaylord in town': true, ...more }).deal ?? []).filter((l) => l.who === 'gaylord' || l.branch);
    // Before bingo, nothing from him; at bingo with the tip given, a word and no more; free, thanks once, then his old self.
    expect(at({})).toEqual([]);
    const tipped = at({ 'bingo days': true, 'in-laws tip': true });
    expect(tipped).toHaveLength(1);
    expect(tipped[0].replies).toBeUndefined();
    expect(at({ 'gaylord free': true })[0]).toMatchObject({ who: 'gaylord', once: 'gaylordThanks' });
    expect(at({ 'gaylord free': true, thanked: true })[0].once).toBeUndefined();
    // The contract, by the answers' order (their words are the author's): the second (Contract), then the first (Snag),
    // then the second (Teddy); it ends on his line that's remembered.
    const talk = at({ 'bingo days': true });
    const go = (from: SpeechLine, k: number) => talk.find((l) => l.id === from.replies![k].go)!;
    const next = (from: SpeechLine) => talk.find((l) => l.id === from.next)!;
    const vile = next(go(talk[0], 1));
    expect(vile.who).toBe('gaylord');
    const rally = next(go(next(go(vile, 0)), 1));
    expect(rally).toMatchObject({ who: 'gaylord', once: 'inLaws' });
  });

  it('knows a speaker by their name', () => {
    expect(speakerId('MORAG')).toBe('morag');
    expect(speakerId('MICK')).toBe('foreman');
    expect(speakerId('TOMMY')).toBe('rourke');
    expect(speakerId('BILL')).toBe('steamboatBill');
    expect(speakerId('LENNY')).toBe('lenny');
    expect(speakerId('HARBOUR MASTER')).toBe('harbourMaster');
    expect(speakerId('WILLIE')).toBe('willie');
    expect(speakerId('STEAMBOAT BILL')).toBe('steamboatBill');
    expect(speakerId('YOU')).toBe('you');
  });

  it('says what’s wrong in a file, and where', () => {
    expect(() => readCue('## On the deal: tuesday\nVOSS\nHello.', 'x', ['first hand'])).toThrow('x:1: "tuesday" isn\'t a condition here (first hand)');
    expect(() => readCue('## At dawn\nVOSS\nHello.', 'x', [])).toThrow('x:1: "at dawn" isn\'t a moment');
    expect(() => readCue('## On the deal\nVOSS [loud]\nHello.', 'x', [])).toThrow('x:2: "loud" isn\'t a tag');
    expect(() => readCue('## On the deal\nVOSS\n(drunk) Hello.', 'x', [])).toThrow('x:2: "(drunk)" isn\'t a direction');
    expect(() => readCue('## On the deal\nMIKC\nHello.', 'x', [])).toThrow('x:2: No one here is called "MIKC"');
  });
});

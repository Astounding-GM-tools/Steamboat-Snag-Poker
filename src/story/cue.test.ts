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
    expect(again.deal?.map((l) => l.text)).toEqual(['Back again, Captain? Deal her in, Morag.']);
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

  it('says a section in turn, and fills in what the code knows', () => {
    const climb = readCue(CLIMB_CUE, 'climb');
    const at = { 'moline chain': true, 'campbell’s chain': false, 'long reach': false, 'first push': false, 'out of coal': false };
    const mark = (turn?: number) => cueRound(climb, 'climb', at, { turn, values: { coal: 3 } }).flop?.[0]?.text;
    expect(mark(0)).toBe('Jackstaff on the white house. Hold the line.');
    expect(mark(3)).toBe('Duck Creek chain. The War Eagle sat here a week, once.');
    expect(mark(4)).toBeUndefined();
    expect(mark()).toBeUndefined();
    const after = cueRound(climb, 'climb', at, { values: { coal: 3 } }).verdict!;
    expect(after.map((l) => [l.who, l.when, l.text])).toEqual([
      ['ellie', 'wonAll', 'And that’s the Moline chain passed. That was the easy one.'],
      ['gus', 'lostAll', 'That’s a load gone, Captain. 3 left.'],
    ]);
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
    expect(mapLines(climb, 'swept back')).toEqual([
      { who: 'ellie', text: 'Nobody gets it every time, Captain. Same time tomorrow.' },
      { who: 'gus', text: 'You’ll make it up next time, Captain. If you have more power.' },
    ]);
    expect([0.1, 0.3, 0.6, 0.9].map((t) => pushReading(t).text)).toEqual([
      'She barely felt that, Captain.',
      'We made a dent, Captain, but no more.',
      'Halfway up, Captain.',
      'Nearly there, Captain. Another push like that, and we have it.',
    ]);
    expect(mapSay(readPlace(CUES.noon), 'at the landing')).toEqual({
      size: 'scene',
      who: 'willie',
      text: [
        'Good luck in the Pilot Games, Captain.',
        'Remember: Three tables, four players each. Five dollar stacks, winner takes all and sits down with the pilot and the other winners at noon.',
      ],
    });
    expect(mapLines(readPlace(CUES.triCities), 'trouble aboard', { snag: 'A busted boiler' })).toEqual([
      { who: 'gus', text: 'A busted boiler wants seeing to, Captain. A night at anchor would do it.' },
    ]);
    expect(mapLines(readPlace(CUES.derryBelle), 'passengers')).toEqual([{ who: 'you', text: 'I would be honored to take you up. No charge.' }]);
  });

  it('says Gaylord’s lines at the saloon by how things stand, and walks his conversation to the in-laws', () => {
    const saloon = readPlace(CUES.bettendorf);
    const none = Object.fromEntries(CUES.bettendorf.conditions.map((c) => [c, false])) as Record<(typeof CUES.bettendorf.conditions)[number], boolean>;
    const at = (more: Partial<typeof none>) => placeRound(saloon, { ...none, 'first hand': true, 'gaylord in town': true, ...more }).deal!.filter((l) => l.who === 'gaylord' || l.branch);
    expect(at({}).map((l) => l.text)).toEqual(['Gaylord Montague, Esquire, Captain. I play at Davenport of a noon, on behalf of those who’d rather not. You’ll find me at breakfast.']);
    expect(at({ 'known gaylord': true })[0].text).toBe('Captain. Breakfast is still served, and I am still at it.');
    expect(at({ 'bingo days': true, 'in-laws tip': true })[0].text).toBe('Bingo, Captain. She said bingo. To me.');
    expect(at({ 'gaylord free': true })[0]).toMatchObject({ once: 'gaylordThanks' });
    expect(at({ 'gaylord free': true, thanked: true })[0].text).toEqual([
      'My clients? Pitiful men, lacking the skill and courage even to lose convincingly at poker. Bah, good riddance.',
      'They’ll come back down past here soon enough, and then I will fleece them again, and they deserve it, the parasites.',
    ]);
    // The contract: Contract, then Snag, then Teddy, and it's remembered.
    const talk = at({ 'bingo days': true });
    const go = (from: SpeechLine, label: string) => talk.find((l) => l.id === from.replies!.find((r) => r.label === label)!.go)!;
    const next = (from: SpeechLine) => talk.find((l) => l.id === from.next)!;
    const vile = next(go(talk[0], 'Contract'));
    expect(vile.text).toEqual(['Ugh, don’t mention that vile game. My contract with Captain Voss stands.', 'For now, let’s enjoy our respite.']);
    const rally = next(go(next(go(vile, 'Snag')), 'Teddy'));
    expect(rally).toMatchObject({ once: 'inLaws', text: 'That’s the one. Big supporters, his In-Laws. If someone were to take them up, he’d have no reason to hold me to the contract.' });
  });

  it('serves breakfast with a loan, or without', () => {
    const breakfast = readPlace(CUES.breakfast);
    const [loan] = placeRound(breakfast, { 'a loan on offer': true }, { values: { loan: 30 } }).deal!;
    expect(loan.text).toEqual(['Fearless and audacious. I do see myself in you, Captain.', '30 dollars now, twice that back in two weeks. Should a third week begin, twice that again.']);
    expect(loan.replies).toEqual([{ label: 'Good day', end: true, effect: 'pass' }, { label: 'Done', end: true, effect: 'take' }]);
    expect(placeRound(breakfast, { 'a loan on offer': false }).deal![0].replies).toEqual([{ label: 'Good day', end: true, effect: 'pass' }]);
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

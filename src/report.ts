/**
 * Errors in the live game, reported to the Worker (`POST /api/report`, worker/index.ts), into Workers Logs: what went
 * wrong, where in the story, and which build. Anonymous: no id, no cookie, nothing about the player or the device
 * beyond the window's size. Only on the live site (local play reports nothing), and only a few a visit.
 */

const LIVE = typeof location !== 'undefined' && /(^|\.)astounding\.games$/.test(location.hostname);
/** At most this many reports a visit (an error in a loop mustn't flood anything). */
const MAX_REPORTS = 5;
const MAX_MESSAGE = 300;
const MAX_STACK = 2000;

let sent = 0;
const seen = new Set<string>();

/** Where in the game we are, kept up to date by whoever's running it (the story: place, day, step, table). */
const where: Record<string, string | number | undefined> = {};
export function setWhere(next: Record<string, string | number | undefined>) {
  for (const key of Object.keys(where)) delete where[key];
  Object.assign(where, next);
}

/** Which build this is: the bundle's own file name (it changes with every deploy). */
function build(): string | undefined {
  const script = document.querySelector<HTMLScriptElement>('script[src*="/assets/index-"]');
  return script?.src.split('/').pop();
}

function send(kind: 'error' | 'rejection', message: string, stack?: string) {
  if (!LIVE || sent >= MAX_REPORTS) return;
  const key = `${kind}:${message}`;
  if (seen.has(key)) return;
  seen.add(key);
  sent++;
  const report = {
    kind,
    message: message.slice(0, MAX_MESSAGE),
    stack: stack?.slice(0, MAX_STACK),
    build: build(),
    where: { ...where },
    window: `${window.innerWidth}x${window.innerHeight}`,
  };
  const body = JSON.stringify(report);
  // (sendBeacon goes even as the page closes; fetch with keepalive where it's missing.)
  if (!navigator.sendBeacon?.('/api/report', new Blob([body], { type: 'application/json' })))
    fetch('/api/report', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
}

/** Listens for what nothing else caught: errors thrown, and promises rejected with nobody waiting on them. */
export function reportErrors() {
  window.addEventListener('error', (e) => send('error', e.message || String(e.error), e.error?.stack));
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    send('rejection', r instanceof Error ? r.message : String(r), r instanceof Error ? r.stack : undefined);
  });
}

/**
 * Progress events (`POST /api/event`, into Workers Analytics Engine): what players do, counted, never followed.
 * Each stands alone, with no id: what happened (`event`, up to three details), which build, and a few gauges for
 * spreads (the day count, purse, coal, Power: behind the scenes only, the player never sees the day). Live site only.
 */
const MAX_EVENTS = 400;
let events = 0;
export interface Gauges {
  day?: number;
  purse?: number;
  coal?: number;
  power?: number;
  hands?: number;
}
export function track(event: string, details: (string | number | undefined)[] = [], gauges: Gauges = {}) {
  if (!LIVE || events >= MAX_EVENTS) return;
  events++;
  const body = JSON.stringify({ event, details: details.slice(0, 3).map((d) => (d === undefined ? '' : String(d).slice(0, 60))), build: build(), ...gauges });
  if (!navigator.sendBeacon?.('/api/event', new Blob([body], { type: 'application/json' })))
    fetch('/api/event', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
}

/** A hand worth counting when it's laid (four of a kind or better), by name; else null. */
export function bigHand(hand: { category: string; cards: { rank: number }[] } | null | undefined): string | null {
  if (!hand) return null;
  if (hand.category === 'fourOfAKind') return 'four of a kind';
  if (hand.category !== 'straightFlush') return null;
  const ranks = hand.cards.map((c) => c.rank);
  return ranks.includes(14) && ranks.includes(13) ? 'royal straight flush' : 'straight flush';
}

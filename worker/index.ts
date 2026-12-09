/**
 * The Worker behind snag.astounding.games. The game itself is static files (./dist), served without this script
 * (requests for them never reach it). Only what matches no file comes here:
 *  - `POST /api/report`: the game's error reports, written to Workers Logs for reading in the dashboard;
 *  - `POST /api/event`: its progress events (a table won, an option taken in town), counted in Workers Analytics
 *    Engine (the EVENTS dataset), for SQL;
 *  - anything else is a 404, as before.
 *
 * Both are anonymous: what happened, where in the story, which build. Nothing about who sent it is kept (no IP, no
 * user agent, no cookie, no id).
 */

/** The bit of the Analytics Engine binding we use. */
interface Dataset {
  writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void;
}
interface Env {
  EVENTS?: Dataset;
}

/** The most of a report we'll take (a stack trimmed by the game fits well inside it); an event is far smaller. */
const MAX_REPORT = 8 * 1024;
const MAX_EVENT = 1024;

async function json(request: Request, max: number): Promise<Record<string, unknown> | Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
  const body = await request.text();
  if (body.length > max) return new Response('Too large', { status: 413 });
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    // (Falls through.)
  }
  return new Response('Not JSON', { status: 400 });
}

const text = (v: unknown, max = 60) => (typeof v === 'string' ? v.slice(0, max) : '');
const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/report') {
      const report = await json(request, MAX_REPORT);
      if (report instanceof Response) return report;
      // (Logged as an error, so it's found under errors in Workers Logs; `source` marks it as the game's.)
      console.error(JSON.stringify({ ...report, source: 'snag-game' }));
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/api/event') {
      const e = await json(request, MAX_EVENT);
      if (e instanceof Response) return e;
      const event = text(e.event);
      if (!event) return new Response('No event', { status: 400 });
      const details = Array.isArray(e.details) ? e.details : [];
      // blob1: the event; blob2–4: its details; blob5: the build. double1–5: day, purse, coal, Power, hands.
      env.EVENTS?.writeDataPoint({
        indexes: [event],
        blobs: [event, text(details[0]), text(details[1]), text(details[2]), text(e.build, 40)],
        doubles: [number(e.day), number(e.purse), number(e.coal), number(e.power), number(e.hands)],
      });
      return new Response(null, { status: 204 });
    }
    return new Response('Not found', { status: 404 });
  },
};

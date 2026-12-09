/**
 * The Worker behind snag.astounding.games. The game itself is static files (./dist), served without this script
 * (requests for them never reach it). Only what matches no file comes here: the game's error reports
 * (`POST /api/report`), written to Workers Logs for reading in the dashboard; anything else is a 404, as before.
 *
 * A report is anonymous: what went wrong, where in the story, which build. Nothing about who sent it is kept
 * (no IP, no user agent, no cookie, no id).
 */

/** The most of a report we'll take (a stack trimmed by the game fits well inside it). */
const MAX_BYTES = 8 * 1024;

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== '/api/report') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
    const body = await request.text();
    if (body.length > MAX_BYTES) return new Response('Too large', { status: 413 });
    let report: unknown;
    try {
      report = JSON.parse(body);
    } catch {
      return new Response('Not JSON', { status: 400 });
    }
    if (!report || typeof report !== 'object') return new Response('Not a report', { status: 400 });
    // (Logged as an error, so it's found under errors in Workers Logs; `source` marks it as the game's.)
    console.error(JSON.stringify({ ...(report as Record<string, unknown>), source: 'snag-game' }));
    return new Response(null, { status: 204 });
  },
};

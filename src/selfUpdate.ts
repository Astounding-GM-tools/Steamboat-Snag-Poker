/**
 * A new release goes live while the game sits open on a phone: when the player comes back to it, the page asks the
 * server for the current index.html, and if its game version (`<meta name="game-version">`, raised by hand when a
 * release is worth it, not every deploy) differs from the one running, reloads. The voyage is saved as it goes, so
 * the reload picks up where they were. Live site only; at most once a minute. Smaller deploys reach a player the
 * next time the game is opened afresh.
 */
const LIVE = typeof location !== 'undefined' && /(^|\.)astounding\.games$/.test(location.hostname);
const QUIET = 60_000;
const VERSION = /<meta\s+name="game-version"\s+content="([^"]*)"/;

/** The version this page was loaded as (read once, before anything could change it). */
const running = typeof document !== 'undefined' ? document.querySelector<HTMLMetaElement>('meta[name="game-version"]')?.content : undefined;

let lastCheck = 0;
async function check() {
  const now = Date.now();
  if (!running || now - lastCheck < QUIET) return;
  lastCheck = now;
  try {
    const res = await fetch('/', { cache: 'no-store' });
    if (!res.ok) return;
    const latest = (await res.text()).match(VERSION)?.[1];
    if (latest && latest !== running) location.reload();
  } catch {
    // (Offline, or the river's poor signal: try again next time.)
  }
}

export function selfUpdate() {
  if (!LIVE) return;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}

/**
 * A new build goes live while the game sits open on a phone: when the player comes back to it, the page asks
 * the server for the current index.html, and if it names a different bundle than the one running, reloads.
 * The voyage is saved as it goes, so the reload picks up where they were. Live site only; at most once a minute.
 */
const LIVE = typeof location !== 'undefined' && /(^|\.)astounding\.games$/.test(location.hostname);
const QUIET = 60_000;

function running(): string | undefined {
  const script = document.querySelector<HTMLScriptElement>('script[src*="/assets/index-"]');
  return script ? new URL(script.src).pathname : undefined;
}

let lastCheck = 0;
async function check() {
  const now = Date.now();
  if (now - lastCheck < QUIET) return;
  lastCheck = now;
  const mine = running();
  if (!mine) return;
  try {
    const res = await fetch('/', { cache: 'no-store' });
    if (!res.ok) return;
    const latest = (await res.text()).match(/\/assets\/index-[\w-]+\.js/)?.[0];
    if (latest && latest !== mine) location.reload();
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

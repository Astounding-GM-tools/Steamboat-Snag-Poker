/**
 * The author's tools (Restart Story, Reload) on a build players see: shown only with `?isDev` in the address,
 * remembered on this device after that (`?isDev=0` forgets it). Local development always has them.
 */
const KEY = 'wwr.dev';

function read(): boolean {
  if (typeof location === 'undefined') return false;
  try {
    const flag = new URLSearchParams(location.search).get('isDev');
    if (flag === '0' || flag === 'false') localStorage.removeItem(KEY);
    else if (flag !== null) localStorage.setItem(KEY, '1');
    return localStorage.getItem(KEY) === '1';
  } catch {
    // (No storage: just this visit, by the address.)
    const flag = new URLSearchParams(location.search).get('isDev');
    return flag !== null && flag !== '0' && flag !== 'false';
  }
}

export const isDev: boolean = import.meta.env.DEV || read();

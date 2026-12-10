// npm run og: photographs the shared link's picture (src/ui/OgCard.svelte, the dev server's `?og` page) into
// public/og.png, 1200 by 630, with headless Chrome. Start the dev server first (npm run dev -- --port 5174), or pass
// another address. CHROME names the browser, if it isn't in the usual place.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = process.argv[2] ?? 'http://localhost:5174/?og';
const out = new URL('../public/og.png', import.meta.url).pathname;

execFileSync(
  chrome,
  ['--headless=new', '--hide-scrollbars', '--window-size=1200,630', '--force-device-scale-factor=1', '--virtual-time-budget=6000', `--screenshot=${out}`, url],
  { stdio: 'inherit' },
);

// (A PNG's size is in its header: width and height, big-endian, at bytes 16 and 20.)
const png = readFileSync(out);
console.log(`public/og.png: ${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);

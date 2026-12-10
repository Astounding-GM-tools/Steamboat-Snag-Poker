# Dev mode and self-update

## The dev buttons (`?isDev`)

"Restart Story (dev)" and "Reload game (dev)" on the title menu are hidden from players.

- **Turn on:** open the game once with `?isDev` in the address, e.g. `https://snag.astounding.games/?isDev`.
  The device remembers it (localStorage `wwr.dev`), so plain visits keep the buttons after that.
- **Turn off:** open it with `?isDev=0`.
- **Local development** (`npm run dev`) always shows them. The scene jump menu is local-only, flag or not.
- **The installed app** (home-screen icon) keeps its own storage and has no address bar, so `?isDev` can't
  reach it. It still updates itself (below).

Code: `src/devMode.ts` (`isDev`), used in `src/ui/Title.svelte`.

## Self-update

The live game reloads itself when a new **release** is out. No service worker.

- The release is a number in `index.html`: `<meta name="game-version" content="1" />`.
  **Raise it by hand only when a release is worth a reload.** Not on every commit or deploy: smaller deploys reach
  players the next time they open the game afresh.
- When the game comes back on screen (`visibilitychange` to visible), it fetches `/` with `cache: 'no-store'`,
  reads the version from the page, and compares it with the one it loaded as. Different: `location.reload()`.
- At most one check a minute. Live site only (`*.astounding.games`); offline, it tries again next time.
- The voyage and the League are saved on every change, so the reload picks up where the player was.
- The game is one script, so a page left running on an older deploy keeps working until it reloads.

Code: `src/selfUpdate.ts`, started from `src/main.ts`.

## Checking what players get

`.claude/launch.json` has a `built` entry: `vite preview` on port 4174, serving `dist/` (run `npm run build` first).
It is a production build, so no dev buttons unless `?isDev`. The self-update stays off there (not the live host).

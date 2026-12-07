/// <reference path="./vite-node.d.ts" />
import { writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { formatNudges, parseNudges } from './src/ui/map/nudges.ts';
import { formatPlaces, parsePlaces } from './src/story/map/placeFormat.ts';
import { publicWithoutAssets } from './scripts/public-without-assets.js';

/**
 * Development only: the nudge overlay (`?nudge`) saves the course's nudges back into the repo, by a
 * POST of the whole list to `/__nudges` (and the crossings' to `/__crossings`). Only well-formed nudges are written; the file is then
 * there to commit. Not in a build: `apply: 'serve'`.
 */
function nudgeFile(route = '/__nudges', path = 'src/story/map/nudges.json'): Plugin {
  return {
    name: `nudge-file${route}`,
    apply: 'serve',
    configureServer(server) {
      const file = `${server.config.root}/${path}`;
      server.middlewares.use(route, (incoming, res) => {
        const req = incoming as unknown as DevRequest;
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (chunk: string) => {
          body += chunk;
          if (body.length > 1_000_000) req.destroy();
        });
        req.on('end', () => {
          try {
            const data: unknown = JSON.parse(body);
            if (!Array.isArray(data)) throw new Error('not a list of nudges');
            const nudges = parseNudges(data);
            writeFileSync(file, formatNudges(nudges));
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ saved: nudges.length }));
          } catch (e) {
            res.statusCode = 400;
            res.end(String(e));
          }
        });
      });
    },
  };
}

/**
 * Development only: the place editor (`?places`) saves the places on the chart back into the repo, by a
 * POST of all of them to `/__places`. Only well-formed places are written (the rest, unset); the file
 * is then there to commit. Not in a build.
 */
function placeFile(): Plugin {
  return {
    name: 'place-file',
    apply: 'serve',
    configureServer(server) {
      const file = `${server.config.root}/src/story/map/places.json`;
      server.middlewares.use('/__places', (incoming, res) => {
        const req = incoming as unknown as DevRequest;
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (chunk: string) => {
          body += chunk;
          if (body.length > 1_000_000) req.destroy();
        });
        req.on('end', () => {
          try {
            const data: unknown = JSON.parse(body);
            if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not a set of places');
            const places = parsePlaces(data);
            writeFileSync(file, formatPlaces(places));
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ saved: Object.values(places).filter(Boolean).length }));
          } catch (e) {
            res.statusCode = 400;
            res.end(String(e));
          }
        });
      });
    },
  };
}

export default defineConfig({
  // The chart's tiles and the band's records stay out of the build: it fetches them from the bucket (.env.production).
  plugins: [svelte(), nudgeFile(), nudgeFile('/__crossings', 'src/story/map/crossings.json'), placeFile(), publicWithoutAssets(['maptiles', 'music'])],
  test: {
    include: ['src/**/*.test.ts'],
    testTimeout: 60_000,
  },
});

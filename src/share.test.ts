import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const meta = (key: string) => html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1];

describe('a shared link', () => {
  it('unfurls with a title, a line and a picture, on every platform that asks', () => {
    for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:image', 'description']) expect(meta(key), key).toBeTruthy();
    expect(meta('twitter:card')).toBe('summary_large_image');
    expect(meta('og:image')).toMatch(/^https:\/\//);
  });

  it('has its picture in the game, at the size the tags say', () => {
    const file = new URL(meta('og:image')!).pathname;
    const png = readFileSync(new URL(`public${file}`, root));
    // (A PNG's size is in its header: width and height, big-endian, at bytes 16 and 20.)
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([Number(meta('og:image:width')), Number(meta('og:image:height'))]);
  });
});

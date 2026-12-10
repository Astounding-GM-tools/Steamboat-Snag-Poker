import { describe, expect, it } from 'vitest';
import html from '../index.html?raw';
// (The picture as the bundler sees it: inlined, as a data URL.)
import picture from '../public/og.png?inline';

const meta = (key: string) => html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1];

describe('a shared link', () => {
  it('unfurls with a title, a line and a picture, on every platform that asks', () => {
    for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:image', 'description']) expect(meta(key), key).toBeTruthy();
    expect(meta('twitter:card')).toBe('summary_large_image');
    expect(meta('og:image')).toMatch(/^https:\/\/.*\/og\.png$/);
  });

  it('has its picture in the game, at the size the tags say', () => {
    const bytes = Uint8Array.from(atob(picture.split(',')[1]), (c) => c.charCodeAt(0));
    // (A PNG's size is in its header: width and height, big-endian, at bytes 16 and 20.)
    const view = new DataView(bytes.buffer);
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([Number(meta('og:image:width')), Number(meta('og:image:height'))]);
  });
});

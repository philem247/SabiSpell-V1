import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from './data/collections';
import config from '../vite.config.ts?raw';

const clips = Object.keys(import.meta.glob('../public/audio/words/*.mp3', { query: '?url' }));
const data = import.meta.glob('../public/audio/words/*.mp3', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
// Present only after `npm run build`.
const built = Object.values(
  import.meta.glob('../dist/sw.js', { query: '?raw', import: 'default', eager: true }),
)[0] as string | undefined;
const ids = Object.values(COLLECTIONS).flatMap((c) => c.words.map((w) => w.id));

describe('offline audio', () => {
  it('has a clip for every word and the build config picks mp3 and fonts up', () => {
    for (const id of ids) expect(clips).toContain(`../public/audio/words/${id}.mp3`);
    expect(config).toMatch(/globPatterns:.*svg,woff2,mp3/);
  });

  // A second ID3 header means files were glued together: Chrome refuses to decode those.
  it('has no glued-together clips', () => {
    const glued = Object.entries(data).filter(([, url]) => atob(url.split(',')[1]).indexOf('ID3\x04', 10) > 0);
    expect(glued.map(([path]) => path)).toEqual([]);
  });

  it.skipIf(!built)('lists every clip in the built service worker', () => {
    for (const id of ids) expect(built).toContain(`audio/words/${id}.mp3`);
    for (const name of ['correct', 'correct-yoruba', 'wrong']) {
      expect(built).toContain(`audio/effects/${name}.mp3`);
    }
  });
});

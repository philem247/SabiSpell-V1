import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('vercel.json', () => {
  it('rewrites to index.html but never for /assets/', () => {
    const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'));
    const [r] = rewrites;
    expect(r.destination).toBe('/index.html');
    const re = new RegExp(`^${r.source}$`);
    expect(re.test('/play/classic')).toBe(true);
    expect(re.test('/assets/x.js')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { computePlacementSSR, nextPlacementWord } from './placement';

describe('computePlacementSSR', () => {
  it('returns the start SSR with no answers', () => {
    expect(computePlacementSSR([])).toBe(1100);
  });

  it('rises when every answer is correct on hard words', () => {
    const answers = Array.from({ length: 8 }, () => ({ wordSSR: 1300, isCorrect: true }));
    expect(computePlacementSSR(answers)).toBeGreaterThan(1100);
  });

  it('falls when every answer is wrong on easy words', () => {
    const answers = Array.from({ length: 8 }, () => ({ wordSSR: 900, isCorrect: false }));
    expect(computePlacementSSR(answers)).toBeLessThan(1100);
  });

  it('stays inside the SSR range', () => {
    const answers = Array.from({ length: 200 }, () => ({ wordSSR: 2000, isCorrect: true }));
    expect(computePlacementSSR(answers)).toBe(Config.SSR_MAX);
  });

  it('bottoms out at the SSR minimum', () => {
    const answers = Array.from({ length: 200 }, () => ({ wordSSR: 100, isCorrect: false }));
    expect(computePlacementSSR(answers)).toBe(Config.SSR_MIN);
  });

  it('clamps an out-of-range start', () => {
    expect(computePlacementSSR([], 5000)).toBe(2000);
    expect(computePlacementSSR([], -50)).toBe(100);
  });

  it('falls back to the default start for NaN', () => {
    expect(computePlacementSSR([], NaN)).toBe(1100);
  });
});

describe('placement simulation on the classic collection', () => {
  const run = (isCorrectFor: (ssr: number) => boolean) => {
    let ssr: number = Config.SSR_START;
    const used: string[] = [];
    for (let i = 0; i < Config.PLACEMENT_WORDS; i++) {
      const w = nextPlacementWord(ssr, COLLECTIONS.classic.words, used, () => 0);
      if (!w) throw new Error('ran out of words');
      used.push(w.id);
      ssr = computePlacementSSR([{ wordSSR: w.ssr, isCorrect: isCorrectFor(w.ssr) }], ssr);
    }
    return { ssr, used };
  };

  it('the classic collection has enough words to place a player', () => {
    expect(COLLECTIONS.classic.words.length).toBeGreaterThanOrEqual(Config.PLACEMENT_WORDS);
  });

  it('asks 8 distinct words', () => {
    const { used } = run(() => true);
    expect(used).toHaveLength(8);
    expect(new Set(used).size).toBe(8);
  });

  it('places a perfect player above a player who misses everything', () => {
    expect(run(() => true).ssr).toBeGreaterThan(run(() => false).ssr);
  });
});

describe('placement bounds with the real Classic words', () => {
  // The fixed ends cover the easiest and hardest pick at every step; the rest are spread seeds.
  const rngs = [() => 0, () => 0.999999, ...Array.from({ length: 500 }, (_, seed) => {
    let s = (seed + 1) * 7919;
    return () => (s = (s * 48271) % 2147483647) / 2147483647;
  })];
  const place = (isCorrect: boolean | ((i: number) => boolean), rng: () => number) => {
    const answers: { wordSSR: number; isCorrect: boolean }[] = [];
    const used: string[] = [];
    for (let i = 0; i < Config.PLACEMENT_WORDS; i++) {
      const w = nextPlacementWord(computePlacementSSR(answers), COLLECTIONS.classic.words, used, rng)!;
      used.push(w.id);
      answers.push({ wordSSR: w.ssr, isCorrect: typeof isCorrect === 'function' ? isCorrect(i) : isCorrect });
    }
    return computePlacementSSR(answers);
  };

  it('all wrong ends in Explorer', () => {
    for (const rng of rngs) {
      const skill = place(false, rng);
      expect(skill).toBeGreaterThanOrEqual(600);
      expect(skill).toBeLessThanOrEqual(899);
    }
  });

  it('all right ends at Linguist or above', () => {
    for (const rng of rngs) expect(place(true, rng)).toBeGreaterThanOrEqual(1500);
  });

  it('4 of 8 right typically stays near the start, in any order', () => {
    // Every order of four right and four wrong, as a bit mask.
    const orders = Array.from({ length: 256 }, (_, m) => m).filter((m) => m.toString(2).replace(/0/g, '').length === 4);
    const skills = orders.flatMap((m) => rngs.slice(0, 50).map((rng) => place((i) => Boolean(m & (1 << i)), rng)));
    skills.sort((a, b) => a - b);
    const median = skills[skills.length >> 1];
    expect(median).toBeGreaterThanOrEqual(950);
    expect(median).toBeLessThanOrEqual(1250);
  });

  it('weighs a right and a wrong answer equally', () => {
    const at = (isCorrect: boolean) => computePlacementSSR([{ wordSSR: 1100, isCorrect }]) - 1100;
    expect(at(true)).toBe(-at(false));
  });
});

describe('nextPlacementWord', () => {
  it('returns null when no words are left', () => {
    expect(nextPlacementWord(1100, [], [])).toBeNull();
  });
});

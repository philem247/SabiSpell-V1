import { describe, expect, it } from 'vitest';
import { baseCoinsFor, calculateReward, hintPrice, refillPrice } from './economy';

describe('calculateReward', () => {
  it('gives nothing for a wrong answer', () => {
    expect(calculateReward(1220, false, 10, true)).toEqual({ xp: 0, coins: 0 });
  });

  it('base reward: 5 + floor(ssr/200) coins, double in XP', () => {
    expect(calculateReward(1220, true, 0)).toEqual({ xp: 22, coins: 11 });
  });

  it('applies the streak tiers', () => {
    expect(calculateReward(1220, true, 3)).toEqual({ xp: 24, coins: 12 });
    expect(calculateReward(1220, true, 5)).toEqual({ xp: 28, coins: 14 });
  });

  it('streak below the first tier gives no bonus', () => {
    expect(calculateReward(1220, true, 2)).toEqual({ xp: 22, coins: 11 });
  });

  it('streak 4 still uses the 3-tier', () => {
    expect(calculateReward(1220, true, 4)).toEqual({ xp: 24, coins: 12 });
  });

  it('streak 9 still uses the 5-tier', () => {
    expect(calculateReward(1220, true, 9)).toEqual({ xp: 28, coins: 14 });
  });

  it('adds streak and daily bonuses (1 + 0.5 + 0.5), capped at 2.0', () => {
    expect(calculateReward(1220, true, 10, true)).toEqual({ xp: 44, coins: 22 });
  });

  it('daily challenge alone is 1.5x', () => {
    expect(calculateReward(1220, true, 0, true)).toEqual({ xp: 33, coins: 17 });
  });
});

describe('calculateReward options', () => {
  it('still accepts a boolean daily flag as the fourth argument', () => {
    expect(calculateReward(1220, true, 0, true)).toEqual(calculateReward(1220, true, 0, { isDailyChallenge: true }));
  });

  it('never goes above the 2.0 cap', () => {
    const r = calculateReward(1220, true, 99, { isDailyChallenge: true });
    expect(r.coins).toBeLessThanOrEqual(11 * 2);
    expect(r.xp).toBeLessThanOrEqual(22 * 2);
  });

  it('never pays less than base when no discount applies', () => {
    for (const streak of [0, 3, 5, 10]) {
      const r = calculateReward(100, true, streak);
      expect(r.coins).toBeGreaterThanOrEqual(5);
      expect(r.xp).toBeGreaterThanOrEqual(10);
    }
  });

  it('repeat words pay a quarter, minimum 1', () => {
    expect(calculateReward(1220, true, 0, { isRepeat: true })).toEqual({ xp: 6, coins: 3 });
    expect(calculateReward(100, true, 0, { isRepeat: true }).coins).toBe(1);
  });

  it('hinted words pay half with no streak or daily bonus', () => {
    expect(calculateReward(1220, true, 10, { wasHinted: true, isDailyChallenge: true })).toEqual({ xp: 11, coins: 6 });
  });

  it('rounds once after combining factors (repeat and hinted)', () => {
    // 11 coins * 0.125 = 1.375 -> 1; 22 xp * 0.125 = 2.75 -> 3
    expect(calculateReward(1220, true, 0, { isRepeat: true, wasHinted: true })).toEqual({ xp: 3, coins: 1 });
  });

  it('practice mode and wrong answers pay nothing', () => {
    expect(calculateReward(1220, true, 5, { practice: true })).toEqual({ xp: 0, coins: 0 });
    expect(calculateReward(1220, false, 5, { isRepeat: true })).toEqual({ xp: 0, coins: 0 });
  });
});

describe('derived prices', () => {
  it('base coins: 5 + floor(skill / 200)', () => {
    expect(baseCoinsFor(100)).toBe(5);
    expect(baseCoinsFor(1100)).toBe(10);
    expect(baseCoinsFor(1220)).toBe(11);
    expect(baseCoinsFor(2000)).toBe(15);
  });

  it('hint costs max(3, round(0.6 * b))', () => {
    expect(hintPrice(1100)).toBe(6); // Classic
    expect(hintPrice(100)).toBe(3); // Yoruba start
    expect(hintPrice(1500)).toBe(7); // b = 12, 7.2 rounds to 7
    expect(hintPrice(0)).toBe(3);
  });

  it('refill costs 8 * b', () => {
    expect(refillPrice(1100)).toBe(80);
    expect(refillPrice(100)).toBe(40);
  });
});

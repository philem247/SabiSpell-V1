import { describe, expect, it } from 'vitest';
import { applyDailyCap, baseCoinsFor, calculateReward, canClaimDaily, hintPrice, refillPrice } from './economy';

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

describe('applyDailyCap', () => {
  const today = '2026-11-13';

  it('passes rewards through under the cap', () => {
    const r = applyDailyCap({ xp: 22, coins: 11 }, { coins: 0, xp: 0 }, today, today);
    expect(r.reward).toEqual({ xp: 22, coins: 11 });
    expect(r.earned).toEqual({ coins: 11, xp: 22 });
    expect(r.date).toBe(today);
  });

  it('pays 25% of the part over the cap', () => {
    // 595 earned, +10 coins: 5 at full rate + round(5 * 0.25) = 1
    const r = applyDailyCap({ xp: 0, coins: 10 }, { coins: 595, xp: 0 }, today, today);
    expect(r.reward.coins).toBe(6);
    expect(r.earned.coins).toBe(601);
  });

  it('pays 25% of everything once the cap is reached', () => {
    const r = applyDailyCap({ xp: 40, coins: 20 }, { coins: 600, xp: 1200 }, today, today);
    expect(r.reward).toEqual({ xp: 10, coins: 5 });
  });

  it('resets the counters on a new local day', () => {
    const r = applyDailyCap({ xp: 22, coins: 11 }, { coins: 600, xp: 1200 }, '2026-11-12', today);
    expect(r.reward).toEqual({ xp: 22, coins: 11 });
    expect(r.earned).toEqual({ coins: 11, xp: 22 });
    expect(r.date).toBe(today);
  });
});

describe('canClaimDaily', () => {
  it('allows one claim per local day', () => {
    expect(canClaimDaily('', '2026-11-13')).toBe(true);
    expect(canClaimDaily('2026-11-12', '2026-11-13')).toBe(true);
    expect(canClaimDaily('2026-11-13', '2026-11-13')).toBe(false);
  });
  it('does not allow a claim after a clock rewind', () => {
    expect(canClaimDaily('2026-11-13', '2026-11-10')).toBe(false);
  });
  it('treats a malformed saved date as unclaimed and a malformed today as not claimable', () => {
    expect(canClaimDaily('garbage', '2026-11-13')).toBe(true);
    expect(canClaimDaily('2026-11-12', 'bad')).toBe(false);
  });
});

describe('non-finite and out-of-range skill', () => {
  it('maps NaN to the start SSR and clamps the range', () => {
    expect(baseCoinsFor(NaN)).toBe(baseCoinsFor(1100));
    expect(baseCoinsFor(-2000)).toBe(baseCoinsFor(100));
    expect(baseCoinsFor(99999)).toBe(baseCoinsFor(2000));
    expect(refillPrice(NaN)).toBeGreaterThan(0);
  });
});

describe('applyDailyCap clock rewind', () => {
  it('keeps counters and the later date when today is before the stored date', () => {
    const r = applyDailyCap({ xp: 40, coins: 20 }, { coins: 600, xp: 1200 }, '2026-11-13', '2026-11-10');
    expect(r.reward).toEqual({ xp: 10, coins: 5 });
    expect(r.date).toBe('2026-11-13');
  });
});

import { Config } from '../config';

/** b: base coins per correct word at a skill level. */
export function baseCoinsFor(skill: number): number {
  return Config.BASE_COINS_FLOOR + Math.floor(skill / Config.BASE_COINS_SKILL_STEP);
}

export function hintPrice(skill: number): number {
  return Math.max(Config.HINT_PRICE_MIN, Math.round(Config.HINT_PRICE_FACTOR * baseCoinsFor(skill)));
}

export function refillPrice(skill: number): number {
  return Config.REFILL_PRICE_FACTOR * baseCoinsFor(skill);
}

export interface RewardResult {
  xp: number;
  coins: number;
}

export function calculateReward(
  wordSSR: number,
  isCorrect: boolean,
  currentStreak: number,
  isDailyChallenge = false,
): RewardResult {
  if (!isCorrect) return { xp: 0, coins: 0 };

  const baseCoins = 5 + Math.floor(wordSSR / 200);
  const baseXP = baseCoins * 2;
  const streak =
    Config.STREAK_MULTIPLIERS.find((s) => currentStreak >= s.minStreak)?.multiplier ?? 1;
  // The cap is a guard: today's maximum is 1.5 * 1.5 = 2.25.
  const multiplier = Math.min(
    Config.REWARD_MULTIPLIER_CAP,
    streak * (isDailyChallenge ? Config.DAILY_CHALLENGE_MULTIPLIER : 1),
  );

  return { xp: Math.round(baseXP * multiplier), coins: Math.round(baseCoins * multiplier) };
}

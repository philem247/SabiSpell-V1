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

export interface RewardOptions {
  isDailyChallenge?: boolean;
  isRepeat?: boolean;
  wasHinted?: boolean;
  practice?: boolean;
}

export function calculateReward(
  wordSSR: number,
  isCorrect: boolean,
  currentStreak: number,
  options: boolean | RewardOptions = false,
): RewardResult {
  const o: RewardOptions = typeof options === 'boolean' ? { isDailyChallenge: options } : options;
  if (!isCorrect || o.practice) return { xp: 0, coins: 0 };

  const baseCoins = baseCoinsFor(wordSSR);
  const baseXP = baseCoins * 2;
  const streakBonus =
    (Config.STREAK_MULTIPLIERS.find((s) => currentStreak >= s.minStreak)?.multiplier ?? 1) - 1;
  const dailyBonus = o.isDailyChallenge ? Config.DAILY_CHALLENGE_MULTIPLIER - 1 : 0;

  let factor = Math.min(Config.REWARD_MULTIPLIER_CAP, 1 + streakBonus + dailyBonus);
  if (o.wasHinted) factor = Config.HINTED_FACTOR; // hinted words get no streak or daily bonus
  if (o.isRepeat) factor *= Config.REPEAT_WORD_FACTOR;

  // Round once, after every factor is combined, so small values are not inflated.
  return {
    xp: Math.max(1, Math.round(baseXP * factor)),
    coins: Math.max(1, Math.round(baseCoins * factor)),
  };
}

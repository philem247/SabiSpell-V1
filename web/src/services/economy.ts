import { Config } from '../config';
import { clampSSR } from './ssr';
import { laterDate } from './streak';

/** b: base coins per correct word at a skill level. */
export function baseCoinsFor(skill: number): number {
  const safe = clampSSR(Number.isFinite(skill) ? skill : Config.SSR_START);
  return Config.BASE_COINS_FLOOR + Math.floor(safe / Config.BASE_COINS_SKILL_STEP);
}

export function hintPrice(skill: number): number {
  return Math.max(Config.HINT_PRICE_MIN, Math.round(Config.HINT_PRICE_FACTOR * baseCoinsFor(skill)));
}

export function refillPrice(skill: number): number {
  return Config.REFILL_PRICE_FACTOR * baseCoinsFor(skill);
}

/** Coin and XP multiplier for this many correct answers in a row before the word. */
export function streakMultiplier(streak: number): number {
  return Config.STREAK_MULTIPLIERS.find((s) => streak >= s.minStreak)?.multiplier ?? 1;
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
  const streakBonus = streakMultiplier(currentStreak) - 1;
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

export interface DailyEarned {
  coins: number;
  xp: number;
}

function capOne(amount: number, earned: number, cap: number): number {
  const full = Math.max(0, Math.min(amount, cap - earned));
  return full + Math.round((amount - full) * Config.OVER_CAP_FACTOR);
}

/** Applies the daily 600 coin / 1,200 XP cap: full rate up to the cap, 25% above it. Resets on a new local day. */
export function applyDailyCap(
  reward: RewardResult,
  earned: DailyEarned,
  dailyDate: string,
  today: string,
): { reward: RewardResult; earned: DailyEarned; date: string } {
  // A clock rewind counts as the same day: keep counters and the later date.
  const date = laterDate(dailyDate, today);
  const base = date === dailyDate ? earned : { coins: 0, xp: 0 };
  const granted = {
    coins: capOne(reward.coins, base.coins, Config.DAILY_COIN_CAP),
    xp: capOne(reward.xp, base.xp, Config.DAILY_XP_CAP),
  };
  return {
    reward: granted,
    earned: { coins: base.coins + granted.coins, xp: base.xp + granted.xp },
    date,
  };
}

/** The daily bonus is claimable once per local day; a clock rewind never re-opens it. */
export function canClaimDaily(lastDailyDate: string, today: string): boolean {
  return lastDailyDate !== today && laterDate(lastDailyDate, today) === today;
}

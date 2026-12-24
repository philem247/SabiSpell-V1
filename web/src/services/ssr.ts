import { Config } from '../config';

export function clampSSR(value: number): number {
  return Math.min(Config.SSR_MAX, Math.max(Config.SSR_MIN, value));
}

export function calculateSSRDelta(
  playerSSR: number,
  wordSSR: number,
  isCorrect: boolean,
  kFactor: number,
  /** Weight for this answer; by default right answers count for more than wrong ones. */
  multiplier: number = isCorrect ? Config.SSR_CORRECT_MULTIPLIER : Config.SSR_INCORRECT_MULTIPLIER,
): number {
  const expected = 1 / (1 + 10 ** ((wordSSR - playerSSR) / 400));
  const actual = isCorrect ? 1 : 0;
  const raw = Math.round(kFactor * (actual - expected) * multiplier);
  return clampSSR(playerSSR + raw) - playerSSR;
}

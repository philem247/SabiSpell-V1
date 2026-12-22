import { Config } from '../config';
import type { Word } from '../types';
import { calculateReward, type RewardResult } from './economy';
import { isSameSpelling } from './letters';
import { calculateSSRDelta } from './ssr';

export interface ScoreInput {
  word: Word;
  answer: string;
  skill: number;
  kFactor: number;
  /** Correct answers in a row before this one. */
  spellStreak: number;
  isRepeat: boolean;
  wasHinted: boolean;
  practice: boolean;
  isDaily: boolean;
}

export interface Score {
  isCorrect: boolean;
  delta: number;
  reward: RewardResult;
}

export function scoreAnswer(i: ScoreInput): Score {
  const isCorrect = isSameSpelling(i.answer, i.word.text);
  const reward = calculateReward(i.word.ssr, isCorrect, i.spellStreak, {
    isDailyChallenge: i.isDaily,
    isRepeat: i.isRepeat,
    wasHinted: i.wasHinted,
    practice: i.practice,
  });
  if (i.practice) return { isCorrect, delta: 0, reward };
  const factor = (i.wasHinted ? Config.HINTED_FACTOR : 1) * (i.isRepeat ? Config.REPEAT_WORD_FACTOR : 1);
  const full = calculateSSRDelta(i.skill, i.word.ssr, isCorrect, i.kFactor);
  // "+ 0" turns -0 into 0.
  return { isCorrect, delta: Math.round(full * factor) + 0, reward };
}

import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from '../data/collections';
import { scoreAnswer, type ScoreInput } from './scoring';

const word = { ...COLLECTIONS.classic.words[0], text: 'aberration', ssr: 1100 };
const base: ScoreInput = {
  word,
  answer: 'aberration',
  skill: 1100,
  kFactor: 24,
  spellStreak: 0,
  isRepeat: false,
  wasHinted: false,
  practice: false,
  isDaily: false,
};

describe('scoreAnswer', () => {
  it('correct answer at equal skill', () => {
    expect(scoreAnswer(base)).toEqual({ isCorrect: true, delta: 14, reward: { xp: 20, coins: 10 }, plainReward: { xp: 20, coins: 10 } });
  });

  it('wrong answer pays nothing and lowers skill', () => {
    expect(scoreAnswer({ ...base, answer: 'aberation' })).toEqual({
      isCorrect: false,
      delta: -6,
      reward: { xp: 0, coins: 0 }, plainReward: { xp: 0, coins: 0 },
    });
  });

  it('a hint halves pay and the skill change', () => {
    expect(scoreAnswer({ ...base, wasHinted: true, spellStreak: 10, isDaily: true })).toEqual({
      isCorrect: true,
      delta: 7,
      reward: { xp: 10, coins: 5 }, plainReward: { xp: 10, coins: 5 },
    });
  });

  it('a repeat word counts for a quarter, up or down', () => {
    expect(scoreAnswer({ ...base, isRepeat: true })).toEqual({
      isCorrect: true,
      delta: 4,
      reward: { xp: 5, coins: 3 }, plainReward: { xp: 5, coins: 3 },
    });
    expect(scoreAnswer({ ...base, isRepeat: true, answer: 'x' }).delta).toBe(-1);
  });

  it('streak and daily bonuses reach the reward', () => {
    expect(scoreAnswer({ ...base, spellStreak: 3, isDaily: true }).reward).toEqual({ xp: 32, coins: 16 });
  });

  it('practice changes nothing', () => {
    expect(scoreAnswer({ ...base, practice: true })).toEqual({
      isCorrect: true,
      delta: 0,
      reward: { xp: 0, coins: 0 }, plainReward: { xp: 0, coins: 0 },
    });
  });

  it('never returns negative zero', () => {
    const r = scoreAnswer({ ...base, answer: 'x', isRepeat: true, wasHinted: true, skill: 1100, kFactor: 4 });
    expect(Object.is(r.delta, 0)).toBe(true);
  });

  it('uses the collection k-factor', () => {
    const { kFactor } = COLLECTIONS.yoruba;
    expect(scoreAnswer({ ...base, kFactor }).delta).toBe(19);
  });
});

describe('plainReward', () => {
  it('is the reward the same answer would earn with no streak', () => {
    const r = scoreAnswer({ ...base, spellStreak: 5 });
    expect(r.plainReward).toEqual({ xp: 20, coins: 10 });
    expect(r.reward.coins).toBeGreaterThan(r.plainReward.coins);
  });
});

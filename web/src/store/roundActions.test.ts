import { beforeEach, describe, expect, it } from 'vitest';
import { Config } from '../config';
import { hintPrice } from '../services/economy';
import { isRoundFinished, useGameStore } from './gameStore';
import { useProfileStore } from './profileStore';
import { beginRound, hintProblem, nextWord, submitAnswer, takeHint } from './roundActions';

const DAY = '2026-12-22';
const NEXT_DAY = '2026-12-23';
const opts = { now: 1000, today: DAY, rng: () => 0 };
const profile = () => useProfileStore.getState();
const game = () => useGameStore.getState();

function answer(correct: boolean, today = DAY) {
  game().setInput(correct ? game().currentWord!.text : 'zzz');
  return submitAnswer({ today })!;
}

beforeEach(() => {
  localStorage.clear();
  profile().reset(0);
  useProfileStore.setState({ coins: 100, last_daily_date: DAY }); // daily already claimed unless a test says otherwise
  game().startNewSession();
});

describe('beginRound', () => {
  it('charges the collection energy cost once and shows a word', () => {
    expect(beginRound('yoruba', opts)).toBe('started');
    expect(profile().energy).toBe(3);
    expect(game()).toMatchObject({ phase: 'playing', collection: 'yoruba', total: 5, practice: false });
    nextWord();
    expect(profile().energy).toBe(3);
  });

  it('refuses without energy and leaves the session untouched', () => {
    useProfileStore.setState({ energy: 1, last_energy_refill_ts: 1000 });
    expect(beginRound('yoruba', opts)).toBe('no-energy');
    expect(profile().energy).toBe(1);
    expect(game().phase).toBe('idle');
  });

  it('the first scored round of the day is the daily challenge', () => {
    useProfileStore.setState({ last_daily_date: '' });
    beginRound('classic', opts);
    expect(game().isDaily).toBe(true);
    beginRound('classic', opts);
    expect(game().isDaily).toBe(false);
    beginRound('classic', { ...opts, today: NEXT_DAY });
    expect(game().isDaily).toBe(true);
  });
});

describe('submitAnswer', () => {
  it('correct: pays, raises skill, records history and streak', () => {
    beginRound('classic', opts);
    const item = answer(true);
    expect(item.isCorrect).toBe(true);
    expect(item.delta).toBeGreaterThan(0);
    expect(profile().ssr.classic).toBe(1100 + item.delta);
    expect(profile().coins).toBe(100 + item.reward.coins);
    expect(profile().xp).toBe(item.reward.xp);
    expect(profile().word_history.classic).toEqual([item.word.id]);
    expect(profile().daily_streak).toBe(1);
  });

  it('wrong: no pay, lower skill, not in history, on the missed list', () => {
    beginRound('classic', opts);
    const item = answer(false);
    expect(item).toMatchObject({ isCorrect: false, reward: { xp: 0, coins: 0 } });
    expect(profile().ssr.classic).toBe(1100 + item.delta);
    expect(item.delta).toBeLessThan(0);
    expect(profile().coins).toBe(100);
    expect(profile().word_history.classic).toEqual([]);
    expect(profile().missed_words.classic).toEqual([item.word.id]);
    expect(profile().daily_streak).toBe(1);
  });

  it('scores a word only once', () => {
    beginRound('classic', opts);
    answer(true);
    const coins = profile().coins;
    expect(submitAnswer({ today: DAY })).toBeNull();
    expect(profile().coins).toBe(coins);
    expect(game().sessionHistory).toHaveLength(1);
  });

  it('a repeat word pays a quarter', () => {
    beginRound('classic', opts);
    useProfileStore.setState({ word_history: { classic: [game().currentWord!.id], yoruba: [] } });
    expect(answer(true).reward).toEqual({ xp: 5, coins: 3 }); // sw_001 pays 20 XP and 10 coins the first time
  });

  it('reports the granted reward after the daily cap', () => {
    useProfileStore.setState({ daily_earned: { coins: 600, xp: 1200 }, daily_date: DAY });
    beginRound('classic', opts);
    const { reward } = answer(true);
    expect(reward.coins).toBeLessThanOrEqual(3);
    expect(profile().coins).toBe(100 + reward.coins);
  });

  it('marks a timeout', () => {
    beginRound('classic', opts);
    expect(submitAnswer({ timedOut: true, today: DAY })).toMatchObject({ timedOut: true, isCorrect: false });
  });
});

describe('hints', () => {
  it('charges the shown price and fills the next letter', () => {
    beginRound('classic', opts);
    const price = hintPrice(profile().ssr.classic);
    expect(takeHint()).toBe(true);
    expect(profile().coins).toBe(100 - price);
    expect(game()).toMatchObject({ hinted: true, input: game().currentWord!.text[0] });
  });

  it('allows one per word and two per round', () => {
    beginRound('classic', opts);
    takeHint();
    expect(hintProblem()).toBe('You already used a hint on this word.');
    expect(takeHint()).toBe(false);
    answer(true);
    nextWord(() => 0);
    expect(takeHint()).toBe(true);
    answer(true);
    nextWord(() => 0);
    expect(hintProblem()).toBe('No hints left this round.');
    const coins = profile().coins;
    expect(takeHint()).toBe(false);
    expect(profile().coins).toBe(coins);
  });

  it('needs enough coins', () => {
    useProfileStore.setState({ coins: 5 });
    beginRound('classic', opts);
    expect(hintProblem()).toBe('You need 6 coins for a hint.');
    expect(takeHint()).toBe(false);
    expect(game().hinted).toBe(false);
  });
});

describe('practice', () => {
  it('uses only missed words, is free, and changes nothing but the missed list', () => {
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: 1000 });
    profile().updateMissed('classic', 'sw_001', true);
    profile().updateMissed('classic', 'sw_002', true);
    const before = { ...profile() };
    expect(beginRound('classic', { ...opts, practice: true })).toBe('started');
    expect(game()).toMatchObject({ total: 2, practice: true, isDaily: false });
    expect(hintProblem()).toBe('Hints are off in practice.');
    const right = answer(true).word.id;
    expect(nextWord(() => 0)).toBe(true);
    const wrong = answer(false).word.id;
    expect(isRoundFinished(game())).toBe(true);
    expect(profile().missed_words.classic).toEqual([wrong]);
    expect([right, wrong].sort()).toEqual(['sw_001', 'sw_002']);
    for (const key of ['coins', 'xp', 'ssr', 'energy', 'word_history', 'daily_streak', 'last_daily_date'] as const) {
      expect(profile()[key]).toEqual(before[key]);
    }
  });

  it('has nothing to do with an empty list', () => {
    expect(beginRound('classic', { ...opts, practice: true })).toBe('no-words');
  });
});

describe('nextWord', () => {
  it('gives five different words, then stops', () => {
    beginRound('classic', opts);
    for (let i = 1; i < 5; i++) {
      answer(true);
      expect(nextWord()).toBe(true);
    }
    answer(true);
    expect(nextWord()).toBe(false);
    expect(new Set(game().sessionWords).size).toBe(5);
    expect(game().spellStreak).toBe(5);
    beginRound('classic', opts);
    expect(game().spellStreak).toBe(5);
  });

  it('does nothing before the word is answered', () => {
    beginRound('classic', opts);
    const id = game().currentWord!.id;
    expect(nextWord()).toBe(false);
    expect(game().currentWord!.id).toBe(id);
  });
});

describe('streak bonus on the history item', () => {
  const run = (setup: () => void = () => {}) => {
    beginRound('classic', opts);
    useGameStore.setState({ spellStreak: 5 });
    setup();
    return answer(true);
  };

  it('is the multiplier that raised the payout', () => {
    expect(run().streakBonus).toBe(1.25);
  });

  it('is 1 for a hinted word, which pays no streak', () => {
    expect(run(() => useGameStore.setState({ hinted: true })).streakBonus).toBe(1);
  });

  it('is 1 when the reward cap is already reached without the streak', () => {
    const config = Config as { REWARD_MULTIPLIER_CAP: number };
    const cap = config.REWARD_MULTIPLIER_CAP;
    config.REWARD_MULTIPLIER_CAP = 1.5;
    try {
      expect(run(() => useGameStore.setState({ isDaily: true })).streakBonus).toBe(1);
    } finally {
      config.REWARD_MULTIPLIER_CAP = cap;
    }
  });

  it('is 1 when the daily cap swallows the difference', () => {
    // Past the cap only 25% is paid: 8 and 7 coins (15 and 14 XP) both round to the same 2 coins and 4 XP.
    const spent = () => useProfileStore.setState({ daily_earned: { coins: 600, xp: 1200 }, daily_date: DAY });
    const low = () => {
      useGameStore.setState({ currentWord: { ...game().currentWord!, ssr: 400 } });
      useGameStore.setState({ spellStreak: 3 });
      spent();
    };
    const item = run(low);
    expect(item.streakBonus).toBe(1);
  });
});

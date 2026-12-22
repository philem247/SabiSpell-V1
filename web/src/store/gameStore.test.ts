import { beforeEach, describe, expect, it } from 'vitest';
import type { Word } from '../types';
import { isRoundFinished, useGameStore } from './gameStore';

const word = (id: string): Word => ({
  id,
  text: id,
  ssr: 1100,
  collection: 'classic',
  language: 'en',
  definition: '',
  context_sentences: [],
  phonetic: '',
});

beforeEach(() => {
  useGameStore.getState().startNewSession();
});

describe('gameStore', () => {
  it('tracks words used this session once', () => {
    useGameStore.getState().setCurrentWord(word('a'));
    useGameStore.getState().setCurrentWord(word('a'));
    expect(useGameStore.getState().sessionWords).toEqual(['a']);
  });

  it('scores answers and builds the spell streak', () => {
    const g = useGameStore.getState();
    g.setCurrentWord(word('a'));
    g.recordAnswer(true, 'a');
    g.setCurrentWord(word('b'));
    g.recordAnswer(true, 'b');
    expect(useGameStore.getState().sessionScore).toBe(2);
    expect(useGameStore.getState().spellStreak).toBe(2);
    g.setCurrentWord(word('c'));
    g.recordAnswer(false, 'x');
    expect(useGameStore.getState().spellStreak).toBe(0);
    expect(useGameStore.getState().sessionHistory).toHaveLength(3);
  });

  it('ignores an answer when no word is active', () => {
    useGameStore.getState().recordAnswer(true, 'a');
    expect(useGameStore.getState().sessionHistory).toHaveLength(0);
  });

  it('starts a round from a setup', () => {
    useGameStore.getState().startNewSession({ collection: 'yoruba', total: 5, isDaily: true, spellStreak: 3 });
    expect(useGameStore.getState()).toMatchObject({
      collection: 'yoruba', total: 5, isDaily: true, practice: false, spellStreak: 3, phase: 'idle',
    });
  });

  it('a new word clears the input, hint and timer', () => {
    const g = useGameStore.getState();
    g.setCurrentWord(word('a'));
    g.setInput('x');
    g.applyHint('a');
    g.tick();
    expect(useGameStore.getState()).toMatchObject({ input: 'a', hinted: true, secondsLeft: 44, phase: 'playing' });
    g.setCurrentWord(word('b'));
    expect(useGameStore.getState()).toMatchObject({ input: '', hinted: false, secondsLeft: 45, phase: 'playing' });
  });

  it('the timer stops at zero', () => {
    useGameStore.setState({ secondsLeft: 1 });
    useGameStore.getState().tick();
    useGameStore.getState().tick();
    expect(useGameStore.getState().secondsLeft).toBe(0);
  });

  it('stores the answer detail and knows when the round is finished', () => {
    const g = useGameStore.getState();
    g.startNewSession({ total: 1 });
    g.setCurrentWord(word('a'));
    expect(isRoundFinished(useGameStore.getState())).toBe(false);
    g.recordAnswer(true, 'a', { delta: 7, wasHinted: true, reward: { xp: 10, coins: 5 } });
    const s = useGameStore.getState();
    expect(s.phase).toBe('feedback');
    expect(s.sessionHistory[0]).toMatchObject({ delta: 7, wasHinted: true, timedOut: false, reward: { xp: 10, coins: 5 } });
    expect(isRoundFinished(s)).toBe(true);
  });

  it('practice does not touch the spell streak', () => {
    const g = useGameStore.getState();
    g.startNewSession({ practice: true, spellStreak: 2 });
    g.setCurrentWord(word('a'));
    g.recordAnswer(false, 'x');
    expect(useGameStore.getState().spellStreak).toBe(2);
  });

  it('marks the session complete and resets on a new one', () => {
    useGameStore.getState().endSession();
    expect(useGameStore.getState().isComplete).toBe(true);
    useGameStore.getState().startNewSession();
    expect(useGameStore.getState().isComplete).toBe(false);
  });
});

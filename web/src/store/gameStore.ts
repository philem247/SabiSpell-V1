import { create } from 'zustand';
import { Config } from '../config';
import type { RewardResult } from '../services/economy';
import type { CollectionId, Word } from '../types';

export interface AnswerDetail {
  wasHinted: boolean;
  timedOut: boolean;
  /** Skill level change that was applied. */
  delta: number;
  /** Coins and XP actually granted, after the daily cap. */
  reward: RewardResult;
  /** Streak multiplier that raised this payout; 1 when the streak added nothing. */
  streakBonus: number;
}

export interface SessionHistoryItem extends AnswerDetail {
  word: Word;
  isCorrect: boolean;
  userInput: string;
}

export interface RoundSetup {
  collection: CollectionId | null;
  practice: boolean;
  isDaily: boolean;
  total: number;
  xpAtStart: number;
  spellStreak: number;
}

export type RoundPhase = 'idle' | 'playing' | 'feedback';

interface GameState extends RoundSetup {
  phase: RoundPhase;
  currentWord: Word | null;
  input: string;
  hinted: boolean;
  secondsLeft: number;
  leaveOpen: boolean;
  sessionWords: string[];
  sessionScore: number;
  isComplete: boolean;
  sessionHistory: SessionHistoryItem[];
  startNewSession(setup?: Partial<RoundSetup>): void;
  setCurrentWord(word: Word): void;
  setInput(input: string): void;
  applyHint(input: string): void;
  tick(): void;
  recordAnswer(isCorrect: boolean, userInput: string, detail?: Partial<AnswerDetail>): void;
  setLeaveOpen(open: boolean): void;
  endSession(): void;
}

const freshWord = () => ({ input: '', hinted: false, secondsLeft: Config.TIME_PER_WORD_SEC as number });

const emptySession = () => ({
  collection: null as CollectionId | null,
  practice: false,
  isDaily: false,
  total: Config.WORDS_PER_ROUND as number,
  xpAtStart: 0,
  phase: 'idle' as RoundPhase,
  currentWord: null as Word | null,
  ...freshWord(),
  leaveOpen: false,
  sessionWords: [] as string[],
  sessionScore: 0,
  spellStreak: 0,
  isComplete: false,
  sessionHistory: [] as SessionHistoryItem[],
});

export const useGameStore = create<GameState>((set, get) => ({
  ...emptySession(),

  startNewSession: (setup = {}) => set({ ...emptySession(), ...setup }),

  setCurrentWord: (word) =>
    set((s) => ({
      currentWord: word,
      phase: 'playing',
      ...freshWord(),
      sessionWords: s.sessionWords.includes(word.id) ? s.sessionWords : [...s.sessionWords, word.id],
    })),

  setInput: (input) => set({ input }),
  applyHint: (input) => set({ input, hinted: true }),
  tick: () => set((s) => ({ secondsLeft: Math.max(0, s.secondsLeft - 1) })),

  recordAnswer: (isCorrect, userInput, detail = {}) => {
    const { currentWord } = get();
    if (!currentWord) return;
    const item: SessionHistoryItem = {
      word: currentWord,
      isCorrect,
      userInput,
      wasHinted: false,
      streakBonus: 1,
      timedOut: false,
      delta: 0,
      reward: { xp: 0, coins: 0 },
      ...detail,
    };
    set((s) => ({
      phase: 'feedback',
      leaveOpen: false,
      sessionScore: s.sessionScore + (isCorrect ? 1 : 0),
      spellStreak: s.practice ? s.spellStreak : isCorrect ? s.spellStreak + 1 : 0,
      sessionHistory: [...s.sessionHistory, item],
    }));
  },

  setLeaveOpen: (leaveOpen) => set({ leaveOpen }),

  endSession: () => set({ isComplete: true, phase: 'idle', leaveOpen: false }),
}));

export function isRoundFinished(s: { sessionHistory: unknown[]; total: number }): boolean {
  return s.sessionHistory.length > 0 && s.sessionHistory.length >= s.total;
}

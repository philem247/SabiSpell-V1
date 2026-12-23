import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { applyDailyCap, hintPrice, streakMultiplier } from '../services/economy';
import { revealNext } from '../services/letters';
import { scoreAnswer } from '../services/scoring';
import { todayISO } from '../services/streak';
import { getNextWord } from '../services/wordbank';
import type { CollectionId, Word } from '../types';
import { isRoundFinished, useGameStore, type SessionHistoryItem } from './gameStore';
import { useProfileStore } from './profileStore';

function wordPool(collection: CollectionId, practice: boolean): Word[] {
  const { words } = COLLECTIONS[collection];
  if (!practice) return words;
  const missed = useProfileStore.getState().missed_words[collection];
  return words.filter((w) => missed.includes(w.id));
}

function pickWord(collection: CollectionId, practice: boolean, used: string[], rng?: () => number): Word | null {
  const p = useProfileStore.getState();
  const history = practice ? [] : p.word_history[collection];
  return getNextWord(p.ssr[collection], wordPool(collection, practice), used, history, rng);
}

interface BeginOptions {
  practice?: boolean;
  now?: number;
  today?: string;
  rng?: () => number;
}

export function beginRound(
  collection: CollectionId,
  { practice = false, now = Date.now(), today = todayISO(), rng }: BeginOptions = {},
): 'started' | 'no-energy' | 'no-words' {
  const word = pickWord(collection, practice, [], rng);
  if (!word) return 'no-words';
  if (!practice && !useProfileStore.getState().startRound(collection, now)) return 'no-energy';
  // Daily challenge: the first scored round of the local day.
  const isDaily = !practice && useProfileStore.getState().claimDaily(today);
  const game = useGameStore.getState();
  game.startNewSession({
    collection,
    practice,
    isDaily,
    total: Math.min(Config.WORDS_PER_ROUND, wordPool(collection, practice).length),
    xpAtStart: useProfileStore.getState().xp,
    spellStreak: game.spellStreak,
  });
  game.setCurrentWord(word);
  return 'started';
}

/** Why a hint cannot be bought right now, or null when it can. */
export function hintProblem(): string | null {
  const g = useGameStore.getState();
  const p = useProfileStore.getState();
  if (!g.collection || g.phase !== 'playing') return 'No word to hint.';
  if (g.practice) return 'Hints are off in practice.';
  if (g.hinted) return 'You already used a hint on this word.';
  if (g.sessionHistory.filter((h) => h.wasHinted).length >= Config.HINTS_PER_ROUND) return 'No hints left this round.';
  const price = hintPrice(p.ssr[g.collection]);
  return p.coins < price ? `You need ${price} coins for a hint.` : null;
}

export function takeHint(): boolean {
  if (hintProblem()) return false;
  const g = useGameStore.getState();
  const p = useProfileStore.getState();
  if (!p.buyHint(p.ssr[g.collection!])) return false;
  g.applyHint(revealNext(g.input, g.currentWord!.text));
  return true;
}

export function submitAnswer({ timedOut = false, today = todayISO() } = {}): SessionHistoryItem | null {
  const g = useGameStore.getState();
  if (g.phase !== 'playing' || !g.currentWord || !g.collection) return null;
  const { collection, currentWord: word, practice } = g;
  const p = useProfileStore.getState();
  const { isCorrect, delta, reward, plainReward } = scoreAnswer({
    word,
    answer: g.input,
    skill: p.ssr[collection],
    kFactor: COLLECTIONS[collection].kFactor,
    spellStreak: g.spellStreak,
    isRepeat: p.word_history[collection].includes(word.id),
    wasHinted: g.hinted,
    practice,
    isDaily: g.isDaily,
  });
  let granted = reward;
  let plain = plainReward;
  if (!practice) {
    p.updateSSR(collection, delta);
    // Read before the reward is applied: the daily cap can swallow the streak's extra.
    const { daily_earned, daily_date } = useProfileStore.getState();
    plain = applyDailyCap(plainReward, daily_earned, daily_date, today).reward;
    granted = p.applyRoundReward(reward, today);
    if (isCorrect) p.addWordToHistory(collection, word.id);
    p.recordPlay(today);
  }
  p.updateMissed(collection, word.id, !isCorrect);
  const streakPaid = granted.xp > plain.xp || granted.coins > plain.coins;
  const streakBonus = streakPaid ? streakMultiplier(g.spellStreak) : 1;
  g.recordAnswer(isCorrect, g.input, { wasHinted: g.hinted, timedOut, delta, reward: granted, streakBonus });
  return useGameStore.getState().sessionHistory.at(-1)!;
}

/** Shows the next word. False when the round is over or the current word is unanswered. */
export function nextWord(rng?: () => number): boolean {
  const g = useGameStore.getState();
  if (g.phase !== 'feedback' || !g.collection || isRoundFinished(g)) return false;
  const word = pickWord(g.collection, g.practice, g.sessionWords, rng);
  if (!word) return false;
  g.setCurrentWord(word);
  return true;
}

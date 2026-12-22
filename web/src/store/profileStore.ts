import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Config } from '../config';
import { COLLECTIONS, COLLECTION_IDS } from '../data/collections';
import { cooldownRemainingMs, isGraduationUnlocked, processGraduationResult, type GraduationResult } from '../services/graduation';
import { calculateEnergyRefill, deductEnergy as deductEnergyPips } from '../services/energy';
import { applyDailyCap, canClaimDaily, hintPrice, refillPrice, type DailyEarned, type RewardResult } from '../services/economy';
import { clampSSR } from '../services/ssr';
import { hasStarterGrant, markStarterGrant } from '../services/starter';
import { laterDate, nextStreak, todayISO } from '../services/streak';
import { capHistory, updateWordHistory } from '../services/wordbank';
import type { CollectionId } from '../types';
import { PROFILE_VERSION, migrateProfile } from './migrate';
import { safeStorage, storageChangedElsewhere } from './safeStorage';

export interface Profile {
  username: string;
  hasOnboarded: boolean;
  ssr: Record<CollectionId, number>;
  xp: number;
  coins: number;
  daily_streak: number;
  last_played_date: string;
  word_history: Record<CollectionId, string[]>;
  missed_words: Record<CollectionId, string[]>;
  energy: number;
  last_energy_refill_ts: number;
  graduations: Partial<Record<CollectionId, string>>;
  graduation_fail_ts: Partial<Record<CollectionId, number>>;
  refill_count: number;
  refill_date: string;
  last_daily_date: string;
  daily_earned: DailyEarned;
  daily_date: string;
}

function perCollection<T>(make: (id: CollectionId) => T): Record<CollectionId, T> {
  return Object.fromEntries(COLLECTION_IDS.map((id) => [id, make(id)])) as Record<CollectionId, T>;
}

export function createInitialProfile(now: number = Date.now()): Profile {
  return {
    username: '',
    hasOnboarded: false,
    ssr: perCollection((id) => COLLECTIONS[id].startSSR),
    xp: 0,
    coins: 0,
    daily_streak: 0,
    last_played_date: '',
    word_history: perCollection(() => []),
    missed_words: perCollection(() => []),
    energy: Config.ENERGY_CAP,
    last_energy_refill_ts: now,
    graduations: {},
    graduation_fail_ts: {},
    refill_count: 0,
    refill_date: '',
    last_daily_date: '',
    daily_earned: { coins: 0, xp: 0 },
    daily_date: '',
  };
}

// Overlay saved entries onto base: only keys base already has (known collections), values that pass the check.
function pickValid<T extends object>(
  base: T,
  saved: unknown,
  isValid: (v: unknown) => boolean,
  map: (v: never) => unknown = (v) => v,
): T {
  const ok =
    saved && typeof saved === 'object'
      ? Object.entries(saved).filter(([k, v]) => Object.hasOwn(COLLECTIONS, k) && isValid(v))
      : [];
  return { ...base, ...Object.fromEntries(ok.map(([k, v]) => [k, map(v as never)])) };
}

const isNonNegInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isNonNegNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
function isEarned(v: unknown): v is DailyEarned {
  return !!v && typeof v === 'object' && isNonNegNum((v as DailyEarned).coins) && isNonNegNum((v as DailyEarned).xp);
}

interface ProfileActions {
  completeOnboarding(username: string, placementSSR: number, now?: number): void;
  spendCoins(amount: number): boolean;
  buyHint(skill: number): boolean;
  applyRoundReward(reward: RewardResult, today?: string): RewardResult;
  claimDaily(today?: string): boolean;
  refillWithCoins(skill: number, now?: number, today?: string): boolean;
  startRound(collection: CollectionId, now?: number): boolean;
  updateSSR(collection: CollectionId, delta: number): void;
  addWordToHistory(collection: CollectionId, wordId: string): void;
  updateMissed(collection: CollectionId, wordId: string, missed: boolean): void;
  recordPlay(today?: string): void;
  graduate(collection: CollectionId, date?: string): void;
  completeGraduationExam(collection: CollectionId, score: number, now?: number, today?: string): GraduationResult | null;
  reset(now?: number): void;
}

// Another tab may have spent coins or energy since this tab last read storage. Reload before any spend.
function syncFromStorage(): void {
  if (storageChangedElsewhere(Config.STORAGE_KEYS.PROFILE)) void useProfileStore.persist.rehydrate();
}

export const useProfileStore = create<Profile & ProfileActions>()(
  persist(
    (rawSet, get) => {
      // Every write first reloads storage if another tab changed it, so a stale tab never overwrites it.
      const set = ((...args: Parameters<typeof rawSet>) => {
        syncFromStorage();
        (rawSet as (...a: unknown[]) => void)(...args);
      }) as typeof rawSet;
      return {
      ...createInitialProfile(),

      completeOnboarding: (username, placementSSR, now = Date.now()) => {
        syncFromStorage();
        const name = username.trim();
        if (!name || get().hasOnboarded) return;
        const grant = !hasStarterGrant();
        if (grant) markStarterGrant();
        set((s) => ({
          username: name,
          hasOnboarded: true,
          coins: s.coins + (grant ? Config.STARTER_COINS : 0),
          ssr: { ...s.ssr, classic: clampSSR(placementSSR) },
          energy: Config.ENERGY_CAP,
          last_energy_refill_ts: now,
        }));
      },

      spendCoins: (amount) => {
        if (!Number.isInteger(amount) || amount < 0) return false;
        syncFromStorage();
        let ok = false;
        set((s) => {
          if (s.coins < amount) return {};
          ok = true;
          return { coins: s.coins - amount };
        });
        return ok;
      },

      buyHint: (skill) => get().spendCoins(hintPrice(skill)),

      applyRoundReward: (reward, today = todayISO()) => {
        let granted: RewardResult = { xp: 0, coins: 0 };
        if (!isNonNegInt(reward.xp) || !isNonNegInt(reward.coins)) return granted;
        set((s) => {
          const r = applyDailyCap(reward, s.daily_earned, s.daily_date, today);
          granted = r.reward;
          return {
            xp: s.xp + r.reward.xp,
            coins: s.coins + r.reward.coins,
            daily_earned: r.earned,
            daily_date: r.date,
          };
        });
        return granted;
      },

      claimDaily: (today = todayISO()) => {
        let ok = false;
        set((s) => {
          if (!canClaimDaily(s.last_daily_date, today)) return {};
          ok = true;
          return { last_daily_date: today };
        });
        return ok;
      },

      refillWithCoins: (skill, now = Date.now(), today = todayISO()) => {
        syncFromStorage();
        let ok = false;
        set((s) => {
          const natural = calculateEnergyRefill(s.energy, s.last_energy_refill_ts, now);
          const keepNatural = { energy: natural.energy, last_energy_refill_ts: natural.lastRefillTs };
          // A clock rewind counts as the same day.
          const day = laterDate(s.refill_date, today);
          const used = day === s.refill_date ? s.refill_count : 0;
          if (natural.energy > Config.REFILL_MAX_ENERGY || used >= Config.REFILL_MAX_PER_DAY) return keepNatural;
          const price = refillPrice(skill);
          if (!Number.isInteger(price) || price < 0 || s.coins < price) return keepNatural;
          ok = true;
          return {
            coins: s.coins - price,
            energy: Config.ENERGY_CAP,
            last_energy_refill_ts: now,
            refill_count: used + 1,
            refill_date: day,
          };
        });
        return ok;
      },

      startRound: (collection, now = Date.now()) => {
        syncFromStorage();
        if (!Object.hasOwn(COLLECTIONS, collection)) return false;
        const cost = COLLECTIONS[collection].energyCost;
        let ok = false;
        set((s) => {
          const r = deductEnergyPips(s.energy, cost, s.last_energy_refill_ts, now);
          ok = r.success;
          return { energy: r.energy, last_energy_refill_ts: r.lastRefillTs };
        });
        return ok;
      },

      updateSSR: (collection, delta) =>
        set((s) => {
          if (!Object.hasOwn(COLLECTIONS, collection)) return {};
          return { ssr: { ...s.ssr, [collection]: clampSSR(s.ssr[collection] + delta) } };
        }),

      addWordToHistory: (collection, wordId) =>
        set((s) => {
          if (!Object.hasOwn(COLLECTIONS, collection)) return {};
          return {
            word_history: {
              ...s.word_history,
              [collection]: capHistory(updateWordHistory(s.word_history[collection], wordId), Config.WORD_HISTORY_CAP),
            },
          };
        }),

      updateMissed: (collection, wordId, missed) =>
        set((s) => {
          if (!Object.hasOwn(COLLECTIONS, collection)) return {};
          const list = s.missed_words[collection];
          const next = missed
            ? capHistory(updateWordHistory(list, wordId), Config.MISSED_WORDS_CAP)
            : list.filter((id) => id !== wordId);
          return { missed_words: { ...s.missed_words, [collection]: next } };
        }),

      recordPlay: (today = todayISO()) =>
        set((s) => ({
          daily_streak: nextStreak(s.daily_streak, s.last_played_date, today),
          // Keep the later date so a clock rewind cannot lower it and farm the streak.
          last_played_date: laterDate(s.last_played_date, today),
        })),

      graduate: (collection, date = todayISO()) =>
        set((s) => {
          if (!Object.hasOwn(COLLECTIONS, collection) || s.graduations[collection]) return {};
          return { graduations: { ...s.graduations, [collection]: date } };
        }),

      completeGraduationExam: (
        collection,
        score,
        now = Date.now(),
        today = todayISO(),
      ) => {
        syncFromStorage();
        if (!Object.hasOwn(COLLECTIONS, collection)) return null;
        const s = get();
        if (!isGraduationUnlocked(s.word_history[collection])) return null;
        if (cooldownRemainingMs(s.graduation_fail_ts[collection], now) > 0) return null;
        const result = processGraduationResult(score, Config.GRADUATION_EXAM_WORDS);
        const firstTime = !s.graduations[collection];
        if (!result.passed) {
          if (firstTime) set({ graduation_fail_ts: { ...s.graduation_fail_ts, [collection]: now } });
          return result;
        }
        if (!firstTime) return { ...result, xpBonus: 0, coinBonus: 0 };
        const { [collection]: _cleared, ...restFails } = s.graduation_fail_ts;
        set({
          xp: s.xp + result.xpBonus,
          coins: s.coins + result.coinBonus,
          graduations: { ...s.graduations, [collection]: today },
          graduation_fail_ts: restFails,
        });
        return result;
      },

      reset: (now = Date.now()) => set(createInitialProfile(now)),
      };
    },
    {
      name: Config.STORAGE_KEYS.PROFILE,
      version: PROFILE_VERSION,
      migrate: (persisted, version) => migrateProfile(persisted, version) as unknown as Profile & ProfileActions,
      storage: createJSONStorage(() => safeStorage),
      // Deep-merge per-collection maps so a stored profile lacking a newer collection still gets its defaults. Null top-level values are ignored so corrupt data cannot override defaults.
      merge: (persisted, current) => {
        const raw = (persisted && typeof persisted === 'object' ? persisted : {}) as Record<string, unknown>;
        // Only keys of the initial profile, scalars type-checked against it; anything else is dropped.
        const scalars = Object.fromEntries(
          Object.entries(current)
            .filter(([k, base]) => {
              const v = raw[k];
              if (k === 'energy') return isNonNegInt(v) && v <= Config.ENERGY_CAP;
              if (typeof base === 'number') return isNonNegNum(v);
              return (typeof base === 'string' || typeof base === 'boolean') && typeof v === typeof base;
            })
            .map(([k]) => [k, raw[k]]),
        ) as Partial<Profile>;
        const saved = raw as Partial<Profile>;
        return {
          ...current,
          ...scalars,
          ssr: pickValid(current.ssr, saved.ssr, (v) => typeof v === 'number' && Number.isFinite(v), clampSSR),
          word_history: pickValid(
            current.word_history,
            saved.word_history,
            (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
          ),
          missed_words: pickValid(
            current.missed_words,
            saved.missed_words,
            (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
          ),
          graduations: pickValid(current.graduations, saved.graduations, (v) => typeof v === 'string'),
          graduation_fail_ts: pickValid(
            current.graduation_fail_ts,
            saved.graduation_fail_ts,
            (v) => typeof v === 'number' && Number.isFinite(v),
          ),
          daily_earned: isEarned(saved.daily_earned) ? { ...saved.daily_earned } : { ...current.daily_earned },
          refill_count: isNonNegInt(saved.refill_count) ? saved.refill_count : current.refill_count,
        };
      },
    },
  ),
);

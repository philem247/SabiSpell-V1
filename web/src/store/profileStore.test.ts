import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CollectionId } from '../types';
import { useProfileStore } from './profileStore';

const MIN = 60 * 1000;

const unlock = () =>
  useProfileStore.setState({
    word_history: { classic: Array.from({ length: 50 }, (_, i) => `w${i}`), yoruba: [] },
  });

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset(0);
});

describe('profileStore', () => {
  it('starts with per-collection SSR and a full energy bar', () => {
    const s = useProfileStore.getState();
    expect(s.ssr).toEqual({ classic: 1100, yoruba: 100 });
    expect(s.coins).toBe(0);
    expect(s.energy).toBe(5);
    expect(s.hasOnboarded).toBe(false);
  });

  it('completes onboarding with the placement SSR and starter coins', () => {
    useProfileStore.getState().completeOnboarding('  Ade  ', 1350, 0);
    const s = useProfileStore.getState();
    expect(s.username).toBe('Ade');
    expect(s.hasOnboarded).toBe(true);
    expect(s.coins).toBe(100);
    expect(s.ssr.classic).toBe(1350);
    expect(s.ssr.yoruba).toBe(100);
  });

  it('clamps SSR updates', () => {
    useProfileStore.getState().updateSSR('classic', 5000);
    expect(useProfileStore.getState().ssr.classic).toBe(2000);
    useProfileStore.getState().updateSSR('classic', -5000);
    expect(useProfileStore.getState().ssr.classic).toBe(100);
  });

  it('records each word once per collection', () => {
    useProfileStore.getState().addWordToHistory('classic', 'sw_001');
    useProfileStore.getState().addWordToHistory('classic', 'sw_001');
    useProfileStore.getState().addWordToHistory('yoruba', 'yw_001');
    const s = useProfileStore.getState();
    expect(s.word_history.classic).toEqual(['sw_001']);
    expect(s.word_history.yoruba).toEqual(['yw_001']);
  });

  it('tracks the daily streak', () => {
    useProfileStore.getState().recordPlay('2026-11-11');
    useProfileStore.getState().recordPlay('2026-11-12');
    useProfileStore.getState().recordPlay('2026-11-12');
    expect(useProfileStore.getState().daily_streak).toBe(2);
    expect(useProfileStore.getState().last_played_date).toBe('2026-11-12');
  });

  it('records graduation per collection', () => {
    useProfileStore.getState().graduate('classic', '2026-11-12');
    expect(useProfileStore.getState().graduations).toEqual({ classic: '2026-11-12' });
  });

  it('does not grant starter coins twice', () => {
    useProfileStore.getState().completeOnboarding('Ade', 1300, 0);
    useProfileStore.getState().completeOnboarding('Bola', 1900, 0);
    const s = useProfileStore.getState();
    expect(s.username).toBe('Ade');
    expect(s.coins).toBe(100);
    expect(s.ssr.classic).toBe(1300);
  });

  it('ignores graduation for an unknown collection', () => {
    useProfileStore.getState().graduate('bogus' as unknown as CollectionId, '2026-11-12');
    expect(useProfileStore.getState().graduations).toEqual({});
  });

  it('ignores an empty username', () => {
    useProfileStore.getState().completeOnboarding('   ', 1300, 0);
    const s = useProfileStore.getState();
    expect(s.hasOnboarded).toBe(false);
    expect(s.coins).toBe(0);
    expect(s.ssr.classic).toBe(1100);
  });

  it('ignores an unknown collection', () => {
    const before = useProfileStore.getState().ssr;
    useProfileStore.getState().updateSSR('bogus' as unknown as CollectionId, 50);
    useProfileStore.getState().addWordToHistory('bogus' as unknown as CollectionId, 'x');
    const s = useProfileStore.getState();
    expect(s.ssr).toEqual(before);
    expect(Object.keys(s.word_history)).toEqual(['classic', 'yoruba']);
    expect(s.word_history.classic).toEqual([]);
    expect(s.word_history.yoruba).toEqual([]);
  });

  it('fills in a collection missing from stored state on rehydrate', async () => {
    localStorage.setItem(
      'sabispell:profile',
      JSON.stringify({
        state: { xp: 99, ssr: { classic: 1500 }, word_history: { classic: ['sw_001'] } },
        version: 1,
      }),
    );
    await useProfileStore.persist.rehydrate();
    const s = useProfileStore.getState();
    expect(s.xp).toBe(99);
    expect(s.ssr).toEqual({ classic: 1500, yoruba: 100 });
    expect(s.word_history).toEqual({ classic: ['sw_001'], yoruba: [] });
    expect(s.graduations).toEqual({});
  });

  it('ignores null values in stored state', async () => {
    localStorage.setItem(
      'sabispell:profile',
      JSON.stringify({ state: { xp: null, coins: 7 }, version: 1 }),
    );
    await useProfileStore.persist.rehydrate();
    const s = useProfileStore.getState();
    expect(s.xp).toBe(0);
    expect(s.coins).toBe(7);
  });

  it('drops wrong-typed nested entries on rehydrate', async () => {
    localStorage.setItem(
      'sabispell:profile',
      JSON.stringify({
        state: {
          ssr: { classic: 'x', yoruba: 250 },
          word_history: { classic: null, yoruba: ['yw_001'] },
          graduations: { classic: 5 },
        },
        version: 1,
      }),
    );
    await useProfileStore.persist.rehydrate();
    const s = useProfileStore.getState();
    expect(s.ssr).toEqual({ classic: 1100, yoruba: 250 });
    expect(s.word_history).toEqual({ classic: [], yoruba: ['yw_001'] });
    expect(s.graduations).toEqual({});
  });

  it('keeps default ssr when stored ssr is null', async () => {
    localStorage.setItem('sabispell:profile', JSON.stringify({ state: { ssr: null }, version: 1 }));
    await useProfileStore.persist.rehydrate();
    expect(useProfileStore.getState().ssr).toEqual({ classic: 1100, yoruba: 100 });
  });

  it('persists to localStorage under the profile key', () => {
    useProfileStore.getState().applyRoundReward({ xp: 40, coins: 0 }, '2026-11-13');
    const saved = JSON.parse(localStorage.getItem('sabispell:profile')!);
    expect(saved.state.xp).toBe(40);
  });

  it('keeps the later played date when the clock is rewound', () => {
    const s = useProfileStore.getState();
    s.recordPlay('2026-11-11');
    s.recordPlay('2026-11-12');
    s.recordPlay('2026-11-09'); // clock moved back
    expect(useProfileStore.getState().last_played_date).toBe('2026-11-12');
    expect(useProfileStore.getState().daily_streak).toBe(2);
    s.recordPlay('2026-11-13');
    expect(useProfileStore.getState().daily_streak).toBe(3);
  });

  it('spendCoins is atomic: all or nothing', () => {
    useProfileStore.setState({ coins: 10 });
    expect(useProfileStore.getState().spendCoins(11)).toBe(false);
    expect(useProfileStore.getState().coins).toBe(10);
    expect(useProfileStore.getState().spendCoins(10)).toBe(true);
    expect(useProfileStore.getState().coins).toBe(0);
  });

  it('spendCoins rejects negative, fractional and non-finite amounts', () => {
    useProfileStore.setState({ coins: 10 });
    for (const bad of [-1, 1.5, NaN, Infinity]) {
      expect(useProfileStore.getState().spendCoins(bad)).toBe(false);
    }
    expect(useProfileStore.getState().coins).toBe(10);
  });

  it('grants starter coins once per account even after reset()', () => {
    useProfileStore.getState().completeOnboarding('Ade', 1300, 0);
    expect(useProfileStore.getState().coins).toBe(100);
    useProfileStore.getState().reset(0);
    useProfileStore.getState().completeOnboarding('Ade', 1300, 0);
    expect(useProfileStore.getState().coins).toBe(0);
    expect(useProfileStore.getState().hasOnboarded).toBe(true);
  });

  it('graduate() never overwrites an existing graduation date', () => {
    useProfileStore.getState().graduate('classic', '2026-11-12');
    useProfileStore.getState().graduate('classic', '2026-11-20');
    expect(useProfileStore.getState().graduations).toEqual({ classic: '2026-11-12' });
  });

  it('a passed exam pays the graduation bonus once per collection', () => {
    unlock();
    const s = useProfileStore.getState();
    const first = s.completeGraduationExam('classic', 18, 0, '2026-11-12');
    expect(first).toMatchObject({ passed: true, xpBonus: 1000, coinBonus: 400 });
    expect(useProfileStore.getState().xp).toBe(1000);
    expect(useProfileStore.getState().coins).toBe(400);
    expect(useProfileStore.getState().graduations.classic).toBe('2026-11-12');

    const second = useProfileStore.getState().completeGraduationExam('classic', 20, 1, '2026-11-13');
    expect(second).toMatchObject({ passed: true, xpBonus: 0, coinBonus: 0 });
    expect(useProfileStore.getState().xp).toBe(1000);
    expect(useProfileStore.getState().coins).toBe(400);
    expect(useProfileStore.getState().graduations.classic).toBe('2026-11-12');
  });

  it('a failed exam starts a 24 hour cooldown', () => {
    unlock();
    const DAY = 24 * 60 * 60 * 1000;
    const fail = useProfileStore.getState().completeGraduationExam('classic', 5, 1000, '2026-11-12');
    expect(fail).toMatchObject({ passed: false });
    expect(useProfileStore.getState().graduation_fail_ts.classic).toBe(1000);
    expect(useProfileStore.getState().graduations.classic).toBeUndefined();

    expect(useProfileStore.getState().completeGraduationExam('classic', 20, 1000 + DAY - 1, '2026-11-13')).toBeNull();
    expect(useProfileStore.getState().xp).toBe(0);

    const retry = useProfileStore.getState().completeGraduationExam('classic', 20, 1000 + DAY, '2026-11-13');
    expect(retry).toMatchObject({ passed: true, xpBonus: 1000 });
  });

  it('exam is refused until the collection is unlocked, and total cannot be forged', () => {
    expect(useProfileStore.getState().completeGraduationExam('classic', 1, 0, '2026-11-12')).toBeNull();
    expect(useProfileStore.getState().xp).toBe(0);
    unlock();
    const r = useProfileStore.getState().completeGraduationExam('classic', 1, 0, '2026-11-12');
    expect(r).toMatchObject({ passed: false });
    expect(useProfileStore.getState().xp).toBe(0);
  });

  it('completeGraduationExam ignores an unknown collection', () => {
    expect(useProfileStore.getState().completeGraduationExam('bogus' as unknown as CollectionId, 20)).toBeNull();
  });

  it('startRound charges the collection energy cost atomically', () => {
    expect(useProfileStore.getState().startRound('classic', 0)).toBe(true);
    expect(useProfileStore.getState().energy).toBe(4);
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: 0 });
    expect(useProfileStore.getState().startRound('classic', 0)).toBe(false);
    expect(useProfileStore.getState().energy).toBe(0);
  });

  it('startRound ignores an unknown collection', () => {
    expect(useProfileStore.getState().startRound('bogus' as unknown as CollectionId, 0)).toBe(false);
    expect(useProfileStore.getState().energy).toBe(5);
  });

  it('buyHint spends the derived hint price or does nothing', () => {
    useProfileStore.setState({ coins: 6 });
    expect(useProfileStore.getState().buyHint(1100)).toBe(true); // price 6
    expect(useProfileStore.getState().coins).toBe(0);
    expect(useProfileStore.getState().buyHint(1100)).toBe(false);
    expect(useProfileStore.getState().coins).toBe(0);
  });

  describe('refillWithCoins', () => {
    const today = '2026-11-13';

    it('refills at 8b coins when energy is 1 or less', () => {
      useProfileStore.setState({ coins: 200, energy: 1, last_energy_refill_ts: 0 });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, today)).toBe(true);
      const s = useProfileStore.getState();
      expect(s.coins).toBe(120); // 80 for skill 1100
      expect(s.energy).toBe(5);
      expect(s.refill_count).toBe(1);
      expect(s.refill_date).toBe(today);
    });

    it('refuses when energy is above 1', () => {
      useProfileStore.setState({ coins: 200, energy: 2, last_energy_refill_ts: 0 });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, today)).toBe(false);
      expect(useProfileStore.getState().coins).toBe(200);
    });

    it('refuses when the player cannot pay, without a partial spend', () => {
      useProfileStore.setState({ coins: 79, energy: 0, last_energy_refill_ts: 0 });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, today)).toBe(false);
      expect(useProfileStore.getState().coins).toBe(79);
      expect(useProfileStore.getState().energy).toBe(0);
    });

    it('allows at most 2 per day and resets the count on a new day', () => {
      useProfileStore.setState({ coins: 1000, energy: 0, last_energy_refill_ts: 0 });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, today)).toBe(true);
      useProfileStore.setState({ energy: 0 });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, today)).toBe(true);
      useProfileStore.setState({ energy: 0 });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, today)).toBe(false);
      expect(useProfileStore.getState().coins).toBe(840);
      expect(useProfileStore.getState().refillWithCoins(1100, 0, '2026-11-14')).toBe(true);
      expect(useProfileStore.getState().refill_count).toBe(1);
    });
  });

  describe('applyRoundReward', () => {
    const today = '2026-11-13';

    it('adds the reward and tracks what was earned today', () => {
      const granted = useProfileStore.getState().applyRoundReward({ xp: 22, coins: 11 }, today);
      expect(granted).toEqual({ xp: 22, coins: 11 });
      const s = useProfileStore.getState();
      expect(s.xp).toBe(22);
      expect(s.coins).toBe(11);
      expect(s.daily_earned).toEqual({ coins: 11, xp: 22 });
      expect(s.daily_date).toBe(today);
    });

    it('pays 25% above the daily cap', () => {
      useProfileStore.setState({ daily_earned: { coins: 600, xp: 1200 }, daily_date: today });
      const granted = useProfileStore.getState().applyRoundReward({ xp: 40, coins: 20 }, today);
      expect(granted).toEqual({ xp: 10, coins: 5 });
      expect(useProfileStore.getState().coins).toBe(5);
    });

    it('starts a fresh allowance on a new local day', () => {
      useProfileStore.setState({ daily_earned: { coins: 600, xp: 1200 }, daily_date: '2026-11-12' });
      const granted = useProfileStore.getState().applyRoundReward({ xp: 22, coins: 11 }, today);
      expect(granted).toEqual({ xp: 22, coins: 11 });
    });
  });

  it('claimDaily succeeds once per local day and not after a clock rewind', () => {
    expect(useProfileStore.getState().claimDaily('2026-11-13')).toBe(true);
    expect(useProfileStore.getState().claimDaily('2026-11-13')).toBe(false);
    expect(useProfileStore.getState().claimDaily('2026-11-10')).toBe(false);
    expect(useProfileStore.getState().last_daily_date).toBe('2026-11-13');
    expect(useProfileStore.getState().claimDaily('2026-11-14')).toBe(true);
  });

  it('caps word history per collection, keeping the newest', () => {
    for (let i = 0; i < 505; i++) useProfileStore.getState().addWordToHistory('classic', `w${i}`);
    const h = useProfileStore.getState().word_history.classic;
    expect(h).toHaveLength(500);
    expect(h[0]).toBe('w5');
    expect(h[499]).toBe('w504');
  });

  it('migrates a version 1 profile and fills the new fields', async () => {
    localStorage.setItem(
      'sabispell:profile',
      JSON.stringify({ state: { xp: 10, coins: 3, hasOnboarded: true }, version: 1 }),
    );
    await useProfileStore.persist.rehydrate();
    const s = useProfileStore.getState();
    expect(s.xp).toBe(10);
    expect(s.refill_count).toBe(0);
    expect(s.daily_earned).toEqual({ coins: 0, xp: 0 });
    expect(s.graduation_fail_ts).toEqual({});
  });

  it('drops wrong-typed new fields already stored at version 2', async () => {
    localStorage.setItem(
      'sabispell:profile',
      JSON.stringify({
        state: { daily_earned: 'x', graduation_fail_ts: { classic: 'y', yoruba: 5 } },
        version: 2,
      }),
    );
    await useProfileStore.persist.rehydrate();
    const s = useProfileStore.getState();
    expect(s.daily_earned).toEqual({ coins: 0, xp: 0 });
    expect(s.graduation_fail_ts).toEqual({ yoruba: 5 });
  });

  it('validates every other new persisted field at version 2', async () => {
    localStorage.setItem(
      'sabispell:profile',
      JSON.stringify({
        state: {
          refill_count: -1,
          refill_date: 5,
          last_daily_date: null,
          daily_earned: { coins: -5, xp: 3 },
          daily_date: 7,
        },
        version: 2,
      }),
    );
    await useProfileStore.persist.rehydrate();
    const s = useProfileStore.getState();
    expect(s.refill_count).toBe(0);
    expect(s.refill_date).toBe('');
    expect(s.last_daily_date).toBe('');
    expect(s.daily_earned).toEqual({ coins: 0, xp: 0 });
    expect(s.daily_date).toBe('');
    localStorage.setItem('sabispell:profile', JSON.stringify({ state: { refill_count: 1.5 }, version: 2 }));
    await useProfileStore.persist.rehydrate();
    expect(useProfileStore.getState().refill_count).toBe(0);
  });

  it('never shares object instances across resets and merges', async () => {
    const a = useProfileStore.getState().daily_earned;
    const fa = useProfileStore.getState().graduation_fail_ts;
    useProfileStore.getState().reset(0);
    expect(useProfileStore.getState().daily_earned).not.toBe(a);
    expect(useProfileStore.getState().graduation_fail_ts).not.toBe(fa);
    localStorage.setItem('sabispell:profile', JSON.stringify({ state: {}, version: 2 }));
    const before = useProfileStore.getState().daily_earned;
    await useProfileStore.persist.rehydrate();
    expect(useProfileStore.getState().daily_earned).not.toBe(before);
  });

  it('does not throw when localStorage is full', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => useProfileStore.getState().applyRoundReward({ xp: 5, coins: 5 }, '2026-11-13')).not.toThrow();
    expect(useProfileStore.getState().xp).toBe(5);
    spy.mockRestore();
    warn.mockRestore();
  });

  describe('final review fixes', () => {
    const today = '2026-11-13';
    const raw = () => JSON.parse(localStorage.getItem('sabispell:profile')!);
    const otherTab = (patch: Record<string, unknown>) => {
      const r = raw();
      Object.assign(r.state, patch);
      localStorage.setItem('sabispell:profile', JSON.stringify(r));
    };

    it('a stale tab applying a reward keeps the other tab spend', () => {
      useProfileStore.setState({ coins: 100 });
      otherTab({ coins: 20 }); // other tab spent 80, event not delivered
      useProfileStore.getState().applyRoundReward({ xp: 2, coins: 5 }, today);
      expect(useProfileStore.getState().coins).toBe(25);
    });

    it('a stale tab cannot claim daily again', () => {
      otherTab({ last_daily_date: today });
      expect(useProfileStore.getState().claimDaily(today)).toBe(false);
    });

    it('refillWithCoins rejects non-finite and negative prices', () => {
      useProfileStore.setState({ coins: 10, energy: 0, last_energy_refill_ts: 0 });
      expect(useProfileStore.getState().refillWithCoins(NaN, 0, today)).toBe(false);
      expect(useProfileStore.getState().coins).toBe(10);
      expect(useProfileStore.getState().refillWithCoins(-5000, 0, today)).toBe(false);
      expect(useProfileStore.getState().coins).toBe(10);
    });

    it('refill counter survives a clock rewind', () => {
      useProfileStore.setState({ coins: 1000, energy: 0, last_energy_refill_ts: 0, refill_count: 2, refill_date: today });
      expect(useProfileStore.getState().refillWithCoins(1100, 0, '2026-11-10')).toBe(false);
      expect(useProfileStore.getState().refill_count).toBe(2);
      expect(useProfileStore.getState().refill_date).toBe(today);
    });

    it('daily cap survives a clock rewind', () => {
      useProfileStore.setState({ daily_earned: { coins: 600, xp: 1200 }, daily_date: today });
      const g = useProfileStore.getState().applyRoundReward({ xp: 40, coins: 20 }, '2026-11-10');
      expect(g).toEqual({ xp: 10, coins: 5 });
      expect(useProfileStore.getState().daily_date).toBe(today);
    });

    it('applyRoundReward ignores invalid rewards', () => {
      for (const bad of [{ xp: -5, coins: 1 }, { xp: 1, coins: NaN }, { xp: 1.5, coins: 1 }]) {
        expect(useProfileStore.getState().applyRoundReward(bad, today)).toEqual({ xp: 0, coins: 0 });
      }
      expect(useProfileStore.getState().xp).toBe(0);
      expect(useProfileStore.getState().coins).toBe(0);
      expect(useProfileStore.getState().daily_date).toBe('');
    });

    it('merge ignores tampered action keys and bad scalars', async () => {
      localStorage.setItem(
        'sabispell:profile',
        JSON.stringify({
          state: { spendCoins: 'x', bogus: 1, coins: 'abc', energy: -3, xp: 7, username: 5, hasOnboarded: 'yes' },
          version: 2,
        }),
      );
      await useProfileStore.persist.rehydrate();
      const s = useProfileStore.getState();
      expect(typeof s.spendCoins).toBe('function');
      expect('bogus' in s).toBe(false);
      expect(s.coins).toBe(0);
      expect(s.energy).toBe(5);
      expect(s.xp).toBe(7);
      expect(s.username).toBe('');
      expect(s.hasOnboarded).toBe(false);
    });

    it('merge bounds energy and ssr and drops unknown collections', async () => {
      localStorage.setItem(
        'sabispell:profile',
        JSON.stringify({
          state: {
            energy: 99,
            ssr: { classic: 99999, yoruba: -50, junk: 5 },
            word_history: { junk: ['a'] },
            graduations: { junk: 'x' },
            graduation_fail_ts: { junk: 1 },
          },
          version: 2,
        }),
      );
      await useProfileStore.persist.rehydrate();
      const s = useProfileStore.getState();
      expect(s.energy).toBe(5);
      expect(s.ssr).toEqual({ classic: 2000, yoruba: 100 });
      expect(Object.keys(s.word_history)).toEqual(['classic', 'yoruba']);
      expect(s.graduations).toEqual({});
      expect(s.graduation_fail_ts).toEqual({});
      localStorage.setItem('sabispell:profile', JSON.stringify({ state: { energy: 2.5 }, version: 2 }));
      await useProfileStore.persist.rehydrate();
      expect(useProfileStore.getState().energy).toBe(5);
    });
  });
});

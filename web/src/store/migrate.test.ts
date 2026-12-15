import { beforeEach, describe, expect, it } from 'vitest';
import { hasStarterGrant } from '../services/starter';
import { PROFILE_VERSION, migrateProfile } from './migrate';

beforeEach(() => localStorage.clear());

describe('migrateProfile', () => {
  it('is version 2', () => {
    expect(PROFILE_VERSION).toBe(2);
  });

  it('adds the new fields to a version 1 profile and keeps old data', () => {
    const out = migrateProfile({ xp: 99, coins: 7 }, 1);
    expect(out).toMatchObject({
      xp: 99,
      coins: 7,
      graduation_fail_ts: {},
      refill_count: 0,
      refill_date: '',
      last_daily_date: '',
      daily_earned: { coins: 0, xp: 0 },
      daily_date: '',
    });
  });

  it('replaces wrong-typed new fields', () => {
    const out = migrateProfile({ refill_count: 'x', daily_earned: null, graduation_fail_ts: 5 }, 1);
    expect(out).toMatchObject({ refill_count: 0, daily_earned: { coins: 0, xp: 0 }, graduation_fail_ts: {} });
  });

  it('survives non-object input', () => {
    expect(migrateProfile(null, 1)).toMatchObject({ refill_count: 0 });
  });

  it('marks the starter grant for an already onboarded player', () => {
    migrateProfile({ hasOnboarded: true }, 1);
    expect(hasStarterGrant()).toBe(true);
  });

  it('does not touch a current-version state', () => {
    const state = { xp: 1 };
    expect(migrateProfile(state, 2)).toEqual({ xp: 1 });
  });
});

import { markStarterGrant } from '../services/starter';

export const PROFILE_VERSION = 2;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Migrates a stored profile to the current version. Pure apart from marking the starter-coin flag. */
export function migrateProfile(persisted: unknown, version: number): Record<string, unknown> {
  const state: Record<string, unknown> = isObj(persisted) ? { ...persisted } : {};
  if (version < 2) {
    if (!isObj(state.graduation_fail_ts)) state.graduation_fail_ts = {};
    if (!(Number.isInteger(state.refill_count) && (state.refill_count as number) >= 0)) state.refill_count = 0;
    if (typeof state.refill_date !== 'string') state.refill_date = '';
    if (typeof state.last_daily_date !== 'string') state.last_daily_date = '';
    if (!(isObj(state.daily_earned) && isNum(state.daily_earned.coins) && isNum(state.daily_earned.xp))) {
      state.daily_earned = { coins: 0, xp: 0 };
    }
    if (typeof state.daily_date !== 'string') state.daily_date = '';
    // Existing players already received their starter coins; never grant them again.
    if (state.hasOnboarded === true) markStarterGrant();
  }
  return state;
}

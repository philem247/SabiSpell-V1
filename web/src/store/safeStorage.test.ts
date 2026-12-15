import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { safeStorage, storageChangedElsewhere } from './safeStorage';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('safeStorage', () => {
  it('reads and writes like localStorage', () => {
    safeStorage.setItem('k', 'v');
    expect(safeStorage.getItem('k')).toBe('v');
    safeStorage.removeItem('k');
    expect(safeStorage.getItem('k')).toBeNull();
  });

  it('swallows a quota error on write', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => safeStorage.setItem('k', 'v')).not.toThrow();
  });

  it('detects a change written by another tab', () => {
    safeStorage.setItem('k', 'one');
    expect(storageChangedElsewhere('k')).toBe(false);
    localStorage.setItem('k', 'two'); // another tab
    expect(storageChangedElsewhere('k')).toBe(true);
  });

  it('does not report a change after a failed write', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    safeStorage.setItem('k', 'one');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    safeStorage.setItem('k', 'two');
    expect(storageChangedElsewhere('k')).toBe(false);
  });
});

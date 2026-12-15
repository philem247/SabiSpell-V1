import { beforeEach, describe, expect, it } from 'vitest';
import { installCrossTabSync } from './crossTab';
import { useProfileStore } from './profileStore';

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset(0);
});

function otherTabWrites(coins: number) {
  const raw = JSON.parse(localStorage.getItem('sabispell:profile')!);
  raw.state.coins = coins;
  localStorage.setItem('sabispell:profile', JSON.stringify(raw));
}

describe('cross-tab sync', () => {
  it('rehydrates when another tab writes the profile', () => {
    const uninstall = installCrossTabSync();
    useProfileStore.setState({ coins: 5 });
    otherTabWrites(50);
    window.dispatchEvent(new StorageEvent('storage', { key: 'sabispell:profile' }));
    expect(useProfileStore.getState().coins).toBe(50);
    uninstall();
  });

  it('ignores unrelated keys', () => {
    const uninstall = installCrossTabSync();
    useProfileStore.setState({ coins: 5 });
    otherTabWrites(50);
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }));
    expect(useProfileStore.getState().coins).toBe(5);
    uninstall();
  });

  it('spends use fresh coins even before the storage event arrives', () => {
    useProfileStore.setState({ coins: 5 });
    otherTabWrites(50); // event not delivered yet
    expect(useProfileStore.getState().spendCoins(40)).toBe(true);
    expect(useProfileStore.getState().coins).toBe(10);
  });
});

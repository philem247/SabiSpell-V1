import axe from 'axe-core';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { MemoryRouter } from '../test-router';
import AppRoutes from './AppRoutes';

vi.mock('workbox-core', () => ({ clientsClaim: vi.fn() }));
vi.mock('workbox-precaching', () => ({
  cleanupOutdatedCaches: vi.fn(),
  createHandlerBoundToURL: vi.fn(),
  precacheAndRoute: vi.fn(),
}));
vi.mock('workbox-routing', () => ({ NavigationRoute: class {}, registerRoute: vi.fn() }));
vi.mock('workbox-range-requests', () => ({ createPartialResponse: vi.fn() }));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, coins: 100 });
  useGameStore.getState().startNewSession();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Yoruba on hold', () => {
  it('is switched on', () => {
    expect(Config.YORUBA_ON_HOLD).toBe(true);
    expect(COLLECTIONS.yoruba.comingSoon).toBe(true);
  });

  it('lists Yoruba as coming soon, not as a link or button', async () => {
    renderAt('/collections');
    expect(screen.getByText('Yoruba: coming soon')).toBeInTheDocument();
    expect(screen.getByText('We are recording native pronunciations.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Yoruba/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Yoruba/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Play Classic' })).toBeInTheDocument();
    const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
    expect(violations).toEqual([]);
  });

  it.each(['/play/yoruba', '/play/yoruba?practise=1'])('%s goes to collections and spends nothing', (path) => {
    useProfileStore.setState({ missed_words: { classic: [], yoruba: ['yw_001'] }, ssr: { classic: 1100, yoruba: 250 } });
    const before = useProfileStore.getState();
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start/ })).toBeNull();
    const after = useProfileStore.getState();
    expect([after.energy, after.coins, after.ssr, after.missed_words]).toEqual([
      before.energy,
      before.coins,
      before.ssr,
      before.missed_words,
    ]);
    expect(useGameStore.getState().phase).toBe('idle');
  });

  it('does not download Yoruba clips', async () => {
    const fetched: string[] = [];
    const listeners: ((e: unknown) => void)[] = [];
    vi.stubGlobal('__WB_MANIFEST', [
      { url: 'audio/words/sw_001.mp3', revision: '1' },
      { url: 'audio/words/yw_001.mp3', revision: '1' },
    ]);
    vi.stubGlobal('skipWaiting', vi.fn());
    vi.stubGlobal('caches', {
      open: async () => ({ match: async () => undefined, put: async () => {}, keys: async () => [], delete: vi.fn() }),
    });
    vi.stubGlobal('fetch', async (path: string) => {
      fetched.push(path);
      return new Response('', { status: 404 });
    });
    vi.spyOn(self, 'addEventListener').mockImplementation((_type, fn) => void listeners.push(fn as never));
    await import('../sw.js' as string);
    let done: Promise<unknown> | undefined;
    listeners[0]({ data: 'warm-audio', waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
    expect(fetched).toEqual(['/audio/words/sw_001.mp3']);
  });
});

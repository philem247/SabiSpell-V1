import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { splitLetters } from '../services/letters';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import { MemoryRouter } from '../test-router';
import AppRoutes from './AppRoutes';

const game = () => useGameStore.getState();
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);
const spellRight = () => {
  splitLetters(game().currentWord!.text).forEach(tap);
  click('Check answer');
};
const h1 = (name: string) => screen.getByRole('heading', { level: 1, name });

type Router = Parameters<NonNullable<Parameters<typeof MemoryRouter>[0]['onRouter']>>[0];
let router: Router;
function open(...initialEntries: Parameters<typeof MemoryRouter>[0]['initialEntries'] & {}) {
  render(
    <MemoryRouter initialEntries={initialEntries} onRouter={(r) => (router = r)}>
      <AppRoutes />
    </MemoryRouter>,
  );
}
const go = (to: number | string) => act(async () => void (await router.navigate(to as string)));
const back = () => go(-1);
const path = () => router.state.location.pathname;
const dialogs = () => screen.queryAllByRole('dialog');

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false, wordTimer: true });
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, coins: 100 });
  game().startNewSession();
});

describe('Back during a round', () => {
  const startRound = () => {
    open('/collections', '/play/classic');
    click('Start round');
  };

  it('asks, and Keep playing stays in the round, also a second time', async () => {
    startRound();
    const word = game().currentWord!.id;
    for (let i = 0; i < 2; i++) {
      await back();
      expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
      expect(path()).toBe('/play/classic');
      click('Keep playing');
      expect(dialogs()).toHaveLength(0);
    }
    expect(game()).toMatchObject({ phase: 'playing', currentWord: { id: word } });
  });

  it('Back again with the dialog open changes nothing', async () => {
    startRound();
    await back();
    await back();
    expect(dialogs()).toHaveLength(1);
    expect(path()).toBe('/play/classic');
    expect(game().phase).toBe('playing');
  });

  it('Leave round then drops the round and goes to the collections', async () => {
    startRound();
    await back();
    await act(async () => click('Leave round'));
    expect(h1('Collections')).toBeInTheDocument();
    expect(game()).toMatchObject({ phase: 'idle', currentWord: null });
    expect(useProfileStore.getState().energy).toBe(4);
  });

  it('asks on other navigation away too, but not on a hash change', async () => {
    startRound();
    await go('/play/classic#main');
    expect(dialogs()).toHaveLength(0);
    await go('/dashboard');
    expect(dialogs()).toHaveLength(1);
    expect(path()).toBe('/play/classic');
  });

  it('asks over the Help dialog', async () => {
    startRound();
    click('Help');
    await back();
    expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
  });

  it('asks on the last feedback, and Leave round shows the result; no asking after that', async () => {
    startRound();
    for (let i = 1; i <= 5; i++) {
      spellRight();
      if (i < 5) click('Next word');
    }
    await back();
    expect(path()).toBe('/play/classic');
    await act(async () => click('Leave round'));
    expect(path()).toBe('/result');
    await back();
    expect(dialogs()).toHaveLength(0);
    expect(path()).toBe('/play/classic');
  }, 20_000);

  it('does not ask before the round starts', async () => {
    open('/collections', '/play/classic');
    await back();
    expect(dialogs()).toHaveLength(0);
    expect(path()).toBe('/collections');
  });
});

describe('Back during the placement test', () => {
  const placement = () => {
    useProfileStore.setState({ hasOnboarded: false });
    open('/onboarding', { pathname: '/placement', state: { username: 'Ade' } });
  };

  it('leaves at once before a word is showing', async () => {
    placement();
    await back();
    expect(path()).toBe('/onboarding');
  });

  it('asks once a word is showing; Keep going stays, Leave goes to onboarding', async () => {
    placement();
    click('Start');
    await back();
    expect(screen.getByRole('dialog', { name: 'Leave the test?' })).toBeInTheDocument();
    expect(path()).toBe('/placement');
    await back();
    expect(dialogs()).toHaveLength(1);
    click('Keep going');
    expect(screen.getByText('Word 1 of 8')).toBeInTheDocument();
    await back();
    await act(async () => click('Leave'));
    expect(path()).toBe('/onboarding');
    expect(useProfileStore.getState().hasOnboarded).toBe(false);
  });
});

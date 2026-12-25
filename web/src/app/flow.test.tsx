import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { splitLetters } from '../services/letters';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import AppRoutes from './AppRoutes';
import { MemoryRouter } from '../test-router';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** Finds keys by data-key: role queries over 27 buttons are too slow for whole rounds. */
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);

/** Presses the on-screen keys for one letter, tone key included. */
function pressLetter(letter: string) {
  const parts = letter.normalize('NFD');
  tap(parts.replace(/[\u0300\u0301]/g, '').normalize('NFC'));
  if (parts.includes('\u0300')) tap('grave');
  if (parts.includes('\u0301')) tap('acute');
}

// Yoruba is on hold (Config.YORUBA_ON_HOLD); switch it on to keep this covered.
beforeAll(() => void (COLLECTIONS.yoruba.comingSoon = false));
afterAll(() => void (COLLECTIONS.yoruba.comingSoon = Config.YORUBA_ON_HOLD));

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useGameStore.getState().startNewSession();
});

it('a new player goes from onboarding through placement and a Yoruba round, and keeps the rewards', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/']}>
      <AppRoutes />
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText('Your username'), 'Ade{Enter}');
  click('Start');
  for (let i = 0; i < 8; i++) {
    const slots = screen.getByRole('group', { name: /Your answer/ }).getAttribute('aria-label')!;
    for (let n = Number(/\d+/.exec(slots)![0]); n > 0; n--) tap('a');
    click('Check answer');
  }
  expect(screen.getByRole('heading', { name: 'You are ready, Ade' })).toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: 'Continue' }));
  await user.click(screen.getByRole('link', { name: 'Play Yoruba' }));
  click('Start round');
  for (let i = 0; i < 5; i++) {
    splitLetters(useGameStore.getState().currentWord!.text).forEach(pressLetter);
    click('Check answer');
    expect(screen.getByRole('heading', { name: 'Correct!' })).toBeInTheDocument();
    click(i < 4 ? 'Next word' : 'See results');
  }
  expect(screen.getByText('Words attempted: 5')).toBeInTheDocument();
  expect(screen.getByText('Correct: 100%')).toBeInTheDocument();

  await useProfileStore.persist.rehydrate(); // what a reload does
  const p = useProfileStore.getState();
  expect(p).toMatchObject({ username: 'Ade', energy: 3, daily_streak: 1 });
  expect(p.xp).toBeGreaterThan(0);
  expect(p.coins).toBeGreaterThan(100);
  expect(p.ssr.yoruba).toBeGreaterThan(100);
  expect(p.word_history.yoruba).toHaveLength(5);
}, 30_000);

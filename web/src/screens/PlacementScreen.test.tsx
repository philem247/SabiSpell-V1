import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { COLLECTIONS } from '../data/collections';
import { getRank } from '../services/titles';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import { MemoryRouter } from '../test-router';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** Finds keys by data-key: role queries over 27 buttons are too slow for whole rounds. */
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);
const profile = () => useProfileStore.getState();
const bar = () => screen.getByRole('progressbar', { name: 'Test progress' });

function renderAt(state: unknown = { username: 'Ade' }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/placement', state }]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

/** The word on screen, found through the clip that was just played. */
function currentWord(play: { mock: { contexts: unknown[] } }) {
  const src = (play.mock.contexts.at(-1) as HTMLAudioElement).src;
  return COLLECTIONS.classic.words.find((w) => src.includes(w.id))!;
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  profile().reset();
  useSettingsStore.setState({ accessibleInput: false });
});

describe('getRank', () => {
  it.each([
    [100, 'Fresher'], [299, 'Fresher'], [300, 'Apprentice'], [600, 'Explorer'], [900, 'Speller'],
    [1199, 'Speller'], [1200, 'Wordsmith'], [1500, 'Linguist'], [1800, 'Grandmaster'], [2000, 'Grandmaster'],
  ])('%i is %s', (skill, rank) => expect(getRank(skill)).toBe(rank));
});

describe('PlacementScreen', () => {
  it.each([null, {}, { username: 5 }, { username: '<b>' }])('needs a valid name (%j)', (state) => {
    renderAt(state);
    expect(screen.getByRole('heading', { level: 1, name: 'Spell better. Level up.' })).toBeInTheDocument();
  });

  it('has no Shell header, before or during the test', () => {
    renderAt();
    expect(screen.queryByRole('banner')).toBeNull();
    click('Start');
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByText('Word 1 of 8')).toBeInTheDocument();
  });

  it('accessible input: the field is described by the word number', () => {
    useSettingsStore.setState({ accessibleInput: true });
    renderAt();
    click('Start');
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Placement test, word 1 of 8');
  });

  it.each([
    [8, 'Great start!'],
    [4, 'Great start!'],
    [3, 'Good start!'],
    [0, 'Good start!'],
  ])('%i correct of 8 sets the Skill level and starter coins (%s)', (correct, cheer) => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    renderAt();
    click('Start');
    const seen = new Set<string>();
    for (let i = 1; i <= 8; i++) {
      expect(screen.getByRole('heading', { level: 1, name: `Placement test, word ${i} of 8` })).toHaveFocus();
      expect(bar()).toHaveAttribute('aria-valuemin', '0');
      expect(bar()).toHaveAttribute('aria-valuemax', '8');
      expect(bar()).toHaveAttribute('aria-valuenow', String(i));
      const word = currentWord(play);
      seen.add(word.id);
      const text = i <= correct ? word.text : 'q'.repeat(word.text.length);
      for (const l of text) tap(l);
      click('Check answer');
      expect(screen.queryByText(/Correct!|Not quite/)).toBeNull();
    }
    expect(seen.size).toBe(8);
    expect(screen.getByRole('heading', { level: 1, name: 'You are ready, Ade' })).toHaveFocus();
    const skill = profile().ssr.classic;
    if (correct === 8) expect(skill).toBeGreaterThanOrEqual(1500);
    if (correct === 0) expect(skill).toBeLessThan(900);
    // Spoken order: label, then number.
    expect(screen.getByText('Your starting skill level').nextElementSibling).toHaveTextContent(String(skill));
    expect(screen.getByText('Your skill level goes up when you spell harder words.')).toBeInTheDocument();
    expect(screen.getByText(`Rank: ${getRank(skill)}`)).toBeInTheDocument();
    expect(screen.getByText(`You spelled ${correct} of 8 words. ${cheer}`)).toBeInTheDocument();
    expect(screen.getByRole('main').textContent).not.toMatch(/SSR/);
    expect(screen.getByRole('main').querySelector('img')).toHaveAttribute('alt', '');
    expect(profile()).toMatchObject({ username: 'Ade', hasOnboarded: true, coins: 100, xp: 0, energy: 5 });
    expect(profile().word_history.classic).toEqual([]);
    fireEvent.click(screen.getByRole('link', { name: 'Continue' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
  }, 20_000);

  it.each([
    ['Close', () => click('Close')],
    ['Escape', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
  ])('%s asks before leaving; Keep going stays, Leave goes to onboarding unsaved', (_, open) => {
    renderAt();
    click('Start');
    tap('a');
    open();
    const dialog = screen.getByRole('dialog', { name: 'Leave the test?' });
    expect(dialog).toHaveAccessibleDescription('Your progress will not be saved.');
    expect(screen.getByRole('button', { name: 'Keep going' })).toHaveFocus();
    click('Keep going');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Word 1 of 8')).toBeInTheDocument();
    open();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' }); // Esc is the safe choice
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Word 1 of 8')).toBeInTheDocument();
    open();
    click('Leave');
    expect(screen.getByRole('heading', { level: 1, name: 'Spell better. Level up.' })).toHaveFocus();
    expect(profile()).toMatchObject({ username: '', hasOnboarded: false, coins: 0 });
  });

  it('is still: no timer, no hint, motion off', () => {
    renderAt();
    click('Start');
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull();
    expect(screen.getByRole('group', { name: 'Spelling keyboard' }).closest('[data-still]')).not.toBeNull();
  });

  it('sends an existing player home', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
  });
});

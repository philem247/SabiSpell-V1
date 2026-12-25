import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { useLiveStore } from '../hooks/useAnnounce';
import { splitLetters } from '../services/letters';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import { MemoryRouter } from '../test-router';

const game = () => useGameStore.getState();
const profile = () => useProfileStore.getState();

function renderAt(path = '/play/classic') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
/** Finds keys by data-key: role queries over 27 buttons are too slow for whole rounds. */
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);
/** Classic words only: every letter is a plain key. */
const spell = (text: string) => splitLetters(text).forEach(tap);
const spellRight = () => {
  spell(game().currentWord!.text);
  click('Check answer');
};

// Yoruba is on hold (Config.YORUBA_ON_HOLD); switch it on to keep this covered.
beforeAll(() => void (COLLECTIONS.yoruba.comingSoon = false));
afterAll(() => void (COLLECTIONS.yoruba.comingSoon = Config.YORUBA_ON_HOLD));

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false, wordTimer: true, soundEffects: true });
  profile().reset();
  useProfileStore.setState({ hasOnboarded: true, coins: 100 });
  game().startNewSession();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('RoundScreen', () => {
  it('charges energy and plays the word only when Start is pressed', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    renderAt();
    expect(profile().energy).toBe(5);
    expect(play).not.toHaveBeenCalled();
    click('Start round');
    expect(profile().energy).toBe(4);
    expect((play.mock.contexts[0] as HTMLAudioElement).src).toContain(game().currentWord!.id);
    expect(screen.getByRole('heading', { level: 1, name: 'Spelling round, word 1 of 5' })).toHaveFocus();
    expect(screen.getByRole('progressbar', { name: 'Round progress' })).toHaveAttribute('aria-valuenow', '1');
  });

  it('plays a full round to the result screen', () => {
    renderAt();
    click('Start round');
    for (let i = 1; i <= 5; i++) {
      spellRight();
      expect(screen.getByRole('heading', { name: 'Correct!' })).toHaveFocus();
      click(i < 5 ? 'Next word' : 'See results');
    }
    expect(screen.getByRole('heading', { level: 1, name: 'Great session!' })).toBeInTheDocument();
    expect(game().sessionScore).toBe(5);
    expect(profile().word_history.classic).toHaveLength(5);
    expect(profile().energy).toBe(4);
  }, 20_000);

  it('End session keeps the answered words and shows the result', () => {
    renderAt();
    click('Start round');
    spellRight();
    click('End session');
    expect(screen.getByRole('heading', { level: 1, name: 'Great session!' })).toBeInTheDocument();
    expect(game()).toMatchObject({ isComplete: true, sessionScore: 1, phase: 'idle' });
    expect(game().sessionHistory).toHaveLength(1);
  });

  it('buys a hint at the shown price, then blocks a second one with a reason', () => {
    renderAt();
    click('Start round');
    click('Hint · 6 coins');
    expect(profile().coins).toBe(94);
    expect(game().input).toBe(game().currentWord!.text[0]);
    expect(useLiveStore.getState().message).toBe(`Hint: ${game().currentWord!.text[0]}`);
    const hint = screen.getByRole('button', { name: 'Hint · 6 coins' });
    expect(hint).toHaveAttribute('aria-disabled', 'true');
    expect(hint).toHaveAccessibleDescription('You already used a hint on this word.');
    fireEvent.click(hint);
    expect(profile().coins).toBe(94);
  });

  it('Esc opens the leave dialog, Esc again keeps playing', async () => {
    const user = userEvent.setup();
    renderAt();
    click('Start round');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep playing' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(game().phase).toBe('playing');
  });

  it('leaving goes to the collections and drops the round', async () => {
    const user = userEvent.setup();
    renderAt();
    click('Start round');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Leave round' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    expect(game()).toMatchObject({ phase: 'idle', currentWord: null });
    expect(profile().energy).toBe(4);
  });

  it.each([
    ['a practice round keeps', '/play/classic?practise=1', 'Start practice', 3],
    ['a scored round resets', '/play/classic', 'Start round', 0],
  ])('abandoning %s the streak', (_, path, start, streak) => {
    profile().updateMissed('classic', 'sw_001', true);
    game().startNewSession({ spellStreak: 3 });
    const { unmount } = renderAt(path);
    click(start);
    unmount();
    expect(game()).toMatchObject({ phase: 'idle', currentWord: null, spellStreak: streak });
  });

  it('a finished practice round keeps the streak for the next scored round', () => {
    profile().updateMissed('classic', 'sw_001', true);
    game().startNewSession({ spellStreak: 3 });
    const practice = renderAt('/play/classic?practise=1');
    click('Start practice');
    spellRight();
    practice.unmount();
    renderAt();
    click('Start round');
    expect(game()).toMatchObject({ practice: false, spellStreak: 3 });
  });

  it('Esc on the feedback screen opens the leave dialog; Enter and Esc there stay on the word', async () => {
    const user = userEvent.setup();
    renderAt();
    click('Start round');
    spellRight();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(game().phase).toBe('feedback');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(game().phase).toBe('feedback');
  });

  it('accessible input: the field is described by the word number, and it follows the word', () => {
    useSettingsStore.setState({ accessibleInput: true });
    renderAt();
    click('Start round');
    const field = () => screen.getByRole('textbox', { name: 'Type the word you heard' });
    expect(field()).toHaveAccessibleDescription('Spelling round, word 1 of 5');
    fireEvent.change(field(), { target: { value: game().currentWord!.text } });
    click('Check answer');
    click('Next word');
    expect(field()).toHaveAccessibleDescription('Spelling round, word 2 of 5');
  });

  it('leaving a finished round goes to the result screen', () => {
    renderAt();
    click('Start round');
    for (let i = 1; i <= 5; i++) {
      spellRight();
      if (i < 5) click('Next word');
    }
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Close' }));
    click('Close');
    click('Leave round');
    expect(screen.getByRole('heading', { level: 1, name: 'Great session!' })).toHaveFocus();
    expect(game()).toMatchObject({ isComplete: true, sessionScore: 5 });
  }, 20_000);

  it('counts down, pauses in a dialog, warns at 10 seconds and checks at zero', async () => {
    vi.useFakeTimers();
    renderAt();
    await act(async () => click('Start round'));
    const pass = (s: number) => act(() => vi.advanceTimersByTime(s * 1000));
    pass(5);
    expect(screen.getByRole('timer')).toHaveTextContent('40');
    act(() => game().setLeaveOpen(true));
    pass(20);
    expect(game().secondsLeft).toBe(40);
    act(() => game().setLeaveOpen(false));
    pass(30);
    expect(useLiveStore.getState().message).toBe('10 seconds left');
    pass(10);
    expect(screen.getByRole('heading', { name: "Time's up" })).toBeInTheDocument();
    pass(60);
    expect(game().sessionHistory).toHaveLength(1);
  });

  it('starts the timer once the first playback settles, and a replay does not pause it', async () => {
    vi.useFakeTimers();
    let started = () => {};
    const audio = vi.spyOn(HTMLMediaElement.prototype, 'play').mockReturnValue(new Promise<void>((r) => (started = r)));
    renderAt();
    click('Start round');
    const pass = (s: number) => act(() => vi.advanceTimersByTime(s * 1000));
    pass(3);
    expect(game().secondsLeft).toBe(45);
    await act(async () => started());
    pass(2);
    expect(game().secondsLeft).toBe(43);
    audio.mockReturnValue(new Promise<void>(() => {}));
    fireEvent.keyDown(document.body, { key: ' ' });
    pass(2);
    expect(game().secondsLeft).toBe(41);
  });

  it('keeps answered words when the next word cannot be found', () => {
    profile().updateMissed('classic', 'sw_001', true);
    profile().updateMissed('classic', 'sw_002', true);
    renderAt('/play/classic?practise=1');
    click('Start practice');
    spellRight();
    // Another tab clears the remaining word.
    act(() => {
      profile().updateMissed('classic', 'sw_001', false);
      profile().updateMissed('classic', 'sw_002', false);
    });
    click('Next word');
    expect(screen.getByRole('heading', { level: 1, name: 'Great session!' })).toBeInTheDocument();
    expect(game()).toMatchObject({ isComplete: true, sessionScore: 1 });
  });

  it('has no timer when the setting is off', () => {
    vi.useFakeTimers();
    useSettingsStore.setState({ wordTimer: false });
    renderAt();
    click('Start round');
    act(() => vi.advanceTimersByTime(100_000));
    expect(screen.queryByRole('timer')).toBeNull();
    expect(game().phase).toBe('playing');
  });

  it('opens the out-of-energy dialog and can switch to practice', () => {
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: Date.now() });
    profile().updateMissed('classic', 'sw_001', true);
    renderAt();
    click('Start round');
    expect(screen.getByRole('dialog', { name: 'Out of energy' })).toBeInTheDocument();
    click('Practise missed words');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(game()).toMatchObject({ practice: true, total: 1, phase: 'playing' });
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull();
    expect(profile().energy).toBe(0);
  });

  it('?practise=1 opens practice', () => {
    renderAt('/play/yoruba?practise=1');
    expect(screen.getByRole('heading', { level: 1, name: 'Practise missed words' })).toBeInTheDocument();
  });

  it('the collections page links to both rounds', () => {
    renderAt('/collections');
    expect(screen.getByRole('link', { name: 'Play Classic' })).toHaveAttribute('href', '/play/classic');
    expect(screen.getByRole('link', { name: 'Play Yoruba' })).toHaveAttribute('href', '/play/yoruba');
  });
});

import axe from 'axe-core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import AppRoutes from './AppRoutes';
import { MemoryRouter } from '../test-router';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = (path: string, state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <AppRoutes />
    </MemoryRouter>,
  );

async function expectNoViolations() {
  const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

// Yoruba is on hold (Config.YORUBA_ON_HOLD); switch it on to keep this covered.
beforeAll(() => void (COLLECTIONS.yoruba.comingSoon = false));
afterAll(() => void (COLLECTIONS.yoruba.comingSoon = Config.YORUBA_ON_HOLD));

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false });
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, coins: 100 });
  useGameStore.getState().startNewSession();
});

describe('axe', { timeout: 30_000 }, () => {
  it('onboarding, placement, leave dialog and placement result', async () => {
    useProfileStore.setState({ hasOnboarded: false });
    const { unmount } = open('/onboarding');
    await expectNoViolations();
    unmount();
    open('/placement', { username: 'Ade' });
    await expectNoViolations();
    click('Start');
    await expectNoViolations();
    click('Close');
    expect(screen.getByRole('dialog', { name: 'Leave the test?' })).toBeInTheDocument();
    await expectNoViolations();
    click('Keep going');
    for (let i = 0; i < 8; i++) {
      // Check stays off until every slot is filled.
      const slots = screen.getByRole('group', { name: /Your answer/ }).getAttribute('aria-label')!;
      for (let n = Number(/\d+/.exec(slots)![0]); n > 0; n--) fireEvent.click(document.querySelector('[data-key="a"]')!);
      click('Check answer');
    }
    expect(screen.getByRole('heading', { name: 'You are ready, Ade' })).toBeInTheDocument();
    await expectNoViolations();
  });

  it('settings', async () => {
    open('/settings');
    await expectNoViolations();
  });

  it.each(['/play/classic', '/play/yoruba'])('%s: start, playing, dialog, feedback', async (path) => {
    open(path);
    await expectNoViolations();
    click('Start round');
    await expectNoViolations();
    click('Close');
    await expectNoViolations();
    click('Keep playing');
    act(() => useGameStore.getState().setInput(useGameStore.getState().currentWord!.text));
    click('Check answer');
    expect(screen.getByRole('heading', { name: 'Correct!' })).toBeInTheDocument();
    await expectNoViolations();
  });

  it('result: empty, then with a missed word', async () => {
    const { unmount } = open('/result');
    await expectNoViolations();
    unmount();
    open('/play/classic');
    click('Start round');
    act(() => useGameStore.getState().setInput('q'.repeat(useGameStore.getState().currentWord!.text.length)));
    click('Check answer');
    click('End session');
    expect(screen.getByRole('heading', { name: 'Words to practise' })).toBeInTheDocument();
    await expectNoViolations();
  });

  it('accessible input mode', async () => {
    useSettingsStore.setState({ accessibleInput: true });
    open('/play/classic');
    click('Start round');
    await expectNoViolations();
  });
});

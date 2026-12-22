import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '../store/settingsStore';
import PlaySettings from './PlaySettings';

const DEFAULTS = { reduceMotion: false, soundEffects: true, accessibleInput: false, wordClue: false, wordTimer: true };

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState(DEFAULTS);
});

describe('PlaySettings', () => {
  it('shows every toggle with its default', () => {
    render(<PlaySettings />);
    expect(screen.getByRole('switch', { name: 'Sound effects' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Word timer' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Accessible input' })).not.toBeChecked();
    expect(
      screen.getByRole('switch', { name: 'Word clue for deaf and hard-of-hearing players' }),
    ).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Reduce motion' })).not.toBeChecked();
  });

  it('saves a change to this device', async () => {
    render(<PlaySettings />);
    await userEvent.setup().click(screen.getByRole('switch', { name: 'Sound effects' }));
    expect(useSettingsStore.getState().soundEffects).toBe(false);
    expect(JSON.parse(localStorage.getItem('sabispell:settings')!).state.soundEffects).toBe(false);
  });

  it('settings saved before these keys existed keep the defaults', async () => {
    localStorage.setItem('sabispell:settings', JSON.stringify({ state: { reduceMotion: true }, version: 1 }));
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState()).toMatchObject({ ...DEFAULTS, reduceMotion: true });
  });
});

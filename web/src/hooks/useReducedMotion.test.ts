import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '../store/settingsStore';
import { useReducedMotion } from './useReducedMotion';

const realMatchMedia = window.matchMedia;

function mockOsPreference(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ reduceMotion: false });
});

afterEach(() => {
  window.matchMedia = realMatchMedia;
  delete document.documentElement.dataset.reduceMotion;
});

describe('useReducedMotion', () => {
  it('is false when neither the OS nor the app asks for it', () => {
    mockOsPreference(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    expect(document.documentElement.dataset.reduceMotion).toBe('false');
  });

  it('is true when the OS asks for it', () => {
    mockOsPreference(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
    expect(document.documentElement.dataset.reduceMotion).toBe('true');
  });

  it('is true when the in-app flag is on', () => {
    mockOsPreference(false);
    const { result } = renderHook(() => useReducedMotion());
    act(() => useSettingsStore.getState().setReduceMotion(true));
    expect(result.current).toBe(true);
    expect(document.documentElement.dataset.reduceMotion).toBe('true');
  });

  it('persists the flag', () => {
    useSettingsStore.getState().setReduceMotion(true);
    const saved = JSON.parse(localStorage.getItem('sabispell:settings')!);
    expect(saved.state.reduceMotion).toBe(true);
  });
});

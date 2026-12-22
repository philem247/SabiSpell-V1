import { existsSync, statSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '../store/settingsStore';
import { playEffect } from './effects';

let play: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  useSettingsStore.setState({ soundEffects: true });
  play = vi.spyOn(HTMLMediaElement.prototype, 'play');
});
afterEach(() => vi.restoreAllMocks());

const played = () => new URL((play.mock.contexts[0] as HTMLAudioElement).src).pathname;

describe('playEffect', () => {
  it.each([
    [true, 'classic', '/audio/effects/correct.mp3'],
    [true, 'yoruba', '/audio/effects/correct-yoruba.mp3'],
    [false, 'yoruba', '/audio/effects/wrong.mp3'],
  ] as const)('correct=%s in %s plays %s', (isCorrect, collection, path) => {
    playEffect(isCorrect, collection);
    expect(played()).toBe(path);
    expect(existsSync(`public${path}`)).toBe(true);
    expect(statSync(`public${path}`).size).toBeLessThan(150_000);
  });

  it('is silent when sound effects are off', () => {
    useSettingsStore.setState({ soundEffects: false });
    playEffect(true, 'classic');
    expect(play).not.toHaveBeenCalled();
  });

  it('swallows playback errors', async () => {
    play.mockRejectedValue(new Error('blocked'));
    expect(() => playEffect(true, 'classic')).not.toThrow();
    await Promise.resolve();
  });
});

import { existsSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../data/collections';
import { playWord, stopWord, wordAudioUrl } from './wordAudio';

const omi = COLLECTIONS.yoruba.words[0];
const english = COLLECTIONS.classic.words[0];

class FakeUtterance {
  lang = '';
  rate = 1;
  onstart: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

function stubSpeech(voices: string[], outcome: 'start' | 'error' = 'start') {
  const speak = vi.fn((u: FakeUtterance) => (outcome === 'start' ? u.onstart?.() : u.onerror?.()));
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn(), getVoices: () => voices.map((lang) => ({ lang })) });
  return speak;
}

let play: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  play = vi.spyOn(HTMLMediaElement.prototype, 'play');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('word audio', () => {
  it('has a clip on disk for every word', () => {
    const words = Object.values(COLLECTIONS).flatMap((c) => c.words);
    expect(words.filter((w) => !existsSync(`public${wordAudioUrl(w.id)}`)).map((w) => w.id)).toEqual([]);
  });

  it('plays the clip and does not use speech', async () => {
    const speak = stubSpeech(['en-GB']);
    play.mockResolvedValue(undefined);
    await expect(playWord(english)).resolves.toBe(true);
    expect((play.mock.contexts[0] as HTMLAudioElement).src).toContain('/audio/words/sw_001.mp3');
    expect(speak).not.toHaveBeenCalled();
  });

  it('falls back to speech when the clip fails', async () => {
    const speak = stubSpeech(['en-GB']);
    play.mockRejectedValue(new Error('404'));
    await expect(playWord(english)).resolves.toBe(true);
    expect(speak.mock.calls[0][0].text).toBe('aberration');
  });

  it('reads the phonetic spelling when the device has no Yoruba voice', async () => {
    play.mockRejectedValue(new Error('404'));
    let speak = stubSpeech(['en-GB']);
    await playWord(omi);
    expect(speak.mock.calls[0][0].text).toBe('oh-mee');
    speak = stubSpeech(['en-GB', 'yo-NG']);
    await playWord(omi);
    expect(speak.mock.calls[0][0]).toMatchObject({ text: 'omi', lang: 'yo-NG' });
  });

  it('reports failure when neither clip nor speech works', async () => {
    play.mockRejectedValue(new Error('404'));
    await expect(playWord(english)).resolves.toBe(false); // jsdom has no speechSynthesis
    stubSpeech(['en-GB'], 'error');
    await expect(playWord(english)).resolves.toBe(false);
  });

  it('gives up on a stalled clip', async () => {
    vi.useFakeTimers();
    play.mockReturnValue(new Promise(() => {}));
    const result = playWord(english);
    await vi.advanceTimersByTimeAsync(4000);
    await expect(result).resolves.toBe(false);
  });

  it('a replaced or stopped word is not a failure', async () => {
    let reject!: (e: Error) => void;
    play.mockReturnValueOnce(new Promise((_, r) => (reject = r)));
    const first = playWord(english);
    stopWord();
    reject(new Error('AbortError'));
    await expect(first).resolves.toBe(true);
  });
});

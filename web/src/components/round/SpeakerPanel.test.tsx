import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useWordAudio } from '../../hooks/useWordAudio';
import { useSettingsStore } from '../../store/settingsStore';
import SpeakerPanel from './SpeakerPanel';

const word = COLLECTIONS.classic.words[0];
beforeEach(() => {
  useSettingsStore.setState({ wordClue: false });
  useLiveStore.setState({ message: '', tick: 0 });
});
afterEach(() => vi.restoreAllMocks());

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('SpeakerPanel', () => {
  it('replays and keeps focus on the button', async () => {
    const onReplay = vi.fn();
    render(<SpeakerPanel failed={false} onReplay={onReplay} clue={word.definition} />);
    const button = screen.getByRole('button', { name: 'Play word again' });
    button.focus();
    await userEvent.setup().keyboard('{Enter}');
    expect(onReplay).toHaveBeenCalledTimes(1);
    expect(button).toHaveFocus();
    expect(screen.queryByText(word.definition)).toBeNull();
  });

  it('offers Retry and Show clue when the sound fails', async () => {
    const onReplay = vi.fn();
    const user = userEvent.setup();
    render(<SpeakerPanel failed onReplay={onReplay} clue={word.definition} />);
    expect(screen.getByText('Cannot play the sound.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onReplay).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Show clue' }));
    expect(screen.getByText(word.definition)).toBeInTheDocument();
  });

  it('always shows the clue when the setting is on', () => {
    useSettingsStore.setState({ wordClue: true });
    render(<SpeakerPanel failed={false} onReplay={() => {}} clue={word.definition} />);
    expect(screen.getByText(word.definition)).toBeInTheDocument();
  });
});

describe('useWordAudio', () => {
  it('announces a replay but not a quiet play', async () => {
    const { result } = renderHook(() => useWordAudio());
    await act(() => result.current.play(word, true));
    expect(useLiveStore.getState().message).toBe('');
    await act(() => result.current.play(word));
    expect(useLiveStore.getState().message).toBe('Playing');
    expect(result.current.failed).toBe(false);
  });

  it('reports a failure, and clears it on the next good play', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('404'));
    const { result } = renderHook(() => useWordAudio());
    await act(() => result.current.play(word));
    expect(result.current.failed).toBe(true);
    expect(useLiveStore.getState().message).toBe('Cannot play the sound.');
    play.mockResolvedValue(undefined);
    await act(() => result.current.play(word));
    expect(result.current.failed).toBe(false);
  });

  it('ignores an older call that resolves after a newer one failed', async () => {
    const older = deferred<void>();
    vi.spyOn(HTMLMediaElement.prototype, 'play')
      .mockReturnValueOnce(older.promise)
      .mockRejectedValueOnce(new Error('404'));
    const { result } = renderHook(() => useWordAudio());
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.play(word);
      await result.current.play(word);
    });
    expect(result.current.failed).toBe(true);
    await act(async () => {
      older.resolve();
      await first;
    });
    expect(result.current.failed).toBe(true);
    expect(useLiveStore.getState().message).toBe('Cannot play the sound.');
  });

  it('announces nothing for a call that settles after unmount', async () => {
    const pending = deferred<void>();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockReturnValueOnce(pending.promise);
    const { result, unmount } = renderHook(() => useWordAudio());
    let call!: Promise<void>;
    act(() => {
      call = result.current.play(word, true);
    });
    unmount();
    await act(async () => {
      pending.reject(new Error('404'));
      await call;
    });
    expect(useLiveStore.getState().message).toBe('');
  });
});

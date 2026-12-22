import { act, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAnnounce, useLiveStore } from '../hooks/useAnnounce';
import LiveRegion, { ResultStatus } from './LiveRegion';
import Modal from './ui/Modal';

beforeEach(() => useLiveStore.setState({ message: '', tick: 0, result: '', resultTick: 0 }));

describe('LiveRegion', () => {
  it('is a polite status region, visually hidden', () => {
    render(<LiveRegion />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveClass('sr-only');
  });

  it('shows announced messages', () => {
    render(<LiveRegion />);
    const { result } = renderHook(() => useAnnounce());
    act(() => result.current('Energy is back'));
    expect(screen.getByRole('status')).toHaveTextContent('Energy is back');
  });

  it('changes the DOM text when the same message repeats so it is spoken again', () => {
    render(<LiveRegion />);
    const { result } = renderHook(() => useAnnounce());
    act(() => result.current('Playing'));
    const first = screen.getByRole('status').textContent;
    act(() => result.current('Playing'));
    expect(screen.getByRole('status').textContent).not.toBe(first);
    expect(screen.getByRole('status')).toHaveTextContent('Playing');
  });
});

describe('ResultStatus', () => {
  it('announces results separately from general messages', () => {
    render(
      <>
        <LiveRegion />
        <ResultStatus />
      </>,
    );
    act(() => useLiveStore.getState().announceResult('Skill level up 9.'));
    const result = document.getElementById('result-status')!;
    expect(result).toHaveTextContent('Skill level up 9.');
    const general = screen.getAllByRole('status').find((el) => el !== result)!;
    expect(general.textContent).toBe('');
  });

  it('stays live while a modal makes the app inert', () => {
    const { container } = render(
      <>
        <LiveRegion />
        <ResultStatus />
        <Modal open title="Leave this round?" onSafeAction={() => {}}>
          <button type="button">Keep playing</button>
        </Modal>
      </>,
    );
    expect(container).toHaveAttribute('inert');
    const regions = document.querySelectorAll('[data-live-region]');
    expect(regions).toHaveLength(2);
    for (const el of regions) {
      expect(el.parentElement).toBe(document.body);
      expect(el).not.toHaveAttribute('inert');
    }
  });
});

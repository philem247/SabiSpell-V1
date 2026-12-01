import { act, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAnnounce, useLiveStore } from '../hooks/useAnnounce';
import LiveRegion from './LiveRegion';

beforeEach(() => useLiveStore.setState({ message: '', tick: 0 }));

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

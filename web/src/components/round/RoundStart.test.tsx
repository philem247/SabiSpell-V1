import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayISO } from '../../services/streak';
import { useProfileStore } from '../../store/profileStore';
import OutOfEnergy from './OutOfEnergy';
import RoundStart from './RoundStart';

const start = (props: Partial<Parameters<typeof RoundStart>[0]> = {}) => {
  const onStart = vi.fn();
  render(
    <MemoryRouter>
      <RoundStart collection="classic" practice={false} onStart={onStart} {...props} />
    </MemoryRouter>,
  );
  return onStart;
};

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
});

describe('RoundStart', () => {
  it('shows the cost, energy and daily bonus, and starts on click', async () => {
    const onStart = start({ collection: 'yoruba' });
    expect(screen.getByRole('heading', { level: 1, name: 'Spelling round' })).toBeInTheDocument();
    expect(screen.getByText('Yoruba · 5 words · costs 2 energy')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Energy 5 of 5' })).toBeInTheDocument();
    expect(screen.getByText('Daily challenge: your first round today pays extra.')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Start round' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('hides the daily note once claimed', () => {
    useProfileStore.setState({ last_daily_date: todayISO() });
    start();
    expect(screen.queryByText(/Daily challenge/)).toBeNull();
  });

  it('counts energy that refilled while away', () => {
    useProfileStore.setState({ energy: 1, last_energy_refill_ts: Date.now() - 31 * 60_000 });
    start();
    expect(screen.getByRole('img', { name: 'Energy 3 of 5' })).toBeInTheDocument();
  });

  it('practice is free and needs missed words', () => {
    useProfileStore.getState().updateMissed('classic', 'sw_001', true);
    start({ practice: true });
    expect(screen.getByRole('heading', { level: 1, name: 'Practise missed words' })).toBeInTheDocument();
    expect(screen.getByText('Classic · 1 word · free')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Energy/ })).toBeNull();
  });

  it('practice with nothing missed offers the collections instead', () => {
    start({ practice: true });
    expect(screen.queryByRole('button', { name: /Start/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Choose a collection' })).toHaveAttribute('href', '/collections');
  });
});

describe('OutOfEnergy', () => {
  const props = { open: true, collection: 'classic', onClose: vi.fn(), onPractice: vi.fn() } as const;
  beforeEach(() => {
    vi.clearAllMocks();
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: Date.now() - 3 * 60_000, coins: 200 });
  });

  it('refills for the shown price and closes', async () => {
    render(<OutOfEnergy {...props} />);
    expect(screen.getByRole('dialog', { name: 'Out of energy' })).toHaveAccessibleDescription(
      'Next energy in about 12 minutes.',
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refill · 80 coins' }));
    expect(useProfileStore.getState()).toMatchObject({ energy: 5, coins: 120 });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('charges the same price from every collection', () => {
    render(<OutOfEnergy {...props} collection="yoruba" />);
    expect(screen.getByRole('button', { name: 'Refill · 80 coins' })).toBeInTheDocument();
  });

  it('explains a refused refill and spends nothing', async () => {
    useProfileStore.setState({ coins: 79 });
    render(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refill · 80 coins' }));
    expect(screen.getByRole('alert')).toHaveTextContent('You need 80 coins. You have 79.');
    expect(useProfileStore.getState().coins).toBe(79);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('says when the daily refills are used up', async () => {
    useProfileStore.setState({ refill_count: 2, refill_date: todayISO() });
    render(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Refill/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('You can refill twice a day, when energy is 1 or less.');
  });

  it('never puts initial focus on the spend button', () => {
    render(<OutOfEnergy {...props} />);
    expect(screen.getByRole('button', { name: 'Not now' })).toHaveFocus();
  });

  it('closes itself once there is enough energy to play', () => {
    useProfileStore.setState({ energy: 1 });
    render(<OutOfEnergy {...props} collection="yoruba" />);
    expect(props.onClose).not.toHaveBeenCalled();
    act(() => useProfileStore.setState({ energy: 5 }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('gives the daily limit as the reason before the coin shortage', async () => {
    useProfileStore.setState({ coins: 50, refill_count: 2, refill_date: todayISO() });
    render(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Refill/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('You can refill twice a day, when energy is 1 or less.');
  });

  it('drops the alert when coins change', async () => {
    useProfileStore.setState({ coins: 79 });
    render(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Refill/ }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    act(() => useProfileStore.setState({ coins: 300 }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers practice only when there are missed words', async () => {
    const { rerender } = render(<OutOfEnergy {...props} />);
    expect(screen.queryByRole('button', { name: 'Practise missed words' })).toBeNull();
    useProfileStore.getState().updateMissed('classic', 'sw_001', true);
    rerender(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Practise missed words' }));
    expect(props.onPractice).toHaveBeenCalledTimes(1);
  });
});

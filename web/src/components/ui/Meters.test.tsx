import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import EnergyPips from './EnergyPips';
import XPBar from './XPBar';

describe('EnergyPips', () => {
  it('is one image named by the count', () => {
    render(<EnergyPips energy={4} />);
    expect(screen.getByRole('img', { name: 'Energy 4 of 5' })).toBeInTheDocument();
  });
  it('shows the count as text and draws empty pips as outlines only', () => {
    const { container } = render(<EnergyPips energy={2} />);
    expect(screen.getByText('2/5')).toBeInTheDocument();
    expect(container.querySelectorAll('svg')).toHaveLength(2);
    expect(container.querySelectorAll('[data-pip="empty"]')).toHaveLength(3);
    expect(container.querySelector('[data-pip="empty"]')!.className).toContain('border-2');
  });
  it('clamps out-of-range values', () => {
    render(<EnergyPips energy={9} />);
    expect(screen.getByRole('img', { name: 'Energy 5 of 5' })).toBeInTheDocument();
  });
  it('treats NaN as zero', () => {
    render(<EnergyPips energy={NaN} />);
    expect(screen.getByRole('img', { name: 'Energy 0 of 5' })).toBeInTheDocument();
  });
});

describe('XPBar', () => {
  it('shows progress inside the current title band', () => {
    render(<XPBar xp={3400} />);
    expect(screen.getByText('900 / 5,500 XP to Scholar')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'XP progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '900');
    expect(bar).toHaveAttribute('aria-valuemax', '5500');
    expect(screen.getByTestId('xp-fill')).toHaveStyle({ width: '16.4%' });
  });
  it('is full and says so at the top title', () => {
    render(<XPBar xp={45000} />);
    expect(screen.getByText('Top title reached')).toBeInTheDocument();
    expect(screen.getByTestId('xp-fill')).toHaveStyle({ width: '100%' });
    const bar = screen.getByRole('progressbar', { name: 'XP progress' });
    expect(bar).toHaveAttribute('aria-valuemax', '1');
    expect(bar).toHaveAttribute('aria-valuenow', '1');
  });
  it('exposes the visible label as aria-valuetext', () => {
    render(<XPBar xp={3400} />);
    expect(screen.getByRole('progressbar', { name: 'XP progress' })).toHaveAttribute(
      'aria-valuetext',
      '900 / 5,500 XP to Scholar',
    );
  });
  it('uses the gold-600 fill token', () => {
    render(<XPBar xp={3400} />);
    expect(screen.getByTestId('xp-fill').className).toContain('bg-gold-600');
  });
});

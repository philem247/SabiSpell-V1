import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Icon, { ICONS, type IconName } from './Icon';

describe('Icon', () => {
  it('maps every semantic name to a real Hugeicons icon', () => {
    const names = Object.keys(ICONS) as IconName[];
    expect(names).toEqual(
      expect.arrayContaining([
        'flame', 'coin', 'bolt', 'speaker', 'lock', 'help', 'home', 'collections',
        'profile', 'settings', 'close', 'backspace', 'check', 'cross', 'star',
      ]),
    );
    for (const name of names) expect(Array.isArray(ICONS[name])).toBe(true);
  });

  it('is decorative by default', () => {
    const { container } = render(<Icon name="flame" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('exposes a label when given one', () => {
    render(<Icon name="lock" label="Locked" />);
    expect(screen.getByRole('img', { name: 'Locked' })).toBeInTheDocument();
  });

  it('applies size', () => {
    const { container } = render(<Icon name="coin" size={32} />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '32');
  });
});

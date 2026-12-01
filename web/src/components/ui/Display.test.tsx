import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Badge from './Badge';
import Card from './Card';
import Chip from './Chip';

describe('Chip', () => {
  it.each([
    ['coins', 120, 'Coins: 120'],
    ['xp', '1,200', 'XP: 1,200'],
    ['streak', 4, 'Day streak: 4'],
    ['energy', '3/5', 'Energy: 3/5'],
    ['skill', 1100, 'Skill level: 1100'],
    ['streak-risk', 'Play today', 'Streak at risk: Play today'],
  ] as const)('%s chip reads as "%s"', (variant, value, text) => {
    render(<Chip variant={variant} value={value} />);
    expect(screen.getByTestId('chip')).toHaveTextContent(text);
  });

  it('never forbids wrapping', () => {
    render(<Chip variant="coins" value={5} />);
    expect(screen.getByTestId('chip').className).not.toContain('whitespace-nowrap');
  });

  it('hides decorative icons from assistive tech', () => {
    const { container } = render(<Chip variant="streak" value={2} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Badge', () => {
  it('renders the two kinds', () => {
    render(
      <>
        <Badge kind="free-starter" />
        <Badge kind="pro" />
      </>,
    );
    expect(screen.getByText('Free starter')).toBeInTheDocument();
    expect(screen.getByText('Pro')).toBeInTheDocument();
  });
});

describe('Card', () => {
  it('renders children in a div by default', () => {
    render(<Card>Hello</Card>);
    expect(screen.getByText('Hello').tagName).toBe('DIV');
  });
  it('can render as another element', () => {
    render(<Card as="section">Hi</Card>);
    expect(screen.getByText('Hi').tagName).toBe('SECTION');
  });
});

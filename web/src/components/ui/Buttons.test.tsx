import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Button from './Button';
import IconButton from './IconButton';
import TextButton from './TextButton';

describe('Button', () => {
  it('renders a primary button of type button by default and fires onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Check</Button>);
    const btn = screen.getByRole('button', { name: 'Check' });
    expect(btn).toHaveAttribute('type', 'button');
    await userEvent.setup().click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('uses min-height, never a fixed height', () => {
    render(<Button variant="secondary">Back</Button>);
    const cls = screen.getByRole('button', { name: 'Back' }).className;
    expect(cls).toContain('min-h-12');
    expect(cls).toContain('rounded-lg');
    expect(cls).not.toMatch(/(^|[\s:])h-\d/);
    expect(cls).not.toContain('whitespace-nowrap');
  });

  it('can be disabled', async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Check</Button>);
    const btn = screen.getByRole('button', { name: 'Check' });
    expect(btn).toBeDisabled();
    await userEvent.setup().click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('hint variant shows its coin price in the accessible name', () => {
    render(<Button variant="hint" price={5} />);
    expect(screen.getByRole('button', { name: 'Hint · 5 coins' })).toBeInTheDocument();
  });
});

describe('IconButton', () => {
  it('is named by its label and has a 44px hit area', () => {
    render(<IconButton icon="close" label="Close" />);
    const btn = screen.getByRole('button', { name: 'Close' });
    expect(btn.className).toContain('size-11');
  });
});

describe('TextButton', () => {
  it('has a 44px minimum height', () => {
    render(<TextButton>Not you?</TextButton>);
    expect(screen.getByRole('button', { name: 'Not you?' }).className).toContain('min-h-11');
  });
});

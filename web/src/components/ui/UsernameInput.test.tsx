import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import UsernameInput from './UsernameInput';

describe('UsernameInput', () => {
  it('has a real label and the mobile-friendly attributes', () => {
    render(<UsernameInput value="" onChange={() => {}} />);
    const input = screen.getByLabelText('Username');
    expect(input).toHaveAttribute('autocomplete', 'username');
    expect(input).toHaveAttribute('autocapitalize', 'none');
    expect(input).toHaveAttribute('spellcheck', 'false');
    expect(input).toHaveAttribute('enterkeyhint', 'go');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('links the error with aria-describedby and sets aria-invalid', () => {
    render(<UsernameInput value="ade" onChange={() => {}} error="That name is taken" />);
    const input = screen.getByLabelText('Username');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('That name is taken');
  });

  it('reports typed text', async () => {
    const onChange = vi.fn();
    render(<UsernameInput value="" onChange={onChange} />);
    await userEvent.setup().type(screen.getByLabelText('Username'), 'a');
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('allows a custom label', () => {
    render(<UsernameInput value="" onChange={() => {}} label="Your name" />);
    expect(screen.getByLabelText('Your name')).toBeInTheDocument();
  });
});

describe('UsernameInput error state', () => {
  it('announces the error with role="alert"', () => {
    render(<UsernameInput value="ade" onChange={() => {}} error="That name is taken" />);
    expect(screen.getByRole('alert')).toHaveTextContent('That name is taken');
  });

  it('has no aria-describedby or aria-invalid without an error', () => {
    render(<UsernameInput value="" onChange={() => {}} />);
    const input = screen.getByLabelText('Username');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('points aria-describedby at the error element when invalid', () => {
    render(<UsernameInput value="ade" onChange={() => {}} error="That name is taken" />);
    const input = screen.getByLabelText('Username');
    const describedBy = input.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy as string)).toHaveTextContent('That name is taken');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('uses the error border colour only when invalid', () => {
    const { rerender } = render(<UsernameInput value="" onChange={() => {}} />);
    expect(screen.getByLabelText('Username')).toHaveClass('border-border-strong');
    expect(screen.getByLabelText('Username')).not.toHaveClass('border-danger-text');
    rerender(<UsernameInput value="ade" onChange={() => {}} error="That name is taken" />);
    expect(screen.getByLabelText('Username')).toHaveClass('border-danger-text');
    expect(screen.getByLabelText('Username')).not.toHaveClass('border-border-strong');
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import AnswerSlots from './AnswerSlots';
import MaskedSentence from './MaskedSentence';

describe('AnswerSlots', () => {
  it('is one labelled group that reads the answer, with no focusable slots', () => {
    const { container } = render(<AnswerSlots value="ọ́m" length={5} lang="yo" />);
    const group = screen.getByRole('group', { name: 'Your answer, 5 letters' });
    expect(group).toHaveTextContent('ọ́m');
    expect(group).toHaveAttribute('lang', 'yo');
    expect(container.querySelectorAll('[data-slot]')).toHaveLength(5);
    expect(container.querySelectorAll('[data-slot="filled"]')).toHaveLength(2);
    expect(container.querySelector('[tabindex], button, input')).toBeNull();
  });

  it('says empty when nothing is typed', () => {
    render(<AnswerSlots value="" length={3} lang="en" />);
    expect(screen.getByRole('group')).toHaveTextContent('empty');
  });

  it('staggers the flip on a correct answer and shakes on a wrong one', () => {
    const { container, rerender } = render(<AnswerSlots value="abc" length={3} lang="en" state="correct" />);
    const slots = [...container.querySelectorAll<HTMLElement>('[data-slot]')];
    expect(slots.map((s) => s.style.animationDelay)).toEqual(['0ms', '40ms', '80ms']);
    rerender(<AnswerSlots value="abc" length={3} lang="en" state="wrong" />);
    expect(container.querySelector('.anim-shake')).not.toBeNull();
  });
});

describe('MaskedSentence', () => {
  it('reads the gap as "blank" and hides the word', () => {
    const word = COLLECTIONS.classic.words[0];
    render(<MaskedSentence word={word} />);
    const gap = screen.getByText('blank');
    expect(gap).toHaveClass('sr-only');
    expect(gap.previousElementSibling).toHaveAttribute('aria-hidden', 'true');
    expect(document.body.textContent!.toLowerCase()).not.toContain(word.text);
  });

  it('separates the Yoruba sentence from its translation', () => {
    const { container } = render(<MaskedSentence word={COLLECTIONS.yoruba.words[0]} />);
    expect(container.querySelector('p[lang="yo"]')).toHaveTextContent('mọ́ ni a gbọdọ mu');
    expect(container.querySelector('p[lang="en"]')).toHaveTextContent('We must drink clean water to be healthy.');
  });

  it('every word has a sentence with a gap', () => {
    for (const word of Object.values(COLLECTIONS).flatMap((c) => c.words)) {
      const { container, unmount } = render(<MaskedSentence word={word} />);
      expect(container.querySelector('.sr-only'), word.id).not.toBeNull();
      if (word.language === 'yo') expect(container.querySelector('p[lang="en"]'), word.id).not.toBeNull();
      unmount();
    }
  });
});

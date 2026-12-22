import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from '../data/collections';
import {
  addLetter,
  applyTone,
  cleanTyped,
  deleteLast,
  isSameSpelling,
  letterName,
  revealNext,
  splitLetters,
  type Tone,
} from './letters';

const nfc = (s: string) => s.normalize('NFC');

describe('letters', () => {
  it('counts a letter with its marks as one', () => {
    expect(splitLetters('ọgbọ́n')).toHaveLength(5);
    expect(splitLetters('')).toEqual([]);
  });

  it('compares NFC and NFD forms and ignores case, but not missing marks', () => {
    expect(isSameSpelling('Ọgbọ́n'.normalize('NFD'), 'ọgbọ́n')).toBe(true);
    expect(isSameSpelling('ogbon', 'ọgbọ́n')).toBe(false);
  });

  it('names letters for screen readers', () => {
    expect(letterName('h')).toBe('h');
    expect(letterName('ẹ')).toBe('dot below e');
    expect(letterName('ọ́')).toBe('dot below o acute');
    expect(letterName('à')).toBe('a grave');
  });

  it('adds up to the maximum and deletes a whole marked letter', () => {
    expect(addLetter('ab', 'c', 3)).toBe('abc');
    expect(addLetter('abc', 'd', 3)).toBe('abc');
    expect(deleteLast('bọ́')).toBe('b');
    expect(deleteLast('')).toBe('');
  });

  it('puts the tone on the last vowel, swaps it, and toggles it off', () => {
    expect(applyTone('bab', 'acute')).toBe(nfc('báb'));
    expect(applyTone(nfc('bá'), 'grave')).toBe(nfc('bà'));
    expect(applyTone(nfc('bá'), 'acute')).toBe('ba');
    expect(applyTone('ọ', 'acute')).toBe(nfc('ọ́'));
    expect(applyTone('b', 'acute')).toBeNull();
    expect(applyTone('', 'grave')).toBeNull();
  });

  it('reveals the next correct letter and drops wrong ones after it', () => {
    expect(revealNext('', 'omi')).toBe('o');
    expect(revealNext('ox', 'omi')).toBe('om');
    expect(revealNext('om', 'omi')).toBe('omi');
  });

  it('cleans typed text', () => {
    expect(cleanTyped(' O-m1i!x', 3)).toBe('omi');
    expect(cleanTyped('ọ́jà'.normalize('NFD'), 9)).toBe(nfc('ọ́jà'));
  });

  it('every Yoruba word can be typed with a to z, the three dotted letters and two tones', () => {
    const TONES: Record<string, Tone> = { '\u0300': 'grave', '\u0301': 'acute' };
    for (const word of COLLECTIONS.yoruba.words) {
      const letters = splitLetters(word.text.toLowerCase());
      let value = '';
      for (const letter of letters) {
        const parts = [...letter.normalize('NFD')];
        const tone = parts.find((c) => c in TONES);
        const key = nfc(parts.filter((c) => c !== tone).join(''));
        expect('abcdefghijklmnopqrstuvwxyzẹọṣ').toContain(key);
        value = addLetter(value, key, letters.length);
        if (tone) value = applyTone(value, TONES[tone])!;
      }
      expect(isSameSpelling(value, word.text)).toBe(true);
    }
  });
});

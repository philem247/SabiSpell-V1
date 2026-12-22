export type Tone = 'grave' | 'acute';

const TONE_MARK: Record<Tone, string> = { grave: '\u0300', acute: '\u0301' };
const DOT_BELOW = '\u0323';
const LETTER = /\P{M}\p{M}*/gu;
const VOWEL = /^[aeiou]/;

/** A letter is a base character plus its combining marks. */
export function splitLetters(text: string): string[] {
  return text.normalize('NFC').match(LETTER) ?? [];
}

export function normaliseAnswer(text: string): string {
  return text.trim().toLowerCase().normalize('NFC');
}

export function isSameSpelling(a: string, b: string): boolean {
  return normaliseAnswer(a) === normaliseAnswer(b);
}

/** Spoken name: "dot below o acute" for ọ́. */
export function letterName(letter: string): string {
  const [base, ...marks] = [...letter.normalize('NFD')];
  return [
    marks.includes(DOT_BELOW) && 'dot below',
    base,
    marks.includes(TONE_MARK.grave) && 'grave',
    marks.includes(TONE_MARK.acute) && 'acute',
  ]
    .filter(Boolean)
    .join(' ');
}

export function addLetter(value: string, letter: string, max: number): string {
  return splitLetters(value).length >= max ? value : (value + letter).normalize('NFC');
}

export function deleteLast(value: string): string {
  return splitLetters(value).slice(0, -1).join('');
}

/** Sets the tone of the last vowel. The same tone again removes it. Null when there is no vowel. */
export function applyTone(value: string, tone: Tone): string | null {
  const letters = splitLetters(value);
  const i = letters.findLastIndex((l) => VOWEL.test(l.normalize('NFD')));
  if (i < 0) return null;
  const marks = letters[i].normalize('NFD');
  const bare = marks.replace(/[\u0300\u0301]/g, '');
  letters[i] = (marks.includes(TONE_MARK[tone]) ? bare : bare + TONE_MARK[tone]).normalize('NFC');
  return letters.join('');
}

/** Hint: keeps the correct start of the answer and adds the next correct letter. */
export function revealNext(value: string, target: string): string {
  const typed = splitLetters(normaliseAnswer(value));
  const letters = splitLetters(normaliseAnswer(target));
  const wrongAt = letters.findIndex((l, i) => l !== typed[i]);
  return (wrongAt < 0 ? letters : letters.slice(0, wrongAt + 1)).join('');
}

/** For the accessible text input: letters only, lower case, NFC, at most max letters. */
export function cleanTyped(raw: string, max: number): string {
  return splitLetters(raw.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}]/gu, ''))
    .slice(0, max)
    .join('');
}

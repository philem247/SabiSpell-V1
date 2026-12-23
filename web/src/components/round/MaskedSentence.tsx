import { Fragment } from 'react';
import { maskWordInSentence } from '../../services/wordbank';
import type { Word } from '../../types';

const GAP = '_____'; // what maskWordInSentence writes
const WITH_TRANSLATION = /^([^(]+)\s\(([^()]+)\)\s*$/;

/** The text with the answer blanked out; each blank reads as "blank". */
export function MaskedText({ text, word }: { text: string; word: string }) {
  return maskWordInSentence(text, word)
    .split(GAP)
    .map((part, i) => (
      <Fragment key={i}>
        {i > 0 && (
          <>
            <span aria-hidden="true">{GAP}</span>
            <span lang="en" className="sr-only">
              blank
            </span>
          </>
        )}
        {part}
      </Fragment>
    ));
}

export default function MaskedSentence({ word }: { word: Word }) {
  const sentence = word.context_sentences[0] ?? '';
  const [, original, translation] = (word.language !== 'en' && WITH_TRANSLATION.exec(sentence)) || [null, sentence, ''];
  return (
    <div className="text-center">
      <p lang={word.language} className="text-lg font-bold">
        <MaskedText text={original} word={word.text} />
      </p>
      {translation && (
        <p lang="en" className="text-sm text-muted">
          {translation}
        </p>
      )}
    </div>
  );
}

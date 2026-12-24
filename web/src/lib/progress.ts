import type { CSSProperties } from 'react';

/** Fill of the word progress bar: it grows from the previous word's share to this one (see index.css). */
export const progressStyle = (word: number, total: number) =>
  ({ '--from': (word - 1) / total, '--to': word / total }) as CSSProperties;

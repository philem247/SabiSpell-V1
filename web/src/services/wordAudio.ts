import type { Word } from '../types';

const START_TIMEOUT_MS = 4000; // slow mobile data: stop waiting and try speech
const SPEECH_RATE = 0.85;

let current: HTMLAudioElement | null = null;
let turn = 0;

export const wordAudioUrl = (id: string) => `/audio/words/${id}.mp3`;

export function stopWord(): void {
  turn++;
  current?.pause();
  current = null;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function startClip(audio: HTMLAudioElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), START_TIMEOUT_MS);
    audio
      .play()
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  });
}

function speak(word: Word): Promise<boolean> {
  if (!('speechSynthesis' in window)) return Promise.resolve(false);
  const synth = window.speechSynthesis;
  const wantsYoruba = word.language === 'yo';
  const yoruba = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('yo'));
  // An English voice misreads Yoruba spelling, so give it the phonetic form.
  const utterance = new SpeechSynthesisUtterance(wantsYoruba && !yoruba ? word.phonetic || word.text : word.text);
  utterance.lang = wantsYoruba && yoruba ? yoruba.lang : 'en-NG';
  utterance.rate = SPEECH_RATE;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      synth.cancel();
      resolve(false);
    }, START_TIMEOUT_MS);
    const done = (ok: boolean) => () => {
      clearTimeout(timer);
      resolve(ok);
    };
    utterance.onstart = done(true);
    utterance.onerror = done(false);
    synth.speak(utterance);
  });
}

/** Call from a click or key handler: browsers block audio without a user gesture. */
export async function playWord(word: Word): Promise<boolean> {
  stopWord();
  const mine = turn;
  const audio = new Audio(wordAudioUrl(word.id));
  current = audio;
  try {
    await startClip(audio);
    return true;
  } catch {
    if (mine !== turn) return true; // replaced or stopped on purpose
    audio.pause();
  }
  const spoken = await speak(word);
  return spoken || mine !== turn;
}

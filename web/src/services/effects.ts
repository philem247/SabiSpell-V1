import { useSettingsStore } from '../store/settingsStore';
import type { CollectionId } from '../types';

export function playEffect(isCorrect: boolean, collection: CollectionId): void {
  if (!useSettingsStore.getState().soundEffects) return;
  const name = !isCorrect ? 'wrong' : collection === 'yoruba' ? 'correct-yoruba' : 'correct';
  const audio = new Audio(`/audio/effects/${name}.mp3`);
  audio.volume = 0.6;
  // Decoration only: the result is also shown and announced.
  audio.play().catch(() => {});
}

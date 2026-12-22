import { beforeEach, describe, expect, it } from 'vitest';
import type { CollectionId } from '../types';
import { useProfileStore } from './profileStore';

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset(0);
});

const missed = () => useProfileStore.getState().missed_words;

describe('missed words', () => {
  it('adds a word once per collection and removes it', () => {
    const { updateMissed } = useProfileStore.getState();
    updateMissed('classic', 'sw_001', true);
    updateMissed('classic', 'sw_001', true);
    updateMissed('yoruba', 'yw_001', true);
    expect(missed()).toEqual({ classic: ['sw_001'], yoruba: ['yw_001'] });
    updateMissed('classic', 'sw_001', false);
    expect(missed()).toEqual({ classic: [], yoruba: ['yw_001'] });
  });

  it('keeps the newest 50', () => {
    for (let i = 0; i < 55; i++) useProfileStore.getState().updateMissed('classic', `w${i}`, true);
    expect(missed().classic).toHaveLength(50);
    expect(missed().classic[0]).toBe('w5');
  });

  it('ignores an unknown collection', () => {
    useProfileStore.getState().updateMissed('bogus' as unknown as CollectionId, 'x', true);
    expect(missed()).toEqual({ classic: [], yoruba: [] });
  });

  it('survives a reload, and a profile saved without the field gets an empty list', async () => {
    useProfileStore.getState().updateMissed('classic', 'sw_002', true);
    const raw = JSON.parse(localStorage.getItem('sabispell:profile')!);
    await useProfileStore.persist.rehydrate();
    expect(missed().classic).toEqual(['sw_002']);
    delete raw.state.missed_words;
    useProfileStore.getState().reset(0);
    localStorage.setItem('sabispell:profile', JSON.stringify(raw));
    await useProfileStore.persist.rehydrate();
    expect(missed()).toEqual({ classic: [], yoruba: [] });
  });
});

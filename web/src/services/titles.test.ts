import { describe, expect, it } from 'vitest';
import { getNextTitleXP, getTitleProgress, getXPTitle } from './titles';

describe('getXPTitle', () => {
  it('maps XP to titles at the boundaries', () => {
    expect(getXPTitle(0)).toBe('Recruit');
    expect(getXPTitle(2499)).toBe('Recruit');
    expect(getXPTitle(2500)).toBe('Cadet');
    expect(getXPTitle(6420)).toBe('Cadet');
    expect(getXPTitle(8000)).toBe('Scholar');
    expect(getXPTitle(40000)).toBe("VC's List");
  });

  it('treats negative XP as the lowest title', () => {
    expect(getXPTitle(-5)).toBe('Recruit');
  });
});

describe('getNextTitleXP', () => {
  it('returns the next threshold or null at the top', () => {
    expect(getNextTitleXP(6420)).toBe(8000);
    expect(getNextTitleXP(40000)).toBeNull();
  });

  it('returns the first threshold for negative XP', () => {
    expect(getNextTitleXP(-5)).toBe(2500);
  });
});

describe('getTitleProgress', () => {
  it('measures progress inside the current title band', () => {
    expect(getTitleProgress(3400)).toEqual({
      title: 'Cadet',
      nextTitle: 'Scholar',
      current: 900,
      span: 5500,
      fraction: 900 / 5500,
    });
  });
  it('starts at zero for a new player', () => {
    expect(getTitleProgress(0)).toMatchObject({ title: 'Recruit', nextTitle: 'Cadet', current: 0, span: 2500, fraction: 0 });
  });
  it('is full at the top title', () => {
    expect(getTitleProgress(45000)).toEqual({ title: "VC's List", nextTitle: null, current: 5000, span: 0, fraction: 1 });
  });
  it('treats negative XP as zero', () => {
    expect(getTitleProgress(-5).current).toBe(0);
  });
});

describe('getTitleProgress boundaries', () => {
  it.each([
    [2499, 'Recruit', 2499, 2500],
    [2500, 'Cadet', 0, 5500],
    [7999, 'Cadet', 5499, 5500],
    [8000, 'Scholar', 0, 12000],
    [39999, 'Word Sage', 19999, 20000],
    [40000, "VC's List", 0, 0],
  ])('xp %i is %s at %i/%i', (xp, title, current, span) => {
    expect(getTitleProgress(xp)).toMatchObject({ title, current, span });
  });
  it('treats NaN as zero', () => {
    expect(getTitleProgress(NaN)).toMatchObject({ title: 'Recruit', current: 0, fraction: 0 });
  });
  it('puts +Infinity on the top title', () => {
    expect(getTitleProgress(Infinity)).toMatchObject({ title: "VC's List", nextTitle: null, fraction: 1 });
  });
});

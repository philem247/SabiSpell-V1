import { Config } from '../config';

export function getXPTitle(xp: number): string {
  let title: string = Config.XP_TITLES[0].name;
  for (const t of Config.XP_TITLES) {
    if (xp >= t.minXP) title = t.name;
  }
  return title;
}

export function getRank(skill: number): string {
  return (Config.RANKS.findLast((r) => skill >= r.minSkill) ?? Config.RANKS[0]).name;
}

export function getNextTitleXP(xp: number): number | null {
  const floor = Math.max(0, xp);
  return Config.XP_TITLES.find((t) => t.minXP > floor)?.minXP ?? null;
}

export interface TitleProgress {
  title: string;
  nextTitle: string | null;
  current: number;
  span: number;
  fraction: number;
}

export function getTitleProgress(xp: number): TitleProgress {
  // NaN and -Infinity count as 0; +Infinity stays and lands on the top title.
  const safe = Number.isNaN(xp) || xp === -Infinity ? 0 : Math.max(0, xp);
  const titles = Config.XP_TITLES;
  let i = 0;
  titles.forEach((t, idx) => {
    if (safe >= t.minXP) i = idx;
  });
  const band = titles[i];
  const next = titles[i + 1];
  const current = safe - band.minXP;
  if (!next) return { title: band.name, nextTitle: null, current, span: 0, fraction: 1 };
  const span = next.minXP - band.minXP;
  return { title: band.name, nextTitle: next.name, current, span, fraction: current / span };
}

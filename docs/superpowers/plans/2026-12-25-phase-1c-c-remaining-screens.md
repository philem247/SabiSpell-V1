# Phase 1c-C: Remaining Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the `web/` app: dashboard, profile, collection picker, graduation exam and certificate, energy countdown and notice, shared-device players, offline/update/error states, desktop and tablet layouts, then remove the legacy Expo app.

**Architecture:** New screens are thin views over the existing `profileStore`, `services/*` and `components/ui/*`. New logic is small pure services (`exam`, `players`, `energyNotice`, `swUpdate`) with tests. The Shell keeps owning header, nav and banners; screens own their titles.

**Tech Stack:** Vite 8, React 19, TypeScript strict, Tailwind v4, react-router 7 data router, Zustand 5, Workbox (injectManifest), Vitest 5 + jsdom + Testing Library, axe-core. No new dependency.

**Visual source of truth:** Figma file `cqxaWRKY0lj45MQAU80lIL`, page Layouts (`19:2`). Call `create_session` first. Before building a screen, take a screenshot of its frames:

| Screen | Phone | Desktop 1280 | Tablet 768 |
|---|---|---|---|
| Dashboard | `27:553` | `45:853` | `45:1332` |
| Collections | `23:292` | `45:999` | |
| Profile | `27:688` | `45:1105` | |
| Settings | `42:807` | | |
| Graduation / Certificate | `27:791` / `27:867` | | |
| Out of energy | `42:734` | | |
| States | `60:1560` offline, `60:1708` streak at risk, `60:1861` streak broken, `62:2171` new user, `60:2201` username error, `60:2486` exam, `60:2624` exam failed, `60:2672` title promotion, `60:2734` load error | | |

## Global Constraints

- All work is inside `C:\Users\hp\SabiSpell-V1\SabiSpell\web` (Task 14 is the one exception). Paths are relative to `web/` unless they start with `docs/` or say "repo root".
- Run commands in PowerShell with a capital drive letter. A lowercase `c:` working directory loads vitest twice and breaks it. Windows PowerShell 5.1 has no `&&`; use `;`.
- **Never `git add` or `git commit`.** Each task ends with a Checkpoint (commit message and file list) for the owner. The next task starts after the owner says so.
- Yoruba is on hold (`Config.YORUBA_ON_HOLD`). No Yoruba promises in copy, no speech synthesis added for it, and every screen must work with the flag on **and** off.
- The round (and placement, and the exam) is one centred column at every size.
- Every screen adapts to any resolution and is checked at 360x640, 375x812, 768x1024, 1280x650, 1536x730 and 1920x940 before it is done.
- Copy says "Skill level", never "SSR". **Title** = XP title, **Rank** = skill band, **Skill level** = the number.
- No new runtime dependency.
- Minimum text 12px, primary content 16px, hit areas 44x44px. Buttons and chips use `min-h-*`, never a fixed height or `whitespace-nowrap`.
- Text colours: ink, muted, brand-600/700, text-gold, success-text, danger-text. Never `gold-400`, `gold-600`, `streak`, `success` or `danger` for text.
- Animate `transform` and `opacity` only, inside `@media (prefers-reduced-motion: no-preference)`; the in-app "Reduce motion" setting must also stop it. Do not animate countdown digits or anything looping.
- Countdowns: no per-second `aria-live`. Visible digits are `aria-hidden`; screen readers get a minute-level phrase.
- Announce through `useAnnounce()` / `announceResult`. No other live regions except where a task shows one.
- Back-button guard: `useLeaveGuard` from `src/hooks/useLeaveGuard.ts`.
- Tests sit next to the code and import from `vitest` explicitly. Keep existing tests green; change one only where a task says so.
- Code blocks below were written against the current source but **not executed**. If a signature does not match, read the file, adapt, and report the difference.
- Sub-agents: use `/ponytail` before writing code and reply in caveman style.

## Choices this plan had to make

The specs leave these open, or they conflict with an owner rule or with Figma. **The owner approved them on 2026-12-25**, including adding the streak freeze, "How to play" and "About skill level", and "Change username" to this plan. Rows 22-24 came with those additions; the owner approved them the same day.

| # | Rule | Default in this plan | Task |
|---|---|---|---|
| 1 | Desktop grids vs "one column" | The one-column rule is for round, placement and exam (answer feedback included). Dashboard and profile use two columns and collections three from 1024px, as in Figma | 4, 6-8 |
| 2 | Offline banner copy. Figma: "Reconnect to keep playing", but the app plays offline | "You are offline. You can keep playing." | 4 |
| 3 | Phone header. Figma has no wordmark on these screens and puts a mascot beside Help on the dashboard | Help (and a Settings gear on dashboard and profile) float at the top right; no wordmark below 1024px; no header mascot, for room at 360px | 4, 6 |
| 4 | "Not you?" and stored data | Nothing is deleted. The current player is saved on the device; the player picks a saved name or starts a new one. No PIN (Phase 2) | 5 |
| 5 | Energy and starter coins per player | Each player has their own energy and coins; only the first player on a device gets starter coins | 5 |
| 6 | "Resume round" card (Figma) | Left out: leaving a round ends it, so there is nothing to resume | 6 |
| 7 | "Round 12 · 4 words to next level" (no such data) | "12 of 50 words to graduation" | 6 |
| 8 | Streak freeze (addendum section 4) | Built: 150 coins, hold at most 2, per player. The Pro weekly free freeze is not built | 6a |
| 9 | Igbo, Hausa, Exam prep (no word banks; Figma says "First 50 words free", "Unlock with Pro") | "Coming soon" cards. No free-words promise and no unlock button until Phase 5 | 7 |
| 10 | Profile "Accuracy" and "Best streak" (not stored) | New counters. Accuracy starts counting now and shows "–" until the first answer. "Best streak" is the best day streak | 1, 8 |
| 11 | Rank on the profile when collections differ | Highest Skill level among playable collections | 8 |
| 12 | Settings rows in Figma: Change username, How to play, About skill level | All three built. A rename keeps progress and replaces the old saved name | 8a, 8b |
| 13 | Exam format | 20 random words from the collection, no hints, no energy cost, no right/wrong feedback between words, no XP or coins per word, no Skill level change | 9 |
| 14 | Exam timer | 45s per word, follows the "Word timer" setting (WCAG 2.2.1). On time-out a "Next word" button appears (audio needs a tap) | 9 |
| 15 | Leaving the exam | Counts as submitting: unanswered words are wrong, 24h cooldown if not passed. A reload or closed tab is not recorded (no server) | 9 |
| 16 | Certificate "Share" | Shares a sentence of text (Web Share, else copy). No image export | 10 |
| 17 | Certificate name "Classic: Starter" (no bands exist) | "Classic collection" | 8, 10 |
| 18 | Notify without a server | Browser notification only while SabiSpell is still open (background tab or installed app). The button says so. Hidden where unsupported | 3 |
| 19 | "Loading skeletons": all data is bundled, so nothing loads after start | One static skeleton in `index.html` for the first download; no per-screen skeletons | 11 |
| 20 | Service-worker update | Banner "A new version is ready" with Update; other tabs reload when idle | 12 |
| 21 | Refill price shown as 30 coins in Figma | Keep the economy rule (8b) already in the code | - |
| 22 | When a freeze is used | Automatically, only when held freezes cover every missed day. If exactly one short, the "Streak ended" dialog sells it (as in Figma) | 6a |
| 23 | When a freeze can be bought | Only while the streak is at risk (the Figma card) | 6a |
| 24 | Esc on "Streak ended" | Closes without ending the streak; the dialog returns on the next visit | 6a |

## Needs a server, not built

- Notifications while the app is closed (scheduled push).
- Username "taken" across devices, accounts, optional PIN.
- Trusted time: energy refill, streak, 24h exam cooldown and daily caps can be changed by editing the device clock or storage.
- Trusted dates for streak freezes.
- Exam anti-cheat (reload to redraw words) and starter coins once per real person.
- Verifiable certificates.
- Pro purchase, paywall, Pro collections.

## File Structure

New:
- `src/hooks/{useEnergy,useOnline}.ts`
- `src/services/{energyNotice,players,exam,dates,swUpdate}.ts`, `src/store/examActions.ts`
- `src/components/{EnergyCountdown,EnergyWatcher,PlayerList,CollectionCard,Confetti,UpdateBanner,LoadError,HelpDialog,SettingsRow}.tsx`
- `src/screens/{Dashboard,Collections,Profile,GraduationExam,Certificate}Screen.tsx`

Modified: `src/config.ts`, `src/store/{profileStore,settingsStore,crossTab,roundActions}.ts`, `src/services/{streak,energy}.ts`, `src/app/{AppRoutes,Shell}.tsx`, `src/App.tsx`, `src/main.tsx`, `src/sw.js`, `vite.config.ts`, `index.html`, `src/index.css`, `src/components/{nav/MainNav,ui/EnergyPips,ui/Modal,round/OutOfEnergy,round/RoundStart}.tsx`, `src/screens/{Onboarding,Settings}Screen.tsx`.

Removed: `src/app/PlaceholderScreen.tsx` (Task 8), legacy Expo app (Task 14).

---

### Task 1: Profile stats and streak status

**Files:**
- Modify: `src/store/profileStore.ts`, `src/store/roundActions.ts`, `src/services/streak.ts`
- Create: `src/services/dates.ts`
- Test: `src/store/stats.test.ts`

**Interfaces:**
- Produces: `Profile.answers_total`, `Profile.answers_correct`, `Profile.best_streak` (numbers); `recordAnswerStat(correct: boolean): void`; `endStreak(): void`; `loadProfile(raw: unknown): void`; `mergeProfile(persisted: unknown, current: T): T`; `streakStatus(streak: number, lastPlayed: string, today: string): 'none' | 'safe' | 'at-risk' | 'broken'`; `formatDate(iso: string): string`.

- [ ] **Step 1: Write the failing test** (`src/store/stats.test.ts`)

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { formatDate } from '../services/dates';
import { streakStatus } from '../services/streak';
import { useProfileStore } from './profileStore';

const profile = () => useProfileStore.getState();
beforeEach(() => {
  localStorage.clear();
  profile().reset(0);
});

describe('stats', () => {
  it('counts answers', () => {
    profile().recordAnswerStat(true);
    profile().recordAnswerStat(false);
    expect(profile()).toMatchObject({ answers_total: 2, answers_correct: 1 });
  });

  it('keeps the best day streak when the current one ends', () => {
    profile().recordPlay('2026-12-01');
    profile().recordPlay('2026-12-02');
    expect(profile().best_streak).toBe(2);
    profile().endStreak();
    expect(profile()).toMatchObject({ daily_streak: 0, best_streak: 2 });
  });

  it('keeps a streak earned before best_streak existed', () => {
    useProfileStore.setState({ daily_streak: 7, best_streak: 0 });
    profile().endStreak();
    expect(profile().best_streak).toBe(7);
  });

  it('loadProfile drops invalid values and fills defaults', () => {
    profile().loadProfile({ username: 'Ada', coins: 9, energy: 99, junk: 1 });
    expect(profile()).toMatchObject({ username: 'Ada', coins: 9, energy: 5, answers_total: 0 });
    expect(profile()).not.toHaveProperty('junk');
  });
});

it.each([
  [0, '', '2026-12-10', 'none'],
  [3, '2026-12-10', '2026-12-10', 'safe'],
  [3, '2026-12-09', '2026-12-10', 'at-risk'],
  [3, '2026-12-07', '2026-12-10', 'broken'],
  [3, '2026-12-12', '2026-12-10', 'safe'], // clock rewound
] as const)('streakStatus(%i, %s, %s) is %s', (streak, last, today, status) => {
  expect(streakStatus(streak, last, today)).toBe(status);
});

it('formats a stored date', () => {
  expect(formatDate('2026-11-13')).toBe('13 Nov 2026');
});
```

- [ ] **Step 2: Run** `npx vitest run src/store/stats.test.ts` — expected FAIL (missing exports).

- [ ] **Step 3: Implement**

`src/services/dates.ts`:

```ts
export function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
```

Append to `src/services/streak.ts` (it uses the file's private `isRealDate` and `dayNumber`):

```ts
export type StreakStatus = 'none' | 'safe' | 'at-risk' | 'broken';

export function streakStatus(streak: number, lastPlayed: string, today: string): StreakStatus {
  if (streak <= 0 || !isRealDate(lastPlayed) || !isRealDate(today)) return 'none';
  const gap = dayNumber(today) - dayNumber(lastPlayed);
  if (gap <= 0) return 'safe';
  return gap === 1 ? 'at-risk' : 'broken';
}
```

In `src/store/profileStore.ts`:
1. Add to `Profile`: `answers_total: number; answers_correct: number; best_streak: number;` and `answers_total: 0, answers_correct: 0, best_streak: 0,` to `createInitialProfile`.
2. Add to `ProfileActions`: `recordAnswerStat(correct: boolean): void; endStreak(): void; loadProfile(raw: unknown): void;`
3. Move the body of the persist `merge` option into a module function placed after `isEarned`, unchanged, and use it in both places:

```ts
/** Overlays a stored profile on `current`, dropping anything with the wrong shape. */
export function mergeProfile<T extends Profile>(persisted: unknown, current: T): T {
  // ...the exact body of today's `merge: (persisted, current) => { ... }`...
}
```
and in the persist options: `merge: mergeProfile,`.

4. Replace `recordPlay` and add the three actions:

```ts
recordPlay: (today = todayISO()) =>
  set((s) => {
    const daily_streak = nextStreak(s.daily_streak, s.last_played_date, today);
    return {
      daily_streak,
      best_streak: Math.max(s.best_streak, daily_streak),
      // Keep the later date so a clock rewind cannot lower it and farm the streak.
      last_played_date: laterDate(s.last_played_date, today),
    };
  }),

recordAnswerStat: (correct) =>
  set((s) => ({ answers_total: s.answers_total + 1, answers_correct: s.answers_correct + (correct ? 1 : 0) })),

endStreak: () => set((s) => ({ daily_streak: 0, best_streak: Math.max(s.best_streak, s.daily_streak) })),

loadProfile: (raw) => set(mergeProfile(raw, createInitialProfile())),
```

In `src/store/roundActions.ts`, inside `submitAnswer`'s `if (!practice)` block, after `p.recordPlay(today);` add `p.recordAnswerStat(isCorrect);`.

No `PROFILE_VERSION` bump: the merge already fills missing fields with defaults.

- [ ] **Step 4: Run** `npx vitest run src/store src/services` — expected PASS.

**Checkpoint (owner commits):** `feat(web): answer stats, best streak and streak status` — `web/src/store/profileStore.ts`, `web/src/store/roundActions.ts`, `web/src/store/stats.test.ts`, `web/src/services/streak.ts`, `web/src/services/dates.ts`

---

### Task 2: Live energy countdown and pip animation

**Files:**
- Create: `src/hooks/useEnergy.ts`, `src/components/EnergyCountdown.tsx`
- Modify: `src/services/energy.ts`, `src/components/ui/EnergyPips.tsx`, `src/components/ui/Modal.tsx` (`description?: ReactNode`), `src/components/round/{RoundStart,OutOfEnergy}.tsx`, `src/app/Shell.tsx`, `src/index.css`
- Test: `src/hooks/useEnergy.test.tsx`

**Interfaces:**
- Produces: `useEnergy(): { energy: number; msToNext: number }` (`msToNext` is 0 when full); `formatClock(ms: number): string`; `spokenWait(ms: number): string`; `<EnergyCountdown msToNext={number} />` (inline, no wrapper element).

- [ ] **Step 1: Write the failing test**

```tsx
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import EnergyCountdown from '../components/EnergyCountdown';
import { formatClock, spokenWait } from '../services/energy';
import { useProfileStore } from '../store/profileStore';
import { useEnergy } from './useEnergy';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  localStorage.clear();
  useProfileStore.getState().reset();
});
afterEach(() => vi.useRealTimers());

function Probe() {
  const { energy, msToNext } = useEnergy();
  return (
    <p>
      {energy}|<EnergyCountdown msToNext={msToNext} />
    </p>
  );
}

it('counts down and refills without a reload', () => {
  useProfileStore.setState({ energy: 0, last_energy_refill_ts: Date.now() });
  render(<Probe />);
  act(() => vi.advanceTimersByTime(140_000));
  expect(screen.getByText('Next energy in 12:40')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByText('Next energy in about 13 minutes')).toHaveClass('sr-only');
  act(() => vi.advanceTimersByTime(760_000));
  expect(document.body.textContent).toContain('1|');
});

it('formats times', () => {
  expect(formatClock(59_001)).toBe('1:00');
  expect(formatClock(0)).toBe('0:00');
  expect(spokenWait(1_000)).toBe('about 1 minute');
});
```

- [ ] **Step 2: Run** `npx vitest run src/hooks/useEnergy.test.tsx` — expected FAIL.

- [ ] **Step 3: Implement**

Append to `src/services/energy.ts`:

```ts
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function spokenWait(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60_000));
  return `about ${m} ${m === 1 ? 'minute' : 'minutes'}`;
}
```

`src/hooks/useEnergy.ts`:

```ts
import { useEffect, useReducer } from 'react';
import { Config } from '../config';
import { calculateEnergyRefill } from '../services/energy';
import { useProfileStore } from '../store/profileStore';

/** Energy as of now. Re-renders each second while a pip is on the way. */
export function useEnergy(): { energy: number; msToNext: number } {
  const stored = useProfileStore((s) => s.energy);
  const ts = useProfileStore((s) => s.last_energy_refill_ts);
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const now = Date.now();
  const { energy, lastRefillTs } = calculateEnergyRefill(stored, ts, now);
  const full = energy >= Config.ENERGY_CAP;
  useEffect(() => {
    if (full) return;
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [full]);
  return { energy, msToNext: full ? 0 : Math.max(0, lastRefillTs + Config.ENERGY_REFILL_INTERVAL_MS - now) };
}
```

`src/components/EnergyCountdown.tsx`:

```tsx
import { formatClock, spokenWait } from '../services/energy';

/** The digits tick for the eyes only; screen readers get a minute-level phrase and no live announcements. */
export default function EnergyCountdown({ msToNext }: { msToNext: number }) {
  return (
    <>
      <span aria-hidden="true">{`Next energy in ${formatClock(msToNext)}`}</span>
      <span className="sr-only">{`Next energy in ${spokenWait(msToNext)}`}</span>
    </>
  );
}
```

`EnergyPips.tsx`: animate only the pips that changed since the last render. Add `import { useEffect, useRef } from 'react';`, then after `const n = ...`:

```tsx
const prev = useRef(n);
const from = prev.current;
useEffect(() => {
  prev.current = n;
}, [n]);
const changed = (i: number) => i >= Math.min(from, n) && i < Math.max(from, n);
```
In the map use `key={`${i}-${i < n}`}` on both spans and add `changed(i) && 'anim-pip'` to their `className` via `cx`.

`src/index.css`, inside the existing `@media (prefers-reduced-motion: no-preference)` feedback block:

```css
  @keyframes sabi-pip {
    from { opacity: 0; transform: scale(1.5); }
  }
  .anim-pip { animation: sabi-pip 250ms ease-out; }
```

`RoundStart.tsx`: delete the `now` state, its `setInterval` effect and the `energy`/`refillTs` selectors; use `const { energy, msToNext } = useEnergy();`, render `<EnergyPips energy={energy} />` and below it, when `msToNext > 0`, `<p className="text-sm font-bold text-muted"><EnergyCountdown msToNext={msToNext} /></p>`. Drop the now-unused imports.

`OutOfEnergy.tsx`: use `const { energy, msToNext } = useEnergy();`, remove the `calculateEnergyRefill` call and `minutes`, and pass `description={<EnergyCountdown msToNext={msToNext} />}`. In `Modal.tsx` change the prop type to `description?: ReactNode`.

`Shell.tsx`: add a small component and use it in place of the in-round `<EnergyPips compact ... />`; remove the `energy`/`refillTs` selectors, the `calculateEnergyRefill` import and the `ponytail:` comment:

```tsx
function HeaderEnergy() {
  return <EnergyPips compact energy={useEnergy().energy} />;
}
```

- [ ] **Step 4: Run** `npx vitest run` — expected PASS. If a test in `RoundStart.test.tsx` asserts the old "Next energy in about N minutes" string, it still matches the screen-reader span.

**Checkpoint (owner commits):** `feat(web): live energy countdown and pip animation` — the files listed above.

---

### Task 3: "Notify me when energy is back"

**Files:**
- Create: `src/services/energyNotice.ts`, `src/components/EnergyWatcher.tsx`
- Modify: `src/store/settingsStore.ts` (add `notifyEnergy: false` to `DEFAULTS`), `src/components/round/OutOfEnergy.tsx`, `src/app/Shell.tsx` (render `<EnergyWatcher />` next to `<LiveRegion />`), `src/sw.js`
- Test: `src/components/EnergyWatcher.test.tsx`

**Interfaces:**
- Consumes: `useEnergy()` (Task 2).
- Produces: `canNotify(): boolean`, `requestEnergyNotice(): Promise<'on' | 'denied'>`, `showEnergyNotice(): Promise<void>`.

- [ ] **Step 1: Write the failing test**

```tsx
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useLiveStore } from '../hooks/useAnnounce';
import { requestEnergyNotice } from '../services/energyNotice';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import EnergyWatcher from './EnergyWatcher';

const shown = vi.fn();
function stubNotification(permission: NotificationPermission) {
  vi.stubGlobal(
    'Notification',
    Object.assign(
      function (title: string) {
        shown(title);
      },
      { permission, requestPermission: async () => permission },
    ),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  shown.mockClear();
  localStorage.clear();
  useProfileStore.getState().reset();
  useSettingsStore.setState({ notifyEnergy: false });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('announces and notifies once when the first pip arrives in the background', async () => {
  stubNotification('granted');
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  useProfileStore.setState({ energy: 0, last_energy_refill_ts: Date.now() });
  await requestEnergyNotice();
  render(<EnergyWatcher />);
  await act(() => vi.advanceTimersByTimeAsync(15 * 60_000 + 1000));
  expect(useLiveStore.getState().message).toBe('Energy is back');
  expect(shown).toHaveBeenCalledTimes(1);
  expect(useSettingsStore.getState().notifyEnergy).toBe(false);
});

it('stays off when permission is refused', async () => {
  stubNotification('denied');
  expect(await requestEnergyNotice()).toBe('denied');
  expect(useSettingsStore.getState().notifyEnergy).toBe(false);
});
```

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

`src/services/energyNotice.ts`:

```ts
import { useSettingsStore } from '../store/settingsStore';

export const canNotify = () => 'Notification' in window;

export async function requestEnergyNotice(): Promise<'on' | 'denied'> {
  const permission =
    Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return 'denied';
  useSettingsStore.getState().setSetting('notifyEnergy', true);
  return 'on';
}

// ponytail: fires only while the app is alive; scheduled push needs the Phase 2 server.
export async function showEnergyNotice(): Promise<void> {
  const options = { body: 'Your energy is back. Come and spell.', icon: '/icons/icon-192.png', tag: 'energy' };
  try {
    // Android Chrome only allows notifications through the service worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification('SabiSpell', options);
    else new Notification('SabiSpell', options);
  } catch {
    // Blocked or unsupported: the app still shows the energy.
  }
}
```

`src/components/EnergyWatcher.tsx`:

```tsx
import { useEffect, useRef } from 'react';
import { useAnnounce } from '../hooks/useAnnounce';
import { useEnergy } from '../hooks/useEnergy';
import { canNotify, showEnergyNotice } from '../services/energyNotice';
import { useSettingsStore } from '../store/settingsStore';

/** Mounted once in the shell. A component of its own so the one-second tick re-renders nothing else. */
export default function EnergyWatcher() {
  const { energy } = useEnergy();
  const announce = useAnnounce();
  const wanted = useSettingsStore((s) => s.notifyEnergy);
  const before = useRef(energy);

  useEffect(() => {
    const was = before.current;
    before.current = energy;
    if (energy < 1) return;
    if (was < 1) announce('Energy is back');
    if (!wanted) return;
    useSettingsStore.getState().setSetting('notifyEnergy', false);
    if (document.hidden && canNotify() && Notification.permission === 'granted') void showEnergyNotice();
  }, [energy, wanted, announce]);

  return null;
}
```

`OutOfEnergy.tsx`: add `const wanted = useSettingsStore((s) => s.notifyEnergy);` and `const [denied, setDenied] = useState(false);`, then before the "Not now" button:

```tsx
{canNotify() &&
  (wanted ? (
    <p className="text-base font-bold text-muted">We will tell you if SabiSpell is still open.</p>
  ) : (
    <>
      <TextButton
        className="justify-center"
        onClick={() => void requestEnergyNotice().then((r) => setDenied(r === 'denied'))}
      >
        Notify me when energy is back
      </TextButton>
      <p className="text-center text-sm text-muted">Works while SabiSpell stays open in the background.</p>
    </>
  ))}
{denied && (
  <p role="alert" className="text-base font-bold text-danger-text">
    Notifications are blocked. Allow them in your browser settings.
  </p>
)}
```

`src/sw.js`, at the end of the file (keep it after the `message` listener; a test relies on the message listener being registered first):

```js
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('/'))),
  );
});
```

- [ ] **Step 4: Run** `npx vitest run` — expected PASS.

**Checkpoint (owner commits):** `feat(web): notify when energy is back` — the files listed above.

---

### Task 4: Shell for phone, tablet and desktop; offline banner

Check frames `45:853`, `45:1332`, `60:1560`.

**Files:**
- Create: `src/hooks/useOnline.ts`
- Modify: `src/app/Shell.tsx`, `src/components/nav/MainNav.tsx`, `src/app/Shell.test.tsx`
- Test: `src/app/Shell.test.tsx`

**Interfaces:**
- Produces: `useOnline(): boolean`. Routes `/graduation/…` and `/certificate/…` are full-screen (no header, no nav). On nav screens the `<header>` takes no height: screens put their title at the top and reserve `pr-28 lg:pr-16` on the title row of dashboard, profile and settings for the floating buttons.

- [ ] **Step 1: Update and add tests** in `Shell.test.tsx`:
  - In "nav has Home, Collections, Profile…", expect `['Home', 'Collections', 'Profile', 'Settings']` (Settings is shown by CSS on desktop only).
  - In the placement test change `'14rem'` to `'15rem'`.
  - Add:

```tsx
  it('shows Help and Settings on the dashboard, neither on collections', () => {
    const { unmount } = renderAt('/dashboard');
    const names = () => within(screen.getByRole('banner')).queryAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names()).toEqual(['Help', 'Settings']);
    unmount();
    renderAt('/collections');
    expect(names()).toEqual([]);
  });

  it('shows the offline banner while offline', () => {
    renderAt('/collections');
    act(() => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('You are offline. You can keep playing.')).toBeInTheDocument();
    vi.restoreAllMocks();
  });
```
(Add `vi` to the vitest import.) The offline banner has `role="status"`, so the other status-count tests are unaffected while online.

- [ ] **Step 2: Run** `npx vitest run src/app/Shell.test.tsx` — expected FAIL.

- [ ] **Step 3: Implement**

`src/hooks/useOnline.ts`:

```ts
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
```

`Shell.tsx`: replace the route flags and the returned header/main/grid. Keep the hooks, help modal, `leave`, live regions and `EnergyWatcher` as they are.

```tsx
  const inRound = pathname.startsWith('/play/');
  const fullScreenFlow = pathname.startsWith('/graduation') || pathname.startsWith('/certificate/');
  // The round, placement and exam use the whole window from tablet up.
  const wide = inRound || pathname === '/placement' || pathname.startsWith('/graduation/');
  const bare = pathname === '/onboarding' || pathname === '/placement' || fullScreenFlow; // no header
  const showNav = hasOnboarded && !bare && !inRound && pathname !== '/result';
  const online = useOnline();
  const hasHelp = pathname === '/dashboard' || pathname === '/profile' || pathname === '/settings';
  const hasGear = pathname === '/dashboard' || pathname === '/profile';
  const helpButton = <IconButton ref={helpRef} icon="help" label="Help" onClick={() => setHelpOpen(true)} />;
```

```tsx
    <div data-wide={wide || undefined} className={`min-h-dvh md:bg-page-tint ${wide ? 'md:!bg-brand-50 md:[--color-background:var(--color-brand-50)]' : ''}`}>
      <SkipLink />
      <div
        className={cx(
          'mx-auto grid min-h-dvh max-w-md bg-background',
          bare ? 'grid-rows-[1fr]' : 'grid-rows-[auto_1fr]',
          wide ? 'md:max-w-none' : 'md:max-w-2xl lg:max-w-6xl',
          showNav ? 'lg:max-w-none lg:grid-cols-[15rem_1fr] lg:bg-brand-50 lg:[--color-background:var(--color-brand-50)]' : 'lg:grid-cols-1',
        )}
      >
        {!bare && showNav && (
          <header className="relative z-10 lg:col-start-2 lg:row-start-1 [@media(display-mode:standalone)]:pt-[max(2.75rem,env(safe-area-inset-top))]">
            {!online && (
              <div className="px-4 pt-3">
                <Banner variant="offline">You are offline. You can keep playing.</Banner>
              </div>
            )}
            {hasHelp && (
              // Takes no height, so the screen's title sits level with the buttons.
              <div className="-mb-14 flex h-14 items-end justify-end gap-2 pr-[max(1rem,env(safe-area-inset-right))] lg:mx-auto lg:w-full lg:max-w-6xl">
                {helpButton}
                {hasGear && <IconButton className="lg:hidden" icon="settings" label="Settings" onClick={() => navigate('/settings')} />}
              </div>
            )}
          </header>
        )}
        {!bare && !showNav && (
          <header className={/* the current header className for inRound / result, without the showNav part */ cx(
            'flex items-center justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] [@media(display-mode:standalone)]:pt-[max(2.75rem,env(safe-area-inset-top))]',
            inRound ? 'gap-2 pb-1 pt-2 md:bg-surface md:py-[clamp(0.25rem,2dvh-0.5rem,0.875rem)] md:!px-[max(1rem,calc((100%-44rem)/2))]' : 'pb-2 pt-3',
          )}>
            {inRound ? <IconButton icon="close" label="Close" onClick={leave} /> : <Wordmark size={28} />}
            {inRound && <HeaderEnergy />}
            {helpButton}
            {inRound && scoring && <Chip variant="coins" value={coins} className="max-md:hidden" />}
            {inRound && <Chip variant="streak" value={dayStreak} />}
          </header>
        )}
        {showNav && <MainNav />}
        <main
          id="main"
          tabIndex={-1}
          className={cx(
            'px-4 outline-none',
            showNav
              ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:col-start-2 lg:row-start-2 lg:mx-auto lg:w-full lg:max-w-6xl lg:px-8 lg:pb-8'
              : inRound ? 'pb-3 md:flex md:flex-col' : bare ? '' : 'pb-8',
          )}
        >
```
Import `cx`, `Banner`, `useOnline`. Add `settings` navigation through the existing `navigate`.

`MainNav.tsx`: keep the three items and the phone classes; on `lg` the nav becomes a full-height rail with the wordmark on top and Settings at the bottom:

```tsx
export default function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:left-1/2 md:right-auto md:w-full md:max-w-2xl md:-translate-x-1/2 lg:sticky lg:top-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:h-dvh lg:w-auto lg:max-w-none lg:translate-x-0 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-t-0 lg:px-0 lg:pb-0"
    >
      <div className="hidden px-6 py-5 lg:block">
        <Wordmark size={28} />
      </div>
      <ul className="flex justify-around lg:flex-1 lg:flex-col lg:justify-start lg:gap-1 lg:p-3">
        {ITEMS.map((item) => (
          <li key={item.to} className="flex-1 lg:flex-none">
            <NavItem {...item} />
          </li>
        ))}
        <li className="hidden lg:mt-auto lg:block">
          <NavItem to="/settings" label="Settings" icon="settings" />
        </li>
      </ul>
    </nav>
  );
}
```
where `NavItem` is the current `<NavLink>` block moved into a local component taking `{ to, label, icon }`.

- [ ] **Step 4: Run** `npx vitest run src/app` — expected PASS.

**Checkpoint (owner commits):** `feat(web): desktop rail, floating header and offline banner` — the files listed above.

---

### Task 5: "Not you?" players on a shared device

**Files:**
- Create: `src/services/players.ts`, `src/components/PlayerList.tsx`
- Modify: `src/config.ts` (`STORAGE_KEYS.PLAYERS: 'sabispell:players'`), `src/screens/OnboardingScreen.tsx`, `src/store/crossTab.ts`
- Test: `src/services/players.test.ts`, `src/screens/OnboardingScreen.test.tsx`

**Interfaces:**
- Consumes: `loadProfile(raw)` (Task 1).
- Produces: `listPlayers(): string[]` (saved names except the current one), `isNameTaken(name: string): boolean`, `switchPlayer(name: string): boolean`, `newPlayer(): boolean`, `<PlayerList onPicked={() => void} />` (renders nothing when the list is empty).

- [ ] **Step 1: Write the failing test** (`src/services/players.test.ts`)

```ts
import { beforeEach, expect, it, vi } from 'vitest';
import { useProfileStore } from '../store/profileStore';
import { isNameTaken, listPlayers, newPlayer, switchPlayer } from './players';

const profile = () => useProfileStore.getState();
beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  profile().reset();
  profile().completeOnboarding('Ada', 1200);
});

it('parks a player and brings them back with everything', () => {
  useProfileStore.setState({ xp: 700 });
  expect(newPlayer()).toBe(true);
  expect(profile()).toMatchObject({ hasOnboarded: false, username: '', xp: 0 });
  expect(listPlayers()).toEqual(['Ada']);
  expect(isNameTaken(' ada ')).toBe(true);
  profile().completeOnboarding('Bola', 1000);
  expect(profile().coins).toBe(0); // starter coins are once per device
  expect(switchPlayer('Ada')).toBe(true);
  expect(profile()).toMatchObject({ username: 'Ada', xp: 700, coins: 100 });
  expect(listPlayers()).toEqual(['Bola']);
});

it('never resets when the current player cannot be saved', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  expect(newPlayer()).toBe(false);
  expect(profile().username).toBe('Ada');
});

it('ignores an unknown name and corrupt storage', () => {
  expect(switchPlayer('Nobody')).toBe(false);
  localStorage.setItem('sabispell:players', '{oops');
  expect(listPlayers()).toEqual([]);
});
```

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

`src/services/players.ts`:

```ts
import { Config } from '../config';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';

type Saved = Record<string, unknown>;

const same = (a: string, b: string) =>
  a.trim().normalize('NFC').toLocaleLowerCase() === b.trim().normalize('NFC').toLocaleLowerCase();

function read(): Saved {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(Config.STORAGE_KEYS.PLAYERS) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Saved) : {};
  } catch {
    return {};
  }
}

/** Saves the current player beside the others. False means nothing may be overwritten. */
function park(saved: Saved): boolean {
  const p = useProfileStore.getState();
  if (!p.hasOnboarded) return true;
  try {
    // JSON drops the action functions.
    localStorage.setItem(Config.STORAGE_KEYS.PLAYERS, JSON.stringify({ ...saved, [p.username]: p }));
    return true;
  } catch {
    return false;
  }
}

export const listPlayers = (): string[] =>
  Object.keys(read()).filter((name) => !same(name, useProfileStore.getState().username));

export const isNameTaken = (name: string): boolean => listPlayers().some((other) => same(other, name));

export function switchPlayer(name: string): boolean {
  const saved = read();
  if (!Object.hasOwn(saved, name) || !park(saved)) return false;
  useProfileStore.getState().loadProfile(saved[name]);
  useGameStore.getState().startNewSession();
  return true;
}

export function newPlayer(): boolean {
  if (!park(read())) return false;
  useProfileStore.getState().reset();
  useGameStore.getState().startNewSession();
  return true;
}
```

`src/components/PlayerList.tsx`:

```tsx
import { listPlayers, switchPlayer } from '../services/players';
import Button from './ui/Button';

export default function PlayerList({ onPicked }: { onPicked(): void }) {
  const names = listPlayers();
  if (names.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {names.map((name) => (
        <li key={name}>
          <Button
            variant="secondary"
            className="w-full break-words"
            onClick={() => {
              if (switchPlayer(name)) onPicked();
            }}
          >
            {`Continue as ${name}`}
          </Button>
        </li>
      ))}
    </ul>
  );
}
```

`OnboardingScreen.tsx`:
- In `submit`, use `const problem = usernameError(name) || (isNameTaken(name) ? 'That name is already on this device. Pick it below.' : '');`
- After the `</form>`, inside `StickyActions`, add `<PlayerList onPicked={() => navigate('/dashboard')} />`.

`crossTab.ts`: a player switch in another tab must not let this tab's half-played round pay the new player. Inside `installCrossTabSync`, add and unsubscribe with the other listeners:

```ts
  const unsubscribe = useProfileStore.subscribe((now, before) => {
    if (now.username !== before.username) useGameStore.getState().startNewSession();
  });
```

- [ ] **Step 4: Add to `OnboardingScreen.test.tsx`** a case using the file's own render helper: put `{"Ada":{"username":"Ada","hasOnboarded":true}}` in `localStorage['sabispell:players']`, type `ada`, press Enter, expect the "already on this device" error; then click "Continue as Ada" and expect the text `dashboard`.

- [ ] **Step 5: Run** `npx vitest run src/services/players.test.ts src/screens/OnboardingScreen.test.tsx src/store` — expected PASS.

**Checkpoint (owner commits):** `feat(web): switch players on a shared device` — the files listed above.

---

### Task 6: Dashboard

Check frames `27:553`, `45:853`, `45:1332`, `60:1708`, `60:1861`, `62:2171`.

**Files:**
- Create: `src/screens/DashboardScreen.tsx`, `src/components/CollectionCard.tsx`
- Modify: `src/app/AppRoutes.tsx` (route `/dashboard`); tests that expect the h1 `Home` (`AppRoutes.test.tsx`, `focus.test.tsx`, `PlacementScreen.test.tsx`) now use `name: /^Hi, /`
- Test: `src/screens/DashboardScreen.test.tsx`

**Interfaces:**
- Consumes: `useEnergy`, `EnergyCountdown`, `streakStatus`, `endStreak`, `PlayerList`, `newPlayer`, `listPlayers`, `getTitleProgress`, `XPBar`, `Chip`, `EnergyPips`, `Modal`.
- Produces: `<CollectionCard id={CollectionId} />`, `<SoonCard name={string} note={string} badge?={'pro'} />` (both exported from `CollectionCard.tsx`; each renders an `<li>`).

- [ ] **Step 1: Write the failing test**

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { todayISO } from '../services/streak';
import { useProfileStore } from '../store/profileStore';
import { MemoryRouter } from '../test-router';
import DashboardScreen from './DashboardScreen';

const show = () =>
  render(
    <MemoryRouter>
      <DashboardScreen />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, username: 'Ada', coins: 120 });
});

it('greets a new player with a first round and no streak chip or Yoruba', () => {
  show();
  expect(screen.getByRole('heading', { level: 1, name: 'Hi, Ada!' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Start' })).toHaveAttribute('href', '/play/classic');
  expect(screen.queryByText(/Day streak/)).toBeNull();
  expect(screen.queryByText(/Yoruba/)).toBeNull();
});

it('shows progress to graduation and the exam link when unlocked', () => {
  useProfileStore.setState({ xp: 3000, word_history: { classic: Array.from({ length: 50 }, (_, i) => `w${i}`), yoruba: [] } });
  show();
  expect(screen.getByRole('link', { name: 'Take the Classic exam' })).toHaveAttribute('href', '/graduation/classic');
});

it('warns when the streak is at risk', () => {
  const yesterday = todayISO(new Date(Date.now() - 86_400_000));
  useProfileStore.setState({ xp: 10, daily_streak: 5, last_played_date: yesterday });
  show();
  expect(screen.getByText('Play today to keep your 5-day streak')).toBeInTheDocument();
});

it('tells once that the streak ended', () => {
  useProfileStore.setState({ xp: 10, daily_streak: 5, last_played_date: '2020-01-01' });
  show();
  expect(screen.getByRole('dialog', { name: 'Your streak ended' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Start a new streak' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(useProfileStore.getState()).toMatchObject({ daily_streak: 0, best_streak: 5 });
});

it('Not you? starts a new player and keeps the old one', () => {
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Not you?' }));
  fireEvent.click(screen.getByRole('button', { name: 'New player' }));
  expect(useProfileStore.getState().hasOnboarded).toBe(false);
  expect(localStorage.getItem('sabispell:players')).toContain('Ada');
});
```

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

`src/components/CollectionCard.tsx`:

```tsx
import { Link } from 'react-router';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { isGraduationUnlocked } from '../services/graduation';
import { useProfileStore } from '../store/profileStore';
import type { CollectionId } from '../types';
import Badge from './ui/Badge';
import Card from './ui/Card';
import Chip from './ui/Chip';

export function SoonCard({ name, note, badge }: { name: string; note: string; badge?: 'pro' }) {
  return (
    <Card as="li" className="flex flex-col items-start gap-1">
      <h2 className="text-lg font-extrabold text-muted">{`${name}: coming soon`}</h2>
      <p className="text-base text-muted">{note}</p>
      {badge && <Badge kind={badge} />}
    </Card>
  );
}

export function CollectionCard({ id }: { id: CollectionId }) {
  const c = COLLECTIONS[id];
  const skill = useProfileStore((s) => s.ssr[id]);
  const history = useProfileStore((s) => s.word_history[id]);
  const graduated = useProfileStore((s) => Boolean(s.graduations[id]));
  if (c.comingSoon) return <SoonCard name={c.name} note="We are recording native pronunciations." />;
  const ready = !graduated && isGraduationUnlocked(history);
  return (
    <Card as="li" className="relative flex flex-col items-start gap-2">
      <h2 className="text-xl font-extrabold">
        {/* Stretched link: the whole card starts the round. */}
        <Link to={`/play/${id}`} className="after:absolute after:inset-0 after:rounded-lg">
          {c.name}
        </Link>
      </h2>
      <p className="text-base text-muted">{c.description}</p>
      <div className="flex flex-wrap gap-2">
        <Chip variant="skill" value={<><span aria-hidden="true">Skill </span>{skill}</>} />
        <Chip variant="energy" value={`Cost ${c.energyCost}`} />
      </div>
      {ready ? (
        <Link
          to={`/graduation/${id}`}
          className="relative z-10 inline-flex min-h-11 items-center text-base font-bold text-brand-700 underline underline-offset-4"
        >
          {`Take the ${c.name} exam`}
        </Link>
      ) : (
        <p className="text-sm font-bold text-muted">
          {graduated ? 'Graduated' : `${history.length} of ${Config.GRADUATION_WORD_THRESHOLD} words to graduation`}
        </p>
      )}
    </Card>
  );
}
```

In `components/ui/Chip.tsx` widen the `value` prop to `ReactNode`. The chip then shows "Skill 1240" and screen readers hear "Skill level: 1240".

`src/screens/DashboardScreen.tsx`:

```tsx
import { useState } from 'react';
import { Link } from 'react-router';
import { CollectionCard } from '../components/CollectionCard';
import EnergyCountdown from '../components/EnergyCountdown';
import Mascot from '../components/Mascot';
import PlayerList from '../components/PlayerList';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Chip from '../components/ui/Chip';
import EnergyPips from '../components/ui/EnergyPips';
import Modal from '../components/ui/Modal';
import TextButton from '../components/ui/TextButton';
import XPBar from '../components/ui/XPBar';
import { COLLECTION_IDS, COLLECTIONS } from '../data/collections';
import { useEnergy } from '../hooks/useEnergy';
import { newPlayer } from '../services/players';
import { streakStatus, todayISO } from '../services/streak';
import { getTitleProgress } from '../services/titles';
import { useProfileStore } from '../store/profileStore';

export default function DashboardScreen() {
  const p = useProfileStore();
  const { energy, msToNext } = useEnergy();
  const [switching, setSwitching] = useState(false);
  const status = streakStatus(p.daily_streak, p.last_played_date, todayISO());
  const { title, nextTitle } = getTitleProgress(p.xp);
  const isNew = p.xp === 0 && p.answers_total === 0;

  return (
    <section className="flex flex-col gap-3 py-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="flex flex-col gap-3">
        {/* Right padding keeps clear of the floating Help and Settings buttons. */}
        <div className="pr-28 lg:pr-16">
          <h1 className="text-3xl font-extrabold break-words">{`Hi, ${p.username}!`}</h1>
          <p className="text-base text-muted">Ready to spell today?</p>
          <TextButton className="px-0 text-sm" onClick={() => setSwitching(true)}>
            Not you?
          </TextButton>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold">{title}</h2>
          {nextTitle && <p className="text-sm font-bold text-muted">{`Next: ${nextTitle}`}</p>}
        </div>
        <XPBar xp={p.xp} />
        <div className="flex flex-wrap gap-2">
          <Chip variant="coins" value={p.coins} />
          {status === 'safe' && <Chip variant="streak" value={p.daily_streak} />}
          {status === 'at-risk' && (
            <Chip variant="streak-risk" value={`Play today to keep your ${p.daily_streak}-day streak`} />
          )}
        </div>
        <Card className="flex flex-wrap items-center justify-between gap-2">
          <EnergyPips energy={energy} />
          <p className="text-sm font-bold">
            {msToNext > 0 ? <EnergyCountdown msToNext={msToNext} /> : 'Energy full'}
          </p>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        {isNew ? (
          <Card className="flex flex-col gap-3">
            <Mascot pose="happy" decorative size={112} className="self-center" />
            <h2 className="text-xl font-extrabold">Start your first round</h2>
            <p className="text-base text-muted">Try a Classic round. It only takes a minute.</p>
            <Link
              to="/play/classic"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-600 px-5 py-2 text-base font-extrabold text-white shadow-chunky"
            >
              Start
            </Link>
          </Card>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">Continue playing</h2>
            <ul className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
              {COLLECTION_IDS.filter((id) => !COLLECTIONS[id].comingSoon).map((id) => (
                <CollectionCard key={id} id={id} />
              ))}
            </ul>
          </>
        )}
      </div>

      <Modal open={status === 'broken'} title="Your streak ended" description="Start a new one today!" onSafeAction={p.endStreak}>
        <Mascot pose="sad" decorative size={96} className="self-center" />
        <Button onClick={p.endStreak}>Start a new streak</Button>
      </Modal>

      <Modal
        open={switching}
        title="Who is playing?"
        description="Everyone's progress stays on this device."
        onSafeAction={() => setSwitching(false)}
      >
        <PlayerList onPicked={() => setSwitching(false)} />
        {/* RequireOnboarded sends the fresh profile to onboarding. */}
        <Button onClick={() => void newPlayer()}>New player</Button>
        <Button variant="secondary" onClick={() => setSwitching(false)}>{`Stay as ${p.username}`}</Button>
      </Modal>
    </section>
  );
}
```

In `AppRoutes.tsx` use `<DashboardScreen />` for `/dashboard`.

- [ ] **Step 4: Run** `npx vitest run` — expected PASS.

**Checkpoint (owner commits):** `feat(web): dashboard with streak states and player switch` — the files listed above plus `web/src/components/ui/Chip.tsx`.

---

### Task 6a: Streak freeze

Check frames `60:1708` (freeze card under the at-risk chip) and `60:1861` ("Use a freeze (150 coins)").

**Rules** (addendum section 4: 150 coins, hold at most 2; the Pro weekly free freeze is not built):
- A *missed day* is a whole local day with no scored play, between `last_played_date` and today.
- One freeze covers one missed day. Held freezes are used **automatically**, on the next dashboard visit or the next scored answer, only when they cover **all** missed days. Otherwise none is used up.
- A covered gap moves `last_played_date` to yesterday. The streak number does not grow for frozen days; playing today continues it.
- If the player is exactly **one** freeze short, the "Streak ended" dialog sells that one (150 coins) and uses it together with any held ones.
- Clock rewind: a rewound date counts as no missed day, and `last_played_date` never moves backwards, so a freeze cannot be used twice or refunded. Trusted time needs the server.
- Freezes are part of the profile, so each player on the device has their own.

**Files:**
- Modify: `src/config.ts`, `src/services/streak.ts`, `src/store/profileStore.ts`, `src/screens/DashboardScreen.tsx`
- Test: `src/store/freeze.test.ts`, `src/screens/DashboardScreen.test.tsx`

**Interfaces:**
- Consumes: `streakStatus`, `endStreak`, `mergeProfile` (Task 1), `DashboardScreen` (Task 6).
- Produces: `Config.STREAK_FREEZE_PRICE = 150`, `Config.STREAK_FREEZE_MAX = 2`; `Profile.streak_freezes`; `missedDays(lastPlayed: string, today: string): number`; `dayBefore(iso: string): string`; `coverMissedDays(streak, lastPlayed, freezes, today): { lastPlayed: string; freezes: number }`; actions `buyFreeze(): boolean`, `applyFreezes(today?: string): boolean` (true when one was used), `rescueStreak(today?: string): boolean`.

- [ ] **Step 1: Write the failing test** (`src/store/freeze.test.ts`)

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { dayBefore, missedDays } from '../services/streak';
import { useProfileStore } from './profileStore';

const profile = () => useProfileStore.getState();
const seed = (values: Partial<ReturnType<typeof profile>>) =>
  useProfileStore.setState({ daily_streak: 5, last_played_date: '2026-12-10', coins: 400, ...values });

beforeEach(() => {
  localStorage.clear();
  profile().reset();
});

it('counts missed days', () => {
  expect(missedDays('2026-12-10', '2026-12-11')).toBe(0);
  expect(missedDays('2026-12-10', '2026-12-13')).toBe(2);
  expect(missedDays('2026-12-10', '2026-12-01')).toBe(0);
  expect(missedDays('', '2026-12-13')).toBe(0);
  expect(dayBefore('2027-01-01')).toBe('2026-12-31');
});

describe('buyFreeze', () => {
  it('takes 150 coins and holds at most 2', () => {
    seed({});
    expect([profile().buyFreeze(), profile().buyFreeze(), profile().buyFreeze()]).toEqual([true, true, false]);
    expect(profile()).toMatchObject({ coins: 100, streak_freezes: 2 });
  });

  it('refuses without enough coins and spends nothing', () => {
    seed({ coins: 149 });
    expect(profile().buyFreeze()).toBe(false);
    expect(profile()).toMatchObject({ coins: 149, streak_freezes: 0 });
  });
});

describe('using freezes', () => {
  it('covers one missed day and lets the streak continue', () => {
    seed({ streak_freezes: 2 });
    expect(profile().applyFreezes('2026-12-12')).toBe(true);
    expect(profile()).toMatchObject({ streak_freezes: 1, last_played_date: '2026-12-11', daily_streak: 5 });
    profile().recordPlay('2026-12-12');
    expect(profile().daily_streak).toBe(6);
  });

  it('recordPlay applies them by itself', () => {
    seed({ streak_freezes: 1 });
    profile().recordPlay('2026-12-12');
    expect(profile()).toMatchObject({ daily_streak: 6, streak_freezes: 0, last_played_date: '2026-12-12' });
  });

  it('keeps them when they cannot cover the whole gap', () => {
    seed({ streak_freezes: 1 });
    expect(profile().applyFreezes('2026-12-15')).toBe(false);
    expect(profile().streak_freezes).toBe(1);
  });

  it('is never used twice after a clock rewind', () => {
    seed({ streak_freezes: 2 });
    profile().applyFreezes('2026-12-12');
    profile().applyFreezes('2026-12-01');
    profile().applyFreezes('2026-12-12');
    expect(profile()).toMatchObject({ streak_freezes: 1, last_played_date: '2026-12-11' });
  });

  it('rescueStreak buys the one missing freeze, atomically', () => {
    seed({ coins: 149 });
    expect(profile().rescueStreak('2026-12-12')).toBe(false);
    seed({ streak_freezes: 1 });
    expect(profile().rescueStreak('2026-12-13')).toBe(true);
    expect(profile()).toMatchObject({ coins: 250, streak_freezes: 0, last_played_date: '2026-12-12', daily_streak: 5 });
    expect(profile().rescueStreak('2026-12-13')).toBe(false);
  });
});

it('drops an impossible stored count', () => {
  profile().loadProfile({ streak_freezes: 9 });
  expect(profile().streak_freezes).toBe(0);
});
```

Add to `DashboardScreen.test.tsx`:

```tsx
const daysAgo = (n: number) => todayISO(new Date(Date.now() - n * 86_400_000));

it('sells a freeze while the streak is at risk', () => {
  useProfileStore.setState({ xp: 10, daily_streak: 5, last_played_date: daysAgo(1), coins: 200 });
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Buy freeze · 150 coins' }));
  expect(useProfileStore.getState()).toMatchObject({ coins: 50, streak_freezes: 1 });
  expect(screen.getByText('You have 1 of 2.')).toBeInTheDocument();
});

it('uses a held freeze instead of showing the dialog', () => {
  useProfileStore.setState({ xp: 10, daily_streak: 5, last_played_date: daysAgo(2), streak_freezes: 1 });
  show();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(useProfileStore.getState().streak_freezes).toBe(0);
});

it('rescues an ended streak with a freeze', () => {
  useProfileStore.setState({ xp: 10, daily_streak: 5, last_played_date: daysAgo(2), coins: 200 });
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Use a freeze (150 coins)' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(useProfileStore.getState()).toMatchObject({ coins: 50, daily_streak: 5 });
});

it('Escape closes the dialog without ending the streak', () => {
  useProfileStore.setState({ xp: 10, daily_streak: 5, last_played_date: daysAgo(2) });
  show();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(useProfileStore.getState().daily_streak).toBe(5);
});
```

- [ ] **Step 2: Run** `npx vitest run src/store/freeze.test.ts src/screens/DashboardScreen.test.tsx` — expected FAIL.

- [ ] **Step 3: Implement**

`src/config.ts`: add `STREAK_FREEZE_PRICE: 150, STREAK_FREEZE_MAX: 2,`.

Append to `src/services/streak.ts`:

```ts
/** Whole days with no play between the last one and today. 0 for bad dates or a rewound clock. */
export function missedDays(lastPlayed: string, today: string): number {
  if (!isRealDate(lastPlayed) || !isRealDate(today)) return 0;
  return Math.max(0, dayNumber(today) - dayNumber(lastPlayed) - 1);
}

export function dayBefore(iso: string): string {
  return new Date((dayNumber(iso) - 1) * 86_400_000).toISOString().slice(0, 10);
}

/** Spends freezes only when they cover every missed day. */
export function coverMissedDays(streak: number, lastPlayed: string, freezes: number, today: string) {
  const missed = missedDays(lastPlayed, today);
  if (streak <= 0 || missed === 0 || missed > freezes) return { lastPlayed, freezes };
  return { lastPlayed: dayBefore(today), freezes: freezes - missed };
}
```

`src/store/profileStore.ts`:
- `Profile`: `streak_freezes: number;`; `createInitialProfile`: `streak_freezes: 0,`.
- In `mergeProfile`'s scalar filter, before the `typeof base === 'number'` line:
  `if (k === 'streak_freezes') return isNonNegInt(v) && v <= Config.STREAK_FREEZE_MAX;`
- `ProfileActions`: `buyFreeze(): boolean; applyFreezes(today?: string): boolean; rescueStreak(today?: string): boolean;`
- Replace `recordPlay` and add:

```ts
recordPlay: (today = todayISO()) =>
  set((s) => {
    const c = coverMissedDays(s.daily_streak, s.last_played_date, s.streak_freezes, today);
    const daily_streak = nextStreak(s.daily_streak, c.lastPlayed, today);
    return {
      daily_streak,
      streak_freezes: c.freezes,
      best_streak: Math.max(s.best_streak, daily_streak),
      // Keep the later date so a clock rewind cannot lower it and farm the streak.
      last_played_date: laterDate(c.lastPlayed, today),
    };
  }),

buyFreeze: () => {
  syncFromStorage();
  let ok = false;
  set((s) => {
    if (s.streak_freezes >= Config.STREAK_FREEZE_MAX || s.coins < Config.STREAK_FREEZE_PRICE) return {};
    ok = true;
    return { coins: s.coins - Config.STREAK_FREEZE_PRICE, streak_freezes: s.streak_freezes + 1 };
  });
  return ok;
},

applyFreezes: (today = todayISO()) => {
  syncFromStorage();
  let used = false;
  set((s) => {
    const c = coverMissedDays(s.daily_streak, s.last_played_date, s.streak_freezes, today);
    if (c.freezes === s.streak_freezes) return {};
    used = true;
    return { last_played_date: c.lastPlayed, streak_freezes: c.freezes };
  });
  return used;
},

rescueStreak: (today = todayISO()) => {
  syncFromStorage();
  let ok = false;
  set((s) => {
    const short = missedDays(s.last_played_date, today) - s.streak_freezes;
    if (s.daily_streak <= 0 || short !== 1 || s.coins < Config.STREAK_FREEZE_PRICE) return {};
    ok = true;
    return { coins: s.coins - Config.STREAK_FREEZE_PRICE, streak_freezes: 0, last_played_date: dayBefore(today) };
  });
  return ok;
},
```

`src/screens/DashboardScreen.tsx`:
- Imports: `useLayoutEffect`, `Config`, `useAnnounce`, `missedDays`.
- After `const [switching, setSwitching] = useState(false);`:

```tsx
const announce = useAnnounce();
const [dismissed, setDismissed] = useState(false);
const [problem, setProblem] = useState('');
// Before paint, so the "Streak ended" dialog never flashes when a held freeze covers the gap.
useLayoutEffect(() => {
  if (useProfileStore.getState().applyFreezes()) announce('Streak freeze used');
}, [announce]);
const canRescue = missedDays(p.last_played_date, todayISO()) - p.streak_freezes === 1;
const short = () => setProblem(`You need ${Config.STREAK_FREEZE_PRICE} coins. You have ${useProfileStore.getState().coins}.`);
```

- Directly after the chips `<div>`:

```tsx
{status === 'at-risk' && (
  <Card className="flex flex-col gap-2">
    <h2 className="text-lg font-extrabold">Streak freeze</h2>
    <p className="text-base text-muted">
      {`Protect your ${p.daily_streak}-day streak for ${Config.STREAK_FREEZE_PRICE} coins. A freeze covers one missed day.`}
    </p>
    <p className="text-sm font-bold text-muted">{`You have ${p.streak_freezes} of ${Config.STREAK_FREEZE_MAX}.`}</p>
    {p.streak_freezes < Config.STREAK_FREEZE_MAX && (
      <Button variant="secondary" onClick={() => (p.buyFreeze() ? (setProblem(''), announce('Freeze bought')) : short())}>
        {`Buy freeze · ${Config.STREAK_FREEZE_PRICE} coins`}
      </Button>
    )}
    {problem && (
      <p role="alert" className="text-base font-bold text-danger-text">
        {problem}
      </p>
    )}
  </Card>
)}
```

- Replace the "Your streak ended" modal (Esc now only closes it, so a paid rescue is not thrown away by accident):

```tsx
<Modal
  open={status === 'broken' && !dismissed}
  title="Your streak ended"
  description="Start a new one today!"
  onSafeAction={() => setDismissed(true)}
>
  <Mascot pose="sad" decorative size={96} className="self-center" />
  <Button onClick={p.endStreak}>Start a new streak</Button>
  {canRescue && (
    <Button variant="secondary" onClick={() => (p.rescueStreak() ? announce('Streak saved') : short())}>
      {`Use a freeze (${Config.STREAK_FREEZE_PRICE} coins)`}
    </Button>
  )}
  {canRescue && problem && (
    <p role="alert" className="text-base font-bold text-danger-text">
      {problem}
    </p>
  )}
</Modal>
```

- [ ] **Step 4: Run** `npx vitest run` — expected PASS.

**Checkpoint (owner commits):** `feat(web): streak freeze` — `web/src/config.ts`, `web/src/services/streak.ts`, `web/src/store/profileStore.ts`, `web/src/store/freeze.test.ts`, `web/src/screens/DashboardScreen.tsx`, `web/src/screens/DashboardScreen.test.tsx`

---

### Task 7: Collection picker

Check frames `23:292`, `45:999`.

**Files:**
- Create: `src/screens/CollectionsScreen.tsx`
- Modify: `src/app/AppRoutes.tsx` (remove `CollectionLinks`, its `Link` import)
- Tests to update: every `name: 'Collections'` **heading** query becomes `name: 'Choose a collection'` (`Shell`, `AppRoutes`, `focus`, `leaveGuard`, `yorubaHold`, `PlacementScreen`, `RoundScreen` tests; nav link queries keep `Collections`). `name: 'Play Classic'` / `'Play Yoruba'` link queries become `name: 'Classic'` / `'Yoruba'`. In `focus.test.tsx` keep the click on the nav link named `Collections`.

**Interfaces:**
- Consumes: `CollectionCard`, `SoonCard` (Task 6), `useEnergy`.

- [ ] **Step 1: Update the tests** as above and add to `yorubaHold.test.tsx`'s list test:

```ts
    for (const name of ['Igbo', 'Hausa', 'Exam prep']) {
      expect(screen.getByRole('heading', { name: `${name}: coming soon` })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: /Unlock/ })).toBeNull();
```

- [ ] **Step 2: Run** `npx vitest run src/app` — expected FAIL.

- [ ] **Step 3: Implement** `src/screens/CollectionsScreen.tsx`:

```tsx
import { CollectionCard, SoonCard } from '../components/CollectionCard';
import Chip from '../components/ui/Chip';
import { COLLECTION_IDS } from '../data/collections';
import { useEnergy } from '../hooks/useEnergy';
import { Config } from '../config';
import { useProfileStore } from '../store/profileStore';

export default function CollectionsScreen() {
  const coins = useProfileStore((s) => s.coins);
  const streak = useProfileStore((s) => s.daily_streak);
  const { energy } = useEnergy();
  return (
    <section className="flex flex-col gap-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-extrabold">Choose a collection</h1>
        <div className="flex flex-wrap gap-2">
          <Chip variant="coins" value={coins} />
          {streak > 0 && <Chip variant="streak" value={streak} />}
          <Chip variant="energy" value={`${energy}/${Config.ENERGY_CAP}`} />
        </div>
      </div>
      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {COLLECTION_IDS.map((id) => (
          <CollectionCard key={id} id={id} />
        ))}
        <SoonCard name="Igbo" note="A new language collection." />
        <SoonCard name="Hausa" note="A new language collection." />
        <SoonCard name="Exam prep" note="Words for school exams." badge="pro" />
      </ul>
    </section>
  );
}
```

Route: `<Route path="/collections" element={<CollectionsScreen />} />`.

- [ ] **Step 4: Run** `npx vitest run` — expected PASS. `yorubaHold`'s "not as a link or button" assertions must still hold.

**Checkpoint (owner commits):** `feat(web): collection picker` — `web/src/screens/CollectionsScreen.tsx`, `web/src/app/AppRoutes.tsx` and the updated tests.

---

### Task 8: Profile and Settings screens

Check frames `27:688`, `45:1105`.

**Files:**
- Create: `src/screens/ProfileScreen.tsx`
- Modify: `src/app/AppRoutes.tsx`, `src/screens/SettingsScreen.tsx` (heading row gets `pr-16` for the Help button)
- Delete: `src/app/PlaceholderScreen.tsx` once `/graduation` no longer uses it (in this task, point `/graduation` to `<Navigate to="/profile" replace />` and remove the `['/graduation', 'Graduation']` row from `AppRoutes.test.tsx`)
- Test: `src/screens/ProfileScreen.test.tsx`

**Interfaces:**
- Consumes: stats fields (Task 1), `formatDate`, `getRank`, `getXPTitle`.
- Produces: certificate links to `/certificate/:collectionId`.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { useProfileStore } from '../store/profileStore';
import { MemoryRouter } from '../test-router';
import ProfileScreen from './ProfileScreen';

const show = () =>
  render(
    <MemoryRouter>
      <ProfileScreen />
    </MemoryRouter>,
  );
const stat = (label: string) => screen.getByText(label).parentElement!.textContent;

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, username: 'Ada', ssr: { classic: 1240, yoruba: 100 } });
});

it('shows empty stats and no held collection', () => {
  show();
  expect(screen.getByRole('heading', { level: 1, name: 'Ada' })).toBeInTheDocument();
  expect(stat('Accuracy')).toContain('–');
  expect(screen.getByText('Rank: Wordsmith')).toBeInTheDocument();
  expect(screen.queryByText('Yoruba')).toBeNull();
  expect(screen.getByText(/No graduations yet/)).toBeInTheDocument();
});

it('shows stats and a certificate link', () => {
  useProfileStore.setState({
    answers_total: 8,
    answers_correct: 7,
    daily_streak: 3,
    best_streak: 12,
    word_history: { classic: ['a', 'b'], yoruba: [] },
    graduations: { classic: '2026-10-12' },
  });
  show();
  expect(stat('Words learned')).toContain('2');
  expect(stat('Accuracy')).toContain('88%');
  expect(stat('Best streak')).toContain('12');
  expect(screen.getByRole('link', { name: /Classic collection/ })).toHaveAttribute('href', '/certificate/classic');
  expect(screen.getByText('Graduated 12 Oct 2026')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

```tsx
import { Link } from 'react-router';
import Mascot from '../components/Mascot';
import Card from '../components/ui/Card';
import Chip from '../components/ui/Chip';
import Icon from '../components/ui/Icon';
import { COLLECTION_IDS, COLLECTIONS } from '../data/collections';
import { formatDate } from '../services/dates';
import { getRank, getXPTitle } from '../services/titles';
import { useProfileStore } from '../store/profileStore';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="flex flex-col-reverse items-center px-2 text-center">
      <p className="text-sm font-bold text-muted">{label}</p>
      <p className="text-3xl font-extrabold text-brand-700">{value}</p>
    </Card>
  );
}

const PILL = 'rounded-full border-2 border-gold-400 bg-gold-100 px-4 py-1 text-base font-extrabold';

export default function ProfileScreen() {
  const p = useProfileStore();
  const open = COLLECTION_IDS.filter((id) => !COLLECTIONS[id].comingSoon);
  const learned = COLLECTION_IDS.reduce((n, id) => n + p.word_history[id].length, 0);
  const accuracy = p.answers_total ? `${Math.round((p.answers_correct / p.answers_total) * 100)}%` : '–';
  const earned = COLLECTION_IDS.filter((id) => p.graduations[id]);
  return (
    <section className="grid grid-cols-1 gap-3 py-3 lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="flex flex-col items-center gap-2 px-14 text-center">
        <Mascot decorative size={96} />
        <h1 className="text-3xl font-extrabold break-all">{p.username}</h1>
        <div className="flex flex-wrap justify-center gap-2">
          <p className={PILL}>{getXPTitle(p.xp)}</p>
          <p className={PILL}>{`Rank: ${getRank(Math.max(...open.map((id) => p.ssr[id])))}`}</p>
        </div>
      </div>
      {/* Figma desktop: the three numbers span both columns, above the player. */}
      <div className="grid grid-cols-3 gap-2 lg:order-first lg:col-span-2">
        <Stat label="Words learned" value={learned} />
        <Stat label="Accuracy" value={accuracy} />
        <Stat label="Best streak" value={Math.max(p.best_streak, p.daily_streak)} />
      </div>
      <div className="flex flex-col gap-3">
        <Card as="section">
          <h2 className="text-lg font-extrabold">Skill level by collection</h2>
          <p className="text-sm text-muted">Rises when you spell harder words.</p>
          <ul className="mt-2 flex flex-col gap-2">
            {open.map((id) => (
              <li key={id} className="flex items-center justify-between gap-2 text-base font-bold">
                {COLLECTIONS[id].name}
                <Chip variant="skill" value={<><span aria-hidden="true">Skill </span>{p.ssr[id]}</>} />
              </li>
            ))}
          </ul>
        </Card>
        <Card as="section">
          <h2 className="text-lg font-extrabold">Graduations</h2>
          {earned.length === 0 ? (
            <p className="text-base text-muted">No graduations yet. Spell 50 different words in a collection to unlock its exam.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {earned.map((id) => (
                <li key={id}>
                  <Link to={`/certificate/${id}`} className="flex min-h-11 items-center gap-3 rounded-lg">
                    <Icon name="star" size={28} className="text-gold-600" />
                    <span>
                      <span className="block text-base font-extrabold">{`${COLLECTIONS[id].name} collection`}</span>
                      <span className="block text-sm text-muted">{`Graduated ${formatDate(p.graduations[id]!)}`}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}
```

Note: the DOM order is name, stats, cards; `lg:order-first` only moves the stats visually on desktop, and they are not focusable, so tab order is unaffected. In `SettingsScreen.tsx` change the h1 classes to `mb-3 min-h-11 pr-16 text-3xl font-extrabold`.

- [ ] **Step 4: Run** `npx vitest run` — expected PASS.

**Checkpoint (owner commits):** `feat(web): profile screen` — the files listed above.

---

### Task 8a: Settings rows "How to play" and "About skill level"

Check frame `42:807`.

**Files:**
- Create: `src/components/HelpDialog.tsx`, `src/components/SettingsRow.tsx`
- Modify: `src/app/Shell.tsx`, `src/screens/SettingsScreen.tsx`
- Test: `src/screens/SettingsScreen.test.tsx`

**Interfaces:**
- Produces: `<HelpDialog open onClose returnFocusRef? />`; `<SettingsRow label note? onClick ref? />`.

- [ ] **Step 1: Write the failing test**

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { useProfileStore } from '../store/profileStore';
import { MemoryRouter } from '../test-router';
import SettingsScreen from './SettingsScreen';

const show = () =>
  render(
    <MemoryRouter>
      <SettingsScreen />
    </MemoryRouter>,
  );
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, username: 'Ada' });
});

it('opens How to play and closes it', () => {
  show();
  click('How to play');
  expect(screen.getByRole('dialog', { name: 'How to play' })).toBeInTheDocument();
  click('Got it');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('explains Skill level and lists the ranks', () => {
  show();
  click(/^About skill level/);
  const dialog = screen.getByRole('dialog', { name: 'About skill level' });
  expect(dialog).toHaveTextContent('Grandmaster: 1800 to 2000');
  expect(dialog).not.toHaveTextContent('SSR');
});
```

- [ ] **Step 2: Run** `npx vitest run src/screens/SettingsScreen.test.tsx` — expected FAIL.

- [ ] **Step 3: Implement**

`src/components/HelpDialog.tsx` (the dialog moved out of `Shell.tsx`, same copy):

```tsx
import type { RefObject } from 'react';
import Button from './ui/Button';
import Modal from './ui/Modal';

export default function HelpDialog({
  open,
  onClose,
  returnFocusRef,
}: {
  open: boolean;
  onClose(): void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  return (
    <Modal
      open={open}
      title="How to play"
      description="Listen to the word, then spell it with the on-screen keys. Replay the sound any time."
      onSafeAction={onClose}
      returnFocusRef={returnFocusRef}
    >
      <ul className="list-disc space-y-1 pl-5 text-base">
        <li>A hint costs coins.</li>
        <li>Wrong answers pay no XP or coins.</li>
        <li>Energy refills over time.</li>
        <li>Your Skill level grows as you play.</li>
      </ul>
      <Button onClick={onClose}>Got it</Button>
    </Modal>
  );
}
```

In `Shell.tsx` replace the whole `<Modal ...>...</Modal>` with `<HelpDialog open={helpOpen} onClose={close} returnFocusRef={helpRef} />` and drop the unused `Modal` and `Button` imports.

`src/components/SettingsRow.tsx`:

```tsx
import type { Ref } from 'react';

export default function SettingsRow({
  label,
  note,
  onClick,
  ref,
}: {
  label: string;
  note?: string;
  onClick(): void;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 text-left"
    >
      <span>
        <span className="block text-base font-bold">{label}</span>
        {note && <span className="block text-sm text-muted">{note}</span>}
      </span>
      <span aria-hidden="true" className="text-2xl text-muted">›</span>
    </button>
  );
}
```

`src/screens/SettingsScreen.tsx`:

```tsx
import { useState } from 'react';
import HelpDialog from '../components/HelpDialog';
import PlaySettings from '../components/PlaySettings';
import SettingsRow from '../components/SettingsRow';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Config } from '../config';

const SKILL_NOTE = 'Your skill level goes up when you spell harder words.';

export default function SettingsScreen() {
  const [open, setOpen] = useState<'help' | 'skill' | null>(null);
  const close = () => setOpen(null);
  return (
    <section className="mx-auto flex max-w-xl flex-col gap-3 py-4">
      <h1 className="min-h-11 pr-16 text-3xl font-extrabold">Settings</h1>
      <PlaySettings />
      <SettingsRow label="How to play" onClick={() => setOpen('help')} />
      <SettingsRow label="About skill level" note={SKILL_NOTE} onClick={() => setOpen('skill')} />
      <HelpDialog open={open === 'help'} onClose={close} />
      <Modal open={open === 'skill'} title="About skill level" description={SKILL_NOTE} onSafeAction={close}>
        <p className="text-base">It runs from {Config.SSR_MIN} to {Config.SSR_MAX}. Each band is a rank:</p>
        <ul className="list-disc pl-5 text-base">
          {Config.RANKS.map((rank, i) => (
            <li key={rank.name}>
              {`${rank.name}: ${rank.minSkill} to ${Config.RANKS[i + 1] ? Config.RANKS[i + 1].minSkill - 1 : Config.SSR_MAX}`}
            </li>
          ))}
        </ul>
        <Button onClick={close}>Got it</Button>
      </Modal>
    </section>
  );
}
```

- [ ] **Step 4: Run** `npx vitest run` — expected PASS (the Shell Help tests still hold).

**Checkpoint (owner commits):** `feat(web): How to play and About skill level in Settings` — `web/src/components/HelpDialog.tsx`, `web/src/components/SettingsRow.tsx`, `web/src/app/Shell.tsx`, `web/src/screens/SettingsScreen.tsx`, `web/src/screens/SettingsScreen.test.tsx`

---

### Task 8b: Change username

Check frames `58:1470` (row, first in the Settings list) and `42:807`.

**Rules:** the name passes `usernameError` and is not used by another saved player on this device (case ignored). The player keeps all progress. Their old saved entry is removed, so the list never shows both names. Free, no limit. Past certificates show the new name.

**Files:**
- Modify: `src/services/players.ts`, `src/store/profileStore.ts`, `src/screens/SettingsScreen.tsx`
- Test: `src/services/players.test.ts`, `src/screens/SettingsScreen.test.tsx`

**Interfaces:**
- Consumes: `usernameError`, `isNameTaken`, `listPlayers`, `switchPlayer`, `newPlayer` (Task 5), `UsernameInput`, `SettingsRow` (Task 8a).
- Produces: action `renameUser(name: string): void`; `renamePlayer(name: string): string` (empty string on success, otherwise the message to show).

- [ ] **Step 1: Write the failing tests.** Add to `players.test.ts` (and `renamePlayer` to its import):

```ts
it('renames the current player without leaving the old entry behind', () => {
  useProfileStore.setState({ xp: 700 });
  newPlayer();
  profile().completeOnboarding('Bola', 1000);
  switchPlayer('Ada'); // Ada now has a stored copy and is current
  expect(renamePlayer(' Adaeze ')).toBe('');
  expect(profile()).toMatchObject({ username: 'Adaeze', xp: 700 });
  expect(listPlayers()).toEqual(['Bola']);
  expect(localStorage.getItem('sabispell:players')).not.toContain('"Ada"');
});

it('refuses an invalid name or one another player has', () => {
  newPlayer();
  profile().completeOnboarding('Bola', 1000);
  expect(renamePlayer('ADA')).toBe('That name is already on this device.');
  expect(renamePlayer('a')).toBe('Use 2 to 20 characters.');
  expect(profile().username).toBe('Bola');
  expect(renamePlayer('bola')).toBe(''); // only the capital letter changes
});
```

Add to `SettingsScreen.test.tsx`:

```tsx
it('changes the username', () => {
  show();
  click('Change username');
  const field = screen.getByLabelText('New username');
  fireEvent.change(field, { target: { value: 'a' } });
  click('Save');
  expect(screen.getByRole('alert')).toHaveTextContent('Use 2 to 20 characters.');
  fireEvent.change(field, { target: { value: 'Adaeze' } });
  click('Save');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(useProfileStore.getState().username).toBe('Adaeze');
});
```

- [ ] **Step 2: Run** `npx vitest run src/services/players.test.ts src/screens/SettingsScreen.test.tsx` — expected FAIL.

- [ ] **Step 3: Implement**

`profileStore.ts`: add `renameUser(name: string): void;` to `ProfileActions` and `renameUser: (name) => set({ username: name }),`. It must be an action: a direct `useProfileStore.setState` skips the other-tab reload.

Append to `src/services/players.ts` (import `usernameError` from `./username`):

```ts
/** Empty string means renamed; otherwise the reason it was not. */
export function renamePlayer(next: string): string {
  const name = next.trim().normalize('NFC');
  const problem = usernameError(name) || (isNameTaken(name) ? 'That name is already on this device.' : '');
  if (problem) return problem;
  const old = useProfileStore.getState().username;
  // The current player may have a stored copy from an earlier switch: drop it, or the old name stays listed.
  const others = Object.fromEntries(Object.entries(read()).filter(([key]) => !same(key, old)));
  try {
    localStorage.setItem(Config.STORAGE_KEYS.PLAYERS, JSON.stringify(others));
  } catch {
    return 'Could not save on this device.';
  }
  useProfileStore.getState().renameUser(name);
  return '';
}
```

`SettingsScreen.tsx`: add `'name'` to the `open` union, import `UsernameInput`, `renamePlayer` and `useProfileStore`, then:

```tsx
const username = useProfileStore((s) => s.username);
const [name, setName] = useState('');
const [error, setError] = useState('');
const editName = () => {
  setName(username);
  setError('');
  setOpen('name');
};
const save = (e: FormEvent) => {
  e.preventDefault();
  const problem = renamePlayer(name);
  setError(problem);
  if (!problem) close();
};
```

As the first row, above `<PlaySettings />`: `<SettingsRow label="Change username" onClick={editName} />`, and with the other dialogs:

```tsx
<Modal open={open === 'name'} title="Change username" onSafeAction={close}>
  <form onSubmit={save} noValidate className="flex flex-col gap-3">
    <UsernameInput
      label="New username"
      value={name}
      onChange={(value) => {
        setName(value);
        setError('');
      }}
      error={error || undefined}
    />
    <Button type="submit">Save</Button>
    <Button variant="secondary" onClick={close}>
      Cancel
    </Button>
  </form>
</Modal>
```
(`FormEvent` is a type import from `react`.)

Note: the Task 5 `crossTab` rule treats a changed username as a different player, so a rename in one tab also drops a half-played round in another tab. Accepted.

- [ ] **Step 4: Run** `npx vitest run` — expected PASS.

**Checkpoint (owner commits):** `feat(web): change username` — `web/src/services/players.ts`, `web/src/services/players.test.ts`, `web/src/store/profileStore.ts`, `web/src/screens/SettingsScreen.tsx`, `web/src/screens/SettingsScreen.test.tsx`

---

### Task 9: Graduation exam

Check frames `27:791`, `60:2486` (ignore its energy pips: the exam is free), `60:2624`.

**Files:**
- Create: `src/services/exam.ts`, `src/store/examActions.ts`, `src/screens/GraduationExamScreen.tsx`
- Modify: `src/app/AppRoutes.tsx`
- Test: `src/store/examActions.test.ts`, `src/screens/GraduationExamScreen.test.tsx`

**Interfaces:**
- Consumes: `completeGraduationExam`, `updateMissed`, `recordPlay`, `recordAnswerStat`, `cooldownRemainingMs`, `isGraduationUnlocked`, `SpellingPad`, `useWordAudio`, `useLeaveGuard`.
- Produces: `drawExam(words: Word[], count: number, rng?: () => number): Word[]`; `finishExam(collection: CollectionId, answers: ExamAnswer[], now?: number, today?: string): GraduationResult | null` with `ExamAnswer = { wordId: string; correct: boolean }`; route `/graduation/:collectionId`; on pass navigates to `/certificate/:collectionId` with `state: { fresh: true, newTitle: string }` (`newTitle` empty when no promotion).

- [ ] **Step 1: Write the failing tests**

`src/store/examActions.test.ts`:

```ts
import { beforeEach, expect, it } from 'vitest';
import { drawExam } from '../services/exam';
import { COLLECTIONS } from '../data/collections';
import { finishExam } from './examActions';
import { useProfileStore } from './profileStore';

const profile = () => useProfileStore.getState();
const answers = (right: number) =>
  Array.from({ length: 20 }, (_, i) => ({ wordId: `w${i}`, correct: i < right }));

beforeEach(() => {
  localStorage.clear();
  profile().reset();
  useProfileStore.setState({ word_history: { classic: Array.from({ length: 50 }, (_, i) => `h${i}`), yoruba: [] } });
});

it('draws distinct words', () => {
  const words = drawExam(COLLECTIONS.classic.words, 20);
  expect(new Set(words.map((w) => w.id)).size).toBe(20);
});

it('passes at 15 of 20, pays once and records the misses', () => {
  expect(finishExam('classic', answers(15), 1000, '2026-12-25')).toMatchObject({ passed: true });
  expect(profile()).toMatchObject({ xp: 1000, coins: 400, answers_total: 20, answers_correct: 15 });
  expect(profile().graduations.classic).toBe('2026-12-25');
  expect(profile().missed_words.classic).toHaveLength(5);
});

it('fails below 15 and starts the cooldown', () => {
  expect(finishExam('classic', answers(14), 1000, '2026-12-25')).toMatchObject({ passed: false });
  expect(profile().graduation_fail_ts.classic).toBe(1000);
});
```

`src/screens/GraduationExamScreen.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import { MemoryRouter } from '../test-router';

const open = () =>
  render(
    <MemoryRouter initialEntries={['/graduation/classic']}>
      <AppRoutes />
    </MemoryRouter>,
  );
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const unlock = () =>
  useProfileStore.setState({ word_history: { classic: Array.from({ length: 50 }, (_, i) => `h${i}`), yoruba: [] } });

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, username: 'Ada' });
  useSettingsStore.setState({ accessibleInput: false, wordTimer: false });
});

it('is locked below 50 words', () => {
  open();
  expect(screen.getByRole('heading', { level: 1, name: 'Exam locked' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Start exam' })).toBeNull();
});

it('leaving ends the exam as a fail with a cooldown', () => {
  unlock();
  open();
  click('Start exam');
  expect(screen.getByText('Exam: word 1 of 20, need 75% to pass')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull();
  click('Close');
  click('Leave exam');
  expect(useProfileStore.getState().graduation_fail_ts.classic).toBeTypeOf('number');
  expect(useProfileStore.getState().energy).toBe(5);
});

it('shows the wait after a fail', () => {
  unlock();
  useProfileStore.setState({ graduation_fail_ts: { classic: Date.now() } });
  open();
  expect(screen.getByRole('heading', { level: 1, name: 'Not this time' })).toBeInTheDocument();
  expect(screen.getByText('Try again in 24 hours.')).toBeInTheDocument();
});

it('redirects the held collection', () => {
  render(
    <MemoryRouter initialEntries={['/graduation/yoruba']}>
      <AppRoutes />
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { level: 1, name: 'Choose a collection' })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** them — expected FAIL.

- [ ] **Step 3: Implement**

`src/services/exam.ts`:

```ts
import type { Word } from '../types';

/** `count` distinct words in random order. */
export function drawExam(words: Word[], count: number, rng: () => number = Math.random): Word[] {
  const pool = [...words];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
```

`src/store/examActions.ts`:

```ts
import type { GraduationResult } from '../services/graduation';
import { todayISO } from '../services/streak';
import type { CollectionId } from '../types';
import { useProfileStore } from './profileStore';

export interface ExamAnswer {
  wordId: string;
  correct: boolean;
}

/** Words not in `answers` (left early) count as wrong: the score is out of the full exam. */
export function finishExam(
  collection: CollectionId,
  answers: ExamAnswer[],
  now = Date.now(),
  today = todayISO(),
): GraduationResult | null {
  const p = useProfileStore.getState();
  for (const a of answers) {
    p.updateMissed(collection, a.wordId, !a.correct);
    p.recordAnswerStat(a.correct);
  }
  if (answers.length > 0) p.recordPlay(today);
  return p.completeGraduationExam(collection, answers.filter((a) => a.correct).length, now, today);
}
```

`src/screens/GraduationExamScreen.tsx`:

```tsx
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import Mascot, { type MascotPose } from '../components/Mascot';
import SpellingPad from '../components/round/SpellingPad';
import StickyActions from '../components/StickyActions';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import IconButton from '../components/ui/IconButton';
import Modal from '../components/ui/Modal';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { useAnnounce } from '../hooks/useAnnounce';
import { useLeaveGuard } from '../hooks/useLeaveGuard';
import { useWordAudio } from '../hooks/useWordAudio';
import { isDialogOpen } from '../lib/dialog';
import { progressStyle } from '../lib/progress';
import { drawExam } from '../services/exam';
import { cooldownRemainingMs, isGraduationUnlocked } from '../services/graduation';
import { isSameSpelling } from '../services/letters';
import { getXPTitle } from '../services/titles';
import { stopWord } from '../services/wordAudio';
import { finishExam, type ExamAnswer } from '../store/examActions';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import type { CollectionId, Word } from '../types';

const LINK = 'inline-flex min-h-12 items-center justify-center rounded-lg px-5 py-2 text-base font-extrabold';
const PRIMARY = `${LINK} bg-brand-600 text-white shadow-chunky`;
const SECONDARY = `${LINK} border-2 border-border-strong bg-surface text-brand-700`;
const PASS = Math.round(Config.GRADUATION_PASS_PERCENT * 100);
const SCREEN = 'mx-auto flex min-h-dvh w-full flex-col pt-[max(0.75rem,env(safe-area-inset-top))] text-center';

function Notice({ pose, title, text, children }: { pose: MascotPose; title: string; text: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section className={`${SCREEN} max-w-md items-center gap-3`}>
      <Mascot pose={pose} decorative size={192} className="mt-8 size-[clamp(6rem,30dvh,12rem)]" />
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold">
        {title}
      </h1>
      <p className="text-lg text-muted">{text}</p>
      {children}
    </section>
  );
}

export default function GraduationExamScreen({ collection }: { collection: CollectionId }) {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const { name, words } = COLLECTIONS[collection];
  const history = useProfileStore((s) => s.word_history[collection]);
  const graduated = useProfileStore((s) => Boolean(s.graduations[collection]));
  const failTs = useProfileStore((s) => s.graduation_fail_ts[collection]);
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const timed = useSettingsStore((s) => s.wordTimer);
  const { failed: audioFailed, play } = useWordAudio();
  const [exam, setExam] = useState<Word[]>([]);
  const [answers, setAnswers] = useState<ExamAnswer[]>([]);
  const [value, setValue] = useState('');
  const [timedOut, setTimedOut] = useState(false);
  const [seconds, setSeconds] = useState<number>(Config.TIME_PER_WORD_SEC);
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState<'passed' | 'failed' | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const word = exam[answers.length];
  const running = exam.length > 0 && !done && word !== undefined;
  const allowLeave = useLeaveGuard(
    () => running,
    () => setLeaving(true),
  );

  useEffect(() => {
    if (running && !accessible) headingRef.current?.focus();
  }, [running, word?.id, accessible]);

  // Play straight from the click or key handler: iOS blocks audio started anywhere else.
  const speak = (next: Word) => {
    setValue('');
    setSeconds(Config.TIME_PER_WORD_SEC);
    void play(next, true);
  };
  const start = () => {
    const drawn = drawExam(words, Config.GRADUATION_EXAM_WORDS);
    setExam(drawn);
    speak(drawn[0]);
  };
  const end = (given: ExamAnswer[]) => {
    stopWord();
    const before = getXPTitle(useProfileStore.getState().xp);
    const result = finishExam(collection, given);
    setDone(result?.passed ? 'passed' : 'failed');
    const after = getXPTitle(useProfileStore.getState().xp);
    return { passed: Boolean(result?.passed), newTitle: after === before ? '' : after };
  };
  const submit = (fromTimer = false) => {
    if (!word) return;
    const given = [...answers, { wordId: word.id, correct: isSameSpelling(value, word.text) }];
    setAnswers(given);
    if (given.length === exam.length) {
      allowLeave();
      const { passed, newTitle } = end(given);
      if (passed) navigate(`/certificate/${collection}`, { replace: true, state: { fresh: true, newTitle } });
      return;
    }
    if (fromTimer) {
      stopWord();
      setTimedOut(true); // the next word needs a tap before it can play
      announce("Time's up");
      return;
    }
    announce('Answer saved');
    speak(exam[given.length]);
  };

  // The interval reads the newest submit, so it sees what has been typed.
  const latestSubmit = useRef(submit);
  useLayoutEffect(() => {
    latestSubmit.current = submit;
  });
  const ticking = running && timed && !timedOut && !audioFailed;
  useEffect(() => {
    if (!ticking) return;
    let left = seconds; // carries on after a pause
    const id = setInterval(() => {
      if (document.hidden || isDialogOpen()) return;
      left -= 1;
      setSeconds(left);
      if (left === 10) announce('10 seconds left');
      if (left === 0) latestSubmit.current(true);
    }, 1000);
    return () => clearInterval(id);
  }, [ticking, word?.id]);

  const back = (
    <Link to="/profile" className={SECONDARY}>
      Back to profile
    </Link>
  );

  if (!running && !done) {
    if (graduated) return <Navigate to={`/certificate/${collection}`} replace />;
    const wait = cooldownRemainingMs(failTs, Date.now());
    if (wait > 0) {
      const hours = Math.ceil(wait / 3_600_000);
      return (
        <Notice pose="sad" title="Not this time" text={`Try again in ${hours} ${hours === 1 ? 'hour' : 'hours'}.`}>
          <StickyActions>
            <Link to={`/play/${collection}?practise=1`} className={PRIMARY}>
              Practise missed words
            </Link>
            {back}
          </StickyActions>
        </Notice>
      );
    }
    if (!isGraduationUnlocked(history)) {
      const more = Config.GRADUATION_WORD_THRESHOLD - history.length;
      return (
        <Notice pose="standard" title="Exam locked" text={`Spell ${more} more different ${name} words to unlock it.`}>
          <StickyActions>
            <Link to={`/play/${collection}`} className={PRIMARY}>
              Play a round
            </Link>
            {back}
          </StickyActions>
        </Notice>
      );
    }
    return (
      <Notice pose="graduation" title="You are ready to graduate" text={`Pass the ${name} exam to earn your certificate.`}>
        <div className="grid w-full grid-cols-2 gap-3">
          <Card>
            <p className="text-3xl font-extrabold text-brand-700">{Config.GRADUATION_EXAM_WORDS}</p>
            <p className="text-sm font-bold text-muted">words</p>
          </Card>
          <Card>
            <p className="text-3xl font-extrabold text-brand-700">{`${PASS}%`}</p>
            <p className="text-sm font-bold text-muted">to pass</p>
          </Card>
        </div>
        <p className="text-base text-muted">If you leave or do not pass, you can try again in 24 hours.</p>
        <StickyActions>
          <Button onClick={start}>Start exam</Button>
          {back}
        </StickyActions>
      </Notice>
    );
  }

  if (done === 'passed') return null; // navigating to the certificate
  if (done) {
    return (
      <Notice pose="sad" title="Not this time" text="Try again in 24 hours.">
        <StickyActions>
          <Link to={`/play/${collection}?practise=1`} className={PRIMARY}>
            Practise missed words
          </Link>
          {back}
        </StickyActions>
      </Notice>
    );
  }

  const number = answers.length + (timedOut ? 0 : 1);
  return (
    <section className={`${SCREEN} max-w-xl gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:max-w-[44rem]`}>
      <div className="flex items-center gap-3">
        <IconButton icon="close" label="Close" onClick={() => setLeaving(true)} />
        <p className="flex-1 text-left text-base font-bold">{`Exam: word ${number} of ${exam.length}, need ${PASS}% to pass`}</p>
        {timed && !timedOut && (
          <span role="timer" aria-label={`${seconds} seconds left`} className={seconds <= 10 ? 'font-bold text-danger-text' : 'font-bold text-muted'}>
            {`${seconds}s`}
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-label="Exam progress"
        aria-valuemin={0}
        aria-valuemax={exam.length}
        aria-valuenow={number}
        className="h-2 overflow-hidden rounded-full border border-border-strong bg-surface"
      >
        <div key={number} className="progress-fill h-full rounded-full bg-brand-600" style={progressStyle(number, exam.length)} />
      </div>
      <h1 id="word-heading" ref={headingRef} tabIndex={-1} className="sr-only">{`Graduation exam, word ${number} of ${exam.length}`}</h1>
      {timedOut ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-2xl font-extrabold">Time's up</p>
          <Button
            onClick={() => {
              setTimedOut(false);
              speak(word);
            }}
          >
            Next word
          </Button>
        </div>
      ) : (
        <SpellingPad
          key={word.id}
          word={word}
          describedBy="word-heading"
          value={value}
          onChange={setValue}
          onSubmit={() => submit()}
          onReplay={() => void play(word)}
          audioFailed={audioFailed}
          onLeave={() => setLeaving(true)}
        />
      )}
      <Modal
        open={leaving}
        title="Leave the exam?"
        description="Leaving ends the exam. Words you have not answered count as wrong, and you can try again in 24 hours."
        onSafeAction={() => setLeaving(false)}
      >
        <Button onClick={() => setLeaving(false)}>Keep going</Button>
        <Button
          variant="secondary"
          onClick={() => {
            allowLeave();
            const { passed, newTitle } = end(answers);
            if (passed) navigate(`/certificate/${collection}`, { replace: true, state: { fresh: true, newTitle } });
            else navigate('/profile', { replace: true });
          }}
        >
          Leave exam
        </Button>
      </Modal>
    </section>
  );
}
```

`AppRoutes.tsx`, inside `RequireOnboarded` (replacing the Task 8 `/graduation` redirect with these two):

```tsx
function ExamRoute() {
  const { collectionId = '' } = useParams();
  if (!Object.hasOwn(COLLECTIONS, collectionId) || COLLECTIONS[collectionId as CollectionId].comingSoon) {
    return <Navigate to="/collections" replace />;
  }
  return <GraduationExamScreen key={collectionId} collection={collectionId as CollectionId} />;
}
// routes
<Route path="/graduation" element={<Navigate to="/profile" replace />} />
<Route path="/graduation/:collectionId" element={<ExamRoute />} />
```

`play` class sizing in `index.css` already applies to `SpellingPad`. If the exam page scrolls at 1280x650, compare with the placement test, which uses the same header height.

- [ ] **Step 4: Run** `npx vitest run src/store/examActions.test.ts src/screens/GraduationExamScreen.test.tsx` — expected PASS, then `npx vitest run`.

**Checkpoint (owner commits):** `feat(web): graduation exam` — the files listed above.

---

### Task 10: Certificate and confetti

Check frame `27:867`.

**Files:**
- Create: `src/screens/CertificateScreen.tsx`, `src/components/Confetti.tsx`
- Modify: `src/app/AppRoutes.tsx`, `src/index.css`
- Test: `src/screens/CertificateScreen.test.tsx`

**Interfaces:**
- Consumes: `formatDate`, `graduations`, router state `{ fresh?: boolean; newTitle?: string }` (Task 9).
- Produces: route `/certificate/:collectionId`.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { useProfileStore } from '../store/profileStore';
import { MemoryRouter } from '../test-router';

const open = (state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/certificate/classic', state }]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const pieces = () => document.querySelectorAll('.confetti').length;

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, username: 'Ada', graduations: { classic: '2026-11-13' } });
});

it('shows the certificate without confetti on a later visit', () => {
  open();
  expect(screen.getByRole('heading', { level: 1, name: 'Certificate of Graduation' })).toBeInTheDocument();
  expect(screen.getByText('Ada')).toBeInTheDocument();
  expect(screen.getByText('13 Nov 2026')).toBeInTheDocument();
  expect(pieces()).toBe(0);
});

it('celebrates a fresh pass with at most 80 pieces and the new title', () => {
  open({ fresh: true, newTitle: 'Cadet' });
  expect(pieces()).toBe(80);
  expect(screen.getByText('New title: Cadet')).toBeInTheDocument();
});

it('goes to the profile without a graduation', () => {
  useProfileStore.setState({ graduations: {} });
  open();
  expect(screen.queryByText('Certificate of Graduation')).toBeNull();
});
```
(The `reduceMotion` setting defaults to false and jsdom matches no media query, so confetti renders.)

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

`src/components/Confetti.tsx`:

```tsx
import { useState, type CSSProperties } from 'react';
import { cx } from '../lib/cx';

const COLORS = ['bg-brand-600', 'bg-gold-400', 'bg-success', 'bg-streak'];
const PIECES = 80;

/** One burst, over within 2 seconds (see index.css). Nothing at all when motion is reduced. */
export default function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: PIECES }, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 600,
      turn: Math.random() * 720 - 360,
    })),
  );
  if (document.documentElement.dataset.reduceMotion === 'true') return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={cx('confetti absolute top-0 h-3 w-2 rounded-sm', COLORS[i % COLORS.length])}
          style={{ left: `${p.left}%`, animationDelay: `${p.delay}ms`, '--turn': `${p.turn}deg` } as CSSProperties}
        />
      ))}
    </div>
  );
}
```

`src/index.css`:

```css
/* Graduation burst: 600ms of stagger plus 1400ms of fall. Hidden unless it animates. */
.confetti { opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  @keyframes sabi-confetti {
    from { opacity: 1; transform: translateY(-2vh) rotate(0deg); }
    to { opacity: 0; transform: translateY(100dvh) rotate(var(--turn)); }
  }
  :root:not([data-reduce-motion="true"]) .confetti { animation: sabi-confetti 1400ms ease-in forwards; }
}
```

`src/screens/CertificateScreen.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import Confetti from '../components/Confetti';
import Mascot from '../components/Mascot';
import StickyActions from '../components/StickyActions';
import Button from '../components/ui/Button';
import { COLLECTIONS } from '../data/collections';
import { useAnnounce } from '../hooks/useAnnounce';
import { formatDate } from '../services/dates';
import { useProfileStore } from '../store/profileStore';
import type { CollectionId } from '../types';

export default function CertificateScreen({ collection }: { collection: CollectionId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const announce = useAnnounce();
  const username = useProfileStore((s) => s.username);
  const date = useProfileStore((s) => s.graduations[collection]);
  // Read once, then clear, so a reload does not celebrate again.
  const [arrival] = useState(() => (location.state ?? {}) as { fresh?: boolean; newTitle?: string });
  useEffect(() => {
    if (arrival.fresh) navigate(location.pathname, { replace: true, state: null });
  }, []);

  if (!date) return <Navigate to="/profile" replace />;
  const { name } = COLLECTIONS[collection];
  const text = `${username} graduated from the ${name} collection on SabiSpell.`;
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'SabiSpell', text });
      await navigator.clipboard.writeText(text);
      announce('Copied');
    } catch {
      // Closing the share sheet rejects; nothing to do.
    }
  };
  const canShare = 'share' in navigator || 'clipboard' in navigator;

  return (
    <section className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 pt-[max(1rem,env(safe-area-inset-top))] text-center">
      {arrival.fresh && <Confetti />}
      <div className="rounded-2xl border-8 border-gold-400 bg-cream p-3">
        <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-gold-600 px-3 py-4">
          <Mascot pose="graduation" decorative size={112} className="size-[clamp(4rem,16dvh,7rem)]" />
          <h1 className="text-3xl font-extrabold">Certificate of Graduation</h1>
          <p className="text-base text-muted">This certifies that</p>
          <p className="text-4xl font-extrabold break-all text-brand-700">{username}</p>
          <p className="text-base text-muted">has graduated from the</p>
          <p className="text-2xl font-extrabold">{`${name} collection`}</p>
          <p className="text-base font-extrabold">{formatDate(date)}</p>
        </div>
      </div>
      {arrival.newTitle && (
        <p className="anim-promote self-center rounded-xl bg-gold-100 px-5 py-2 text-xl font-extrabold text-text-gold">
          {`New title: ${arrival.newTitle}`}
        </p>
      )}
      <StickyActions>
        {canShare && <Button onClick={() => void share()}>Share certificate</Button>}
        <Link
          to="/profile"
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-border-strong bg-surface px-5 py-2 text-base font-extrabold text-brand-700"
        >
          Back to profile
        </Link>
      </StickyActions>
    </section>
  );
}
```

`AppRoutes.tsx`:

```tsx
function CertificateRoute() {
  const { collectionId = '' } = useParams();
  return Object.hasOwn(COLLECTIONS, collectionId) ? (
    <CertificateScreen collection={collectionId as CollectionId} />
  ) : (
    <Navigate to="/profile" replace />
  );
}
<Route path="/certificate/:collectionId" element={<CertificateRoute />} />
```

Note: the h1 is focused by `useRouteFocus` after a user-driven navigation, so screen readers hear it on arrival.

- [ ] **Step 4: Run** `npx vitest run` — expected PASS.

**Checkpoint (owner commits):** `feat(web): certificate with confetti` — the files listed above.

---

### Task 11: Load error and first-load skeleton

Check frame `60:2734`.

**Files:**
- Create: `src/components/LoadError.tsx`
- Modify: `src/App.tsx`, `index.html`
- Test: `src/components/LoadError.test.tsx`

**Interfaces:**
- Produces: `<LoadError />` used as the data router's `errorElement`.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { expect, it, vi } from 'vitest';
import LoadError from './LoadError';

function Broken(): never {
  throw new Error('boom');
}

it('replaces a crashed screen with a retry', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const router = createMemoryRouter([{ path: '/', element: <Broken />, errorElement: <LoadError /> }]);
  render(<RouterProvider router={router} />);
  expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  vi.restoreAllMocks();
});
```

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

`src/components/LoadError.tsx`:

```tsx
import Mascot from './Mascot';
import StickyActions from './StickyActions';
import Button from './ui/Button';

export default function LoadError() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-3 px-4 pt-8 text-center">
      <Mascot pose="sad" decorative size={192} className="size-[clamp(6rem,30dvh,12rem)]" />
      <h1 className="text-3xl font-extrabold">Something went wrong</h1>
      <p role="alert" className="text-lg text-muted">
        We could not load this screen. Your progress is saved.
      </p>
      <StickyActions>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </StickyActions>
    </main>
  );
}
```

`src/App.tsx`: `createBrowserRouter([{ path: '*', element: <AppRoutes />, errorElement: <LoadError /> }])`.

`index.html`, replace `<div id="root"></div>` with (React replaces the content on first render; styles are inline because the CSS may not have arrived):

```html
    <div id="root">
      <div role="status" style="max-width:28rem;margin:0 auto;padding:4rem 1rem;display:flex;flex-direction:column;gap:1rem">
        <span style="font:700 1rem sans-serif;color:#4a2c1f">Loading SabiSpell…</span>
        <span aria-hidden="true" style="height:8rem;border-radius:1rem;background:#dde6ef"></span>
        <span aria-hidden="true" style="height:3rem;border-radius:1rem;background:#dde6ef"></span>
        <span aria-hidden="true" style="height:3rem;border-radius:1rem;background:#dde6ef"></span>
      </div>
    </div>
```

- [ ] **Step 4: Run** `npx vitest run src/components/LoadError.test.tsx; npm run build` — expected PASS and a clean build.

**Checkpoint (owner commits):** `feat(web): load error screen and first-load skeleton` — `web/src/components/LoadError.tsx`, `web/src/components/LoadError.test.tsx`, `web/src/App.tsx`, `web/index.html`

---

### Task 12: Service-worker update prompt (review item M5)

**Files:**
- Create: `src/services/swUpdate.ts`, `src/components/UpdateBanner.tsx`
- Modify: `src/sw.js`, `vite.config.ts`, `src/main.tsx`, `src/app/Shell.tsx`
- Test: `src/services/swUpdate.test.ts`

**Interfaces:**
- Produces: `useUpdateStore` (`{ waiting: ServiceWorker | null }`), `registerServiceWorker(sw?: ServiceWorkerContainer, reload?: () => void): void`, `applyUpdate(): void`, `<UpdateBanner />`.

- [ ] **Step 1: Write the failing test**

```ts
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useGameStore } from '../store/gameStore';
import { applyUpdate, registerServiceWorker, useUpdateStore } from './swUpdate';

function fakeContainer(waiting: unknown) {
  const listeners: Record<string, () => void> = {};
  return {
    listeners,
    container: {
      controller: {},
      addEventListener: (type: string, fn: () => void) => (listeners[type] = fn),
      register: async () => ({ waiting, addEventListener: () => {} }),
    } as unknown as ServiceWorkerContainer,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  useGameStore.getState().startNewSession();
  useUpdateStore.setState({ waiting: null });
});
afterEach(() => vi.useRealTimers());

it('offers a waiting worker and asks it to take over', async () => {
  const waiting = { postMessage: vi.fn() };
  registerServiceWorker(fakeContainer(waiting).container, vi.fn());
  await vi.advanceTimersByTimeAsync(0);
  applyUpdate();
  expect(waiting.postMessage).toHaveBeenCalledWith('skip-waiting');
});

it('reloads on takeover, but never in the middle of a round', async () => {
  const reload = vi.fn();
  const fake = fakeContainer(null);
  registerServiceWorker(fake.container, reload);
  useGameStore.setState({ phase: 'playing' });
  fake.listeners.controllerchange();
  await vi.advanceTimersByTimeAsync(20_000);
  expect(reload).not.toHaveBeenCalled();
  useGameStore.setState({ phase: 'idle' });
  await vi.advanceTimersByTimeAsync(5_000);
  expect(reload).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run** it — expected FAIL.

- [ ] **Step 3: Implement**

`src/services/swUpdate.ts` (hand-written: `virtual:pwa-register` would need `workbox-window`, a new dependency):

```ts
import { create } from 'zustand';
import { useGameStore } from '../store/gameStore';

const RETRY_MS = 5000;

export const useUpdateStore = create<{ waiting: ServiceWorker | null }>(() => ({ waiting: null }));

const busy = () =>
  useGameStore.getState().phase !== 'idle' || /^\/(placement|graduation\/)/.test(window.location.pathname);

function reloadWhenIdle(reload: () => void): void {
  if (busy()) setTimeout(() => reloadWhenIdle(reload), RETRY_MS);
  else reload();
}

export function registerServiceWorker(
  sw: ServiceWorkerContainer | undefined = navigator.serviceWorker,
  reload: () => void = () => window.location.reload(),
): void {
  if (!sw) return;
  // The first install also fires controllerchange; only a replacement needs a reload.
  let controlled = Boolean(sw.controller);
  sw.addEventListener('controllerchange', () => {
    if (controlled) reloadWhenIdle(reload);
    controlled = true;
  });
  sw.register('/sw.js')
    .then((registration) => {
      const offer = () => {
        if (registration.waiting && sw.controller) useUpdateStore.setState({ waiting: registration.waiting });
      };
      offer();
      registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', offer));
    })
    .catch(() => {}); // no worker: the app still runs online
}

export const applyUpdate = () => useUpdateStore.getState().waiting?.postMessage('skip-waiting');
```

`src/components/UpdateBanner.tsx`:

```tsx
import { applyUpdate, useUpdateStore } from '../services/swUpdate';
import Banner from './ui/Banner';
import TextButton from './ui/TextButton';

export default function UpdateBanner() {
  if (!useUpdateStore((s) => s.waiting)) return null;
  return (
    <div className="px-4 pt-3">
      <Banner variant="offline" action={<TextButton onClick={applyUpdate}>Update</TextButton>}>
        A new version is ready.
      </Banner>
    </div>
  );
}
```

Render `<UpdateBanner />` in `Shell.tsx` inside the nav-screen `<header>`, under the offline banner.

`src/sw.js`: delete the line `self.skipWaiting();` and change the message listener to:

```js
self.addEventListener('message', (event) => {
  if (event.data === 'warm-audio') event.waitUntil(warmAudio());
  // Sent by the "Update" button.
  if (event.data === 'skip-waiting') self.skipWaiting();
});
```

`vite.config.ts`, in `VitePWA({...})`: `registerType: 'prompt', injectRegister: false,`.

`src/main.tsx`: import `registerServiceWorker` and add before the `ready` line: `if (import.meta.env.PROD) registerServiceWorker();`.

- [ ] **Step 4: Run** `npx vitest run; npm run build` — expected PASS, `dist/sw.js` present, no `registerSW.js` in `dist/`.

- [ ] **Step 5: Manual check** on `npm run preview`: load once; change any visible string; rebuild; reload the tab: the banner appears; open a second tab on `/play/classic` and start a round; press Update in the first tab: it reloads at once, the second only after the round is left.

**Checkpoint (owner commits):** `feat(web): prompt before updating the service worker` — the files listed above.

---

### Task 13: Accessibility and responsive check

**Files:**
- Modify: `src/app/a11y.test.tsx`, `README.md` (repo root), plus whatever fixes the checks need

**Interfaces:** none.

- [ ] **Step 1: Add axe cases** to `src/app/a11y.test.tsx`, reusing its `open`, `click` and `expectNoViolations`:

```tsx
  it.each(['/dashboard', '/collections', '/profile', '/settings'])('%s', async (path) => {
    useProfileStore.setState({ username: 'Ada', xp: 900, graduations: { classic: '2026-11-13' } });
    open(path);
    await expectNoViolations();
  });

  it('exam intro, running, leave dialog and certificate', async () => {
    useProfileStore.setState({ word_history: { classic: Array.from({ length: 50 }, (_, i) => `h${i}`), yoruba: [] } });
    const { unmount } = open('/graduation/classic');
    await expectNoViolations();
    click('Start exam');
    await expectNoViolations();
    click('Close');
    await expectNoViolations();
    unmount();
    useProfileStore.setState({ graduations: { classic: '2026-11-13' } });
    open('/certificate/classic');
    await expectNoViolations();
  });
```
The `beforeAll` in that file switches Yoruba on; the other test files run with it on hold, so both states are covered. Run `npx vitest run; npm run build` — expected all PASS, clean build.

- [ ] **Step 2: Viewport matrix.** Run `npm run preview` and drive it with the Playwright or Chrome DevTools MCP. At 360x640, 375x812, 768x1024, 1280x650, 1536x730 and 1920x940, visit: dashboard (new, normal, streak at risk, streak ended dialog, offline), collections, profile, settings, exam intro, exam running, exam failed, certificate, out-of-energy dialog, result. Seed state by writing `localStorage['sabispell:profile']`. Also open: the streak freeze card, and the Change username, How to play and About skill level dialogs. At each, record:
  - no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`);
  - floating Help/Settings do not overlap any text, with a 20-character username;
  - the last control is reachable and not hidden behind the bottom nav;
  - exam running: the Check button is visible without scrolling;
  - nav rail at 1024px and up, bottom bar below;
  - compare the screenshot with the Figma frame.
- [ ] **Step 3: Repeat dashboard and exam** with `YORUBA_ON_HOLD: false` in a local build, then restore `true`.
- [ ] **Step 4: Keyboard only:** switch player, open a collection, take and leave an exam, share a certificate. Focus ring always visible; dialogs trap and return focus.
- [ ] **Step 5:** 200% zoom and 320px width; `forced-colors: active`; "Reduce motion" on (no confetti, no pip animation).
- [ ] **Step 6: Screen readers** (NVDA, TalkBack, VoiceOver): record which were not available. Countdown is not read every second; "Energy is back" is read once.
- [ ] **Step 7:** In the repo-root `README.md` "Documentation" list add this plan; fix findings; re-run `npx vitest run; npm run build`.

**Checkpoint (owner commits):** `test(web): accessibility and responsive pass for the new screens` — `web/src/app/a11y.test.tsx`, `README.md`, any fixes.

---

### Task 14: Remove the legacy Expo app — **destructive, needs the owner's confirmation**

Do not start until Tasks 1-13 (including 6a, 8a and 8b) are committed and the owner has said "remove it" after reading the list below.

**Owner must confirm first:**
1. The Vercel project's Root Directory is `web` (otherwise deleting the root `vercel.json` and `package.json` breaks the deploy).
2. `git status` is clean, so everything tracked can be restored from history.
3. Nothing else still uses `assets/` (masters for the logo, mascot PNGs, word banks, old sound effects and music).

**Remove (repo root; tracked, restorable from git):**
- `app/`
- `src/`
- `assets/`
- `public/`
- `App.tsx`, `index.ts`, `app.json`, `expo-env.d.ts`, `tsconfig.json`
- `package.json`, `package-lock.json`, `.npmrc`, `vercel.json`

**Remove (generated, not in git):** `.expo/`, `dist/`, `node_modules/` (all at the repo root; **not** `web/dist` or `web/node_modules`).

**Keep:** `web/`, `docs/`, `.git/`, `.gitignore`, `.superpowers/`, `LICENSE`, `README.md`, and `scratch/` (ignored by git, so it cannot be restored; it holds the Yoruba audio scripts).

- [ ] **Step 1:** Run `git status --short` and `git ls-files -o -i --exclude-standard app src assets public` (read only). Report any ignored file inside those folders; those cannot be restored, so ask before going on.
- [ ] **Step 2:** `Select-String -Path web\src\*,web\*.ts,web\*.json -Pattern '\.\./\.\./(assets|src|app|public)'` — expected no match.
- [ ] **Step 3:** Delete exactly the paths above with `Remove-Item -Recurse -Force -LiteralPath <path>`, one path at a time.
- [ ] **Step 4:** In `.gitignore` remove the Expo, Native and Metro blocks; keep `node_modules/`, `dist/`, `.env*.local`, `*.pem`, `*.tsbuildinfo`, `.DS_Store`, `scratch/`.
- [ ] **Step 5:** In `README.md` remove the "MVP (Expo)" lines from "Status" and "Tech stack".
- [ ] **Step 6:** `cd web; npm test; npm run build` — expected PASS. Run `npm ci` first only if `web/node_modules` was touched by mistake.

**Checkpoint (owner commits):** `chore: remove the legacy Expo app` — the deletions above, `.gitignore`, `README.md`

---

## Self-Review Notes

- Addendum section 5 states: loading skeleton (11), audio failed (1c-B), offline banner (4), streak at risk and broken (6), empty new-user dashboard (6), username errors (1c-B, "taken" on this device in 5), insufficient coins (1c-B), exam in progress/failed/passed (9, 10), title promotion (1c-B result, 10), load error (11).
- Streak freeze is Task 6a, the Settings rows Tasks 8a and 8b. Not covered on purpose: Pro weekly freeze, paywall, server items.
- Nothing in this plan has been run. Figma screenshots were read for dashboard, collections, profile, settings, graduation, certificate, out of energy and the states; the username error and title promotion frames were not opened.

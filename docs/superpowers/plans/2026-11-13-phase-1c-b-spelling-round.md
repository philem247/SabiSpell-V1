# Phase 1c-B: Spelling Round Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make SabiSpell playable in `web/`: a new player goes through onboarding and placement, hears words, spells them on an accessible on-screen keyboard (Yoruba marks included), and gets scored, paid and shown a result.

**Architecture:** Pure helpers (`letters`, `scoring`) and two audio services sit under a memory-only Zustand `gameStore`. `store/roundActions.ts` is the only code that moves energy, coins, XP or skill for a round, and it uses the atomic profile actions from plan 1c-A. The UI is one controlled `SpellingPad` (speaker, sentence, slots, keyboard, Check) shared by the round and the placement test.

**Tech Stack:** Vite 8, React 19, TypeScript strict, Tailwind v4, react-router 7, Zustand 5, Hugeicons, Vitest 5 + jsdom + Testing Library. New dev dependency: `axe-core` (Task 24). No new runtime dependency.

## Global Constraints

- All work is inside `C:\Users\hp\SabiSpell-V1\SabiSpell\web`. Paths are relative to `web/` unless they start with `docs/` or say "repo root".
- Run commands in PowerShell with a capital drive letter (`C:\...`). A lowercase `c:` working directory loads vitest twice and breaks it. Windows PowerShell 5.1 has no `&&`; commands here use `;`.
- Never commit, stage or run git. Each task ends with a Checkpoint; the owner commits with the given message, and the next task starts after that.
- Start from HEAD `24ea2cc` or later: 303 tests in 32 files are green there.
- No new dependency except `axe-core` (dev).
- TypeScript strict. `npm run build` must keep emitting `dist/sw.js` and `dist/manifest.webmanifest`.
- Tests sit next to the code and import from `vitest` explicitly. Keep every existing test green unless a task says it changes one.
- "In `file`, replace: ... with: ..." means an exact, single match. If it does not match, read the file and report; do not guess.
- Tailwind v4 only: tokens live in `@theme` in `src/index.css`. Use `sr-only` for visually hidden text.
- Light theme only. Mobile first. `md` 768 px, `lg` 1024 px.
- Buttons and chips use `min-h-*`, never a fixed height or `whitespace-nowrap`. Minimum text size 12 px, primary content 16 px.
- Hit areas are at least 44x44 px. Keyboard keys are the exception from the addendum: about 35x52 px faces inside a padded button, never under 24 px wide.
- Text colours: ink, muted, brand-600/700, text-gold, success-text, danger-text. Never use `gold-400`, `gold-600`, `streak`, `success` or `danger` tokens for text.
- Copy says "Skill level", never "SSR". **Title** = XP title, **Rank** = skill band, **Skill level** = the number.
- Use `COLLECTIONS[id].kFactor` and `.energyCost`, never literals. Show and charge a price from the same function call.
- Play word audio directly inside a click or key handler, never in an effect (iOS autoplay rules).
- Animate `transform` and `opacity` only, through the `anim-*` classes from Task 11. Never animate the keyboard layout, the sentence, the timer digits, the mascot on round screens or the placement test.
- Announce through `useAnnounce()` (letters, status) or `announceResult` (answer results). No other live regions except where a task shows one.
- Compare and split words only through `src/services/letters.ts`. `string.length` is wrong for `ọ́`.

## Scope boundary

In this plan: everything needed to play, plus onboarding, placement, result, and a small Settings screen (the accessible-input and sound settings need a home).

Left for plan 1c-C: dashboard, profile, graduation exam and certificate (with confetti), the real collection picker (Task 19 adds two plain links), "Notify me when energy is back", the live energy countdown and pip animation, "Not you?", offline banner and skeletons, desktop and tablet polish (this plan only sets a simple two-column round at `lg`), the service-worker update prompt (review item M5), and removal of the legacy Expo app.

Review items from 1c-A: M7 is Task 2 and M8 is Task 1. M1 to M4, M6, M9 and M10 were already fixed in `24ea2cc`. The open screen reader checks are in "Manual checks" at the end.

## Rules this plan had to choose

The specs leave these open. Each has a default here; the owner may change them before the named task starts.

| Rule | Default in this plan | Task |
|---|---|---|
| Words per round | 5 (`Config.WORDS_PER_ROUND`); the addendum examples say 10 | 9 |
| Daily challenge | The first scored round of the local day; all its words get the bonus | 10 |
| Streak bonus | Correct words in a row, carried between rounds until a miss, a left round or a reload | 10 |
| Hint | Fills the next correct letter and removes wrong ones after it. Off in practice | 4, 10 |
| Timer | 45 s per word, can be turned off, pauses for dialogs, hidden tab and failed audio; at zero the typed text is checked | 9, 19 |
| Incomplete answer | Check says "2 letters to go" and does not submit | 16 |
| Yoruba keyboard | QWERTY plus one row: ẹ ọ ṣ, grave, acute. Same tone again removes it. Vowels only | 13 |
| Start step | `/play/:id` opens on a "Start round" panel | 18 |
| Leaving | Energy is not returned; checked words count | 19 |
| Refill price | Based on the highest skill level across collections | 18 |
| Placement | No feedback per word; name is asked first | 22, 23 |

## File Structure

New:
- `src/services/letters.ts` letters, tone marks, hint reveal. `src/services/scoring.ts` pure answer scoring. `src/services/wordAudio.ts` clip and speech. `src/services/effects.ts` sound effects. `src/services/username.ts` name check.
- `src/store/roundActions.ts` round orchestration.
- `src/lib/dialog.ts`; `src/hooks/{useGameKeys,usePhysicalTyping,useWordAudio,useCountUp}.ts`.
- `src/components/PlaySettings.tsx`; `src/components/round/{AnswerSlots,MaskedSentence,SpellingKeyboard,SpeakerPanel,SpellingPad,WordFeedback,RoundStart,OutOfEnergy}.tsx`.
- `src/screens/{RoundScreen,ResultScreen,OnboardingScreen,PlacementScreen,SettingsScreen}.tsx`.
- `public/audio/words/` (150 clips), `public/audio/effects/` (3 clips).

Modified: `src/store/{gameStore,profileStore,settingsStore}.ts`, `src/hooks/{useAnnounce,useRouteFocus}.ts`, `src/components/{LiveRegion,Mascot}.tsx`, `src/components/ui/{Button,Modal}.tsx`, `src/app/{AppRoutes,Shell}.tsx`, `src/config.ts`, `src/services/titles.ts`, `src/index.css`, `src/test-setup.ts`, `tsconfig.json`.

## How the code in this plan was checked

Every code block was applied task by task to a scratch copy of `web/`, with the failing-test step run first. At the end `tsc` and `npm run build` were clean and all tests passed. It was not run in a real browser or on a phone, and the look was not compared with Figma. The Manual checks cover both.

---

## Phase A: Shared groundwork

### Task 1: Live regions outside the React root, result announcer (review item M8)

**Files:**
- Modify: `src/hooks/useAnnounce.ts`, `src/components/LiveRegion.tsx`, `src/components/ui/Modal.tsx`, `src/app/Shell.tsx`
- Test: `src/components/LiveRegion.test.tsx`

**Interfaces:**
- Consumes: `Modal` (`lockPage` makes every `<body>` child inert).
- Produces: `useLiveStore` gains `result: string`, `resultTick: number`, `announceResult(message: string): void`. `LiveRegion` and `ResultStatus` keep their names, now portal into `<body>` with a `data-live-region` attribute that `Modal` never makes inert. Nobody writes to `#result-status` by hand; use `announceResult`.

- [ ] **Step 1: Write the failing test**

Replace `src/components/LiveRegion.test.tsx` with:

```tsx
import { act, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAnnounce, useLiveStore } from '../hooks/useAnnounce';
import LiveRegion, { ResultStatus } from './LiveRegion';
import Modal from './ui/Modal';

beforeEach(() => useLiveStore.setState({ message: '', tick: 0, result: '', resultTick: 0 }));

describe('LiveRegion', () => {
  it('is a polite status region, visually hidden', () => {
    render(<LiveRegion />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveClass('sr-only');
  });

  it('shows announced messages', () => {
    render(<LiveRegion />);
    const { result } = renderHook(() => useAnnounce());
    act(() => result.current('Energy is back'));
    expect(screen.getByRole('status')).toHaveTextContent('Energy is back');
  });

  it('changes the DOM text when the same message repeats so it is spoken again', () => {
    render(<LiveRegion />);
    const { result } = renderHook(() => useAnnounce());
    act(() => result.current('Playing'));
    const first = screen.getByRole('status').textContent;
    act(() => result.current('Playing'));
    expect(screen.getByRole('status').textContent).not.toBe(first);
    expect(screen.getByRole('status')).toHaveTextContent('Playing');
  });
});

describe('ResultStatus', () => {
  it('announces results separately from general messages', () => {
    render(
      <>
        <LiveRegion />
        <ResultStatus />
      </>,
    );
    act(() => useLiveStore.getState().announceResult('Skill level up 9.'));
    const result = document.getElementById('result-status')!;
    expect(result).toHaveTextContent('Skill level up 9.');
    const general = screen.getAllByRole('status').find((el) => el !== result)!;
    expect(general.textContent).toBe('');
  });

  it('stays live while a modal makes the app inert', () => {
    const { container } = render(
      <>
        <LiveRegion />
        <ResultStatus />
        <Modal open title="Leave this round?" onSafeAction={() => {}}>
          <button type="button">Keep playing</button>
        </Modal>
      </>,
    );
    expect(container).toHaveAttribute('inert');
    const regions = document.querySelectorAll('[data-live-region]');
    expect(regions).toHaveLength(2);
    for (const el of regions) {
      expect(el.parentElement).toBe(document.body);
      expect(el).not.toHaveAttribute('inert');
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/LiveRegion.test.tsx`
Expected: FAIL (`announceResult is not a function`; `expected [] to have a length of 2`).

- [ ] **Step 3: Implement**

Replace `src/hooks/useAnnounce.ts` with:

```ts
import { create } from 'zustand';

interface LiveState {
  message: string;
  tick: number;
  result: string;
  resultTick: number;
  announce(message: string): void;
  /** Answer and round outcomes only, so they are never overwritten by letter echoes. */
  announceResult(message: string): void;
}

export const useLiveStore = create<LiveState>((set) => ({
  message: '',
  tick: 0,
  result: '',
  resultTick: 0,
  announce: (message) => set((s) => ({ message, tick: s.tick + 1 })),
  announceResult: (result) => set((s) => ({ result, resultTick: s.resultTick + 1 })),
}));

export function useAnnounce(): (message: string) => void {
  return useLiveStore((s) => s.announce);
}
```

Replace `src/components/LiveRegion.tsx` with:

```tsx
import { createPortal } from 'react-dom';
import { useLiveStore } from '../hooks/useAnnounce';

// Portaled to <body> with data-live-region: Modal makes the React root inert but skips these.
function Region({ id, message, tick }: { id?: string; message: string; tick: number }) {
  return createPortal(
    <div id={id} data-live-region="" role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
      {/* Zero-width space on odd ticks so an identical message still changes the text node. */}
      {tick % 2 === 1 ? '\u200B' : ''}
    </div>,
    document.body,
  );
}

/** Mount once in the shell. Must stay in the DOM so screen readers register it before the first message. */
export default function LiveRegion() {
  const message = useLiveStore((s) => s.message);
  const tick = useLiveStore((s) => s.tick);
  return <Region message={message} tick={tick} />;
}

/** Second persistent announcer, only for answer and round results (announceResult). */
export function ResultStatus() {
  const result = useLiveStore((s) => s.result);
  const tick = useLiveStore((s) => s.resultTick);
  return <Region id="result-status" message={result} tick={tick} />;
}
```

In `src/components/ui/Modal.tsx`, replace:

```tsx
    (el) => el !== host && (inertHolds.has(el) || !el.hasAttribute('inert')),
```

with:

```tsx
    (el) =>
      el !== host && !el.hasAttribute('data-live-region') && (inertHolds.has(el) || !el.hasAttribute('inert')),
```

In `src/app/Shell.tsx`, replace:

```tsx
      {/* Known limitation: Modal makes the whole React root inert while Help is open, so status regions do not announce during the dialog. */}
      <Modal
```

with:

```tsx
      <Modal
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components src/app`
Expected: PASS (existing Modal and Shell tests stay green).

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green, no type errors. Then the owner commits: `fix(web): keep live regions active while a dialog is open (1c-B task 1)`

---

### Task 2: Single-source hint price and blocked button style (review item M7)

**Files:**
- Modify: `src/components/ui/Button.tsx`
- Test: `src/components/ui/Buttons.test.tsx`

**Interfaces:**
- Consumes: `hintPrice(skill: number): number` from `src/services/economy.ts` (the same function `buyHint(skill)` charges).
- Produces: `<Button variant="hint" skill={number} />`. The `price` prop is gone, so a caller cannot show one price and charge another. Any `Button` with `aria-disabled` looks disabled but stays focusable.

- [ ] **Step 1: Write the failing test**

In `src/components/ui/Buttons.test.tsx`, replace:

```tsx
  it('hint variant shows its coin price in the accessible name', () => {
    render(<Button variant="hint" price={5} />);
    expect(screen.getByRole('button', { name: 'Hint · 5 coins' })).toBeInTheDocument();
  });
```

with:

```tsx
  it.each([100, 1100, 1900])('hint variant at skill %i shows exactly what buyHint charges', (skill) => {
    useProfileStore.setState({ coins: 100 });
    render(<Button variant="hint" skill={skill} />);
    useProfileStore.getState().buyHint(skill);
    const charged = 100 - useProfileStore.getState().coins;
    expect(screen.getByRole('button', { name: `Hint · ${charged} coins` })).toBeInTheDocument();
  });

  it('aria-disabled looks disabled but keeps focus', () => {
    render(<Button variant="hint" skill={1100} aria-disabled />);
    const btn = screen.getByRole('button');
    btn.focus();
    expect(btn).toHaveFocus();
    expect(btn.className).toContain('aria-disabled:bg-border');
  });
```

In `src/components/ui/Buttons.test.tsx`, replace:

```tsx
import Button from './Button';
```

with:

```tsx
import { useProfileStore } from '../../store/profileStore';
import Button from './Button';
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ui/Buttons.test.tsx`
Expected: FAIL (the name reads `Hint · undefined coins`).

- [ ] **Step 3: Implement**

Replace `src/components/ui/Button.tsx` with:

```tsx
import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../../lib/cx';
import { hintPrice } from '../../services/economy';
import Icon from './Icon';

type BaseProps = ButtonHTMLAttributes<HTMLButtonElement>;
export type ButtonProps =
  | (BaseProps & { variant?: 'primary' | 'secondary' })
  // Takes the skill level, not a price: the label and buyHint(skill) then share hintPrice.
  | (Omit<BaseProps, 'children'> & { variant: 'hint'; skill: number });

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2 text-base font-extrabold transition-transform duration-100 active:translate-y-0.5 disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-muted disabled:shadow-none aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:bg-border aria-disabled:text-muted aria-disabled:shadow-none';

const VARIANT = {
  primary: 'bg-brand-600 text-white shadow-chunky',
  secondary: 'border-2 border-border-strong bg-surface text-brand-700 shadow-[0_4px_0_var(--color-border-strong)]',
  hint: 'border-2 border-gold-600 bg-gold-100 text-text-gold shadow-[0_4px_0_var(--color-gold-600)]',
} as const;

export default function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    className,
    type = 'button',
    skill = 0,
    children,
    ...domProps
  } = props as BaseProps & { variant?: keyof typeof VARIANT; skill?: number };
  return (
    <button type={type} className={cx(BASE, VARIANT[variant], className)} {...domProps}>
      {variant === 'hint' ? (
        <>
          <Icon name="coin" size={18} />
          {`Hint · ${hintPrice(skill)} coins`}
        </>
      ) : (
        children
      )}
    </button>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/ui/Buttons.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `fix(web): derive the hint label price from skill (1c-B task 2)`

---

### Task 3: Play settings (sound, accessible input, word clue, timer) and the Settings screen

**Files:**
- Modify: `src/store/settingsStore.ts`, `src/app/AppRoutes.tsx`
- Create: `src/components/PlaySettings.tsx`, `src/screens/SettingsScreen.tsx`
- Test: `src/components/PlaySettings.test.tsx`

**Interfaces:**
- Consumes: `Toggle({ label, description?, checked, onChange })`.
- Produces: `useSettingsStore` with `reduceMotion`, `soundEffects` (default on), `accessibleInput` (off), `wordClue` (off), `wordTimer` (on), `setReduceMotion(value)`, and `setSetting(key: SettingKey, value: boolean): void`. `PlaySettings()` renders all five toggles; Tasks 18 and 23 embed it inside a `<details>` so a player can change them before a round, where the nav is hidden.

The word timer has an off switch because WCAG 2.2.1 (Timing Adjustable) requires one. Word audio has no switch: the addendum says it cannot be turned off in a round.

- [ ] **Step 1: Write the failing test**

Create `src/components/PlaySettings.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '../store/settingsStore';
import PlaySettings from './PlaySettings';

const DEFAULTS = { reduceMotion: false, soundEffects: true, accessibleInput: false, wordClue: false, wordTimer: true };

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState(DEFAULTS);
});

describe('PlaySettings', () => {
  it('shows every toggle with its default', () => {
    render(<PlaySettings />);
    expect(screen.getByRole('switch', { name: 'Sound effects' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Word timer' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Accessible input' })).not.toBeChecked();
    expect(
      screen.getByRole('switch', { name: 'Word clue for deaf and hard-of-hearing players' }),
    ).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Reduce motion' })).not.toBeChecked();
  });

  it('saves a change to this device', async () => {
    render(<PlaySettings />);
    await userEvent.setup().click(screen.getByRole('switch', { name: 'Sound effects' }));
    expect(useSettingsStore.getState().soundEffects).toBe(false);
    expect(JSON.parse(localStorage.getItem('sabispell:settings')!).state.soundEffects).toBe(false);
  });

  it('settings saved before these keys existed keep the defaults', async () => {
    localStorage.setItem('sabispell:settings', JSON.stringify({ state: { reduceMotion: true }, version: 1 }));
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState()).toMatchObject({ ...DEFAULTS, reduceMotion: true });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/PlaySettings.test.tsx`
Expected: FAIL (cannot resolve `./PlaySettings`).

- [ ] **Step 3: Implement**

Replace `src/store/settingsStore.ts` with:

```ts
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Config } from '../config';
import { safeStorage } from './safeStorage';

const DEFAULTS = {
  reduceMotion: false,
  /** Correct and wrong sounds only. Word audio cannot be muted in a round. */
  soundEffects: true,
  accessibleInput: false,
  wordClue: false,
  wordTimer: true,
};

export type SettingKey = keyof typeof DEFAULTS;

type SettingsState = Record<SettingKey, boolean> & {
  setReduceMotion(value: boolean): void;
  setSetting(key: SettingKey, value: boolean): void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setReduceMotion: (value) => set({ reduceMotion: value }),
      setSetting: (key, value) => set({ [key]: value }),
    }),
    {
      name: Config.STORAGE_KEYS.SETTINGS,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
    },
  ),
);
```

Create `src/components/PlaySettings.tsx`:

```tsx
import { useSettingsStore, type SettingKey } from '../store/settingsStore';
import Toggle from './ui/Toggle';

const ROWS: { key: SettingKey; label: string; description: string }[] = [
  { key: 'soundEffects', label: 'Sound effects', description: 'Correct and wrong sounds. Words are always spoken.' },
  { key: 'wordTimer', label: 'Word timer', description: 'Turn off to spell with no time limit.' },
  {
    key: 'accessibleInput',
    label: 'Accessible input',
    description: 'Type in a text box. Works best with screen readers.',
  },
  {
    key: 'wordClue',
    label: 'Word clue for deaf and hard-of-hearing players',
    description: 'Shows the meaning of each word. It may affect ranking when leaderboards arrive.',
  },
  { key: 'reduceMotion', label: 'Reduce motion', description: 'Fewer animations.' },
];

export default function PlaySettings() {
  const settings = useSettingsStore();
  return (
    <div className="flex flex-col gap-1">
      {ROWS.map((row) => (
        <Toggle
          key={row.key}
          label={row.label}
          description={row.description}
          checked={settings[row.key]}
          onChange={(value) => settings.setSetting(row.key, value)}
        />
      ))}
    </div>
  );
}
```

Create `src/screens/SettingsScreen.tsx`:

```tsx
import PlaySettings from '../components/PlaySettings';

export default function SettingsScreen() {
  return (
    <section className="mx-auto max-w-xl py-4">
      <h1 className="mb-3 text-3xl font-extrabold">Settings</h1>
      <PlaySettings />
    </section>
  );
}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
          <Route path="/settings" element={<PlaceholderScreen title="Settings" />} />
```

with:

```tsx
          <Route path="/settings" element={<SettingsScreen />} />
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
import { useProfileStore } from '../store/profileStore';
```

with:

```tsx
import SettingsScreen from '../screens/SettingsScreen';
import { useProfileStore } from '../store/profileStore';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/PlaySettings.test.tsx src/app`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add play settings and the settings screen (1c-B task 3)`

---

### Task 4: Letter helpers (graphemes, tone marks, hint reveal)

**Files:**
- Create: `src/services/letters.ts`
- Modify: `tsconfig.json` (`lib` to ES2023)
- Test: `src/services/letters.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `type Tone = 'grave' | 'acute'`; `splitLetters(text): string[]`; `normaliseAnswer(text): string`; `isSameSpelling(a, b): boolean`; `letterName(letter): string`; `addLetter(value, letter, max): string`; `deleteLast(value): string`; `applyTone(value, tone): string | null` (null means no vowel to mark); `revealNext(value, target): string`; `cleanTyped(raw, max): string`.

A "letter" is a base character plus its combining marks. `ọ́` has no single code point even in NFC, so `string.length` and `slice(0, -1)` are wrong for Yoruba. Always go through these helpers.

- [ ] **Step 1: Write the failing test**

Create `src/services/letters.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/services/letters.test.ts`
Expected: FAIL (cannot resolve `./letters`).

- [ ] **Step 3: Implement**

Create `src/services/letters.ts`:

```ts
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
```

In `tsconfig.json`, replace:

```json
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
```

with:

```json
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
```

(`findLastIndex` is ES2023; supported from Chrome 97, Safari 15.4 and Firefox 104. Tailwind v4 already needs newer browsers than that.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/services/letters.test.ts; npx tsc --noEmit`
Expected: PASS, no type errors.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run`
Expected: all green. Then the owner commits: `feat(web): add grapheme-safe letter and tone helpers (1c-B task 4)`

---

### Task 5: Word clips and the word audio service

**Files:**
- Create: `public/audio/words/*.mp3` (150 files, copied), `src/services/wordAudio.ts`
- Modify: `src/test-setup.ts`
- Test: `src/services/wordAudio.test.ts`

**Interfaces:**
- Consumes: `Word` (`id`, `text`, `language`, `phonetic`).
- Produces: `wordAudioUrl(id: string): string`; `playWord(word: Word): Promise<boolean>` (true when the clip or the speech fallback started, or a newer call replaced it; false when nothing can play); `stopWord(): void`. Test setup stubs `HTMLMediaElement.play` (resolves) and `pause`, which jsdom does not implement.

Verified on 2026-12-22: every word id has a clip in the legacy app (`sw_001` to `sw_100` in `assets/audio/english`, `yw_001` to `yw_050` in `assets/audio/yoruba`, 3.3 MB in total). They go in `public/` so the URL is predictable from the id. The service worker precache only takes js, css and html, so clips are fetched when played. A missing clip returns `index.html` from the Vercel rewrite, which fails to decode and lands in the fallback.

- [ ] **Step 1: Copy the clips**

Run in PowerShell from `C:\Users\hp\SabiSpell-V1\SabiSpell\web` (copy, do not move: the legacy app still uses them until plan 1c-C):

```powershell
New-Item -ItemType Directory -Force public\audio\words | Out-Null
Copy-Item ..\assets\audio\english\sw_*.mp3, ..\assets\audio\yoruba\yw_*.mp3 public\audio\words
(Get-ChildItem public\audio\words).Count
```

Expected: `150`.

- [ ] **Step 2: Write the failing test**

Create `src/services/wordAudio.test.ts`:

```ts
import { existsSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../data/collections';
import { playWord, stopWord, wordAudioUrl } from './wordAudio';

const omi = COLLECTIONS.yoruba.words[0];
const english = COLLECTIONS.classic.words[0];

class FakeUtterance {
  lang = '';
  rate = 1;
  onstart: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

function stubSpeech(voices: string[], outcome: 'start' | 'error' = 'start') {
  const speak = vi.fn((u: FakeUtterance) => (outcome === 'start' ? u.onstart?.() : u.onerror?.()));
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn(), getVoices: () => voices.map((lang) => ({ lang })) });
  return speak;
}

let play: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  play = vi.spyOn(HTMLMediaElement.prototype, 'play');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('word audio', () => {
  it('has a clip on disk for every word', () => {
    const words = Object.values(COLLECTIONS).flatMap((c) => c.words);
    expect(words.filter((w) => !existsSync(`public${wordAudioUrl(w.id)}`)).map((w) => w.id)).toEqual([]);
  });

  it('plays the clip and does not use speech', async () => {
    const speak = stubSpeech(['en-GB']);
    play.mockResolvedValue(undefined);
    await expect(playWord(english)).resolves.toBe(true);
    expect((play.mock.contexts[0] as HTMLAudioElement).src).toContain('/audio/words/sw_001.mp3');
    expect(speak).not.toHaveBeenCalled();
  });

  it('falls back to speech when the clip fails', async () => {
    const speak = stubSpeech(['en-GB']);
    play.mockRejectedValue(new Error('404'));
    await expect(playWord(english)).resolves.toBe(true);
    expect(speak.mock.calls[0][0].text).toBe('aberration');
  });

  it('reads the phonetic spelling when the device has no Yoruba voice', async () => {
    play.mockRejectedValue(new Error('404'));
    let speak = stubSpeech(['en-GB']);
    await playWord(omi);
    expect(speak.mock.calls[0][0].text).toBe('oh-mee');
    speak = stubSpeech(['en-GB', 'yo-NG']);
    await playWord(omi);
    expect(speak.mock.calls[0][0]).toMatchObject({ text: 'omi', lang: 'yo-NG' });
  });

  it('reports failure when neither clip nor speech works', async () => {
    play.mockRejectedValue(new Error('404'));
    await expect(playWord(english)).resolves.toBe(false); // jsdom has no speechSynthesis
    stubSpeech(['en-GB'], 'error');
    await expect(playWord(english)).resolves.toBe(false);
  });

  it('gives up on a stalled clip', async () => {
    vi.useFakeTimers();
    play.mockReturnValue(new Promise(() => {}));
    const result = playWord(english);
    await vi.advanceTimersByTimeAsync(4000);
    await expect(result).resolves.toBe(false);
  });

  it('a replaced or stopped word is not a failure', async () => {
    let reject!: (e: Error) => void;
    play.mockReturnValueOnce(new Promise((_, r) => (reject = r)));
    const first = playWord(english);
    stopWord();
    reject(new Error('AbortError'));
    await expect(first).resolves.toBe(true);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/services/wordAudio.test.ts`
Expected: FAIL (cannot resolve `./wordAudio`).

- [ ] **Step 4: Implement**

Create `src/services/wordAudio.ts`:

```ts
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
```

In `src/test-setup.ts`, replace:

```ts
// jsdom has no matchMedia. Default to "nothing matches"; tests override it when needed.
```

with:

```ts
// jsdom does not implement media playback.
HTMLMediaElement.prototype.play = () => Promise.resolve();
HTMLMediaElement.prototype.pause = () => {};

// jsdom has no matchMedia. Default to "nothing matches"; tests override it when needed.
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/services/wordAudio.test.ts`
Expected: PASS.

- [ ] **Step 6: Checkpoint**

Run: `npx vitest run; npm run build; (Get-ChildItem dist\audio\words).Count`
Expected: all green, build succeeds, `150`. Then the owner commits: `feat(web): add word clips and the word audio service (1c-B task 5)`

---

### Task 6: Sound effects

**Files:**
- Create: `public/audio/effects/{correct,correct-yoruba,wrong}.mp3` (trimmed), `src/services/effects.ts`
- Test: `src/services/effects.test.ts`

**Interfaces:**
- Consumes: `useSettingsStore` (`soundEffects`), `CollectionId`.
- Produces: `playEffect(isCorrect: boolean, collection: CollectionId): void`. Silent when "Sound effects" is off. Never throws.

The legacy effect files are 0.5 to 1.2 MB each because they hold 20 to 40 seconds of audio, and the old app stopped them after 1.2 seconds (3 seconds for the talking drum). Ship only that part.

- [ ] **Step 1: Trim the effects**

Create a throwaway file `trim-effects.mjs` in `web/` with this content:

```js
// Copies whole MP3 frames (MPEG-1 Layer III, 48 kHz) until the wanted length is reached. No re-encoding.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const [src, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const [from, to, seconds] of [
  ['streak_pop', 'correct', 1.2],
  ['gangan_correct', 'correct-yoruba', 3],
  ['wrong_wazobia', 'wrong', 1.2],
]) {
  const b = readFileSync(`${src}/${from}.mp3`);
  let i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]); // skip the ID3 tag
  const frames = [];
  for (let n = 0; n <= Math.round(seconds / 0.024); n++) {
    if (b[i] !== 0xff || (b[i + 1] & 0xfe) !== 0xfa || ((b[i + 2] >> 2) & 3) !== 1) throw new Error(`${from}: bad frame ${n}`);
    const size = 3 * KBPS[b[i + 2] >> 4] + ((b[i + 2] >> 1) & 1);
    if (n > 0) frames.push(b.subarray(i, i + size)); // frame 0 is the VBR header with the old length
    i += size;
  }
  writeFileSync(`${out}/${to}.mp3`, Buffer.concat(frames));
  console.log(to, frames.length, 'frames');
}
```

Run in PowerShell from `web`:

```powershell
node trim-effects.mjs ..\assets\audio public\audio\effects
Remove-Item trim-effects.mjs
Get-ChildItem public\audio\effects | Select-Object Name, Length
```

Expected: `correct 50 frames`, `correct-yoruba 125 frames`, `wrong 50 frames`, and each file under 100 KB. Play each file once in a browser to confirm it sounds right.

- [ ] **Step 2: Write the failing test**

Create `src/services/effects.test.ts`:

```ts
import { existsSync, statSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '../store/settingsStore';
import { playEffect } from './effects';

let play: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  useSettingsStore.setState({ soundEffects: true });
  play = vi.spyOn(HTMLMediaElement.prototype, 'play');
});
afterEach(() => vi.restoreAllMocks());

const played = () => new URL((play.mock.contexts[0] as HTMLAudioElement).src).pathname;

describe('playEffect', () => {
  it.each([
    [true, 'classic', '/audio/effects/correct.mp3'],
    [true, 'yoruba', '/audio/effects/correct-yoruba.mp3'],
    [false, 'yoruba', '/audio/effects/wrong.mp3'],
  ] as const)('correct=%s in %s plays %s', (isCorrect, collection, path) => {
    playEffect(isCorrect, collection);
    expect(played()).toBe(path);
    expect(existsSync(`public${path}`)).toBe(true);
    expect(statSync(`public${path}`).size).toBeLessThan(150_000);
  });

  it('is silent when sound effects are off', () => {
    useSettingsStore.setState({ soundEffects: false });
    playEffect(true, 'classic');
    expect(play).not.toHaveBeenCalled();
  });

  it('swallows playback errors', async () => {
    play.mockRejectedValue(new Error('blocked'));
    expect(() => playEffect(true, 'classic')).not.toThrow();
    await Promise.resolve();
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/services/effects.test.ts`
Expected: FAIL (cannot resolve `./effects`).

- [ ] **Step 4: Implement**

Create `src/services/effects.ts`:

```ts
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/services/effects.test.ts`
Expected: PASS.

- [ ] **Step 6: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add trimmed sound effects with a mute setting (1c-B task 6)`

---

## Phase B: Round logic (no UI)

### Task 7: Missed words list in the profile

**Files:**
- Modify: `src/config.ts`, `src/store/profileStore.ts`
- Test: `src/store/missedWords.test.ts`

**Interfaces:**
- Consumes: `capHistory`, `updateWordHistory`, `pickValid` (already in the store file).
- Produces: `Profile.missed_words: Record<CollectionId, string[]>`; action `updateMissed(collection: CollectionId, wordId: string, missed: boolean): void`; `Config.MISSED_WORDS_CAP = 50`; `Config.HINTS_PER_ROUND = 2` (used in Task 10).

No persist version bump: `merge` fills a missing `missed_words` with the empty default, so profiles saved by 1c-A load unchanged.

- [ ] **Step 1: Write the failing test**

Create `src/store/missedWords.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/store/missedWords.test.ts`
Expected: FAIL (`updateMissed is not a function`).

- [ ] **Step 3: Implement**

In `src/config.ts`, replace:

```ts
  WORD_HISTORY_CAP: 500,
```

with:

```ts
  WORD_HISTORY_CAP: 500,
  MISSED_WORDS_CAP: 50,
  HINTS_PER_ROUND: 2,
```

In `src/store/profileStore.ts`, replace:

```ts
  word_history: Record<CollectionId, string[]>;
  energy: number;
```

with:

```ts
  word_history: Record<CollectionId, string[]>;
  missed_words: Record<CollectionId, string[]>;
  energy: number;
```

In `src/store/profileStore.ts`, replace:

```ts
    word_history: perCollection(() => []),
```

with:

```ts
    word_history: perCollection(() => []),
    missed_words: perCollection(() => []),
```

In `src/store/profileStore.ts`, replace:

```ts
  addWordToHistory(collection: CollectionId, wordId: string): void;
```

with:

```ts
  addWordToHistory(collection: CollectionId, wordId: string): void;
  updateMissed(collection: CollectionId, wordId: string, missed: boolean): void;
```

In `src/store/profileStore.ts`, replace:

```ts
      recordPlay: (today = todayISO()) =>
```

with:

```ts
      updateMissed: (collection, wordId, missed) =>
        set((s) => {
          if (!Object.hasOwn(COLLECTIONS, collection)) return {};
          const list = s.missed_words[collection];
          const next = missed
            ? capHistory(updateWordHistory(list, wordId), Config.MISSED_WORDS_CAP)
            : list.filter((id) => id !== wordId);
          return { missed_words: { ...s.missed_words, [collection]: next } };
        }),

      recordPlay: (today = todayISO()) =>
```

In `src/store/profileStore.ts`, replace:

```ts
          graduations: pickValid(current.graduations, saved.graduations, (v) => typeof v === 'string'),
```

with:

```ts
          missed_words: pickValid(
            current.missed_words,
            saved.missed_words,
            (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
          ),
          graduations: pickValid(current.graduations, saved.graduations, (v) => typeof v === 'string'),
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/store`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): store missed words per collection (1c-B task 7)`

---

### Task 8: Answer scoring (pure)

**Files:**
- Create: `src/services/scoring.ts`
- Test: `src/services/scoring.test.ts`

**Interfaces:**
- Consumes: `calculateSSRDelta(playerSSR, wordSSR, isCorrect, kFactor)`, `calculateReward(wordSSR, isCorrect, currentStreak, options)`, `isSameSpelling(a, b)`.
- Produces: `scoreAnswer(input: ScoreInput): Score` with `Score = { isCorrect: boolean; delta: number; reward: RewardResult }`.

`ScoreInput.spellStreak` is the number of correct answers in a row before this one, as in the legacy app.

- [ ] **Step 1: Write the failing test**

Create `src/services/scoring.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from '../data/collections';
import { scoreAnswer, type ScoreInput } from './scoring';

const word = { ...COLLECTIONS.classic.words[0], text: 'aberration', ssr: 1100 };
const base: ScoreInput = {
  word,
  answer: 'aberration',
  skill: 1100,
  kFactor: 24,
  spellStreak: 0,
  isRepeat: false,
  wasHinted: false,
  practice: false,
  isDaily: false,
};

describe('scoreAnswer', () => {
  it('correct answer at equal skill', () => {
    expect(scoreAnswer(base)).toEqual({ isCorrect: true, delta: 14, reward: { xp: 20, coins: 10 } });
  });

  it('wrong answer pays nothing and lowers skill', () => {
    expect(scoreAnswer({ ...base, answer: 'aberation' })).toEqual({
      isCorrect: false,
      delta: -6,
      reward: { xp: 0, coins: 0 },
    });
  });

  it('a hint halves pay and the skill change', () => {
    expect(scoreAnswer({ ...base, wasHinted: true, spellStreak: 10, isDaily: true })).toEqual({
      isCorrect: true,
      delta: 7,
      reward: { xp: 10, coins: 5 },
    });
  });

  it('a repeat word counts for a quarter, up or down', () => {
    expect(scoreAnswer({ ...base, isRepeat: true })).toEqual({
      isCorrect: true,
      delta: 4,
      reward: { xp: 5, coins: 3 },
    });
    expect(scoreAnswer({ ...base, isRepeat: true, answer: 'x' }).delta).toBe(-1);
  });

  it('streak and daily bonuses reach the reward', () => {
    expect(scoreAnswer({ ...base, spellStreak: 3, isDaily: true }).reward).toEqual({ xp: 32, coins: 16 });
  });

  it('practice changes nothing', () => {
    expect(scoreAnswer({ ...base, practice: true })).toEqual({
      isCorrect: true,
      delta: 0,
      reward: { xp: 0, coins: 0 },
    });
  });

  it('never returns negative zero', () => {
    const r = scoreAnswer({ ...base, answer: 'x', isRepeat: true, wasHinted: true, skill: 1100, kFactor: 4 });
    expect(Object.is(r.delta, 0)).toBe(true);
  });

  it('uses the collection k-factor', () => {
    const { kFactor } = COLLECTIONS.yoruba;
    expect(scoreAnswer({ ...base, kFactor }).delta).toBe(19);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/services/scoring.test.ts`
Expected: FAIL (cannot resolve `./scoring`).

- [ ] **Step 3: Implement**

Create `src/services/scoring.ts`:

```ts
import { Config } from '../config';
import type { Word } from '../types';
import { calculateReward, type RewardResult } from './economy';
import { isSameSpelling } from './letters';
import { calculateSSRDelta } from './ssr';

export interface ScoreInput {
  word: Word;
  answer: string;
  skill: number;
  kFactor: number;
  /** Correct answers in a row before this one. */
  spellStreak: number;
  isRepeat: boolean;
  wasHinted: boolean;
  practice: boolean;
  isDaily: boolean;
}

export interface Score {
  isCorrect: boolean;
  delta: number;
  reward: RewardResult;
}

export function scoreAnswer(i: ScoreInput): Score {
  const isCorrect = isSameSpelling(i.answer, i.word.text);
  const reward = calculateReward(i.word.ssr, isCorrect, i.spellStreak, {
    isDailyChallenge: i.isDaily,
    isRepeat: i.isRepeat,
    wasHinted: i.wasHinted,
    practice: i.practice,
  });
  if (i.practice) return { isCorrect, delta: 0, reward };
  const factor = (i.wasHinted ? Config.HINTED_FACTOR : 1) * (i.isRepeat ? Config.REPEAT_WORD_FACTOR : 1);
  const full = calculateSSRDelta(i.skill, i.word.ssr, isCorrect, i.kFactor);
  // "+ 0" turns -0 into 0.
  return { isCorrect, delta: Math.round(full * factor) + 0, reward };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/services/scoring.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add pure answer scoring (1c-B task 8)`

---

### Task 9: Game store: round setup, input, hint and timer state

**Files:**
- Modify: `src/store/gameStore.ts`
- Test: `src/store/gameStore.test.ts`

**Interfaces:**
- Consumes: `Config.TIME_PER_WORD_SEC`, `RewardResult`.
- Produces: `useGameStore` state `phase: 'idle' | 'playing' | 'feedback'`, `collection`, `practice`, `isDaily`, `total`, `xpAtStart`, `input`, `hinted`, `secondsLeft`, `leaveOpen` plus the existing fields; actions `startNewSession(setup?: Partial<RoundSetup>)`, `setCurrentWord(word)`, `recordAnswer(isCorrect, userInput, detail?: Partial<AnswerDetail>)`, `endSession()`, `setInput(input)`, `applyHint(input)`, `tick()`, `setLeaveOpen(open)`; helper `isRoundFinished(s): boolean`. `SessionHistoryItem = { word, isCorrect, userInput, wasHinted, timedOut, delta, reward }`.

The game store is memory only. A reload during a round drops the round; words already checked are already saved in the profile.

- [ ] **Step 1: Write the failing test**

In `src/store/gameStore.test.ts`, replace:

```ts
  it('marks the session complete and resets on a new one', () => {
```

with:

```ts
  it('starts a round from a setup', () => {
    useGameStore.getState().startNewSession({ collection: 'yoruba', total: 5, isDaily: true, spellStreak: 3 });
    expect(useGameStore.getState()).toMatchObject({
      collection: 'yoruba', total: 5, isDaily: true, practice: false, spellStreak: 3, phase: 'idle',
    });
  });

  it('a new word clears the input, hint and timer', () => {
    const g = useGameStore.getState();
    g.setCurrentWord(word('a'));
    g.setInput('x');
    g.applyHint('a');
    g.tick();
    expect(useGameStore.getState()).toMatchObject({ input: 'a', hinted: true, secondsLeft: 44, phase: 'playing' });
    g.setCurrentWord(word('b'));
    expect(useGameStore.getState()).toMatchObject({ input: '', hinted: false, secondsLeft: 45, phase: 'playing' });
  });

  it('the timer stops at zero', () => {
    useGameStore.setState({ secondsLeft: 1 });
    useGameStore.getState().tick();
    useGameStore.getState().tick();
    expect(useGameStore.getState().secondsLeft).toBe(0);
  });

  it('stores the answer detail and knows when the round is finished', () => {
    const g = useGameStore.getState();
    g.startNewSession({ total: 1 });
    g.setCurrentWord(word('a'));
    expect(isRoundFinished(useGameStore.getState())).toBe(false);
    g.recordAnswer(true, 'a', { delta: 7, wasHinted: true, reward: { xp: 10, coins: 5 } });
    const s = useGameStore.getState();
    expect(s.phase).toBe('feedback');
    expect(s.sessionHistory[0]).toMatchObject({ delta: 7, wasHinted: true, timedOut: false, reward: { xp: 10, coins: 5 } });
    expect(isRoundFinished(s)).toBe(true);
  });

  it('practice does not touch the spell streak', () => {
    const g = useGameStore.getState();
    g.startNewSession({ practice: true, spellStreak: 2 });
    g.setCurrentWord(word('a'));
    g.recordAnswer(false, 'x');
    expect(useGameStore.getState().spellStreak).toBe(2);
  });

  it('marks the session complete and resets on a new one', () => {
```

In `src/store/gameStore.test.ts`, replace:

```ts
import { useGameStore } from './gameStore';
```

with:

```ts
import { isRoundFinished, useGameStore } from './gameStore';
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/store/gameStore.test.ts`
Expected: FAIL (`g.setInput is not a function`, `isRoundFinished is not a function`).

- [ ] **Step 3: Implement**

Replace `src/store/gameStore.ts` with:

```ts
import { create } from 'zustand';
import { Config } from '../config';
import type { RewardResult } from '../services/economy';
import type { CollectionId, Word } from '../types';

export interface AnswerDetail {
  wasHinted: boolean;
  timedOut: boolean;
  /** Skill level change that was applied. */
  delta: number;
  /** Coins and XP actually granted, after the daily cap. */
  reward: RewardResult;
}

export interface SessionHistoryItem extends AnswerDetail {
  word: Word;
  isCorrect: boolean;
  userInput: string;
}

export interface RoundSetup {
  collection: CollectionId | null;
  practice: boolean;
  isDaily: boolean;
  total: number;
  xpAtStart: number;
  spellStreak: number;
}

export type RoundPhase = 'idle' | 'playing' | 'feedback';

interface GameState extends RoundSetup {
  phase: RoundPhase;
  currentWord: Word | null;
  input: string;
  hinted: boolean;
  secondsLeft: number;
  leaveOpen: boolean;
  sessionWords: string[];
  sessionScore: number;
  isComplete: boolean;
  sessionHistory: SessionHistoryItem[];
  startNewSession(setup?: Partial<RoundSetup>): void;
  setCurrentWord(word: Word): void;
  setInput(input: string): void;
  applyHint(input: string): void;
  tick(): void;
  recordAnswer(isCorrect: boolean, userInput: string, detail?: Partial<AnswerDetail>): void;
  setLeaveOpen(open: boolean): void;
  endSession(): void;
}

const freshWord = () => ({ input: '', hinted: false, secondsLeft: Config.TIME_PER_WORD_SEC as number });

const emptySession = () => ({
  collection: null as CollectionId | null,
  practice: false,
  isDaily: false,
  total: Config.WORDS_PER_ROUND as number,
  xpAtStart: 0,
  phase: 'idle' as RoundPhase,
  currentWord: null as Word | null,
  ...freshWord(),
  leaveOpen: false,
  sessionWords: [] as string[],
  sessionScore: 0,
  spellStreak: 0,
  isComplete: false,
  sessionHistory: [] as SessionHistoryItem[],
});

export const useGameStore = create<GameState>((set, get) => ({
  ...emptySession(),

  startNewSession: (setup = {}) => set({ ...emptySession(), ...setup }),

  setCurrentWord: (word) =>
    set((s) => ({
      currentWord: word,
      phase: 'playing',
      ...freshWord(),
      sessionWords: s.sessionWords.includes(word.id) ? s.sessionWords : [...s.sessionWords, word.id],
    })),

  setInput: (input) => set({ input }),
  applyHint: (input) => set({ input, hinted: true }),
  tick: () => set((s) => ({ secondsLeft: Math.max(0, s.secondsLeft - 1) })),

  recordAnswer: (isCorrect, userInput, detail = {}) => {
    const { currentWord } = get();
    if (!currentWord) return;
    const item: SessionHistoryItem = {
      word: currentWord,
      isCorrect,
      userInput,
      wasHinted: false,
      timedOut: false,
      delta: 0,
      reward: { xp: 0, coins: 0 },
      ...detail,
    };
    set((s) => ({
      phase: 'feedback',
      leaveOpen: false,
      sessionScore: s.sessionScore + (isCorrect ? 1 : 0),
      spellStreak: s.practice ? s.spellStreak : isCorrect ? s.spellStreak + 1 : 0,
      sessionHistory: [...s.sessionHistory, item],
    }));
  },

  setLeaveOpen: (leaveOpen) => set({ leaveOpen }),

  endSession: () => set({ isComplete: true, phase: 'idle', leaveOpen: false }),
}));

export function isRoundFinished(s: { sessionHistory: unknown[]; total: number }): boolean {
  return s.sessionHistory.length > 0 && s.sessionHistory.length >= s.total;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/store/gameStore.test.ts`
Expected: PASS, including the older tests.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add round, hint and timer state to the game store (1c-B task 9)`

---

### Task 10: Round actions: begin, hint, submit, next

**Files:**
- Create: `src/store/roundActions.ts`
- Test: `src/store/roundActions.test.ts`

**Interfaces:**
- Consumes: `scoreAnswer` (Task 8), `revealNext` (Task 4), `getNextWord(playerSSR, words, sessionWords, wordHistory, rng?)`, `hintPrice(skill)`, game store (Task 9), and profile store `startRound`, `claimDaily`, `buyHint`, `updateSSR`, `applyRoundReward`, `addWordToHistory`, `updateMissed`, `recordPlay`.
- Produces: `beginRound(collection, opts?: { practice?, now?, today?, rng? }): 'started' | 'no-energy' | 'no-words'`; `hintProblem(): string | null`; `takeHint(): boolean`; `submitAnswer(opts?: { timedOut?, today? }): SessionHistoryItem | null`; `nextWord(rng?): boolean`.

This is the only place that moves coins, XP, skill, streak or energy for a round. Screens call these functions and never the profile actions directly.

Rules implemented here:
- Energy is charged once, in `beginRound`, after a first word is found. Practice never charges.
- **Daily challenge = the first scored round of the local day.** `claimDaily()` runs when that round starts, and all its words get the daily bonus.
- `word_history` gets correct answers only (graduation counts distinct correct words), so "repeat" means "already spelled correctly before".
- A wrong word joins the missed list; a correct answer in any mode removes it.
- The spell streak carries over between rounds until a wrong answer, a left round or an app reload.

- [ ] **Step 1: Write the failing test**

Create `src/store/roundActions.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { hintPrice } from '../services/economy';
import { isRoundFinished, useGameStore } from './gameStore';
import { useProfileStore } from './profileStore';
import { beginRound, hintProblem, nextWord, submitAnswer, takeHint } from './roundActions';

const DAY = '2026-12-22';
const NEXT_DAY = '2026-12-23';
const opts = { now: 1000, today: DAY, rng: () => 0 };
const profile = () => useProfileStore.getState();
const game = () => useGameStore.getState();

function answer(correct: boolean, today = DAY) {
  game().setInput(correct ? game().currentWord!.text : 'zzz');
  return submitAnswer({ today })!;
}

beforeEach(() => {
  localStorage.clear();
  profile().reset(0);
  useProfileStore.setState({ coins: 100, last_daily_date: DAY }); // daily already claimed unless a test says otherwise
  game().startNewSession();
});

describe('beginRound', () => {
  it('charges the collection energy cost once and shows a word', () => {
    expect(beginRound('yoruba', opts)).toBe('started');
    expect(profile().energy).toBe(3);
    expect(game()).toMatchObject({ phase: 'playing', collection: 'yoruba', total: 5, practice: false });
    nextWord();
    expect(profile().energy).toBe(3);
  });

  it('refuses without energy and leaves the session untouched', () => {
    useProfileStore.setState({ energy: 1, last_energy_refill_ts: 1000 });
    expect(beginRound('yoruba', opts)).toBe('no-energy');
    expect(profile().energy).toBe(1);
    expect(game().phase).toBe('idle');
  });

  it('the first scored round of the day is the daily challenge', () => {
    useProfileStore.setState({ last_daily_date: '' });
    beginRound('classic', opts);
    expect(game().isDaily).toBe(true);
    beginRound('classic', opts);
    expect(game().isDaily).toBe(false);
    beginRound('classic', { ...opts, today: NEXT_DAY });
    expect(game().isDaily).toBe(true);
  });
});

describe('submitAnswer', () => {
  it('correct: pays, raises skill, records history and streak', () => {
    beginRound('classic', opts);
    const item = answer(true);
    expect(item.isCorrect).toBe(true);
    expect(item.delta).toBeGreaterThan(0);
    expect(profile().ssr.classic).toBe(1100 + item.delta);
    expect(profile().coins).toBe(100 + item.reward.coins);
    expect(profile().xp).toBe(item.reward.xp);
    expect(profile().word_history.classic).toEqual([item.word.id]);
    expect(profile().daily_streak).toBe(1);
  });

  it('wrong: no pay, lower skill, not in history, on the missed list', () => {
    beginRound('classic', opts);
    const item = answer(false);
    expect(item).toMatchObject({ isCorrect: false, reward: { xp: 0, coins: 0 } });
    expect(profile().ssr.classic).toBe(1100 + item.delta);
    expect(item.delta).toBeLessThan(0);
    expect(profile().coins).toBe(100);
    expect(profile().word_history.classic).toEqual([]);
    expect(profile().missed_words.classic).toEqual([item.word.id]);
    expect(profile().daily_streak).toBe(1);
  });

  it('scores a word only once', () => {
    beginRound('classic', opts);
    answer(true);
    const coins = profile().coins;
    expect(submitAnswer({ today: DAY })).toBeNull();
    expect(profile().coins).toBe(coins);
    expect(game().sessionHistory).toHaveLength(1);
  });

  it('a repeat word pays a quarter', () => {
    beginRound('classic', opts);
    useProfileStore.setState({ word_history: { classic: [game().currentWord!.id], yoruba: [] } });
    expect(answer(true).reward).toEqual({ xp: 5, coins: 3 }); // sw_001 pays 20 XP and 10 coins the first time
  });

  it('reports the granted reward after the daily cap', () => {
    useProfileStore.setState({ daily_earned: { coins: 600, xp: 1200 }, daily_date: DAY });
    beginRound('classic', opts);
    const { reward } = answer(true);
    expect(reward.coins).toBeLessThanOrEqual(3);
    expect(profile().coins).toBe(100 + reward.coins);
  });

  it('marks a timeout', () => {
    beginRound('classic', opts);
    expect(submitAnswer({ timedOut: true, today: DAY })).toMatchObject({ timedOut: true, isCorrect: false });
  });
});

describe('hints', () => {
  it('charges the shown price and fills the next letter', () => {
    beginRound('classic', opts);
    const price = hintPrice(profile().ssr.classic);
    expect(takeHint()).toBe(true);
    expect(profile().coins).toBe(100 - price);
    expect(game()).toMatchObject({ hinted: true, input: game().currentWord!.text[0] });
  });

  it('allows one per word and two per round', () => {
    beginRound('classic', opts);
    takeHint();
    expect(hintProblem()).toBe('You already used a hint on this word.');
    expect(takeHint()).toBe(false);
    answer(true);
    nextWord(() => 0);
    expect(takeHint()).toBe(true);
    answer(true);
    nextWord(() => 0);
    expect(hintProblem()).toBe('No hints left this round.');
    const coins = profile().coins;
    expect(takeHint()).toBe(false);
    expect(profile().coins).toBe(coins);
  });

  it('needs enough coins', () => {
    useProfileStore.setState({ coins: 5 });
    beginRound('classic', opts);
    expect(hintProblem()).toBe('You need 6 coins for a hint.');
    expect(takeHint()).toBe(false);
    expect(game().hinted).toBe(false);
  });
});

describe('practice', () => {
  it('uses only missed words, is free, and changes nothing but the missed list', () => {
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: 1000 });
    profile().updateMissed('classic', 'sw_001', true);
    profile().updateMissed('classic', 'sw_002', true);
    const before = { ...profile() };
    expect(beginRound('classic', { ...opts, practice: true })).toBe('started');
    expect(game()).toMatchObject({ total: 2, practice: true, isDaily: false });
    expect(hintProblem()).toBe('Hints are off in practice.');
    const right = answer(true).word.id;
    expect(nextWord(() => 0)).toBe(true);
    const wrong = answer(false).word.id;
    expect(isRoundFinished(game())).toBe(true);
    expect(profile().missed_words.classic).toEqual([wrong]);
    expect([right, wrong].sort()).toEqual(['sw_001', 'sw_002']);
    for (const key of ['coins', 'xp', 'ssr', 'energy', 'word_history', 'daily_streak', 'last_daily_date'] as const) {
      expect(profile()[key]).toEqual(before[key]);
    }
  });

  it('has nothing to do with an empty list', () => {
    expect(beginRound('classic', { ...opts, practice: true })).toBe('no-words');
  });
});

describe('nextWord', () => {
  it('gives five different words, then stops', () => {
    beginRound('classic', opts);
    for (let i = 1; i < 5; i++) {
      answer(true);
      expect(nextWord()).toBe(true);
    }
    answer(true);
    expect(nextWord()).toBe(false);
    expect(new Set(game().sessionWords).size).toBe(5);
    expect(game().spellStreak).toBe(5);
    beginRound('classic', opts);
    expect(game().spellStreak).toBe(5);
  });

  it('does nothing before the word is answered', () => {
    beginRound('classic', opts);
    const id = game().currentWord!.id;
    expect(nextWord()).toBe(false);
    expect(game().currentWord!.id).toBe(id);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/store/roundActions.test.ts`
Expected: FAIL (cannot resolve `./roundActions`).

- [ ] **Step 3: Implement**

Create `src/store/roundActions.ts`:

```ts
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { hintPrice } from '../services/economy';
import { revealNext } from '../services/letters';
import { scoreAnswer } from '../services/scoring';
import { todayISO } from '../services/streak';
import { getNextWord } from '../services/wordbank';
import type { CollectionId, Word } from '../types';
import { isRoundFinished, useGameStore, type SessionHistoryItem } from './gameStore';
import { useProfileStore } from './profileStore';

function wordPool(collection: CollectionId, practice: boolean): Word[] {
  const { words } = COLLECTIONS[collection];
  if (!practice) return words;
  const missed = useProfileStore.getState().missed_words[collection];
  return words.filter((w) => missed.includes(w.id));
}

function pickWord(collection: CollectionId, practice: boolean, used: string[], rng?: () => number): Word | null {
  const p = useProfileStore.getState();
  const history = practice ? [] : p.word_history[collection];
  return getNextWord(p.ssr[collection], wordPool(collection, practice), used, history, rng);
}

interface BeginOptions {
  practice?: boolean;
  now?: number;
  today?: string;
  rng?: () => number;
}

export function beginRound(
  collection: CollectionId,
  { practice = false, now = Date.now(), today = todayISO(), rng }: BeginOptions = {},
): 'started' | 'no-energy' | 'no-words' {
  const word = pickWord(collection, practice, [], rng);
  if (!word) return 'no-words';
  if (!practice && !useProfileStore.getState().startRound(collection, now)) return 'no-energy';
  // Daily challenge: the first scored round of the local day.
  const isDaily = !practice && useProfileStore.getState().claimDaily(today);
  const game = useGameStore.getState();
  game.startNewSession({
    collection,
    practice,
    isDaily,
    total: Math.min(Config.WORDS_PER_ROUND, wordPool(collection, practice).length),
    xpAtStart: useProfileStore.getState().xp,
    spellStreak: game.spellStreak,
  });
  game.setCurrentWord(word);
  return 'started';
}

/** Why a hint cannot be bought right now, or null when it can. */
export function hintProblem(): string | null {
  const g = useGameStore.getState();
  const p = useProfileStore.getState();
  if (!g.collection || g.phase !== 'playing') return 'No word to hint.';
  if (g.practice) return 'Hints are off in practice.';
  if (g.hinted) return 'You already used a hint on this word.';
  if (g.sessionHistory.filter((h) => h.wasHinted).length >= Config.HINTS_PER_ROUND) return 'No hints left this round.';
  const price = hintPrice(p.ssr[g.collection]);
  return p.coins < price ? `You need ${price} coins for a hint.` : null;
}

export function takeHint(): boolean {
  if (hintProblem()) return false;
  const g = useGameStore.getState();
  const p = useProfileStore.getState();
  if (!p.buyHint(p.ssr[g.collection!])) return false;
  g.applyHint(revealNext(g.input, g.currentWord!.text));
  return true;
}

export function submitAnswer({ timedOut = false, today = todayISO() } = {}): SessionHistoryItem | null {
  const g = useGameStore.getState();
  if (g.phase !== 'playing' || !g.currentWord || !g.collection) return null;
  const { collection, currentWord: word, practice } = g;
  const p = useProfileStore.getState();
  const { isCorrect, delta, reward } = scoreAnswer({
    word,
    answer: g.input,
    skill: p.ssr[collection],
    kFactor: COLLECTIONS[collection].kFactor,
    spellStreak: g.spellStreak,
    isRepeat: p.word_history[collection].includes(word.id),
    wasHinted: g.hinted,
    practice,
    isDaily: g.isDaily,
  });
  let granted = reward;
  if (!practice) {
    p.updateSSR(collection, delta);
    granted = p.applyRoundReward(reward, today);
    if (isCorrect) p.addWordToHistory(collection, word.id);
    p.recordPlay(today);
  }
  p.updateMissed(collection, word.id, !isCorrect);
  g.recordAnswer(isCorrect, g.input, { wasHinted: g.hinted, timedOut, delta, reward: granted });
  return useGameStore.getState().sessionHistory.at(-1)!;
}

/** Shows the next word. False when the round is over or the current word is unanswered. */
export function nextWord(rng?: () => number): boolean {
  const g = useGameStore.getState();
  if (g.phase !== 'feedback' || !g.collection || isRoundFinished(g)) return false;
  const word = pickWord(g.collection, g.practice, g.sessionWords, rng);
  if (!word) return false;
  g.setCurrentWord(word);
  return true;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/store/roundActions.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add round orchestration (energy, scoring, hints, practice) (1c-B task 10)`

---

## Phase C: Round components

### Task 11: Motion classes

**Files:**
- Modify: `src/index.css`
- Test: `src/index.css.test.ts`

**Interfaces:**
- Consumes: the reduced-motion rules already in `index.css`.
- Produces: classes `anim-pop` (120 ms slot fill), `anim-flip` (tile flip; set `animationDelay` in 40 ms steps), `anim-shake` (300 ms), `anim-reveal` (fades in after the shake), `anim-flame` (once), `anim-promote` (800 ms), `anim-fade` (200 ms), `anim-slide` (220 ms); attribute `data-still` which switches off all motion below it (placement test). Programmatic focus on an `h2 tabindex="-1"` shows no ring.

- [ ] **Step 1: Write the failing test**

In `src/index.css.test.ts`, replace:

```ts
  it('handles reduced motion from the OS and from the in-app flag', () => {
```

with:

```ts
  it('defines feedback animations only when motion is allowed', () => {
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(at).toBeGreaterThan(-1);
    for (const name of ['pop', 'flip', 'shake', 'reveal', 'flame', 'promote', 'fade', 'slide']) {
      expect(css.indexOf(`.anim-${name}`)).toBeGreaterThan(at);
    }
    // Only transform and opacity are animated.
    const block = css.slice(at);
    for (const [, body] of block.matchAll(/@keyframes sabi-[a-z]+\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
      expect(body.replace(/transform|opacity/g, '')).not.toMatch(/[a-z-]+:\s/);
    }
  });

  it('data-still switches motion off', () => {
    expect(css).toMatch(/\[data-still\] \*[^{]*\{[^}]*animation:\s*none/);
  });

  it('handles reduced motion from the OS and from the in-app flag', () => {
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/index.css.test.ts`
Expected: FAIL (`expected -1 to be greater than -1`).

- [ ] **Step 3: Implement**

In `src/index.css`, replace:

```css
:root[data-reduce-motion="true"] *::after {
  animation-duration: 0.01ms !important;
```

with:

```css
:root[data-reduce-motion="true"] *::after {
  animation-delay: 0ms !important;
  animation-duration: 0.01ms !important;
```

In `src/index.css`, replace:

```css
@media (forced-colors: active) {
```

with:

```css
/* Same for the answer result and placement headings, which receive focus when they appear. */
h2[tabindex="-1"]:focus {
  outline: none;
}

@media (forced-colors: active) {
```

In `src/index.css`, replace:

```css
/* Motion: 1 means animate, 0 means do not. Components read this through useReducedMotion. */
```

with:

```css
/* Feedback motion. Transform and opacity only, never looping. Not defined at all when the OS asks for less motion. */
@media (prefers-reduced-motion: no-preference) {
  @keyframes sabi-pop {
    from { transform: scale(0.8); }
    60% { transform: scale(1.08); }
  }
  @keyframes sabi-flip {
    50% { transform: rotateX(90deg); }
  }
  @keyframes sabi-shake {
    20%, 60% { transform: translateX(-6px); }
    40%, 80% { transform: translateX(6px); }
  }
  @keyframes sabi-fade {
    from { opacity: 0; }
  }
  @keyframes sabi-flame {
    40% { transform: scale(1.3) rotate(-6deg); }
  }
  @keyframes sabi-promote {
    from { opacity: 0; transform: scale(0.6); }
    60% { opacity: 1; transform: scale(1.06); }
  }
  /* 16px equals the main side padding, so the slide never causes a horizontal scrollbar. */
  @keyframes sabi-slide {
    from { opacity: 0; transform: translateX(16px); }
  }
  .anim-pop { animation: sabi-pop 120ms ease-out; }
  .anim-flip { animation: sabi-flip 300ms ease-in-out backwards; }
  .anim-shake { animation: sabi-shake 300ms ease-in-out; }
  .anim-reveal { animation: sabi-fade 200ms ease-out 300ms backwards; }
  .anim-flame { animation: sabi-flame 500ms ease-out; }
  .anim-promote { animation: sabi-promote 800ms ease-out; }
  .anim-fade { animation: sabi-fade 200ms ease-out; }
  .anim-slide { animation: sabi-slide 220ms ease-out; }
}

/* The placement test must stay calm: no motion at all below this attribute. */
[data-still] * {
  animation: none !important;
  transition: none !important;
}

/* Motion: 1 means animate, 0 means do not. Components read this through useReducedMotion. */
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/index.css.test.ts`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npm run build`
Expected: all green, build succeeds. Then the owner commits: `feat(web): add round feedback motion classes (1c-B task 11)`

---

### Task 12: Answer slots and masked sentence

**Files:**
- Create: `src/components/round/AnswerSlots.tsx`, `src/components/round/MaskedSentence.tsx`
- Test: `src/components/round/Prompt.test.tsx`

**Interfaces:**
- Consumes: `splitLetters`, `maskWordInSentence(sentence, word)` (returns `_____` for each hit), `Word`.
- Produces: `AnswerSlots({ value: string; length: number; lang: string; state?: 'typing' | 'correct' | 'wrong' })`; `MaskedSentence({ word: Word })`.

Yoruba sentences in the word bank end with an English translation in brackets (checked: all 100). The component puts it on its own line and tags each part with the right `lang` so screen readers switch voice.

- [ ] **Step 1: Write the failing test**

Create `src/components/round/Prompt.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import AnswerSlots from './AnswerSlots';
import MaskedSentence from './MaskedSentence';

describe('AnswerSlots', () => {
  it('is one labelled group that reads the answer, with no focusable slots', () => {
    const { container } = render(<AnswerSlots value="ọ́m" length={5} lang="yo" />);
    const group = screen.getByRole('group', { name: 'Your answer, 5 letters' });
    expect(group).toHaveTextContent('ọ́m');
    expect(group).toHaveAttribute('lang', 'yo');
    expect(container.querySelectorAll('[data-slot]')).toHaveLength(5);
    expect(container.querySelectorAll('[data-slot="filled"]')).toHaveLength(2);
    expect(container.querySelector('[tabindex], button, input')).toBeNull();
  });

  it('says empty when nothing is typed', () => {
    render(<AnswerSlots value="" length={3} lang="en" />);
    expect(screen.getByRole('group')).toHaveTextContent('empty');
  });

  it('staggers the flip on a correct answer and shakes on a wrong one', () => {
    const { container, rerender } = render(<AnswerSlots value="abc" length={3} lang="en" state="correct" />);
    const slots = [...container.querySelectorAll<HTMLElement>('[data-slot]')];
    expect(slots.map((s) => s.style.animationDelay)).toEqual(['0ms', '40ms', '80ms']);
    rerender(<AnswerSlots value="abc" length={3} lang="en" state="wrong" />);
    expect(container.querySelector('.anim-shake')).not.toBeNull();
  });
});

describe('MaskedSentence', () => {
  it('reads the gap as "blank" and hides the word', () => {
    const word = COLLECTIONS.classic.words[0];
    render(<MaskedSentence word={word} />);
    const gap = screen.getByText('blank');
    expect(gap).toHaveClass('sr-only');
    expect(gap.previousElementSibling).toHaveAttribute('aria-hidden', 'true');
    expect(document.body.textContent!.toLowerCase()).not.toContain(word.text);
  });

  it('separates the Yoruba sentence from its translation', () => {
    const { container } = render(<MaskedSentence word={COLLECTIONS.yoruba.words[0]} />);
    expect(container.querySelector('p[lang="yo"]')).toHaveTextContent('mọ́ ni a gbọdọ mu');
    expect(container.querySelector('p[lang="en"]')).toHaveTextContent('We must drink clean water to be healthy.');
  });

  it('every word has a sentence with a gap', () => {
    for (const word of Object.values(COLLECTIONS).flatMap((c) => c.words)) {
      const { container, unmount } = render(<MaskedSentence word={word} />);
      expect(container.querySelector('.sr-only'), word.id).not.toBeNull();
      if (word.language === 'yo') expect(container.querySelector('p[lang="en"]'), word.id).not.toBeNull();
      unmount();
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/round/Prompt.test.tsx`
Expected: FAIL (cannot resolve `./AnswerSlots`).

- [ ] **Step 3: Implement**

Create `src/components/round/AnswerSlots.tsx`:

```tsx
import { cx } from '../../lib/cx';
import { splitLetters } from '../../services/letters';

const TONE = {
  typing: 'border-brand-600 bg-surface text-ink',
  correct: 'border-success-text bg-success-50 text-success-text',
  wrong: 'border-danger-text bg-danger-50 text-danger-text',
};

interface AnswerSlotsProps {
  value: string;
  length: number;
  lang: string;
  state?: keyof typeof TONE;
}

export default function AnswerSlots({ value, length, lang, state = 'typing' }: AnswerSlotsProps) {
  const letters = splitLetters(value);
  return (
    <div role="group" aria-label={`Your answer, ${length} letters`} lang={lang}>
      <span className="sr-only">{value || 'empty'}</span>
      <span aria-hidden="true" className={cx('flex flex-wrap justify-center gap-1.5', state === 'wrong' && 'anim-shake')}>
        {Array.from({ length }, (_, i) => {
          const letter = letters[i];
          return (
            <span
              // The letter is in the key so a newly filled slot remounts and plays its pop.
              key={`${i}${letter ?? ''}`}
              data-slot={letter ? 'filled' : 'empty'}
              style={state === 'correct' ? { animationDelay: `${i * 40}ms` } : undefined}
              className={cx(
                'grid min-h-12 min-w-7 max-w-12 flex-1 place-items-center rounded-md border-2 text-2xl font-extrabold uppercase',
                letter ? TONE[state] : 'border-border-strong bg-surface',
                letter && state === 'typing' && 'anim-pop',
                state === 'correct' && 'anim-flip',
              )}
            >
              {letter}
            </span>
          );
        })}
      </span>
    </div>
  );
}
```

Create `src/components/round/MaskedSentence.tsx`:

```tsx
import { Fragment } from 'react';
import { maskWordInSentence } from '../../services/wordbank';
import type { Word } from '../../types';

const GAP = '_____'; // what maskWordInSentence writes
const WITH_TRANSLATION = /^([^(]+)\s\(([^()]+)\)\s*$/;

export default function MaskedSentence({ word }: { word: Word }) {
  const sentence = word.context_sentences[0] ?? '';
  const [, original, translation] = (word.language !== 'en' && WITH_TRANSLATION.exec(sentence)) || [null, sentence, ''];
  return (
    <div className="text-center">
      <p lang={word.language} className="text-lg font-bold">
        {maskWordInSentence(original, word.text)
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
          ))}
      </p>
      {translation && (
        <p lang="en" className="mt-1 text-base text-muted">
          {translation}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/round/Prompt.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add answer slots and masked sentence (1c-B task 12)`

---

### Task 13: On-screen spelling keyboard

**Files:**
- Create: `src/components/round/SpellingKeyboard.tsx`
- Test: `src/components/round/SpellingKeyboard.test.tsx`

**Interfaces:**
- Consumes: `Icon` (`backspace` is the ArrowLeft icon), `letterName`, `Tone`.
- Produces: `SpellingKeyboard({ yoruba, onLetter(letter), onTone(tone), onDelete(), lit?, hiddenFromAT? })` and `keyboardLetters(yoruba: boolean): string[]`.

Layout: QWERTY rows for both collections. Yoruba adds one row on top: ẹ ọ ṣ, grave, acute. c, q, v, x and z are not used by the Yoruba alphabet but stay, so the letter positions never move. Keys do not take focus on mouse press; otherwise a desktop player who clicks ẹ and then presses Enter would type ẹ again instead of checking.

- [ ] **Step 1: Write the failing test**

Create `src/components/round/SpellingKeyboard.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SpellingKeyboard from './SpellingKeyboard';

function setup(props: { yoruba?: boolean; hiddenFromAT?: boolean; lit?: string } = {}) {
  const on = { onLetter: vi.fn(), onTone: vi.fn(), onDelete: vi.fn() };
  render(<SpellingKeyboard yoruba={false} {...on} {...props} />);
  return { ...on, user: userEvent.setup() };
}

describe('SpellingKeyboard', () => {
  it('is a named group of 26 letter buttons plus delete', async () => {
    const { user, onLetter, onDelete } = setup();
    const group = screen.getByRole('group', { name: 'Spelling keyboard' });
    expect(within(group).getAllByRole('button')).toHaveLength(27);
    await user.click(screen.getByRole('button', { name: 'q' }));
    expect(onLetter).toHaveBeenCalledWith('q');
    await user.click(screen.getByRole('button', { name: 'Delete last letter' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('adds dotted letters and tone keys for Yoruba', async () => {
    const { user, onLetter, onTone } = setup({ yoruba: true });
    for (const [name, letter] of [['dot below e', 'ẹ'], ['dot below o', 'ọ'], ['dot below s', 'ṣ']]) {
      await user.click(screen.getByRole('button', { name }));
      expect(onLetter).toHaveBeenLastCalledWith(letter);
    }
    await user.click(screen.getByRole('button', { name: 'grave tone mark' }));
    await user.click(screen.getByRole('button', { name: 'acute tone mark' }));
    expect(onTone.mock.calls).toEqual([['grave'], ['acute']]);
  });

  it('has no Yoruba keys in English', () => {
    setup();
    expect(screen.queryByRole('button', { name: /tone mark|dot below/ })).toBeNull();
  });

  it('is one tab stop with arrow, Home and End keys, then delete', async () => {
    const { user, onLetter } = setup();
    await user.tab();
    expect(screen.getByRole('button', { name: 'q' })).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'e' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'd' })).toHaveFocus();
    await user.keyboard('{End}{ArrowDown}');
    expect(screen.getByRole('button', { name: 'm' })).toHaveFocus();
    await user.keyboard('{Home}{ArrowLeft}');
    expect(screen.getByRole('button', { name: 'z' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onLetter).toHaveBeenCalledWith('z');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Delete last letter' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'z' })).toHaveFocus();
  });

  it('does not take focus on mouse press', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'a' }));
    expect(document.body).toHaveFocus();
  });

  it('lights up the pressed physical key', () => {
    setup({ lit: 'k' });
    expect(screen.getByRole('button', { name: 'k' })).toHaveAttribute('data-lit', 'true');
    expect(screen.getByRole('button', { name: 'j' })).not.toHaveAttribute('data-lit');
  });

  it('can be hidden from assistive technology and the tab order', async () => {
    const { user } = setup({ hiddenFromAT: true });
    expect(screen.queryByRole('group')).toBeNull();
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/round/SpellingKeyboard.test.tsx`
Expected: FAIL (cannot resolve `./SpellingKeyboard`).

- [ ] **Step 3: Implement**

Create `src/components/round/SpellingKeyboard.tsx`:

```tsx
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { letterName, type Tone } from '../../services/letters';
import Icon from '../ui/Icon';

const LATIN = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => [...row]);
const DOTTED = ['ẹ', 'ọ', 'ṣ'];
const TONES: Tone[] = ['grave', 'acute'];
const TONE_FACE: Record<string, string> = { grave: '\u25CC\u0300', acute: '\u25CC\u0301' };

const isTone = (key: string): key is Tone => key in TONE_FACE;

export function keyboardLetters(yoruba: boolean): string[] {
  return [...LATIN.flat(), ...(yoruba ? DOTTED : [])];
}

interface SpellingKeyboardProps {
  yoruba: boolean;
  onLetter(letter: string): void;
  onTone(tone: Tone): void;
  onDelete(): void;
  /** Key to light up while the matching physical key is pressed: a letter or "delete". */
  lit?: string;
  /** Accessible input mode: a text field replaces the keyboard for assistive technology. */
  hiddenFromAT?: boolean;
}

export default function SpellingKeyboard({ yoruba, onLetter, onTone, onDelete, lit, hiddenFromAT }: SpellingKeyboardProps) {
  const rows: string[][] = yoruba ? [[...DOTTED, ...TONES], ...LATIN] : LATIN;
  const [tabKey, setTabKey] = useState(rows[0][0]);
  const groupRef = useRef<HTMLDivElement>(null);

  const moveFocus = (e: KeyboardEvent) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key;
    const r = rows.findIndex((row) => row.includes(key ?? ''));
    if (r < 0) return; // delete is its own tab stop
    const c = rows[r].indexOf(key!);
    const clampTo = (row: string[], i: number) => row[Math.min(row.length - 1, Math.max(0, i))];
    const targets: Record<string, () => string> = {
      ArrowLeft: () => clampTo(rows[r], c - 1),
      ArrowRight: () => clampTo(rows[r], c + 1),
      ArrowUp: () => clampTo(rows[Math.max(0, r - 1)], c),
      ArrowDown: () => clampTo(rows[Math.min(rows.length - 1, r + 1)], c),
      Home: () => rows[r][0],
      End: () => rows[r][rows[r].length - 1],
    };
    if (!Object.hasOwn(targets, e.key)) return;
    e.preventDefault();
    const next = targets[e.key]();
    setTabKey(next);
    groupRef.current?.querySelector<HTMLElement>(`[data-key="${next}"]`)?.focus();
  };

  const renderKey = (key: string, label: string, face: ReactNode, onPress: () => void, tabbable: boolean) => (
    // The button is wider than its face, so the gaps between faces are part of the hit area.
    <button
      key={key}
      type="button"
      data-key={key}
      data-lit={lit === key || undefined}
      aria-label={label}
      tabIndex={tabbable && !hiddenFromAT ? 0 : -1}
      onFocus={() => key !== 'delete' && setTabKey(key)}
      onClick={onPress}
      className="group flex min-w-6 flex-1 touch-manipulation px-0.5 py-1 max-[359px]:min-w-11"
    >
      <span
        className={cx(
          'grid min-h-13 w-full place-items-center rounded-md border-2 border-border-strong text-xl font-extrabold uppercase shadow-[0_3px_0_var(--color-border-strong)] transition-transform duration-60 group-active:translate-y-0.5 group-data-lit:translate-y-0.5 group-data-lit:bg-brand-100',
          isTone(key) || DOTTED.includes(key) ? 'bg-brand-50 text-brand-700' : 'bg-surface text-ink',
        )}
      >
        {face}
      </span>
    </button>
  );

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Spelling keyboard"
      aria-hidden={hiddenFromAT || undefined}
      onKeyDown={moveFocus}
      // Keep focus where it is on mouse press, so a later physical Enter still means Check.
      onMouseDown={(e) => e.preventDefault()}
      className="mx-auto w-full max-w-xl select-none"
    >
      {rows.map((row, r) => (
        <div key={r} className="flex flex-wrap justify-center">
          {row.map((key) =>
            isTone(key)
              ? renderKey(key, `${key} tone mark`, TONE_FACE[key], () => onTone(key), key === tabKey)
              : renderKey(key, letterName(key), key, () => onLetter(key), key === tabKey),
          )}
          {r === rows.length - 1 &&
            renderKey('delete', 'Delete last letter', <Icon name="backspace" size={24} />, onDelete, true)}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/round/SpellingKeyboard.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the on-screen spelling keyboard with Yoruba marks (1c-B task 13)`

---

### Task 14: Physical key handling

**Files:**
- Create: `src/lib/dialog.ts`, `src/hooks/useGameKeys.ts`, `src/hooks/usePhysicalTyping.ts`
- Modify: `src/hooks/useRouteFocus.ts`
- Test: `src/hooks/useGameKeys.test.tsx`

**Interfaces:**
- Consumes: `Modal` markup (`role="dialog" aria-modal="true"`).
- Produces: `isDialogOpen(): boolean`; `useGameKeys(onKey: (e: KeyboardEvent) => void): void`, which filters out every key event the round must not react to; `usePhysicalTyping(): boolean`, true on devices with a mouse until the first touch.

- [ ] **Step 1: Write the failing test**

Create `src/hooks/useGameKeys.test.tsx`:

```tsx
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Modal from '../components/ui/Modal';
import { useGameKeys } from './useGameKeys';
import { usePhysicalTyping } from './usePhysicalTyping';

afterEach(() => vi.restoreAllMocks());

function Harness({ onKey, dialog = false }: { onKey(key: string): void; dialog?: boolean }) {
  useGameKeys((e) => onKey(e.key));
  return (
    <>
      <button type="button">Replay</button>
      <input aria-label="field" />
      <Modal open={dialog} title="Leave this round?" onSafeAction={() => {}}>
        <button type="button">Keep playing</button>
      </Modal>
    </>
  );
}

describe('useGameKeys', () => {
  it('passes letters and commands typed on the page', async () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    await userEvent.setup().keyboard('a{Enter} {Backspace}');
    expect(onKey.mock.calls.flat()).toEqual(['a', 'Enter', ' ', 'Backspace']);
  });

  it('leaves Enter and Space to a focused button but still takes letters', async () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    screen.getByRole('button', { name: 'Replay' }).focus();
    await userEvent.setup().keyboard('{Enter} b');
    expect(onKey.mock.calls.flat()).toEqual(['b']);
  });

  it('ignores fields, modifiers, composition, handled events and held Enter', async () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    await userEvent.setup().type(screen.getByLabelText('field'), 'a');
    fireEvent.keyDown(document.body, { key: 'r', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'r', altKey: true });
    fireEvent.keyDown(document.body, { key: 'r', metaKey: true });
    fireEvent.keyDown(document.body, { key: 'a', isComposing: true });
    fireEvent.keyDown(document.body, { key: 'Enter', repeat: true });
    const handled = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    handled.preventDefault();
    document.body.dispatchEvent(handled);
    expect(onKey).not.toHaveBeenCalled();
  });

  it('ignores everything while a dialog is open', () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} dialog />);
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(onKey).not.toHaveBeenCalled();
  });
});

describe('usePhysicalTyping', () => {
  const pointer = (matches: boolean) =>
    vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ matches, media }) as MediaQueryList);

  it('is off on touch devices', () => {
    pointer(false);
    expect(renderHook(() => usePhysicalTyping()).result.current).toBe(false);
  });

  it('is on with a mouse, and switches off at the first touch', () => {
    pointer(true);
    const { result } = renderHook(() => usePhysicalTyping());
    expect(result.current).toBe(true);
    act(() => void document.dispatchEvent(new Event('touchstart')));
    expect(result.current).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/hooks/useGameKeys.test.tsx`
Expected: FAIL (cannot resolve `./useGameKeys`).

- [ ] **Step 3: Implement**

Create `src/lib/dialog.ts`:

```ts
export function isDialogOpen(): boolean {
  return document.querySelector('[role="dialog"][aria-modal="true"]') !== null;
}
```

Create `src/hooks/useGameKeys.ts`:

```ts
import { useEffect, useLayoutEffect, useRef } from 'react';
import { isDialogOpen } from '../lib/dialog';

/** Page-wide key handler for the round. Skips anything that belongs to a field, a focused control, a dialog or the browser. */
export function useGameKeys(onKey: (e: KeyboardEvent) => void): void {
  const latest = useRef(onKey);
  useLayoutEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // defaultPrevented: Modal already used this Esc to close itself.
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || isDialogOpen()) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.repeat || target?.closest('button, a, summary')) return;
      }
      latest.current(e);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}
```

Create `src/hooks/usePhysicalTyping.ts`:

```ts
import { useEffect, useState } from 'react';

/** Letters may be typed on a physical keyboard only on mouse devices, and only until the screen is touched. */
export function usePhysicalTyping(): boolean {
  const [allowed, setAllowed] = useState(
    () => window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches,
  );
  useEffect(() => {
    const off = () => setAllowed(false);
    document.addEventListener('touchstart', off, { once: true, passive: true });
    return () => document.removeEventListener('touchstart', off);
  }, []);
  return allowed;
}
```

In `src/hooks/useRouteFocus.ts`, replace:

```ts
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
```

with:

```ts
    if (isDialogOpen()) return;
```

In `src/hooks/useRouteFocus.ts`, replace:

```ts
import { useLocation } from 'react-router';
```

with:

```ts
import { useLocation } from 'react-router';
import { isDialogOpen } from '../lib/dialog';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/hooks src/app`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add guarded physical key handling (1c-B task 14)`

---

### Task 15: Speaker panel and word audio hook

**Files:**
- Create: `src/hooks/useWordAudio.ts`, `src/components/round/SpeakerPanel.tsx`
- Test: `src/components/round/SpeakerPanel.test.tsx`

**Interfaces:**
- Consumes: `playWord(word)`, `stopWord()`, `useAnnounce()`, `useSettingsStore` (`wordClue`).
- Produces: `useWordAudio(): { failed: boolean; play(word: Word, quiet?: boolean): Promise<void> }`; `SpeakerPanel({ failed, onReplay, clue })`.

- [ ] **Step 1: Write the failing test**

Create `src/components/round/SpeakerPanel.test.tsx`:

```tsx
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useWordAudio } from '../../hooks/useWordAudio';
import { useSettingsStore } from '../../store/settingsStore';
import SpeakerPanel from './SpeakerPanel';

const word = COLLECTIONS.classic.words[0];
beforeEach(() => {
  useSettingsStore.setState({ wordClue: false });
  useLiveStore.setState({ message: '', tick: 0 });
});
afterEach(() => vi.restoreAllMocks());

describe('SpeakerPanel', () => {
  it('replays and keeps focus on the button', async () => {
    const onReplay = vi.fn();
    render(<SpeakerPanel failed={false} onReplay={onReplay} clue={word.definition} />);
    const button = screen.getByRole('button', { name: 'Play word again' });
    button.focus();
    await userEvent.setup().keyboard('{Enter}');
    expect(onReplay).toHaveBeenCalledTimes(1);
    expect(button).toHaveFocus();
    expect(screen.queryByText(word.definition)).toBeNull();
  });

  it('offers Retry and Show clue when the sound fails', async () => {
    const onReplay = vi.fn();
    const user = userEvent.setup();
    render(<SpeakerPanel failed onReplay={onReplay} clue={word.definition} />);
    expect(screen.getByText('Cannot play the sound.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onReplay).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Show clue' }));
    expect(screen.getByText(word.definition)).toBeInTheDocument();
  });

  it('always shows the clue when the setting is on', () => {
    useSettingsStore.setState({ wordClue: true });
    render(<SpeakerPanel failed={false} onReplay={() => {}} clue={word.definition} />);
    expect(screen.getByText(word.definition)).toBeInTheDocument();
  });
});

describe('useWordAudio', () => {
  it('announces a replay but not a quiet play', async () => {
    const { result } = renderHook(() => useWordAudio());
    await act(() => result.current.play(word, true));
    expect(useLiveStore.getState().message).toBe('');
    await act(() => result.current.play(word));
    expect(useLiveStore.getState().message).toBe('Playing');
    expect(result.current.failed).toBe(false);
  });

  it('reports a failure, and clears it on the next good play', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('404'));
    const { result } = renderHook(() => useWordAudio());
    await act(() => result.current.play(word));
    expect(result.current.failed).toBe(true);
    expect(useLiveStore.getState().message).toBe('Cannot play the sound.');
    play.mockResolvedValue(undefined);
    await act(() => result.current.play(word));
    expect(result.current.failed).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/round/SpeakerPanel.test.tsx`
Expected: FAIL (cannot resolve `../../hooks/useWordAudio`).

- [ ] **Step 3: Implement**

Create `src/hooks/useWordAudio.ts`:

```ts
import { useCallback, useEffect, useState } from 'react';
import { playWord, stopWord } from '../services/wordAudio';
import type { Word } from '../types';
import { useAnnounce } from './useAnnounce';

export function useWordAudio() {
  const announce = useAnnounce();
  const [failed, setFailed] = useState(false);
  useEffect(() => stopWord, []);

  /** Call straight from a click or key handler. quiet: first play of a word, where focus already announces the word number. */
  const play = useCallback(
    async (word: Word, quiet = false) => {
      if (!quiet) announce('Playing');
      const ok = await playWord(word);
      setFailed(!ok);
      if (!ok) announce('Cannot play the sound.');
    },
    [announce],
  );
  return { failed, play };
}
```

Create `src/components/round/SpeakerPanel.tsx`:

```tsx
import { useState } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import Button from '../ui/Button';
import Icon from '../ui/Icon';

interface SpeakerPanelProps {
  failed: boolean;
  onReplay(): void;
  /** The definition of the word. */
  clue: string;
}

/** Give it key={word.id} so an opened clue closes with the next word. */
export default function SpeakerPanel({ failed, onReplay, clue }: SpeakerPanelProps) {
  const alwaysClue = useSettingsStore((s) => s.wordClue);
  const [opened, setOpened] = useState(false);
  const showClue = alwaysClue || opened;
  return (
    <div className="flex flex-col items-center gap-2">
      {failed && <p className="text-base font-bold text-danger-text">Cannot play the sound.</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {/* One button for both states, so focus stays when Retry works. No focus on mouse press: see SpellingKeyboard. */}
        <Button variant="secondary" onClick={onReplay} onMouseDown={(e) => e.preventDefault()}>
          <Icon name="speaker" size={24} />
          {failed ? 'Retry' : 'Play word again'}
        </Button>
        {failed && !showClue && (
          <Button variant="secondary" onClick={() => setOpened(true)}>
            Show clue
          </Button>
        )}
      </div>
      {/* Always mounted, so opening the clue is announced. */}
      <p role="status" className="text-center text-base">
        {showClue && (
          <>
            <span className="font-extrabold">Clue: </span>
            <span>{clue}</span>
          </>
        )}
      </p>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/round/SpeakerPanel.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the speaker panel with retry and clue (1c-B task 15)`

---

### Task 16: Spelling pad (prompt, slots, keyboard, Check)

**Files:**
- Create: `src/components/round/SpellingPad.tsx`
- Test: `src/components/round/SpellingPad.test.tsx`

**Interfaces:**
- Consumes: Tasks 4, 12, 13, 14, 15; `useSettingsStore` (`accessibleInput`).
- Produces: `SpellingPad({ word, value, onChange(value), onSubmit(), onReplay(), audioFailed, onLeave?(), hint? })`. A controlled component: the round keeps `value` in the game store, the placement test in local state. Parents must render it with `key={word.id}`. `onSubmit` only fires when every slot is filled.

- [ ] **Step 1: Write the failing test**

Create `src/components/round/SpellingPad.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useSettingsStore } from '../../store/settingsStore';
import type { Word } from '../../types';
import SpellingPad from './SpellingPad';

const omi = COLLECTIONS.yoruba.words[0];
const banal = COLLECTIONS.classic.words.find((w) => w.text === 'banal')!;
const on = { onSubmit: vi.fn(), onReplay: vi.fn(), onLeave: vi.fn() };

function Harness({ word }: { word: Word }) {
  const [value, setValue] = useState('');
  return <SpellingPad key={word.id} word={word} value={value} onChange={setValue} audioFailed={false} {...on} />;
}

const mouseDevice = () =>
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ matches: true, media }) as MediaQueryList);
const said = () => useLiveStore.getState().message;
const answer = () => screen.getByRole('group', { name: /Your answer/ });

beforeEach(() => {
  vi.clearAllMocks();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false });
});
afterEach(() => vi.restoreAllMocks());

describe('SpellingPad', () => {
  it('spells by tapping, echoes letters, and submits a full answer', async () => {
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    await user.click(screen.getByRole('button', { name: 'o' }));
    expect(said()).toBe('o');
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(on.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('2 letters to go')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete last letter' }));
    expect(said()).toBe('deleted o');
    for (const l of 'omi') await user.click(screen.getByRole('button', { name: l }));
    expect(answer()).toHaveTextContent('omi');
    await user.click(screen.getByRole('button', { name: 'a' }));
    expect(said()).toBe('All letters are filled');
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('applies tone keys to the last vowel', async () => {
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    await user.click(screen.getByRole('button', { name: 'acute tone mark' }));
    expect(said()).toBe('No vowel to mark');
    await user.click(screen.getByRole('button', { name: 'dot below o' }));
    await user.click(screen.getByRole('button', { name: 'm' }));
    await user.click(screen.getByRole('button', { name: 'acute tone mark' }));
    expect(said()).toBe('dot below o acute');
    expect(answer()).toHaveTextContent('ọ́m');
  });

  it('types on a physical keyboard on mouse devices', async () => {
    mouseDevice();
    const user = userEvent.setup();
    render(<Harness word={banal} />);
    await user.keyboard('bax{Backspace}Nal');
    expect(answer()).toHaveTextContent('banal');
    expect(screen.getByRole('button', { name: 'l' })).toHaveAttribute('data-lit', 'true');
    await user.keyboard(' ');
    expect(on.onReplay).toHaveBeenCalledTimes(1);
    await user.keyboard('{Enter}');
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(on.onLeave).toHaveBeenCalledTimes(1);
  });

  it('Enter checks after a key was clicked with the mouse', async () => {
    mouseDevice();
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    await user.keyboard('om');
    await user.click(screen.getByRole('button', { name: 'i' }));
    await user.keyboard('{Enter}');
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('ignores physical letters on touch devices but keeps the command keys', async () => {
    const user = userEvent.setup();
    render(<Harness word={banal} />);
    await user.keyboard('b ');
    expect(answer()).toHaveTextContent('empty');
    expect(on.onReplay).toHaveBeenCalledTimes(1);
  });

  it('blocks Backspace and Space page defaults', () => {
    render(<Harness word={banal} />);
    expect(fireEvent.keyDown(document.body, { key: 'Backspace' })).toBe(false);
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(false);
  });

  it('tab order: replay, keyboard, delete, check', async () => {
    const user = userEvent.setup();
    render(<Harness word={banal} />);
    const names = [];
    for (let i = 0; i < 4; i++) {
      await user.tab();
      names.push((document.activeElement as HTMLElement).getAttribute('aria-label') ?? document.activeElement!.textContent);
    }
    expect(names).toEqual(['Play word again', 'q', 'Delete last letter', 'Check answer']);
  });

  it('accessible input: a focused text field, no pasted junk, Enter and Esc work', async () => {
    useSettingsStore.setState({ accessibleInput: true });
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    const field = screen.getByRole('textbox', { name: 'Type the word you heard' });
    expect(field).toHaveFocus();
    for (const [name, value] of [['autocomplete', 'off'], ['autocorrect', 'off'], ['spellcheck', 'false'], ['autocapitalize', 'off']]) {
      expect(field).toHaveAttribute(name, value);
    }
    expect(screen.queryByRole('group', { name: 'Spelling keyboard' })).toBeNull();
    await user.type(field, 'O m1ix');
    expect(field).toHaveValue('omi');
    await user.keyboard('{Enter}{Escape}');
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
    expect(on.onLeave).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/round/SpellingPad.test.tsx`
Expected: FAIL (cannot resolve `./SpellingPad`).

- [ ] **Step 3: Implement**

Create `src/components/round/SpellingPad.tsx`:

```tsx
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useGameKeys } from '../../hooks/useGameKeys';
import { usePhysicalTyping } from '../../hooks/usePhysicalTyping';
import { addLetter, applyTone, cleanTyped, deleteLast, letterName, splitLetters, type Tone } from '../../services/letters';
import { useSettingsStore } from '../../store/settingsStore';
import type { Word } from '../../types';
import Button from '../ui/Button';
import AnswerSlots from './AnswerSlots';
import MaskedSentence from './MaskedSentence';
import SpeakerPanel from './SpeakerPanel';
import SpellingKeyboard, { keyboardLetters } from './SpellingKeyboard';

interface SpellingPadProps {
  word: Word;
  value: string;
  onChange(value: string): void;
  /** Called only when every slot is filled. */
  onSubmit(): void;
  onReplay(): void;
  audioFailed: boolean;
  onLeave?(): void;
  hint?: ReactNode;
}

const LIT_MS = 120;

export default function SpellingPad({
  word,
  value,
  onChange,
  onSubmit,
  onReplay,
  audioFailed,
  onLeave,
  hint,
}: SpellingPadProps) {
  const announce = useAnnounce();
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const canType = usePhysicalTyping();
  const [note, setNote] = useState('');
  const [lit, setLit] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const yoruba = word.language === 'yo';
  const length = splitLetters(word.text).length;
  const typed = splitLetters(value);

  useEffect(() => {
    if (accessible) inputRef.current?.focus();
  }, [accessible]);

  useEffect(() => {
    if (!lit) return;
    const id = setTimeout(() => setLit(undefined), LIT_MS);
    return () => clearTimeout(id);
  }, [lit]);

  const warn = (text: string) => {
    setNote(text);
    announce(text);
  };
  const change = (next: string) => {
    setNote('');
    onChange(next);
  };
  const press = (letter: string) => {
    if (typed.length >= length) return warn('All letters are filled');
    change(addLetter(value, letter, length));
    announce(letterName(letter));
  };
  const remove = () => {
    if (typed.length === 0) return;
    change(deleteLast(value));
    announce(`deleted ${letterName(typed[typed.length - 1])}`);
  };
  const mark = (tone: Tone) => {
    const next = applyTone(value, tone);
    if (next === null) return warn('No vowel to mark');
    change(next);
    announce(letterName(splitLetters(next).find((l, i) => l !== typed[i])!));
  };
  const submit = () => {
    const missing = length - typed.length;
    if (missing > 0) return warn(`${missing} ${missing === 1 ? 'letter' : 'letters'} to go`);
    onSubmit();
  };

  useGameKeys((e) => {
    const letter = e.key.toLowerCase().normalize('NFC');
    const command = { Enter: submit, ' ': onReplay, Backspace: remove, Escape: onLeave }[e.key];
    if (command) {
      e.preventDefault();
      if (e.key === 'Backspace') setLit('delete');
      command();
    } else if (canType && !accessible && keyboardLetters(yoruba).includes(letter)) {
      e.preventDefault();
      setLit(letter);
      press(letter);
    }
  });

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-center lg:gap-8">
      <div className="flex flex-col gap-4">
        <SpeakerPanel failed={audioFailed} onReplay={onReplay} clue={word.definition} />
        <MaskedSentence word={word} />
        <div className="rounded-lg outline-offset-4 outline-ink has-[input:focus-visible]:outline-3">
          {accessible && (
            <input
              ref={inputRef}
              type="text"
              aria-label="Type the word you heard"
              lang={word.language}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              value={value}
              onChange={(e) => change(cleanTyped(e.target.value, length))}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') {
                  e.preventDefault();
                  onLeave?.();
                }
              }}
              className="sr-only"
            />
          )}
          <AnswerSlots value={value} length={length} lang={word.language} />
        </div>
        {/* Spoken through the live region; min height keeps the keyboard from jumping. */}
        <p className="min-h-6 text-center text-base font-bold text-muted">{note}</p>
        {hint}
      </div>
      <div className="flex flex-col gap-4">
        <SpellingKeyboard
          yoruba={yoruba}
          onLetter={press}
          onTone={mark}
          onDelete={remove}
          lit={lit}
          hiddenFromAT={accessible}
        />
        <Button aria-label="Check answer" onClick={submit} onMouseDown={(e) => e.preventDefault()}>
          Check
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/round`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the spelling pad (1c-B task 16)`

---

## Phase D: Screens

### Task 17: Answer feedback panel

**Files:**
- Create: `src/components/round/WordFeedback.tsx`
- Test: `src/components/round/WordFeedback.test.tsx`

**Interfaces:**
- Consumes: `SessionHistoryItem` (Task 9), `AnswerSlots`, `useGameKeys`, `announceResult` (Task 1), `getProverbForWord(wordId): Proverb | null`.
- Produces: `WordFeedback({ item, skill, practice, isLast, onNext() })` where `skill` is the level after the answer.

How the result is spoken once: focus moves to the heading ("Correct!"), and the result status region says the rest. The heading text is not repeated in the status.

- [ ] **Step 1: Write the failing test**

Create `src/components/round/WordFeedback.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import type { SessionHistoryItem } from '../../store/gameStore';
import WordFeedback from './WordFeedback';

const word = COLLECTIONS.classic.words[0];
const right: SessionHistoryItem = {
  word, isCorrect: true, userInput: 'aberration', wasHinted: false, timedOut: false, delta: 9, reward: { xp: 20, coins: 10 },
};
const wrong: SessionHistoryItem = { ...right, isCorrect: false, userInput: 'aberation', delta: -9, reward: { xp: 0, coins: 0 } };
const props = { skill: 1109, practice: false, isLast: false, onNext: vi.fn() };
const spoken = () => useLiveStore.getState().result;

beforeEach(() => vi.clearAllMocks());

describe('WordFeedback', () => {
  it('correct: focuses the heading and announces only the details', () => {
    render(<WordFeedback item={right} {...props} />);
    expect(screen.getByRole('heading', { name: 'Correct!' })).toHaveFocus();
    expect(spoken()).toBe('20 XP and 10 coins. Skill level up 9 to 1109.');
    expect(spoken()).not.toContain('Correct');
    expect(screen.getByText('+20 XP')).toBeInTheDocument();
    expect(screen.getByText('+10 coins')).toBeInTheDocument();
  });

  it('wrong: shows the word as one string and says no pay', () => {
    render(<WordFeedback item={wrong} {...props} skill={1091} />);
    expect(screen.getByRole('heading', { name: 'Not quite' })).toHaveFocus();
    expect(screen.getByText('aberration')).toBeInTheDocument();
    expect(screen.getByText('No XP or coins this time.')).toBeInTheDocument();
    expect(spoken()).toBe('The word is aberration. No XP or coins this time. Skill level down 9 to 1091.');
    expect(screen.getByText('down 9')).toHaveClass('sr-only');
    expect(screen.getByText('(-9)')).toHaveAttribute('aria-hidden', 'true');
  });

  it('says when time ran out', () => {
    render(<WordFeedback item={{ ...wrong, timedOut: true, userInput: '' }} {...props} />);
    expect(screen.getByRole('heading', { name: "Time's up" })).toBeInTheDocument();
  });

  it('practice shows no skill change', () => {
    render(<WordFeedback item={{ ...right, delta: 0, reward: { xp: 0, coins: 0 } }} {...props} practice />);
    expect(screen.queryByText(/Skill level/)).toBeNull();
    expect(spoken()).toBe('Practice only: no XP or coins.');
  });

  it('shows the meaning, and the proverb behind a Yoruba word', () => {
    const imo = COLLECTIONS.yoruba.words.find((w) => w.id === 'yw_012')!;
    render(<WordFeedback item={{ ...right, word: imo, userInput: imo.text }} {...props} />);
    expect(screen.getByText(imo.definition)).toBeInTheDocument();
    expect(screen.getByText(/Knowledge does not go to the farm/)).toBeInTheDocument();
  });

  it('continues with the button or with Enter', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<WordFeedback item={right} {...props} />);
    await user.keyboard('{Enter}');
    expect(props.onNext).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Next word' }));
    expect(props.onNext).toHaveBeenCalledTimes(2);
    rerender(<WordFeedback item={right} {...props} isLast />);
    expect(screen.getByRole('button', { name: 'See results' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/round/WordFeedback.test.tsx`
Expected: FAIL (cannot resolve `./WordFeedback`).

- [ ] **Step 3: Implement**

Create `src/components/round/WordFeedback.tsx`:

```tsx
import { useEffect, useRef } from 'react';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useGameKeys } from '../../hooks/useGameKeys';
import { cx } from '../../lib/cx';
import { splitLetters } from '../../services/letters';
import { getProverbForWord } from '../../services/wordbank';
import type { SessionHistoryItem } from '../../store/gameStore';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Icon from '../ui/Icon';
import AnswerSlots from './AnswerSlots';

interface WordFeedbackProps {
  item: SessionHistoryItem;
  /** Skill level after this answer. */
  skill: number;
  practice: boolean;
  isLast: boolean;
  onNext(): void;
}

export default function WordFeedback({ item, skill, practice, isLast, onNext }: WordFeedbackProps) {
  const { word, isCorrect, delta, reward } = item;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const announceResult = useLiveStore((s) => s.announceResult);
  const title = isCorrect ? 'Correct!' : item.timedOut ? "Time's up" : 'Not quite';
  const change = delta === 0 ? 'unchanged' : `${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)}`;
  const noPay = practice ? 'Practice only: no XP or coins.' : 'No XP or coins this time.';
  const paid = reward.xp > 0 || reward.coins > 0;
  const proverb = getProverbForWord(word.id);
  const spoken = [
    !isCorrect && `The word is ${word.text}.`,
    paid ? `${reward.xp} XP and ${reward.coins} coins.` : noPay,
    !practice && `Skill level ${change}${delta === 0 ? ' at' : ' to'} ${skill}.`,
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    headingRef.current?.focus();
    announceResult(spoken);
  }, [announceResult, spoken]);

  useGameKeys((e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    onNext();
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className={cx(
          'flex items-center justify-center gap-2 text-3xl font-extrabold',
          isCorrect ? 'text-success-text' : 'text-danger-text',
        )}
      >
        <Icon name={isCorrect ? 'check' : 'cross'} size={32} />
        {title}
      </h2>
      {item.userInput && (
        <AnswerSlots
          value={item.userInput}
          length={splitLetters(word.text).length}
          lang={word.language}
          state={isCorrect ? 'correct' : 'wrong'}
        />
      )}
      <Card className={cx('text-center', !isCorrect && 'anim-reveal')}>
        {!isCorrect && <p className="text-sm font-bold text-muted">The word is</p>}
        <p lang={word.language} className="text-2xl font-extrabold">
          {word.text}
        </p>
        <p className="text-base text-muted">{word.phonetic}</p>
        <p className="mt-2 text-base">{word.definition}</p>
        {word.tone_guide && <p className="mt-2 text-base text-muted">{word.tone_guide}</p>}
        {proverb && (
          <blockquote className="mt-3 border-t border-border pt-3 text-base">
            <p lang={proverb.language} className="font-bold">
              {proverb.original}
            </p>
            <p>{proverb.translation}</p>
          </blockquote>
        )}
      </Card>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-base font-bold">
        {paid ? (
          <>
            <span className="text-text-gold">{`+${reward.xp} XP`}</span>
            <span className="text-text-gold">{`+${reward.coins} coins`}</span>
          </>
        ) : (
          <span className="text-muted">{noPay}</span>
        )}
        {!practice && (
          <span>
            {`Skill level ${skill} `}
            <span aria-hidden="true">{`(${delta >= 0 ? '+' : ''}${delta})`}</span>
            <span className="sr-only">{change}</span>
          </span>
        )}
      </div>
      <Button onClick={onNext}>{isLast ? 'See results' : 'Next word'}</Button>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/round/WordFeedback.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add answer feedback (1c-B task 17)`

---

### Task 18: Round start panel and out-of-energy dialog

**Files:**
- Create: `src/components/round/RoundStart.tsx`, `src/components/round/OutOfEnergy.tsx`
- Test: `src/components/round/RoundStart.test.tsx`

**Interfaces:**
- Consumes: `calculateEnergyRefill`, `canClaimDaily(lastDailyDate, today)`, `refillPrice(skill)`, `useProfileStore().refillWithCoins(skill)`, `EnergyPips`, `Modal`, `PlaySettings` (Task 3).
- Produces: `RoundStart({ collection, practice, onStart() })`; `OutOfEnergy({ open, collection, onClose(), onPractice() })`.

Why there is a start step: browsers block audio until the player clicks, energy must be charged on a deliberate action, and the nav is hidden here, so this is the last place to change sound and input settings.

The refill price uses the player's highest skill level across collections, for both the label and the charge. Using the current collection would make a refill cheaper when bought from Yoruba (skill 100) than from Classic.

- [ ] **Step 1: Write the failing test**

Create `src/components/round/RoundStart.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayISO } from '../../services/streak';
import { useProfileStore } from '../../store/profileStore';
import OutOfEnergy from './OutOfEnergy';
import RoundStart from './RoundStart';

const start = (props: Partial<Parameters<typeof RoundStart>[0]> = {}) => {
  const onStart = vi.fn();
  render(
    <MemoryRouter>
      <RoundStart collection="classic" practice={false} onStart={onStart} {...props} />
    </MemoryRouter>,
  );
  return onStart;
};

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
});

describe('RoundStart', () => {
  it('shows the cost, energy and daily bonus, and starts on click', async () => {
    const onStart = start({ collection: 'yoruba' });
    expect(screen.getByRole('heading', { level: 1, name: 'Spelling round' })).toBeInTheDocument();
    expect(screen.getByText('Yoruba · 5 words · costs 2 energy')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Energy 5 of 5' })).toBeInTheDocument();
    expect(screen.getByText('Daily challenge: your first round today pays extra.')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Start round' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('hides the daily note once claimed', () => {
    useProfileStore.setState({ last_daily_date: todayISO() });
    start();
    expect(screen.queryByText(/Daily challenge/)).toBeNull();
  });

  it('counts energy that refilled while away', () => {
    useProfileStore.setState({ energy: 1, last_energy_refill_ts: Date.now() - 31 * 60_000 });
    start();
    expect(screen.getByRole('img', { name: 'Energy 3 of 5' })).toBeInTheDocument();
  });

  it('practice is free and needs missed words', () => {
    useProfileStore.getState().updateMissed('classic', 'sw_001', true);
    start({ practice: true });
    expect(screen.getByRole('heading', { level: 1, name: 'Practise missed words' })).toBeInTheDocument();
    expect(screen.getByText('Classic · 1 word · free')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Energy/ })).toBeNull();
  });

  it('practice with nothing missed offers the collections instead', () => {
    start({ practice: true });
    expect(screen.queryByRole('button', { name: /Start/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Choose a collection' })).toHaveAttribute('href', '/collections');
  });
});

describe('OutOfEnergy', () => {
  const props = { open: true, collection: 'classic', onClose: vi.fn(), onPractice: vi.fn() } as const;
  beforeEach(() => {
    vi.clearAllMocks();
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: Date.now() - 3 * 60_000, coins: 200 });
  });

  it('refills for the shown price and closes', async () => {
    render(<OutOfEnergy {...props} />);
    expect(screen.getByRole('dialog', { name: 'Out of energy' })).toHaveAccessibleDescription(
      'Next energy in about 12 minutes.',
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refill · 80 coins' }));
    expect(useProfileStore.getState()).toMatchObject({ energy: 5, coins: 120 });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('charges the same price from every collection', () => {
    render(<OutOfEnergy {...props} collection="yoruba" />);
    expect(screen.getByRole('button', { name: 'Refill · 80 coins' })).toBeInTheDocument();
  });

  it('explains a refused refill and spends nothing', async () => {
    useProfileStore.setState({ coins: 79 });
    render(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refill · 80 coins' }));
    expect(screen.getByRole('alert')).toHaveTextContent('You need 80 coins. You have 79.');
    expect(useProfileStore.getState().coins).toBe(79);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('says when the daily refills are used up', async () => {
    useProfileStore.setState({ refill_count: 2, refill_date: todayISO() });
    render(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Refill/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('You can refill twice a day, when energy is 1 or less.');
  });

  it('offers practice only when there are missed words', async () => {
    const { rerender } = render(<OutOfEnergy {...props} />);
    expect(screen.queryByRole('button', { name: 'Practise missed words' })).toBeNull();
    useProfileStore.getState().updateMissed('classic', 'sw_001', true);
    rerender(<OutOfEnergy {...props} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Practise missed words' }));
    expect(props.onPractice).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/round/RoundStart.test.tsx`
Expected: FAIL (cannot resolve `./OutOfEnergy`).

- [ ] **Step 3: Implement**

Create `src/components/round/RoundStart.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Config } from '../../config';
import { COLLECTIONS } from '../../data/collections';
import { canClaimDaily } from '../../services/economy';
import { calculateEnergyRefill } from '../../services/energy';
import { todayISO } from '../../services/streak';
import { useProfileStore } from '../../store/profileStore';
import type { CollectionId } from '../../types';
import PlaySettings from '../PlaySettings';
import Button from '../ui/Button';
import EnergyPips from '../ui/EnergyPips';

interface RoundStartProps {
  collection: CollectionId;
  practice: boolean;
  onStart(): void;
}

export default function RoundStart({ collection, practice, onStart }: RoundStartProps) {
  const { name, energyCost } = COLLECTIONS[collection];
  const energy = useProfileStore((s) => s.energy);
  const refillTs = useProfileStore((s) => s.last_energy_refill_ts);
  const lastDaily = useProfileStore((s) => s.last_daily_date);
  const missed = useProfileStore((s) => s.missed_words[collection].length);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const words = practice ? Math.min(missed, Config.WORDS_PER_ROUND) : Config.WORDS_PER_ROUND;

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 py-6 text-center">
      <h1 className="text-3xl font-extrabold">{practice ? 'Practise missed words' : 'Spelling round'}</h1>
      {practice && missed === 0 ? (
        <>
          <p className="text-base">You have no missed words in {name}. Well done.</p>
          <Link to="/collections" className="min-h-11 py-2 text-base font-bold text-brand-700 underline underline-offset-4">
            Choose a collection
          </Link>
        </>
      ) : (
        <>
          <p className="text-lg font-bold">
            {`${name} · ${words} ${words === 1 ? 'word' : 'words'} · ${practice ? 'free' : `costs ${energyCost} energy`}`}
          </p>
          {practice ? (
            <p className="text-base text-muted">No XP or coins. A word leaves the list when you spell it right.</p>
          ) : (
            <EnergyPips energy={calculateEnergyRefill(energy, refillTs, now).energy} />
          )}
          {!practice && canClaimDaily(lastDaily, todayISO()) && (
            <p className="text-base font-bold text-text-gold">Daily challenge: your first round today pays extra.</p>
          )}
          <Button onClick={onStart} className="w-full max-w-xs">
            {practice ? 'Start practice' : 'Start round'}
          </Button>
          <details className="w-full text-left">
            <summary className="min-h-11 cursor-pointer py-2 text-base font-bold text-brand-700">
              Sound and accessibility
            </summary>
            <PlaySettings />
          </details>
        </>
      )}
    </section>
  );
}
```

Create `src/components/round/OutOfEnergy.tsx`:

```tsx
import { useState } from 'react';
import { Config } from '../../config';
import { useAnnounce } from '../../hooks/useAnnounce';
import { refillPrice } from '../../services/economy';
import { calculateEnergyRefill } from '../../services/energy';
import { useProfileStore } from '../../store/profileStore';
import type { CollectionId } from '../../types';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface OutOfEnergyProps {
  open: boolean;
  collection: CollectionId;
  onClose(): void;
  onPractice(): void;
}

export default function OutOfEnergy({ open, collection, onClose, onPractice }: OutOfEnergyProps) {
  const p = useProfileStore();
  const announce = useAnnounce();
  const [problem, setProblem] = useState('');
  // Highest skill across collections, so a refill is not cheaper from a collection the player is new to.
  const skill = Math.max(...Object.values(p.ssr));
  const price = refillPrice(skill);
  const { lastRefillTs } = calculateEnergyRefill(p.energy, p.last_energy_refill_ts, Date.now());
  const minutes = Math.max(1, Math.ceil((lastRefillTs + Config.ENERGY_REFILL_INTERVAL_MS - Date.now()) / 60_000));

  const close = () => {
    setProblem('');
    onClose();
  };
  const refill = () => {
    if (p.refillWithCoins(skill)) {
      announce('Energy is back');
      close();
      return;
    }
    const { coins } = useProfileStore.getState();
    setProblem(
      coins < price
        ? `You need ${price} coins. You have ${coins}.`
        : `You can refill twice a day, when energy is ${Config.REFILL_MAX_ENERGY} or less.`,
    );
  };

  return (
    <Modal
      open={open}
      title="Out of energy"
      description={`Next energy in about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`}
      onSafeAction={close}
    >
      {p.missed_words[collection].length > 0 && <Button onClick={onPractice}>Practise missed words</Button>}
      <Button variant="secondary" onClick={refill}>{`Refill · ${price} coins`}</Button>
      {problem && (
        <p role="alert" className="text-base font-bold text-danger-text">
          {problem}
        </p>
      )}
      <Button variant="secondary" onClick={close}>
        Not now
      </Button>
    </Modal>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/round/RoundStart.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the round start panel and out-of-energy dialog (1c-B task 18)`

---

### Task 19: Round screen at /play/:collectionId

**Files:**
- Create: `src/screens/RoundScreen.tsx`
- Modify: `src/app/AppRoutes.tsx`
- Test: `src/screens/RoundScreen.test.tsx`

**Interfaces:**
- Consumes: `beginRound`, `submitAnswer`, `nextWord`, `takeHint`, `hintProblem` (Task 10); `isRoundFinished`; `SpellingPad`, `WordFeedback`, `RoundStart`, `OutOfEnergy`; `useWordAudio`; `playEffect`; `isDialogOpen`; `Modal`.
- Produces: `RoundScreen({ collection: CollectionId, practice: boolean })`; route `/play/:collectionId` with optional `?practise=1`; temporary links on `/collections` so both collections can be reached until plan 1c-C builds the picker.

Behaviour:
- Timer: 45 seconds per word. It pauses while a dialog is open, while the tab is hidden and while the sound has failed. At zero, whatever is typed is checked. "Word timer" off removes it.
- Esc and the Close button open "Leave this round?". The browser Back button leaves without asking: react-router can only block navigation with a data router, and this app uses `BrowserRouter`.
- Leaving drops the rest of the round and the spell streak; energy is not returned; checked words stay saved.

- [ ] **Step 1: Write the failing test**

Create `src/screens/RoundScreen.test.tsx`:

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { useLiveStore } from '../hooks/useAnnounce';
import { splitLetters } from '../services/letters';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';

const game = () => useGameStore.getState();
const profile = () => useProfileStore.getState();

function renderAt(path = '/play/classic') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
/** Finds keys by data-key: role queries over 27 buttons are too slow for whole rounds. */
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);
/** Classic words only: every letter is a plain key. */
const spell = (text: string) => splitLetters(text).forEach(tap);
const spellRight = () => {
  spell(game().currentWord!.text);
  click('Check answer');
};

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false, wordTimer: true, soundEffects: true });
  profile().reset();
  useProfileStore.setState({ hasOnboarded: true, coins: 100 });
  game().startNewSession();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('RoundScreen', () => {
  it('charges energy and plays the word only when Start is pressed', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    renderAt();
    expect(profile().energy).toBe(5);
    expect(play).not.toHaveBeenCalled();
    click('Start round');
    expect(profile().energy).toBe(4);
    expect((play.mock.contexts[0] as HTMLAudioElement).src).toContain(game().currentWord!.id);
    expect(screen.getByRole('heading', { level: 1, name: 'Spelling round, word 1 of 5' })).toHaveFocus();
    expect(screen.getByRole('progressbar', { name: 'Round progress' })).toHaveAttribute('aria-valuenow', '1');
  });

  it('plays a full round to the result screen', () => {
    renderAt();
    click('Start round');
    for (let i = 1; i <= 5; i++) {
      spellRight();
      expect(screen.getByRole('heading', { name: 'Correct!' })).toHaveFocus();
      click(i < 5 ? 'Next word' : 'See results');
    }
    expect(screen.getByRole('heading', { level: 1, name: 'Round result' })).toBeInTheDocument();
    expect(game().sessionScore).toBe(5);
    expect(profile().word_history.classic).toHaveLength(5);
    expect(profile().energy).toBe(4);
  }, 20_000);

  it('buys a hint at the shown price, then blocks a second one with a reason', () => {
    renderAt();
    click('Start round');
    click('Hint · 6 coins');
    expect(profile().coins).toBe(94);
    expect(game().input).toBe(game().currentWord!.text[0]);
    expect(useLiveStore.getState().message).toBe(`Hint: ${game().currentWord!.text[0]}`);
    const hint = screen.getByRole('button', { name: 'Hint · 6 coins' });
    expect(hint).toHaveAttribute('aria-disabled', 'true');
    expect(hint).toHaveAccessibleDescription('You already used a hint on this word.');
    fireEvent.click(hint);
    expect(profile().coins).toBe(94);
  });

  it('Esc opens the leave dialog, Esc again keeps playing', async () => {
    const user = userEvent.setup();
    renderAt();
    click('Start round');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep playing' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(game().phase).toBe('playing');
  });

  it('leaving goes to the collections and drops the round', async () => {
    const user = userEvent.setup();
    renderAt();
    click('Start round');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Leave round' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    expect(game()).toMatchObject({ phase: 'idle', currentWord: null });
    expect(profile().energy).toBe(4);
  });

  it('counts down, pauses in a dialog, warns at 10 seconds and checks at zero', () => {
    vi.useFakeTimers();
    renderAt();
    click('Start round');
    const pass = (s: number) => act(() => vi.advanceTimersByTime(s * 1000));
    pass(5);
    expect(screen.getByRole('timer')).toHaveTextContent('40');
    act(() => game().setLeaveOpen(true));
    pass(20);
    expect(game().secondsLeft).toBe(40);
    act(() => game().setLeaveOpen(false));
    pass(30);
    expect(useLiveStore.getState().message).toBe('10 seconds left');
    pass(10);
    expect(screen.getByRole('heading', { name: "Time's up" })).toBeInTheDocument();
    pass(60);
    expect(game().sessionHistory).toHaveLength(1);
  });

  it('has no timer when the setting is off', () => {
    vi.useFakeTimers();
    useSettingsStore.setState({ wordTimer: false });
    renderAt();
    click('Start round');
    act(() => vi.advanceTimersByTime(100_000));
    expect(screen.queryByRole('timer')).toBeNull();
    expect(game().phase).toBe('playing');
  });

  it('opens the out-of-energy dialog and can switch to practice', () => {
    useProfileStore.setState({ energy: 0, last_energy_refill_ts: Date.now() });
    profile().updateMissed('classic', 'sw_001', true);
    renderAt();
    click('Start round');
    expect(screen.getByRole('dialog', { name: 'Out of energy' })).toBeInTheDocument();
    click('Practise missed words');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(game()).toMatchObject({ practice: true, total: 1, phase: 'playing' });
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull();
    expect(profile().energy).toBe(0);
  });

  it('?practise=1 opens practice', () => {
    renderAt('/play/yoruba?practise=1');
    expect(screen.getByRole('heading', { level: 1, name: 'Practise missed words' })).toBeInTheDocument();
  });

  it('the collections page links to both rounds', () => {
    renderAt('/collections');
    expect(screen.getByRole('link', { name: 'Play Classic' })).toHaveAttribute('href', '/play/classic');
    expect(screen.getByRole('link', { name: 'Play Yoruba' })).toHaveAttribute('href', '/play/yoruba');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/screens/RoundScreen.test.tsx`
Expected: FAIL (no "Start round" button on the placeholder).

- [ ] **Step 3: Implement**

Create `src/screens/RoundScreen.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import OutOfEnergy from '../components/round/OutOfEnergy';
import RoundStart from '../components/round/RoundStart';
import SpellingPad from '../components/round/SpellingPad';
import WordFeedback from '../components/round/WordFeedback';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import Modal from '../components/ui/Modal';
import { useAnnounce } from '../hooks/useAnnounce';
import { useWordAudio } from '../hooks/useWordAudio';
import { isDialogOpen } from '../lib/dialog';
import { playEffect } from '../services/effects';
import { letterName, splitLetters } from '../services/letters';
import { stopWord } from '../services/wordAudio';
import { isRoundFinished, useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { beginRound, hintProblem, nextWord, submitAnswer, takeHint } from '../store/roundActions';
import { useSettingsStore } from '../store/settingsStore';
import type { CollectionId } from '../types';

const WARN_AT_SECONDS = 10;

export default function RoundScreen({ collection, practice }: { collection: CollectionId; practice: boolean }) {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const g = useGameStore();
  const skill = useProfileStore((s) => s.ssr[collection]);
  const coins = useProfileStore((s) => s.coins);
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const timed = useSettingsStore((s) => s.wordTimer);
  const { failed, play } = useWordAudio();
  const [noEnergy, setNoEnergy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const word = g.currentWord;

  // Leaving the screen ends the round: finished rounds stay readable on /result, unfinished ones are dropped.
  useEffect(
    () => () => {
      const s = useGameStore.getState();
      if (s.phase === 'idle') return;
      if (isRoundFinished(s)) s.endSession();
      else s.startNewSession();
    },
    [],
  );

  // The Start or Next button just disappeared: move focus to the new word's heading. SpellingPad focuses its own field.
  useEffect(() => {
    if (g.phase === 'playing' && !accessible) headingRef.current?.focus();
  }, [g.phase, word?.id, accessible]);

  // Audio starts inside the click or key handler, never in an effect: iOS blocks it otherwise.
  const playCurrent = () => void play(useGameStore.getState().currentWord!, true);
  const start = (practiceRound: boolean) => {
    const result = beginRound(collection, { practice: practiceRound });
    setNoEnergy(result === 'no-energy');
    if (result === 'started') playCurrent();
  };
  const submit = (timedOut = false) => {
    const item = submitAnswer({ timedOut });
    if (!item) return;
    stopWord();
    playEffect(item.isCorrect, collection);
  };
  const next = () => {
    if (nextWord()) playCurrent();
    else navigate('/result');
  };
  const hint = () => {
    const problem = hintProblem();
    if (problem || !takeHint()) return announce(problem ?? 'The hint did not work. Try again.');
    announce(`Hint: ${letterName(splitLetters(useGameStore.getState().input).at(-1)!)}`);
  };

  const ticking = g.phase === 'playing' && timed && !failed;
  useEffect(() => {
    if (!ticking) return;
    // ponytail: setInterval drifts a little; switch to timestamps when the server validates time (Phase 2).
    const id = setInterval(() => {
      if (document.hidden || isDialogOpen()) return;
      useGameStore.getState().tick();
      const { secondsLeft } = useGameStore.getState();
      if (secondsLeft === WARN_AT_SECONDS) announce(`${WARN_AT_SECONDS} seconds left`);
      if (secondsLeft === 0) submit(true);
    }, 1000);
    return () => clearInterval(id);
  }, [ticking, word?.id]);

  if (g.phase === 'idle' || !word) {
    return (
      <>
        <RoundStart collection={collection} practice={practice} onStart={() => start(practice)} />
        <OutOfEnergy
          open={noEnergy}
          collection={collection}
          onClose={() => setNoEnergy(false)}
          onPractice={() => start(true)}
        />
      </>
    );
  }

  const number = g.sessionWords.length;
  const problem = g.phase === 'playing' ? hintProblem() : null;
  return (
    <section className="flex flex-col gap-4 py-2">
      <h1 ref={headingRef} tabIndex={-1} className="sr-only">
        {`${g.practice ? 'Practice' : 'Spelling round'}, word ${number} of ${g.total}`}
      </h1>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-base font-bold">
        <span aria-hidden="true">{`Word ${number} of ${g.total}`}</span>
        {g.phase === 'playing' && timed && (
          // role="timer" is silent by default; only the 10 second warning is announced.
          <span role="timer" aria-label={`${g.secondsLeft} seconds left`} className={g.secondsLeft <= WARN_AT_SECONDS ? 'text-danger-text' : 'text-muted'}>
            {`${g.secondsLeft}s`}
          </span>
        )}
        {!g.practice && <Chip variant="coins" value={coins} />}
      </div>
      <div
        role="progressbar"
        aria-label="Round progress"
        aria-valuemin={0}
        aria-valuemax={g.total}
        aria-valuenow={number}
        className="h-3 overflow-hidden rounded-full border border-border-strong bg-surface"
      >
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${(number / g.total) * 100}%` }} />
      </div>

      {g.phase === 'playing' ? (
        <SpellingPad
          key={word.id}
          word={word}
          value={g.input}
          onChange={g.setInput}
          onSubmit={() => submit()}
          onReplay={() => void play(word)}
          audioFailed={failed}
          onLeave={() => g.setLeaveOpen(true)}
          hint={
            !g.practice && (
              <div className="flex flex-col items-center gap-1">
                {/* aria-disabled, not disabled: the button keeps focus and explains itself. */}
                <Button
                  variant="hint"
                  skill={skill}
                  aria-disabled={problem ? true : undefined}
                  aria-describedby={problem ? 'hint-problem' : undefined}
                  onClick={hint}
                  onMouseDown={(e) => e.preventDefault()}
                />
                {problem && (
                  <p id="hint-problem" className="text-sm font-bold text-muted">
                    {problem}
                  </p>
                )}
              </div>
            )
          }
        />
      ) : (
        <WordFeedback
          key={word.id}
          item={g.sessionHistory[g.sessionHistory.length - 1]}
          skill={skill}
          practice={g.practice}
          isLast={isRoundFinished(g)}
          onNext={next}
        />
      )}

      <Modal
        open={g.leaveOpen}
        title="Leave this round?"
        description={
          g.practice
            ? 'Words you already checked are saved.'
            : 'You will not get your energy back. Words you already checked still count.'
        }
        onSafeAction={() => g.setLeaveOpen(false)}
      >
        <Button onClick={() => g.setLeaveOpen(false)}>Keep playing</Button>
        <Button variant="secondary" onClick={() => navigate('/collections')}>
          Leave round
        </Button>
      </Modal>
    </section>
  );
}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
import { Navigate, Route, Routes, useParams } from 'react-router';
import { COLLECTIONS } from '../data/collections';
```

with:

```tsx
import { Link, Navigate, Route, Routes, useParams, useSearchParams } from 'react-router';
import { COLLECTIONS } from '../data/collections';
import RoundScreen from '../screens/RoundScreen';
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
  const { collectionId = '' } = useParams();
  if (!Object.hasOwn(COLLECTIONS, collectionId)) return <Navigate to="/collections" replace />;
  return <PlaceholderScreen title="Spelling round" />;
}
```

with:

```tsx
  const { collectionId = '' } = useParams();
  const [search] = useSearchParams();
  if (!Object.hasOwn(COLLECTIONS, collectionId)) return <Navigate to="/collections" replace />;
  const practice = search.get('practise') === '1';
  return (
    <RoundScreen
      key={`${collectionId}-${practice}`}
      collection={collectionId as CollectionId}
      practice={practice}
    />
  );
}

/** Bare links so rounds are reachable. Plan 1c-C replaces this with the collection picker. */
function CollectionLinks() {
  return (
    <PlaceholderScreen title="Collections">
      <ul className="mt-3 flex flex-col gap-2">
        {Object.values(COLLECTIONS).map((c) => (
          <li key={c.id}>
            <Link
              to={`/play/${c.id}`}
              className="inline-flex min-h-11 items-center text-lg font-bold text-brand-700 underline underline-offset-4"
            >
              Play {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </PlaceholderScreen>
  );
}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
element={<PlaceholderScreen title="Collections" />}
```

with:

```tsx
element={<CollectionLinks />}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
import { useProfileStore } from '../store/profileStore';
```

with:

```tsx
import { useProfileStore } from '../store/profileStore';
import type { CollectionId } from '../types';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/screens src/app`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`, then `npm run dev` and play one round in Classic and one in Yoruba at 375 px width.
Expected: all green; the word is heard on Start and on each Next. Then the owner commits: `feat(web): add the playable spelling round (1c-B task 19)`

---

### Task 20: Shell: hide the nav on /play, Close button, screen transitions

**Files:**
- Modify: `src/app/Shell.tsx`
- Test: `src/app/Shell.test.tsx`

**Interfaces:**
- Consumes: `useGameStore` (`phase`, `setLeaveOpen`), classes `anim-slide`, `anim-fade` (Task 11).
- Produces: on `/play/*` the header shows a Close button in place of the wordmark, before Help in tab order, and there is no main nav. During a round Close opens the leave dialog; otherwise it goes to `/collections`.

- [ ] **Step 1: Write the failing test**

In `src/app/Shell.test.tsx`, replace:

```tsx
  it('shows the nav when onboarded', () => {
```

with:

```tsx
  it('/play has no nav, and Close comes before Help', () => {
    renderAt('/play/classic');
    expect(screen.queryByRole('navigation')).toBeNull();
    const names = within(screen.getByRole('banner')).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Close', 'Help']);
  });

  it('Close leaves at once before a round, and asks during one', async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt('/play/classic');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    unmount();
    renderAt('/play/classic');
    await user.click(screen.getByRole('button', { name: 'Start round' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep playing' }));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('slides into the round and result, fades elsewhere', () => {
    const wrapper = () => screen.getByRole('main').firstElementChild!.className;
    const { unmount } = renderAt('/play/classic');
    expect(wrapper()).toContain('anim-slide');
    unmount();
    renderAt('/collections');
    expect(wrapper()).toContain('anim-fade');
  });

  it('shows the nav when onboarded', () => {
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/Shell.test.tsx`
Expected: FAIL (the nav is still there on `/play/classic`; no Close button).

- [ ] **Step 3: Implement**

In `src/app/Shell.tsx`, replace:

```tsx
  const showNav = hasOnboarded && pathname !== '/onboarding' && pathname !== '/placement';
  const close = () => setHelpOpen(false);
```

with:

```tsx
  const navigate = useNavigate();
  const inRound = pathname.startsWith('/play/');
  const showNav = hasOnboarded && !inRound && pathname !== '/onboarding' && pathname !== '/placement';
  const close = () => setHelpOpen(false);
  const leave = () => {
    const { phase, setLeaveOpen } = useGameStore.getState();
    if (phase === 'idle') navigate('/collections');
    else setLeaveOpen(true); // RoundScreen owns the dialog
  };
```

In `src/app/Shell.tsx`, replace:

```tsx
          <Wordmark size={28} />
          <IconButton
```

with:

```tsx
          {inRound ? <IconButton icon="close" label="Close" onClick={leave} /> : <Wordmark size={28} />}
          <IconButton
```

In `src/app/Shell.tsx`, replace:

```tsx
          <Outlet />
        </main>
```

with:

```tsx
          <div key={pathname} className={inRound || pathname === '/result' ? 'anim-slide' : 'anim-fade'}>
            <Outlet />
          </div>
        </main>
```

In `src/app/Shell.tsx`, replace:

```tsx
import { Outlet, useLocation } from 'react-router';
```

with:

```tsx
import { Outlet, useLocation, useNavigate } from 'react-router';
```

In `src/app/Shell.tsx`, replace:

```tsx
import { useProfileStore } from '../store/profileStore';
```

with:

```tsx
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/app src/screens`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): give the round its own header and screen transitions (1c-B task 20)`

---

### Task 21: Result screen

**Files:**
- Create: `src/hooks/useCountUp.ts`, `src/screens/ResultScreen.tsx`
- Modify: `src/components/Mascot.tsx`, `src/app/AppRoutes.tsx`
- Test: `src/screens/ResultScreen.test.tsx`

**Interfaces:**
- Consumes: game store session (`sessionHistory`, `total`, `sessionScore`, `xpAtStart`, `practice`, `collection`), `isRoundFinished`, `getXPTitle(xp)`, `XPBar`, `Chip`, `Mascot`.
- Produces: `useCountUp(target: number, ms = 600): number`; `Mascot` prop `alt?: string` (pass `alt=""` when decorative); `ResultScreen()`; `resultPose(score, total): MascotPose` exported for the test.

Mascot pose: all correct = `streak`, 60% or more = `happy`, 40% or more = `standard`, below = `sad`. `graduation` stays reserved for the exam (1c-C). A reload clears the session, so the screen has an empty state.

- [ ] **Step 1: Write the failing test**

Create `src/screens/ResultScreen.test.tsx`:

```tsx
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { COLLECTIONS } from '../data/collections';
import { useLiveStore } from '../hooks/useAnnounce';
import { useCountUp } from '../hooks/useCountUp';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { resultPose } from './ResultScreen';

const [first, second] = COLLECTIONS.classic.words;

function finishRound({ practice = false, xpAtStart = 0 } = {}) {
  const g = useGameStore.getState();
  g.startNewSession({ collection: 'classic', total: 2, practice, xpAtStart });
  g.setCurrentWord(first);
  g.recordAnswer(true, first.text, { delta: 9, reward: { xp: 20, coins: 10 } });
  g.setCurrentWord(second);
  g.recordAnswer(false, 'x', { delta: -4 });
  g.endSession();
}
const renderResult = () =>
  render(
    <MemoryRouter initialEntries={['/result']}>
      <AppRoutes />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, xp: 20, ssr: { classic: 1105, yoruba: 100 }, daily_streak: 3 });
  useGameStore.getState().startNewSession();
  useLiveStore.setState({ result: '' });
});

describe('ResultScreen', () => {
  it('sums up the round', () => {
    finishRound();
    renderResult();
    expect(screen.getByRole('heading', { level: 1, name: 'Round result' })).toBeInTheDocument();
    expect(screen.getByText('1 of 2 correct')).toBeInTheDocument();
    expect(screen.getByText('20 XP earned')).toHaveClass('sr-only');
    expect(screen.getByText('10 coins earned')).toHaveClass('sr-only');
    expect(screen.getByText('Skill level 1105, up 5')).toHaveClass('sr-only');
    expect(screen.getByRole('progressbar', { name: 'XP progress' })).toBeInTheDocument();
    expect(screen.getByText(second.text)).toBeInTheDocument();
  });

  it('celebrates a new title once, in text and speech', () => {
    useProfileStore.setState({ xp: 2510 });
    finishRound({ xpAtStart: 2490 });
    renderResult();
    expect(screen.getByText('New title: Cadet')).toBeInTheDocument();
    expect(useLiveStore.getState().result).toBe('New title: Cadet');
  });

  it('shows no title line when the title is unchanged', () => {
    finishRound();
    renderResult();
    expect(screen.queryByText(/New title/)).toBeNull();
  });

  it('plays again, or practises the missed words', async () => {
    const user = userEvent.setup();
    useProfileStore.getState().updateMissed('classic', second.id, true);
    finishRound();
    const { unmount } = renderResult();
    await user.click(screen.getByRole('link', { name: 'Play again' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Spelling round' })).toHaveFocus();
    unmount();
    finishRound();
    renderResult();
    await user.click(screen.getByRole('link', { name: 'Practise missed words' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Practise missed words' })).toBeInTheDocument();
  });

  it('practice shows the score but no earnings', () => {
    finishRound({ practice: true });
    renderResult();
    expect(screen.getByText('1 of 2 correct')).toBeInTheDocument();
    expect(screen.queryByText(/earned/)).toBeNull();
    expect(screen.queryByRole('link', { name: 'Play again' })).toBeInTheDocument();
  });

  it('has an empty state after a reload', () => {
    renderResult();
    expect(screen.getByRole('heading', { level: 1, name: 'Round result' })).toBeInTheDocument();
    expect(screen.getByText('No round to show yet.')).toBeInTheDocument();
  });

  it('picks the mascot pose from the score', () => {
    expect([5, 3, 2, 1].map((score) => resultPose(score, 5))).toEqual(['streak', 'happy', 'standard', 'sad']);
  });
});

describe('useCountUp', () => {
  it('ends on the target, and jumps there when motion is reduced', async () => {
    document.documentElement.dataset.reduceMotion = 'false';
    const { result, unmount } = renderHook(() => useCountUp(20, 50));
    expect(result.current).toBeLessThan(20);
    await waitFor(() => expect(result.current).toBe(20));
    unmount();
    document.documentElement.dataset.reduceMotion = 'true';
    const reduced = renderHook(() => useCountUp(20));
    act(() => {});
    expect(reduced.result.current).toBe(20);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/screens/ResultScreen.test.tsx`
Expected: FAIL (cannot resolve `../hooks/useCountUp`).

- [ ] **Step 3: Implement**

Create `src/hooks/useCountUp.ts`:

```ts
import { useEffect, useState } from 'react';

// Shell's useReducedMotion mirrors the OS and in-app settings onto <html>.
const reduced = () => document.documentElement.dataset.reduceMotion === 'true';

/** Animates a number from 0 to target. Show it aria-hidden and give screen readers the final value. */
export function useCountUp(target: number, ms = 600): number {
  const [value, setValue] = useState(() => (reduced() ? target : 0));
  useEffect(() => {
    if (reduced()) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step() {
      const t = Math.min(1, (performance.now() - start) / ms);
      setValue(Math.round(target * t));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}
```

In `src/components/Mascot.tsx`, replace:

```tsx
  size = 160,
  className,
}: {
  pose?: MascotPose;
  size?: number;
  className?: string;
}) {
  const { src, alt } = POSES[pose];
  return <img src={src} alt={alt} width={size} height={size} className={className} />;
```

with:

```tsx
  size = 160,
  alt = POSES[pose].alt,
  className,
}: {
  pose?: MascotPose;
  size?: number;
  /** Pass "" when the text next to it already says the same. */
  alt?: string;
  className?: string;
}) {
  return <img src={POSES[pose].src} alt={alt} width={size} height={size} className={className} />;
```

Create `src/screens/ResultScreen.tsx`:

```tsx
import { useEffect } from 'react';
import { Link } from 'react-router';
import Mascot, { type MascotPose } from '../components/Mascot';
import Card from '../components/ui/Card';
import Chip from '../components/ui/Chip';
import XPBar from '../components/ui/XPBar';
import { useLiveStore } from '../hooks/useAnnounce';
import { useCountUp } from '../hooks/useCountUp';
import { getXPTitle } from '../services/titles';
import { isRoundFinished, useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';

export function resultPose(score: number, total: number): MascotPose {
  const share = score / total;
  if (share >= 1) return 'streak';
  if (share >= 0.6) return 'happy';
  return share >= 0.4 ? 'standard' : 'sad';
}

const LINK = 'inline-flex min-h-12 items-center justify-center rounded-lg px-5 py-2 text-base font-extrabold';
const PRIMARY = `${LINK} bg-brand-600 text-white shadow-chunky`;
const SECONDARY = `${LINK} border-2 border-border-strong bg-surface text-brand-700`;

function Stat({ value, label, spoken }: { value: number; label: string; spoken: string }) {
  const shown = useCountUp(value);
  return (
    <Card className="flex-1 text-center">
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" className="block text-2xl font-extrabold">
        {shown}
      </span>
      <span aria-hidden="true" className="text-sm font-bold text-muted">
        {label}
      </span>
    </Card>
  );
}

export default function ResultScreen() {
  const g = useGameStore();
  const xp = useProfileStore((s) => s.xp);
  const dayStreak = useProfileStore((s) => s.daily_streak);
  const skill = useProfileStore((s) => (g.collection ? s.ssr[g.collection] : 0));
  const hasMissed = useProfileStore((s) => (g.collection ? s.missed_words[g.collection].length > 0 : false));
  const announceResult = useLiveStore((s) => s.announceResult);
  const finished = isRoundFinished(g) && g.collection !== null;
  const title = getXPTitle(xp);
  const newTitle = finished && !g.practice && title !== getXPTitle(g.xpAtStart) ? `New title: ${title}` : '';

  useEffect(() => {
    if (newTitle) announceResult(newTitle);
  }, [newTitle, announceResult]);

  if (!finished) {
    return (
      <section className="flex flex-col items-center gap-4 py-6 text-center">
        <h1 className="text-3xl font-extrabold">Round result</h1>
        <p className="text-base">No round to show yet.</p>
        <Link to="/collections" className={PRIMARY}>
          Choose a collection
        </Link>
      </section>
    );
  }

  const sum = (pick: (h: (typeof g.sessionHistory)[number]) => number) =>
    g.sessionHistory.reduce((total, h) => total + pick(h), 0);
  const delta = sum((h) => h.delta);
  const change = delta === 0 ? 'unchanged' : `${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)}`;
  const missed = g.sessionHistory.filter((h) => !h.isCorrect);

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-5 py-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <Mascot pose={resultPose(g.sessionScore, g.total)} alt="" size={160} className="anim-fade" />
        <h1 className="text-3xl font-extrabold">Round result</h1>
        <p className="text-xl font-bold">{`${g.sessionScore} of ${g.total} correct`}</p>
        {newTitle && (
          <p className="anim-promote rounded-xl bg-gold-100 px-5 py-2 text-xl font-extrabold text-text-gold">{newTitle}</p>
        )}
      </div>

      {!g.practice && (
        <>
          <div className="flex flex-wrap gap-3">
            <Stat value={sum((h) => h.reward.xp)} label="XP" spoken={`${sum((h) => h.reward.xp)} XP earned`} />
            <Stat
              value={sum((h) => h.reward.coins)}
              label="Coins"
              spoken={`${sum((h) => h.reward.coins)} coins earned`}
            />
            <Stat
              value={skill}
              label={`Skill level (${delta >= 0 ? '+' : ''}${delta})`}
              spoken={`Skill level ${skill}, ${change}`}
            />
          </div>
          <XPBar xp={xp} />
          <Chip variant="streak" value={dayStreak} className="anim-flame self-center" />
        </>
      )}

      {missed.length > 0 && (
        <Card as="section">
          <h2 className="text-lg font-extrabold">Words to practise</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {missed.map(({ word }) => (
              <li key={word.id}>
                <span lang={word.language} className="text-base font-bold">
                  {word.text}
                </span>
                <span className="block text-base text-muted">{word.definition}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <Link to={`/play/${g.collection}`} className={PRIMARY}>
          Play again
        </Link>
        {hasMissed && (
          <Link to={`/play/${g.collection}?practise=1`} className={SECONDARY}>
            Practise missed words
          </Link>
        )}
        <Link to="/dashboard" className={SECONDARY}>
          Home
        </Link>
      </div>
    </section>
  );
}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
element={<PlaceholderScreen title="Round result" />}
```

with:

```tsx
element={<ResultScreen />}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
import RoundScreen from '../screens/RoundScreen';
```

with:

```tsx
import ResultScreen from '../screens/ResultScreen';
import RoundScreen from '../screens/RoundScreen';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/screens src/app src/components/Mascot.test.tsx`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the round result screen (1c-B task 21)`

---

### Task 22: Onboarding screen (username)

**Files:**
- Create: `src/services/username.ts`, `src/screens/OnboardingScreen.tsx`
- Modify: `src/app/AppRoutes.tsx`
- Test: `src/screens/OnboardingScreen.test.tsx`

**Interfaces:**
- Consumes: `UsernameInput({ value, onChange, error? })`, `Button`, `Mascot`.
- Produces: `usernameError(name: string): string` (empty string means valid); `OnboardingScreen()`, which navigates to `/placement` with router state `{ username: string }`. The profile is not written until the placement test ends (Task 23).

"Taken" cannot be checked without a server; it arrives in Phase 2.

- [ ] **Step 1: Write the failing test**

Create `src/screens/OnboardingScreen.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { usernameError } from '../services/username';
import { useProfileStore } from '../store/profileStore';
import OnboardingScreen from './OnboardingScreen';

function Placement() {
  return <p>placement for {(useLocation().state as { username: string }).username}</p>;
}
const renderScreen = () =>
  render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingScreen />} />
        <Route path="/placement" element={<Placement />} />
        <Route path="/dashboard" element={<p>dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
});

describe('usernameError', () => {
  it.each(['Ade', 'Ọláyínká', "Mary-Jane O'Neil", 'spell_er.9'])('accepts %s', (name) => {
    expect(usernameError(name)).toBe('');
  });
  it.each(['', ' a ', 'x'.repeat(21), '<b>hi</b>', 'a\nb'])('rejects %j', (name) => {
    expect(usernameError(name)).not.toBe('');
  });
});

describe('OnboardingScreen', () => {
  it('sends a trimmed name to the placement test without saving a profile', async () => {
    const user = userEvent.setup();
    renderScreen();
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to SabiSpell' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Username'), '  Ade {Enter}');
    expect(screen.getByText('placement for Ade')).toBeInTheDocument();
    expect(useProfileStore.getState().hasOnboarded).toBe(false);
  });

  it('keeps Start disabled while empty', async () => {
    const user = userEvent.setup();
    renderScreen();
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
    await user.type(screen.getByLabelText('Username'), 'Ade');
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled();
  });

  it('shows an inline error, returns focus to the field, and clears the error on edit', async () => {
    const user = userEvent.setup();
    renderScreen();
    const field = screen.getByLabelText('Username');
    await user.type(field, 'a');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Use 2 to 20 characters.');
    expect(field).toHaveFocus();
    await user.type(field, 'b');
    expect(field).not.toHaveAttribute('aria-invalid');
  });

  it('sends an existing player home', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderScreen();
    expect(screen.getByText('dashboard')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/screens/OnboardingScreen.test.tsx`
Expected: FAIL (cannot resolve `../services/username`).

- [ ] **Step 3: Implement**

Create `src/services/username.ts`:

```ts
const MIN = 2;
const MAX = 20;

/** Empty string means the name is fine. "Taken" needs the Phase 2 server. */
export function usernameError(name: string): string {
  const clean = name.trim().normalize('NFC');
  if (clean.length < MIN || clean.length > MAX) return `Use ${MIN} to ${MAX} characters.`;
  if (!/^[\p{L}\p{M}\p{N} _.'-]+$/u.test(clean)) return "Use letters, numbers, spaces and _ . ' - only.";
  return '';
}
```

Create `src/screens/OnboardingScreen.tsx`:

```tsx
import { useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import Mascot from '../components/Mascot';
import Button from '../components/ui/Button';
import UsernameInput from '../components/ui/UsernameInput';
import { Config } from '../config';
import { usernameError } from '../services/username';
import { useProfileStore } from '../store/profileStore';

export default function OnboardingScreen() {
  const navigate = useNavigate();
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  if (hasOnboarded) return <Navigate to="/dashboard" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = usernameError(name);
    setError(problem);
    if (problem) formRef.current?.querySelector('input')?.focus();
    else navigate('/placement', { state: { username: name.trim() } });
  };

  return (
    <section className="mx-auto flex max-w-md flex-col gap-5 py-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <Mascot pose="happy" alt="" size={176} />
        <h1 className="text-3xl font-extrabold">Welcome to SabiSpell</h1>
        <p className="text-lg">Hear a word, then spell it.</p>
      </div>
      <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <UsernameInput
          value={name}
          onChange={(value) => {
            setName(value);
            setError('');
          }}
          error={error || undefined}
        />
        <Button type="submit" disabled={name.trim() === ''}>
          Start
        </Button>
        <p className="text-center text-base text-muted">
          {`Next: ${Config.PLACEMENT_WORDS} words to find your Skill level.`}
        </p>
      </form>
    </section>
  );
}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
element={<PlaceholderScreen title="Welcome to SabiSpell" />}
```

with:

```tsx
element={<OnboardingScreen />}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
import ResultScreen from '../screens/ResultScreen';
```

with:

```tsx
import OnboardingScreen from '../screens/OnboardingScreen';
import ResultScreen from '../screens/ResultScreen';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/screens src/app`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the onboarding screen (1c-B task 22)`

---

### Task 23: Placement test and rank bands

**Files:**
- Create: `src/screens/PlacementScreen.tsx`
- Modify: `src/config.ts`, `src/services/titles.ts`, `src/app/AppRoutes.tsx`
- Test: `src/screens/PlacementScreen.test.tsx`, `src/app/AppRoutes.test.tsx`

**Interfaces:**
- Consumes: `nextPlacementWord(currentSSR, words, usedIds, rng?)`, `computePlacementSSR(answers, startSSR)`, `completeOnboarding(username, placementSSR)`, `usernameError` (Task 22), `SpellingPad` (Task 16), `PlaySettings`.
- Produces: `Config.RANKS`; `getRank(skill: number): string`; `PlacementScreen()`.

The test has no timer, coins, energy, hints, feedback per word or motion (`data-still`). Opening `/placement` without a name sends the player to `/onboarding`.

- [ ] **Step 1: Write the failing test**

Create `src/screens/PlacementScreen.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { COLLECTIONS } from '../data/collections';
import { getRank } from '../services/titles';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** Finds keys by data-key: role queries over 27 buttons are too slow for whole rounds. */
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);
const profile = () => useProfileStore.getState();

function renderAt(state: unknown = { username: 'Ade' }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/placement', state }]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

/** The word on screen, found through the clip that was just played. */
function currentWord(play: { mock: { contexts: unknown[] } }) {
  const src = (play.mock.contexts.at(-1) as HTMLAudioElement).src;
  return COLLECTIONS.classic.words.find((w) => src.includes(w.id))!;
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  profile().reset();
  useSettingsStore.setState({ accessibleInput: false });
});

describe('getRank', () => {
  it.each([
    [100, 'Fresher'], [299, 'Fresher'], [300, 'Apprentice'], [600, 'Explorer'], [900, 'Speller'],
    [1199, 'Speller'], [1200, 'Wordsmith'], [1500, 'Linguist'], [1800, 'Grandmaster'], [2000, 'Grandmaster'],
  ])('%i is %s', (skill, rank) => expect(getRank(skill)).toBe(rank));
});

describe('PlacementScreen', () => {
  it.each([null, {}, { username: 5 }, { username: '<b>' }])('needs a valid name (%j)', (state) => {
    renderAt(state);
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to SabiSpell' })).toBeInTheDocument();
  });

  it.each([
    [true, 1100, 2001],
    [false, 99, 1100],
  ])('eight answers (correct: %s) set the Skill level and starter coins', (correct, above, below) => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    renderAt();
    click('Start');
    const seen = new Set<string>();
    for (let i = 1; i <= 8; i++) {
      expect(screen.getByRole('heading', { level: 1, name: `Placement test, word ${i} of 8` })).toHaveFocus();
      const word = currentWord(play);
      seen.add(word.id);
      const text = correct ? word.text : 'q'.repeat(word.text.length);
      for (const l of text) tap(l);
      click('Check answer');
      expect(screen.queryByText(/Correct!|Not quite/)).toBeNull();
    }
    expect(seen.size).toBe(8);
    expect(screen.getByRole('heading', { level: 2, name: 'You are ready, Ade' })).toHaveFocus();
    const skill = profile().ssr.classic;
    expect(skill).toBeGreaterThan(above);
    expect(skill).toBeLessThan(below);
    expect(screen.getByText(`Skill level ${skill} · ${getRank(skill)}`)).toBeInTheDocument();
    expect(profile()).toMatchObject({ username: 'Ade', hasOnboarded: true, coins: 100, xp: 0, energy: 5 });
    expect(profile().word_history.classic).toEqual([]);
    fireEvent.click(screen.getByRole('link', { name: 'Play your first round' }));
    expect(screen.getByRole('button', { name: 'Start round' })).toBeInTheDocument();
  }, 20_000);

  it('is still: no timer, no hint, motion off', () => {
    renderAt();
    click('Start');
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull();
    expect(screen.getByRole('group', { name: 'Spelling keyboard' }).closest('[data-still]')).not.toBeNull();
  });

  it('sends an existing player home', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
  });
});
```

In `src/app/AppRoutes.test.tsx`, replace:

```tsx
  it('lets a new player reach placement', () => {
    renderAt('/placement');
    expect(screen.getByRole('heading', { level: 1, name: 'Placement test' })).toBeInTheDocument();
  });
```

with:

```tsx
  it('lets a new player with a name reach placement', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/placement', state: { username: 'Ade' } }]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Placement test' })).toBeInTheDocument();
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/screens/PlacementScreen.test.tsx`
Expected: FAIL (`getRank is not a function`; the placeholder has no Start button).

- [ ] **Step 3: Implement**

In `src/config.ts`, replace:

```ts
  // Highest threshold first: the first match wins.
```

with:

```ts
  // Rank = skill band. Not the XP title.
  RANKS: [
    { name: 'Fresher', minSkill: 100 },
    { name: 'Apprentice', minSkill: 300 },
    { name: 'Explorer', minSkill: 600 },
    { name: 'Speller', minSkill: 900 },
    { name: 'Wordsmith', minSkill: 1200 },
    { name: 'Linguist', minSkill: 1500 },
    { name: 'Grandmaster', minSkill: 1800 },
  ],

  // Highest threshold first: the first match wins.
```

In `src/services/titles.ts`, replace:

```ts
export function getNextTitleXP(xp: number): number | null {
```

with:

```ts
export function getRank(skill: number): string {
  return (Config.RANKS.findLast((r) => skill >= r.minSkill) ?? Config.RANKS[0]).name;
}

export function getNextTitleXP(xp: number): number | null {
```

Create `src/screens/PlacementScreen.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import Mascot from '../components/Mascot';
import PlaySettings from '../components/PlaySettings';
import SpellingPad from '../components/round/SpellingPad';
import Button from '../components/ui/Button';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { useWordAudio } from '../hooks/useWordAudio';
import { isSameSpelling } from '../services/letters';
import { computePlacementSSR, nextPlacementWord, type PlacementAnswer } from '../services/placement';
import { getRank } from '../services/titles';
import { usernameError } from '../services/username';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import type { Word } from '../types';

const { words: WORDS, startSSR } = COLLECTIONS.classic;

function readName(state: unknown): string {
  const name = (state as { username?: unknown } | null)?.username;
  return typeof name === 'string' && !usernameError(name) ? name : '';
}

export default function PlacementScreen() {
  const name = readName(useLocation().state);
  // Read once: finishing the test sets hasOnboarded, and the summary must stay on screen.
  const [wasOnboarded] = useState(() => useProfileStore.getState().hasOnboarded);
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const { failed, play } = useWordAudio();
  const [used, setUsed] = useState<Word[]>([]);
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const [value, setValue] = useState('');
  const [skill, setSkill] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const word = used.at(-1);

  useEffect(() => {
    if (skill !== null) doneRef.current?.focus();
    else if (word && !accessible) headingRef.current?.focus();
  }, [word, skill, accessible]);

  if (wasOnboarded) return <Navigate to="/dashboard" replace />;
  if (!name) return <Navigate to="/onboarding" replace />;

  const advance = (given: PlacementAnswer[]) => {
    const level = computePlacementSSR(given, startSSR);
    const next =
      given.length < Config.PLACEMENT_WORDS ? nextPlacementWord(level, WORDS, used.map((w) => w.id)) : null;
    if (!next) {
      useProfileStore.getState().completeOnboarding(name, level);
      setSkill(level);
      return;
    }
    setUsed([...used, next]);
    setValue('');
    void play(next, true); // still inside the click or key handler
  };
  const submit = () => {
    const given = [...answers, { wordSSR: word!.ssr, isCorrect: isSameSpelling(value, word!.text) }];
    setAnswers(given);
    advance(given);
  };

  if (skill !== null) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-4 py-6 text-center">
        <h1 className="sr-only">Placement test</h1>
        <Mascot pose="happy" alt="" size={176} />
        <h2 ref={doneRef} tabIndex={-1} className="text-3xl font-extrabold">{`You are ready, ${name}`}</h2>
        <p className="text-xl font-bold">{`Skill level ${skill} · ${getRank(skill)}`}</p>
        <Link
          to="/play/classic"
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-600 px-5 py-2 text-base font-extrabold text-white shadow-chunky"
        >
          Play your first round
        </Link>
      </section>
    );
  }

  if (!word) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-5 py-6 text-center">
        <h1 className="text-3xl font-extrabold">Placement test</h1>
        <p className="text-lg">
          {`Spell ${Config.PLACEMENT_WORDS} words so we can find your Skill level. No timer. Guess if you are not sure.`}
        </p>
        <Button onClick={() => advance([])} className="w-full max-w-xs">
          Start
        </Button>
        <details className="w-full text-left">
          <summary className="min-h-11 cursor-pointer py-2 text-base font-bold text-brand-700">
            Sound and accessibility
          </summary>
          <PlaySettings />
        </details>
      </section>
    );
  }

  const progress = `word ${used.length} of ${Config.PLACEMENT_WORDS}`;
  return (
    <section data-still="" className="flex flex-col gap-4 py-2">
      <h1 ref={headingRef} tabIndex={-1} className="sr-only">{`Placement test, ${progress}`}</h1>
      <p aria-hidden="true" className="text-center text-base font-bold first-letter:uppercase">
        {progress}
      </p>
      <SpellingPad
        key={word.id}
        word={word}
        value={value}
        onChange={setValue}
        onSubmit={submit}
        onReplay={() => void play(word)}
        audioFailed={failed}
      />
    </section>
  );
}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
element={<PlaceholderScreen title="Placement test" />}
```

with:

```tsx
element={<PlacementScreen />}
```

In `src/app/AppRoutes.tsx`, replace:

```tsx
import ResultScreen from '../screens/ResultScreen';
```

with:

```tsx
import PlacementScreen from '../screens/PlacementScreen';
import ResultScreen from '../screens/ResultScreen';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/screens src/app`
Expected: PASS.

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npx tsc --noEmit`
Expected: all green. Then the owner commits: `feat(web): add the placement test and rank bands (1c-B task 23)`

---

## Phase E: Acceptance

### Task 24: Automated accessibility check, full-flow test, docs

**Files:**
- Modify: `package.json`, `package-lock.json` (dev dependency `axe-core`), `README.md` (repo root)
- Test: `src/app/a11y.test.tsx`, `src/app/flow.test.tsx`

**Interfaces:**
- Consumes: every screen from Tasks 3 and 17 to 23.
- Produces: an axe check that runs with the normal test command, and one test that follows the Phase 1 acceptance path in Yoruba.

axe in jsdom cannot see layout, so it does not check colour contrast, target size or reflow. The manual list at the end of this plan covers those.

- [ ] **Step 1: Install axe-core**

Run: `npm install -D axe-core`
Expected: one dev package added; `npm audit --omit=dev` still reports 0 vulnerabilities.

- [ ] **Step 2: Write the tests**

These tests cover finished code, so they should pass at once. If one fails, fix the screen, not the test.

Create `src/app/a11y.test.tsx`:

```tsx
import axe from 'axe-core';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import AppRoutes from './AppRoutes';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = (path: string, state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <AppRoutes />
    </MemoryRouter>,
  );

async function expectNoViolations() {
  const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false });
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, coins: 100 });
  useGameStore.getState().startNewSession();
});

describe('axe', { timeout: 20_000 }, () => {
  it('onboarding and placement', async () => {
    useProfileStore.setState({ hasOnboarded: false });
    const { unmount } = open('/onboarding');
    await expectNoViolations();
    unmount();
    open('/placement', { username: 'Ade' });
    await expectNoViolations();
    click('Start');
    await expectNoViolations();
  });

  it('settings', async () => {
    open('/settings');
    await expectNoViolations();
  });

  it.each(['/play/classic', '/play/yoruba'])('%s: start, playing, dialog, feedback', async (path) => {
    open(path);
    await expectNoViolations();
    click('Start round');
    await expectNoViolations();
    click('Close');
    await expectNoViolations();
    click('Keep playing');
    useGameStore.getState().setInput(useGameStore.getState().currentWord!.text);
    click('Check answer');
    await expectNoViolations();
  });

  it('accessible input mode', async () => {
    useSettingsStore.setState({ accessibleInput: true });
    open('/play/classic');
    click('Start round');
    await expectNoViolations();
  });
});
```

Create `src/app/flow.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { splitLetters } from '../services/letters';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import AppRoutes from './AppRoutes';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** Finds keys by data-key: role queries over 27 buttons are too slow for whole rounds. */
const tap = (key: string) => fireEvent.click(document.querySelector(`[data-key="${key}"]`)!);

/** Presses the on-screen keys for one letter, tone key included. */
function pressLetter(letter: string) {
  const parts = letter.normalize('NFD');
  tap(parts.replace(/[\u0300\u0301]/g, '').normalize('NFC'));
  if (parts.includes('\u0300')) tap('grave');
  if (parts.includes('\u0301')) tap('acute');
}

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useGameStore.getState().startNewSession();
});

it('a new player goes from onboarding through placement and a Yoruba round, and keeps the rewards', async () => {
  const user = userEvent.setup();
  const app = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>,
    );
  const first = app('/');
  await user.type(screen.getByLabelText('Username'), 'Ade{Enter}');
  click('Start');
  for (let i = 0; i < 8; i++) {
    const slots = screen.getByRole('group', { name: /Your answer/ }).getAttribute('aria-label')!;
    for (let n = Number(/\d+/.exec(slots)![0]); n > 0; n--) tap('a');
    click('Check answer');
  }
  expect(screen.getByRole('heading', { name: 'You are ready, Ade' })).toBeInTheDocument();
  first.unmount();

  app('/collections');
  await user.click(screen.getByRole('link', { name: 'Play Yoruba' }));
  click('Start round');
  for (let i = 0; i < 5; i++) {
    splitLetters(useGameStore.getState().currentWord!.text).forEach(pressLetter);
    click('Check answer');
    expect(screen.getByRole('heading', { name: 'Correct!' })).toBeInTheDocument();
    click(i < 4 ? 'Next word' : 'See results');
  }
  expect(screen.getByText('5 of 5 correct')).toBeInTheDocument();

  await useProfileStore.persist.rehydrate(); // what a reload does
  const p = useProfileStore.getState();
  expect(p).toMatchObject({ username: 'Ade', energy: 3, daily_streak: 1 });
  expect(p.xp).toBeGreaterThan(0);
  expect(p.coins).toBeGreaterThan(100);
  expect(p.ssr.yoruba).toBeGreaterThan(100);
  expect(p.word_history.yoruba).toHaveLength(5);
}, 30_000);
```

- [ ] **Step 3: Run the tests**

Run: `npx vitest run src/app/a11y.test.tsx src/app/flow.test.tsx`
Expected: PASS. axe prints "Not implemented: HTMLCanvasElement's getContext()" in jsdom; that is noise, not a failure.

- [ ] **Step 4: Update the README**

In `README.md` (repo root), add this line below the "Phase 1c-A plan (foundation)" line:

```markdown
- [Phase 1c-B plan (spelling round)](docs/superpowers/plans/2026-11-13-phase-1c-b-spelling-round.md)
```

- [ ] **Step 5: Checkpoint**

Run: `npx vitest run; npm run build; Test-Path dist\sw.js, dist\manifest.webmanifest`
Expected: all green; build succeeds; `True` twice. Run the manual checks below. Then the owner commits: `test(web): add axe and full-flow checks for the round (1c-B task 24)`

---

## Manual checks (run after Task 24, on `npm run build` + `npm run preview`)

Write each result in the SDD ledger. Fix failures before plan 1c-C starts. NVDA needs Windows, TalkBack an Android phone, VoiceOver an iPhone; say which were not available.

**Screen readers: NVDA + Firefox and Chrome, TalkBack + Chrome, VoiceOver + iOS Safari**
1. Start a round: the heading "Spelling round, word 1 of 5" is read, and the word audio is still understandable over it. If not, delay the audio by about one second.
2. Each key press speaks the letter once; pressing the same letter twice speaks it twice (the zero-width space trick).
3. Yoruba: "dot below o acute" and "deleted dot below o" are spoken. ẹ ọ ṣ keys have clear names.
4. The gap in the sentence is read as "blank". Yoruba text uses a Yoruba voice if one is installed.
5. Check: the heading and then the details are spoken, each once. A wrong answer reads the word as one word and "down 9".
6. Hint: the letter is spoken; a blocked hint button gives its reason.
7. Leave dialog and Help: the page behind cannot be reached (check iOS by swiping), "10 seconds left" is not lost, and focus returns.
8. Accessible input on: the text field has focus on each word, the on-screen keyboard is not reachable, and NVDA switches to focus mode.
9. New title and "Energy is back" are spoken once.

**Keyboard only:** full round without a mouse. Tab order is Close, Help, Replay, Hint, keyboard (one stop), Delete, Check. Space replays, Enter checks, Esc asks before leaving.

**Layout:** 320 px width and 200% zoom (keyboard rows wrap, nothing is cut off, no sideways scroll), a 14-letter word ("tergiversation"), 768 and 1280 px, text spacing override, `forced-colors`.

**Phone:** first word plays on iOS Safari and Android Chrome; double tap on a key does not zoom; a touch laptop switches to touch mode after the first tap; turning off data mid-round shows "Cannot play the sound." with Retry and Show clue.

**Figma:** compare the round, correct, wrong, session summary, leave and out-of-energy frames on the Layouts page. The plan was written from the text spec because the Figma connection was not authorised; expect spacing and copy differences.

**Motion:** key press, slot pop, flip, shake and count-up run once. None run with the OS setting or the in-app "Reduce motion" on, and none in the placement test.

---

## Self-Review Notes

- Spec coverage: word audio, fallback and mute (Tasks 3, 5, 6, 15); game store collection, timer and hint (9); keyboard, Yoruba marks, physical typing, accessible input (4, 13, 14, 16); masked sentence with "blank" (12); round route, energy at start, free practice (10, 18, 19); scoring orchestration (8, 10); single hint price (2); hint flow (10, 19); timer (9, 19); result with title change and mascot (21); onboarding and placement (22, 23); motion and reduced motion (11, 20, 21); nav hidden and leave dialog (19, 20); live regions during dialogs (1); axe and manual checks (24).
- Addendum states covered: audio failed, insufficient coins for hint and refill, username invalid and empty, title promotion. Username "taken" needs the server. The rest are listed under "Left for plan 1c-C".
- Not possible with the current router: asking before the browser Back button leaves a round (Task 19).
- The easiest Classic word has skill 1050, so a weak speller is placed low but still gets hard words. This is a content gap for Phase 3, not something the placement code can fix.
- Client-only limits, unchanged from 1c-A: answers can be read in devtools and the clock can be changed until the Phase 2 server exists.

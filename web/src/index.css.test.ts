import { describe, expect, it } from 'vitest';
// Reads Tailwind-compiled CSS. Requires css.include for index.css in vite.config.ts
// (Vitest returns '' for CSS otherwise). Do not switch to ?raw, or a Tailwind upgrade
// may silently break these assertions.
import css from './index.css?inline';

describe('index.css accessibility base', () => {
  it('defines the new colour tokens with the addendum values', () => {
    for (const token of [
      /--color-border:\s*#dde6ef/,
      /--color-border-strong:\s*#7b8ea3/,
      /--color-page-tint:\s*#eaf4fc/,
      /--color-muted:\s*#5a6b7b/,
      /--color-text-gold:\s*#8a5a00/,
      /--color-success-text:\s*#1f7a43/,
      /--color-danger-text:\s*#b3261e/,
      /--color-streak:\s*#b35a0a/,
      /--color-danger-50:\s*#fdecea/,
      /--color-streak-50:\s*#fff7ed/,
      /--color-success-50:\s*#e3f4ea/,
    ]) {
      expect(css).toMatch(token);
    }
  });

  it('has a global focus ring with a forced-colors fallback', () => {
    expect(css).toContain(':focus-visible');
    expect(css).toContain('3px solid var(--color-ink)');
    // The global focus rule must not set box-shadow, or it overrides component shadows (chunky button edge).
    const focusRule = css.match(/:focus-visible\s*\{[^}]*\}/)?.[0] ?? '';
    expect(focusRule).toMatch(/outline/);
    expect(focusRule).toMatch(/3px/);
    expect(focusRule).not.toMatch(/box-shadow/);
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('3px solid CanvasText');
    expect(css).toMatch(/scrollbar-gutter:\s*stable/);
  });

  it('keeps solid buttons and progress fills visible in forced colors', () => {
    expect(css).toMatch(/\.bg-brand-600:not\(\.progress-fill\)\s*\{\s*border:\s*2px solid ButtonText/);
    expect(css).toMatch(/\.progress-fill,\s*\[data-testid=["']?xp-fill["']?\]\s*\{\s*forced-color-adjust:\s*none;\s*background:\s*CanvasText/);
  });

  it('hides the outline only for programmatic h1 focus after route change', () => {
    expect(css).toMatch(/h1\[tabindex=["']?-1["']?\]:focus\s*\{\s*outline:\s*none/);
  });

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
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':root[data-reduce-motion="true"]');
  });
});

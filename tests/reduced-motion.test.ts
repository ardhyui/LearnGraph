/**
 * Authors the CSS half of `prefers-reduced-motion` support.
 *
 * `src/styles.css` animates a lot of decorative chrome — the
 * `animate-spin` loaders, the `animate-bounce` chevron on `/data-entry`, the
 * `animate-pulse` status dots and `scroll-smooth` — but had no
 * `prefers-reduced-motion` media query, so a learner with vestibular
 * sensitivity had no way to stop it. This file locks the one reduced-motion
 * block at the very end of the stylesheet: its position after the stacked
 * `.stack-table` media query and outside every `@layer`, its three selectors
 * and four declarations, the `!important` overrides, the rationale comment,
 * and that the rest of the file is untouched.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const styles = readFileSync(STYLES_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const BLOCK = `/*
 * Pelajar dengan sensitivitas gerak: hentikan animasi/transisi CSS
 * dekoratif tanpa menyembunyikan indikator status. Animasi JS
 * (framer-motion) diatur terpisah per komponen.
 */
@media (prefers-reduced-motion: reduce) {
  *,
  ::before,
  ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}`;

const STACK_TABLE_MEDIA = '@media (max-width: 639.98px)';
const STACK_TABLE_LAST_RULE = `  .stack-table > tbody > tr > td:last-child {
    justify-content: flex-end;
  }
}`;

const blockStart = styles.indexOf(BLOCK);

describe('reduced motion: the block sits last and outside every layer', () => {
  it('ships the reduced-motion block exactly once', () => {
    assert.ok(blockStart >= 0, 'the reduced-motion block exists');
    assert.equal(styles.split(BLOCK).length - 1, 1, 'the block appears exactly once');
  });

  it('closes the stylesheet with the block', () => {
    assert.ok(blockStart >= 0, 'the block exists');
    assert.equal(styles.trimEnd().endsWith(BLOCK), true, 'nothing follows the block');
  });

  it('comes after the stacked-table media query', () => {
    const mediaStart = styles.indexOf(STACK_TABLE_MEDIA);
    assert.ok(mediaStart >= 0, 'the stacked-table media query stays');
    const mediaEnd = styles.indexOf(STACK_TABLE_LAST_RULE, mediaStart);
    assert.ok(mediaEnd >= 0, 'the stacked-table media query still closes with the last-cell rule');
    const mediaClose = mediaEnd + STACK_TABLE_LAST_RULE.length;
    assert.ok(blockStart > mediaClose, 'the reduced-motion block sits after the stacked-table media query');
  });

  it('is not wrapped in an @layer', () => {
    assert.ok(blockStart >= 0, 'the block exists');
    const lastLayer = styles.lastIndexOf('@layer', blockStart);
    assert.ok(lastLayer >= 0 && lastLayer < blockStart, 'the last @layer opens before the block');
    assert.equal(styles.slice(blockStart).includes('@layer'), false, 'no @layer wraps or follows the block');
  });
});

describe('reduced motion: selectors and declarations are locked', () => {
  it('resets every element and pseudo-element', () => {
    assert.ok(BLOCK.includes('@media (prefers-reduced-motion: reduce) {'), 'the media query is exact');
    assert.equal(count(styles, /^ {2}\*,$/gm), 1, 'the universal selector stays');
    assert.equal(count(styles, /^ {2}::before,$/gm), 1, 'the ::before selector stays');
    assert.equal(count(styles, /^ {2}::after \{$/gm), 1, 'the ::after selector stays');
  });

  it('shortens animations, iterations, transitions and scrolling', () => {
    for (const declaration of [
      'animation-duration: 0.01ms !important;',
      'animation-iteration-count: 1 !important;',
      'transition-duration: 0.01ms !important;',
      'scroll-behavior: auto !important;',
    ]) {
      assert.equal(count(styles, new RegExp(declaration.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, `the block keeps "${declaration}"`);
    }
    assert.equal(count(styles, /!important/g), 4, 'all four declarations win over utility classes');
  });

  it('keeps the rationale comment next to the block', () => {
    assert.ok(BLOCK.includes('Pelajar dengan sensitivitas gerak'), 'the comment explains why the block exists');
    assert.ok(BLOCK.includes('framer-motion'), 'the comment scopes JS animation out');
  });
});

describe('reduced motion: no other reduced-motion rule exists', () => {
  it('has exactly one prefers-reduced-motion media query', () => {
    assert.equal(count(styles, /prefers-reduced-motion/g), 1, 'one reference to prefers-reduced-motion');
    assert.equal(count(styles, /@media[^{]*prefers-reduced-motion/g), 1, 'one reduced-motion media query');
  });
});

describe('reduced motion: the rest of the stylesheet is untouched', () => {
  it('keeps the existing layers, theme tokens and utilities', () => {
    for (const marker of [
      "@import 'tailwindcss';",
      '@theme inline {',
      '@custom-variant dark',
      '@layer base {',
      '@layer components {',
      '@layer utilities {',
      '.glass-card {',
      '.btn {',
      '.text-gradient {',
      '.scroll-smooth {',
      'scroll-behavior: smooth;',
      '.scrollbar-hide {',
      '.animation-delay-100 { animation-delay: 100ms; }',
    ]) {
      assert.ok(styles.includes(marker), `the stylesheet keeps "${marker}"`);
    }
  });

  it('keeps the stacked-table mobile rules', () => {
    for (const marker of [
      STACK_TABLE_MEDIA,
      'table.stack-table,',
      '.stack-table > tbody > tr > td,',
      '  .stack-table > tbody > tr > th {',
      '.stack-table > thead {',
      '.stack-table > tbody > tr > td[data-label]::before,',
      '.stack-table > tbody > tr > th[data-label]::before {',
      'content: attr(data-label);',
      STACK_TABLE_LAST_RULE,
    ]) {
      assert.ok(styles.includes(marker), `the stacked-table rule keeps "${marker}"`);
    }
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(styles), false, 'the stylesheet holds no data path');
  });
});

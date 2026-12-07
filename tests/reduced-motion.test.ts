/**
 * Learners with motion sensitivity can turn off decorative CSS animation.
 *
 * `src/styles.css` uses decorative CSS motion throughout the app — the
 * `animate-spin` spinners on `Loader2`/`RefreshCw`, the `animate-pulse`
 * status dots, the `animate-bounce` connector on `/data-entry`, and the
 * `scroll-smooth` class. Until this cycle the file had no
 * `prefers-reduced-motion` media query, so a learner who asks the operating
 * system to reduce motion still saw all of it move.
 *
 * The fix is one global media query at the very end of the file (after the
 * `.stack-table` phone block and outside every `@layer`) that shrinks
 * animation and transition durations, repeats animation at most once, and
 * turns smooth scrolling off, without hiding status with `display`,
 * `visibility`, or `opacity`. JS animation (framer-motion) is handled per
 * component and is out of scope here.
 *
 * This file locks the exact block, its position, the selectors and
 * declarations, the `!important` flags, the rationale comment, and the old
 * `.stack-table`/`.scroll-smooth`/animation-delay markers, so a later edit
 * cannot quietly drop the preference or change the phone table layout.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const styles = readFileSync(STYLES_FILE, 'utf8');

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

const occurrences = (text: string, fragment: string) =>
  text.split(fragment).length - 1;
const count = (text: string, pattern: RegExp) =>
  (text.match(pattern) ?? []).length;

/** Index of the `}` that closes the block opened at `openIndex`, or -1. */
function matchingClose(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

describe('prefers-reduced-motion: decorative CSS motion can be turned off', () => {
  it('appends the exact block once, as the end of the stylesheet', () => {
    assert.equal(occurrences(styles, BLOCK), 1, 'the block appears exactly once');
    const start = styles.indexOf(BLOCK);
    assert.ok(start >= 0, 'the block is present');
    assert.equal(styles.slice(start + BLOCK.length).trim(), '', 'the block ends the file');
  });

  it('comes after the .stack-table phone block, not inside it', () => {
    const stackOpen = styles.indexOf('@media (max-width: 639.98px) {');
    assert.ok(stackOpen >= 0, 'the phone media query is present');
    const stackClose = matchingClose(styles, styles.indexOf('{', stackOpen));
    assert.ok(stackClose >= 0, 'the phone media query closes');
    assert.ok(styles.indexOf(BLOCK) > stackClose, 'the block comes after the phone query');
  });

  it('sits outside every @layer', () => {
    const start = styles.indexOf(BLOCK);
    const layerStarts = [...styles.matchAll(/@layer\s+[^{]+\{/g)].map((m) => m.index ?? -1);
    assert.equal(layerStarts.length, 4, 'the four existing layers are intact');
    for (const layerStart of layerStarts) {
      const layerClose = matchingClose(styles, styles.indexOf('{', layerStart));
      assert.ok(
        !(start > layerStart && start < layerClose),
        `the block is not inside the layer at ${layerStart}`,
      );
    }
  });

  it('selects the universal element and both generated boxes', () => {
    for (const selector of ['  *,', '  ::before,', '  ::after {']) {
      assert.ok(BLOCK.includes(selector), `${selector} is selected`);
    }
  });

  it('shares the four declarations with !important and hides nothing', () => {
    const declarations = [
      'animation-duration: 0.01ms !important;',
      'animation-iteration-count: 1 !important;',
      'transition-duration: 0.01ms !important;',
      'scroll-behavior: auto !important;',
    ];
    for (const declaration of declarations) {
      assert.ok(BLOCK.includes(declaration), `${declaration} is declared`);
    }
    for (const hidden of ['display:', 'visibility:', 'opacity:']) {
      assert.ok(!BLOCK.includes(hidden), `${hidden} does not hide status`);
    }
  });

  it('documents why and keeps one reduced-motion query only', () => {
    for (const phrase of [
      'sensitivitas gerak',
      'dekoratif',
      'indikator status',
      'framer-motion',
    ]) {
      assert.ok(BLOCK.includes(phrase), `the comment mentions ${phrase}`);
    }
    assert.equal(
      count(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/g),
      1,
      'the stylesheet has exactly one reduced-motion query',
    );
    assert.equal(occurrences(styles, 'prefers-reduced-motion'), 1);
  });

  it('leaves the old phone-table and motion utility markers untouched', () => {
    assert.equal(occurrences(styles, 'table.stack-table,'), 1);
    assert.equal(occurrences(styles, '.stack-table > tbody > tr > td:last-child {'), 1);
    assert.equal(occurrences(styles, '.scroll-smooth'), 1);
    for (const delay of [100, 200, 300, 400, 500]) {
      assert.equal(occurrences(styles, `.animation-delay-${delay} {`), 1);
    }
    assert.equal(count(styles, /@media\s*\(max-width:\s*639\.98px\)/g), 1);
    assert.equal(count(styles, /@layer\s+/g), 4);
  });

  it('adds no data path or schema change', () => {
    for (const marker of ['createServerFn', 'graphCall', 'rpc-schemas', 'ALTER TABLE']) {
      assert.ok(!styles.includes(marker), `the stylesheet does not mention ${marker}`);
    }
  });
});

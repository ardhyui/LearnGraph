/**
 * CSS honours the learner's reduced-motion preference (`src/styles.css`).
 *
 * The app animates a lot in CSS — the `animate-spin` spinner on `Loader2`/
 * `RefreshCw`, the `animate-bounce` connector on `/data-entry` and the
 * `animate-pulse` status dots — but `src/styles.css` had no
 * `prefers-reduced-motion` media query at all, so a learner with vestibular
 * sensitivity could not turn the motion off. This file locks one block at the
 * end of the stylesheet, after the `.stack-table` mobile block and outside
 * `@layer`, that shortens CSS animations/transitions without hiding status
 * indicators. JS animations (framer-motion) are out of scope. No other CSS is
 * changed and no server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const css = source(STYLES_FILE);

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

/** Index of the `}` that closes the block opened at `open`. */
const matchingBrace = (text: string, open: number) => {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const blockStart = css.indexOf(BLOCK);
const blockEnd = blockStart >= 0 ? blockStart + BLOCK.length : -1;

const MOBILE_QUERY = '@media (max-width: 639.98px)';
const mobileStart = css.indexOf(MOBILE_QUERY);
const mobileEnd = matchingBrace(css, css.indexOf('{', mobileStart));

const LAST_LAYER = '@layer utilities';
const lastLayerStart = css.lastIndexOf(LAST_LAYER);
const lastLayerEnd = matchingBrace(css, css.indexOf('{', lastLayerStart));

describe('reduced motion: one block at the end of the stylesheet', () => {
  it('contains the exact block once', () => {
    assert.ok(blockStart > 0, 'the reduced-motion block is rendered');
    assert.equal(css.indexOf(BLOCK, blockStart + BLOCK.length), -1, 'the block appears once');
    assert.equal(count(css, /prefers-reduced-motion/g), 1, 'no other reduced-motion query');
    assert.equal(css.trimEnd(), (css.slice(0, blockStart) + BLOCK).trimEnd(), 'the block ends the file');
  });

  it('sits after the .stack-table mobile block and outside @layer', () => {
    assert.ok(mobileStart > 0, 'the mobile table block is rendered');
    assert.ok(blockStart > mobileEnd, 'the reduced-motion block follows the mobile table block');
    assert.ok(lastLayerStart > 0, 'the utilities layer is rendered');
    assert.ok(blockStart > lastLayerEnd, 'the reduced-motion block is outside @layer');
    assert.equal(css.indexOf('@layer', blockStart), -1, 'no layer opens after the block');
  });

  it('targets the element and both pseudo-elements', () => {
    assert.ok(BLOCK.includes('  *,\n  ::before,\n  ::after {'), 'the three selectors are present');
  });

  it('shortens animation and transition without hiding status', () => {
    assert.ok(BLOCK.includes('animation-duration: 0.01ms !important;'), 'animation duration is near zero');
    assert.ok(BLOCK.includes('animation-iteration-count: 1 !important;'), 'animations stop after one run');
    assert.ok(BLOCK.includes('transition-duration: 0.01ms !important;'), 'transitions are near zero');
    assert.ok(BLOCK.includes('scroll-behavior: auto !important;'), 'smooth scrolling is disabled');
    assert.equal(count(BLOCK, /!important/g), 4, 'every declaration in the block is important');
    assert.equal(BLOCK.includes('display: none'), false, 'nothing is hidden to stop animation');
    assert.equal(BLOCK.includes('visibility: hidden'), false, 'nothing is hidden to stop animation');
  });

  it('explains the rationale in a comment', () => {
    assert.ok(
      BLOCK.includes('Pelajar dengan sensitivitas gerak'),
      'the comment says who this is for',
    );
    assert.ok(
      BLOCK.includes('framer-motion') && BLOCK.includes('diatur terpisah'),
      'the comment scopes JS animation out',
    );
  });
});

describe('reduced motion: existing CSS is untouched', () => {
  it('keeps the mobile stack-table block', () => {
    assert.ok(mobileStart > 0, 'the mobile query stays');
    assert.ok(mobileEnd > mobileStart, 'the mobile query is still closed');
    const mobile = css.slice(mobileStart, mobileEnd + 1);
    for (const marker of [
      'table.stack-table,',
      '.stack-table > thead {',
      '.stack-table > tbody > tr > td,',
      '.stack-table > tbody > tr > th {',
      'content: attr(data-label);',
      '.stack-table > tbody > tr > td:last-child {',
    ]) {
      assert.ok(mobile.includes(marker), `the mobile block keeps ${marker}`);
    }
  });

  it('keeps the smooth-scroll utility', () => {
    assert.ok(css.includes('.scroll-smooth {\n    scroll-behavior: smooth;\n  }'), 'scroll-smooth stays');
  });

  it('keeps the theme, dark variant and utility layers', () => {
    for (const marker of ['@import \'tailwindcss\';', '@custom-variant dark', '@theme inline', '@layer components', '@layer utilities']) {
      assert.equal(count(css, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), 1, `${marker} appears once`);
    }
    assert.equal(count(css, /@layer base/g), 2, 'both base layers stay');
  });

  it('adds no data path or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(css), false, 'the stylesheet gains no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('prefers-reduced-motion'), false, `${file} gained reduced motion`);
    }
  });
});

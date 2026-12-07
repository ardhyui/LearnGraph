/**
 * CSS animations respect `prefers-reduced-motion` (`src/styles.css`).
 *
 * The app is full of decorative CSS motion — `animate-spin` on Loader2 and
 * RefreshCw icons, `animate-bounce` on the `/data-entry` connector arrow,
 * `animate-pulse` status dots and `scroll-smooth` — and the stylesheet had no
 * `prefers-reduced-motion` query at all, so a learner with vestibular
 * sensitivity could not turn that motion off. This file locks one exact
 * top-level block at the end of the stylesheet, after the `.stack-table`
 * mobile query and outside every `@layer`, that shortens animations and
 * transitions (keeping status indicators visible) and disables smooth
 * scrolling. It also locks the old table/scroll markers, and checks no data
 * path, RPC schema or migration was added.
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

const BLOCK_MARKER = '@media (prefers-reduced-motion: reduce)';
const blockStart = css.indexOf(BLOCK_MARKER);
const stackQueryStart = css.indexOf('@media (max-width: 639.98px)');

/** The index just past the `}` that closes the block opened at `open`. */
const blockEnd = (text: string, open: number) => {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
};

describe('styles.css: reduced motion is supported', () => {
  it('adds the exact block exactly once', () => {
    assert.ok(blockStart > 0, 'the reduced-motion media query is rendered');
    assert.equal(count(css, /@media \(prefers-reduced-motion: reduce\)/g), 1, 'exactly one reduced-motion query');
    assert.equal(count(css, new RegExp(BLOCK.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, 'the exact block appears once');
  });

  it('sits after the stacked-table query and outside every block', () => {
    assert.ok(stackQueryStart > 0, 'the mobile table query stays');
    const stackQueryEnd = blockEnd(css, css.indexOf('{', stackQueryStart));
    assert.ok(stackQueryEnd > 0, 'the mobile table query is closed');
    assert.ok(blockStart > stackQueryEnd, 'the reduced-motion block follows the table query');
    const opens = count(css.slice(0, blockStart), /\{/g);
    const closes = count(css.slice(0, blockStart), /\}/g);
    assert.equal(opens, closes, 'the block starts at top level, outside every @layer or media query');
    const reducedEnd = blockEnd(css, css.indexOf('{', blockStart));
    assert.equal(reducedEnd, css.trimEnd().length, 'the block closes at the end of the file');
  });

  it('keeps the three selectors and four exact declarations', () => {
    assert.ok(BLOCK.includes('  *,\n  ::before,\n  ::after {'), 'the universal selectors stay');
    for (const declaration of [
      'animation-duration: 0.01ms !important;',
      'animation-iteration-count: 1 !important;',
      'transition-duration: 0.01ms !important;',
      'scroll-behavior: auto !important;',
    ]) {
      assert.equal(count(BLOCK, new RegExp(declaration.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, declaration);
    }
    assert.equal(count(BLOCK, /!important/g), 4, 'every declaration wins over utility motion');
  });

  it('explains why in a comment next to the preference query', () => {
    const comment = BLOCK.slice(0, BLOCK.indexOf('@media'));
    assert.ok(comment.startsWith('/*') && comment.trimEnd().endsWith('*/'), 'the rationale is a CSS comment');
    assert.ok(comment.includes('sensitivitas gerak'), 'the comment names motion sensitivity');
    assert.ok(comment.includes('tanpa menyembunyikan indikator status'), 'the comment keeps status indicators visible');
    assert.ok(comment.includes('framer-motion'), 'the comment says JS motion is handled elsewhere');
    assert.equal(BLOCK.split('\n').at(BLOCK.split('\n').indexOf('@media (prefers-reduced-motion: reduce) {') - 1), ' */', 'the comment sits right before the query');
  });

  it('leaves the old table and smooth-scroll markers untouched', () => {
    assert.ok(
      css.includes('  .scroll-smooth {\n    scroll-behavior: smooth;\n  }'),
      'the smooth-scroll marker stays',
    );
    assert.equal(count(css, /\.stack-table/g), 12, 'the table selectors stay');
    assert.ok(css.includes('.stack-table > thead {'), 'the hidden mobile header stays');
    assert.ok(css.includes('.stack-table > tbody > tr > td[data-label]::before,'), 'the mobile cell labels stay');
    assert.ok(css.includes('.stack-table > tbody > tr > td:last-child {'), 'the last-cell rule stays');
    assert.equal(count(css, /@layer /g), 4, 'the four layers stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(css), false, 'the stylesheet adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('prefers-reduced-motion'), false, `${file} gained motion styles`);
    }
  });
});

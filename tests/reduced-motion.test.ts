/**
 * CSS decoration honours `prefers-reduced-motion`.
 *
 * `src/styles.css` drives the decorative CSS motion of the app — the
 * `animate-spin`/`animate-bounce`/`animate-pulse` utilities used by loaders,
 * status dots and the `/data-entry` connector, plus `scroll-smooth` — but it
 * had no `prefers-reduced-motion` media query, so learners with vestibular
 * sensitivity could not turn that motion off. The single block at the end of
 * the file now shortens every CSS animation/transition to an imperceptible
 * duration (keeping status indicators visible) and disables smooth scrolling.
 * JavaScript animation (`framer-motion`) is intentionally out of scope.
 *
 * This file locks the exact block, its position after the `.stack-table`
 * phone layout and outside `@layer`, the untouched previous rules, and that
 * no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const styles = readFileSync(STYLES_FILE, 'utf8');
const schemas = readFileSync(SCHEMAS_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const REDUCED_MEDIA = '@media (prefers-reduced-motion: reduce)';
const STACK_MEDIA = '@media (max-width: 639.98px)';

const REDUCED_BLOCK = `/*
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

// Index of the closing brace that matches the opening brace at `open`.
function matchingBrace(text: string, open: number) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

const reducedStart = styles.indexOf(REDUCED_MEDIA);
const stackStart = styles.indexOf(STACK_MEDIA);
const stackOpen = styles.indexOf('{', stackStart);
const stackClose = matchingBrace(styles, stackOpen);

describe('styles.css honours prefers-reduced-motion', () => {
  it('adds the reduced-motion block exactly once', () => {
    assert.equal(count(styles, /@media \(prefers-reduced-motion/g), 1, 'one reduced-motion media query');
    assert.equal(count(styles, /prefers-reduced-motion/g), 1, 'the phrase appears only in that one query');
    assert.ok(reducedStart > 0, 'the reduced-motion block exists');
    assert.equal(count(styles, new RegExp(REDUCED_BLOCK.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, 'the exact block appears once');
  });

  it('sits at the end of the file, after the .stack-table phone layout', () => {
    assert.ok(stackStart > 0 && stackClose > stackStart, 'the .stack-table phone media query is present');
    assert.ok(stackStart < reducedStart, 'the reduced-motion block follows the phone layout');
    assert.ok(stackClose < reducedStart, 'the reduced-motion block follows the phone layout closing brace');
    assert.equal(styles.trimEnd().endsWith(REDUCED_BLOCK), true, 'the reduced-motion block closes the file');
  });

  it('is outside @layer', () => {
    const before = styles.slice(0, reducedStart);
    assert.equal(count(before, /{/g), count(before, /}/g), 'no layer is left open before the block');
    assert.equal(count(styles, /{/g), count(styles, /}/g), 'all braces are balanced');
  });

  it('shrinks animation, iteration and transition durations with !important', () => {
    const block = styles.slice(reducedStart, styles.indexOf('}', reducedStart) + 1);
    assert.ok(block.includes(`  *,
  ::before,
  ::after {`), 'the universal selectors are preserved');
    assert.ok(block.includes('    animation-duration: 0.01ms !important;'), 'animation duration is shortened');
    assert.ok(block.includes('    animation-iteration-count: 1 !important;'), 'animation iteration count is capped');
    assert.ok(block.includes('    transition-duration: 0.01ms !important;'), 'transition duration is shortened');
    assert.ok(block.includes('    scroll-behavior: auto !important;'), 'smooth scrolling is disabled');
    assert.equal(count(block, /!important/g), 4, 'every override wins the cascade');
  });

  it('keeps the previous rules and touch points unchanged', () => {
    assert.ok(styles.includes(`  /* Smooth scrolling */
  .scroll-smooth {
    scroll-behavior: smooth;
  }`), 'the scroll-smooth utility is untouched');
    assert.ok(styles.includes('table.stack-table,'), 'the phone table layout is untouched');
    assert.ok(styles.includes('    clip: rect(0, 0, 0, 0);'), 'the visually hidden table header is untouched');
    assert.ok(styles.includes('    content: attr(data-label);'), 'the phone cell labels are untouched');
    assert.ok(styles.includes('  .stack-table > tbody > tr > td:last-child {'), 'the phone actions alignment is untouched');
  });

  it('adds no server, RPC or migration surface', () => {
    assert.equal(styles.includes('createServerFn'), false, 'CSS has no server function');
    assert.equal(styles.includes('graphCall'), false, 'CSS has no graph call');
    assert.equal(styles.includes('rpc-schemas'), false, 'CSS has no RPC schema import');
    assert.equal(count(styles, /ALTER TABLE|CREATE TABLE|INSERT INTO/i), 0, 'CSS has no migration SQL');
    assert.ok(schemas.includes('parseGraphArgs'), 'the RPC schema module is untouched');
  });
});

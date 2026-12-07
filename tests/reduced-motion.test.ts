/**
 * Learners with motion sensitivity can turn off decorative CSS animation.
 *
 * `src/styles.css` uses lots of decorative CSS animation (`animate-spin`
 * spinners, `animate-pulse` status dots, `animate-bounce` connectors) and
 * smooth scrolling, but until this cycle it had no
 * `prefers-reduced-motion` media query, so a learner who asks the operating
 * system to reduce motion still saw everything move. This cycle appends one
 * global media query at the end of the file that shrinks animation and
 * transition durations (keeping status indicators visible) and turns smooth
 * scrolling off. JS animation (framer-motion) is out of scope and is handled
 * per component.
 *
 * This file locks the exact block, its position after the `.stack-table`
 * mobile block and outside every `@layer`, the exact selectors/declarations
 * with `!important` on the three animation/transition declarations, the
 * rationale comment, and the old `.scroll-smooth`/`.stack-table`/animation
 * delay markers, so a later edit cannot quietly drop the preference again
 * or change the mobile table layout while doing it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const css = readFileSync(STYLES_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The whole block appended at the end of `src/styles.css` this cycle. */
const REDUCED_MOTION_BLOCK = `/*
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

/** Index of the `}` matching the `{` at or after `openIndex`. */
function blockEnd(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Error(`unbalanced braces from index ${openIndex}`);
}

const reducedIndex = css.indexOf(REDUCED_MOTION_BLOCK);
const mediaStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
const mediaEnd = blockEnd(css, css.indexOf('{', mediaStart));

describe('prefers-reduced-motion stylesheet guard', () => {
  it('appends the exact reduced-motion block once, at the end of the file', () => {
    assert.equal(
      css.split(REDUCED_MOTION_BLOCK).length - 1,
      1,
      'the exact reduced-motion block appears exactly once',
    );
    assert.equal(reducedIndex >= 0, true, 'the reduced-motion block exists');
    assert.equal(css.trimEnd().endsWith(REDUCED_MOTION_BLOCK), true, 'the block is the last thing in the file');
  });

  it('places the block after the .stack-table mobile media query and outside every @layer', () => {
    const stackStart = css.indexOf('@media (max-width: 639.98px)');
    assert.ok(stackStart >= 0, 'the .stack-table mobile media query still exists');
    const stackEnd = blockEnd(css, css.indexOf('{', stackStart));
    assert.ok(reducedIndex > stackEnd, 'the reduced-motion block follows the .stack-table media query');

    let layerIndex = css.indexOf('@layer');
    let layers = 0;
    while (layerIndex >= 0) {
      layers += 1;
      const layerEnd = blockEnd(css, css.indexOf('{', layerIndex));
      assert.ok(reducedIndex > layerEnd, `the reduced-motion block is outside @layer at ${layerIndex}`);
      layerIndex = css.indexOf('@layer', layerEnd);
    }
    assert.equal(layers, 4, 'the four existing @layer blocks are unchanged');
  });

  it('selects every element and its pseudo-elements exactly as specified', () => {
    const block = css.slice(reducedIndex, reducedIndex + REDUCED_MOTION_BLOCK.length);
    assert.equal(count(block, /^ {2}\*,$/gm), 1, 'the universal selector is listed once');
    assert.equal(count(block, /^ {2}::before,$/gm), 1, 'the ::before selector is listed once');
    assert.equal(count(block, /^ {2}::after \{$/gm), 1, 'the ::after selector is listed once and opens the rule');
  });

  it('shrinks animations and transitions with !important while keeping the status indicators visible', () => {
    assert.equal(count(css, /^ {4}animation-duration: 0\.01ms !important;$/gm), 1);
    assert.equal(count(css, /^ {4}animation-iteration-count: 1 !important;$/gm), 1);
    assert.equal(count(css, /^ {4}transition-duration: 0\.01ms !important;$/gm), 1);
    assert.equal(count(css, /^ {4}scroll-behavior: auto !important;$/gm), 1);
    // The rule must not hide anything: no display/visibility/opacity reset.
    const block = css.slice(mediaStart, mediaEnd + 1);
    assert.doesNotMatch(block, /\b(display|visibility|opacity)\s*:/, 'status indicators stay visible');
  });

  it('explains the motion-sensitivity rationale in the comment before the media query', () => {
    const commentStart = css.lastIndexOf('/*', mediaStart);
    assert.ok(commentStart >= 0, 'the media query has a rationale comment before it');
    const comment = css.slice(commentStart, mediaStart);
    assert.match(comment, /sensitivitas gerak/);
    assert.match(comment, /animasi\/transisi CSS/);
    assert.match(comment, /framer-motion/);
    assert.match(comment, /indikator status/);
  });

  it('is the only prefers-reduced-motion media query in the stylesheet', () => {
    assert.equal(count(css, /@media\s*\(prefers-reduced-motion/g), 1);
  });

  it('leaves the old scroll-smooth, stack-table and animation-delay markers unchanged', () => {
    assert.ok(css.includes(`  /* Smooth scrolling */
  .scroll-smooth {
    scroll-behavior: smooth;
  }`));
    assert.ok(css.includes(`  /* Animation delays */
  .animation-delay-100 { animation-delay: 100ms; }`));
    assert.ok(css.includes('  .animation-delay-500 { animation-delay: 500ms; }'));
    assert.ok(css.includes('  .stack-table > thead {'));
    assert.ok(css.includes('  .stack-table > tbody > tr > td[data-label]::before,'));
    assert.ok(css.includes('  .stack-table > tbody > tr > th[data-label]::before {'));
    assert.ok(css.includes('  .stack-table > tbody > tr > td:last-child {'));
    assert.ok(css.includes('    justify-content: flex-end;'));
  });

  it('adds no data path or migration to the stylesheet', () => {
    assert.doesNotMatch(css, /createServerFn|graphCall|rpc-schemas|ALTER TABLE/);
  });
});

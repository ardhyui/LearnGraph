/**
 * Finishing the batch quiz save is announced (/profile).
 *
 * The polite status line in the batch card used to go quiet after
 * "Saving your quiz results…": a screen reader user heard the busy phase
 * and then silence, and never learned that saving finished (WCAG 4.1.3
 * Status Messages). The completion was only visible in the success banner,
 * never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces "Quiz results saved." when `success` is set, and the
 * line still clears otherwise, so the region never announces something that
 * is not on screen. The line keeps `role="status"`, `aria-live="polite"` and
 * `sr-only`, remains the batch card's only polite live region, and no state,
 * handler, live region, focus move, server function, RPC schema or migration
 * is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const batchModeComment = page.indexOf('{/* All Questions View - Batch mode */}');
assert.ok(batchModeComment > 0, 'the batch card is rendered');
const cardStart = page.indexOf('<motion.div', batchModeComment);
assert.ok(cardStart > 0, 'the batch card has its motion.div');
const statusStart = page.indexOf('<p role="status" aria-live="polite"', cardStart);
assert.ok(statusStart > cardStart, 'the progress line is present in the batch card');
const cardEnd = page.indexOf('</motion.div>', statusStart) + '</motion.div>'.length;
const card = page.slice(cardStart, cardEnd);

const politeStart = card.indexOf('<p role="status" aria-live="polite"');
const politeEnd = card.indexOf('</p>', politeStart) + '</p>'.length;
const STATUS = card.slice(politeStart, politeEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/profile: the batch status line announces the finished result', () => {
  it('keeps the sr-only polite status line', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
    assert.equal(count(page, /aria-live="polite"/g), 3, 'three polite live regions on the page');
    assert.equal(count(page, /role="status"/g), 4, 'four status lines on the page');
    assert.equal(count(page, /role="alert"/g), 1, 'the one existing alert role stays');
  });

  it('keeps the busy branch and announces the result when saving finishes', () => {
    assert.ok(
      statusFlat.includes("{saving ? 'Saving your quiz results…' : success ? 'Quiz results saved.' : ''}"),
      'the busy copy stays, then the result is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Saving your quiz results…/g), 1, 'the saving copy appears once');
    assert.equal(count(page, /Quiz results saved\./g), 1, 'the result copy appears once');
  });

  it('takes the result from success', () => {
    assert.ok(statusFlat.includes('success ?'), 'the result is only announced when success is set');
    assert.ok(statusFlat.includes("'Quiz results saved.'"), 'the announcement uses the saved copy');
  });

  it('stays silent while saving or when nothing succeeded', () => {
    assert.ok(statusFlat.includes('saving ?'), 'the saving branch takes over while saving');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/profile: the announcement adds no new wiring', () => {
  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('Quiz results saved.'), false, `${file} gained the announcement copy`);
    }
  });
});
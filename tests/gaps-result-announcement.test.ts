/**
 * Finishing the gap-analysis load is announced (/gaps).
 *
 * The polite status line in the learner picker card used to go quiet after
 * "Refreshing gaps…": a screen reader user heard the busy phase and then
 * silence, and never learned that the reload finished or how many gaps were
 * found (WCAG 4.1.3 Status Messages). The count was only visible in the
 * summary cards, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the count from `gaps.summary.total` with
 * singular/plural forms, and the line still clears when there is no result
 * (`gaps`) or the load is still running, so the region never announces
 * something that is not on screen. The line keeps `role="status"`,
 * `aria-live="polite"` and `sr-only`, remains one of the page's polite live
 * regions next to the snooze notice, and no state, handler, live region,
 * focus move, server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'gaps.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The polite status line in the learner picker card, whitespace-flattened. */
const cardClassStart = page.indexOf('className="glass-card p-5 mb-6"');
assert.ok(cardClassStart > 0, 'the learner picker card is rendered');
const cardStart = page.lastIndexOf('<motion.div', cardClassStart);
assert.ok(cardStart > 0, 'the picker card wrapper is present');
const statusStart = page.indexOf('<p role="status" aria-live="polite"', cardStart);
assert.ok(statusStart > cardStart, 'the polite status line is present');
const statusEnd = page.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = page.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/gaps: the status line announces the finished result', () => {
  it('keeps the sr-only polite status line', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
    assert.equal(count(page, /role="status"/g), 3, 'the loading line, the refresh line and the snooze notice');
    assert.equal(count(page, /aria-live="polite"/g), 2, 'the refresh line and the snooze notice');
    assert.equal(count(page, /aria-live/g), 2, 'no other live region appears');
  });

  it('keeps the busy branch and announces the count when the load finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{loading ? 'Refreshing gaps…' : gaps ? `${gaps.summary.total} ${gaps.summary.total === 1 ? 'gap' : 'gaps'} to review` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing gaps…/g), 1, 'the refresh copy appears once');
  });

  it('takes the count from gaps.summary.total with singular and plural forms', () => {
    assert.ok(
      statusFlat.includes('`${gaps.summary.total} '),
      'the announcement starts with the gap count',
    );
    assert.ok(
      statusFlat.includes(
        "gaps.summary.total === 1 ? 'gap' : 'gaps'",
      ),
      'the noun agrees with the count',
    );
    assert.ok(statusFlat.includes(" to review`"), 'the announcement ends with the review copy');
  });

  it('stays silent without a result or while loading', () => {
    assert.ok(
      statusFlat.includes('gaps ?'),
      'the count is only announced when a result is present',
    );
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/gaps: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 11, 'the eleven existing states stay');
    assert.equal(count(page, /useCallback\(/g), 1, 'fetchGapData stays the only callback');
    assert.equal(count(page, /useRef</g), 4, 'the typed refs stay');
    assert.equal(count(page, /useRef\(/g), 2, 'the two plain refs stay');
    assert.equal(count(page, /\.focus\(/g), 2, 'the two existing focus moves stay');
  });

  it('keeps the flow, the refresh button and the loading line untouched', () => {
    assert.ok(page.includes('db.detectGaps(userId)'), 'the gap detection call stays');
    assert.ok(
      page.includes('<p className="mt-4 text-muted-foreground" role="status">Checking what needs attention…</p>'),
      'the bare loading line keeps its own status role',
    );
    assert.ok(page.includes('Refreshing gaps…'), 'the refresh copy stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('to review'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('gaps-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});

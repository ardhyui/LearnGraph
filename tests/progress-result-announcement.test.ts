/**
 * Finishing the progress load is announced (/progress).
 *
 * The polite status line in the learner picker card used to go quiet after
 * "Refreshing your progress…": a screen reader user heard the busy phase and
 * then silence, and never learned that the reload finished or how many
 * learning events were recorded in the last eight weeks (WCAG 4.1.3 Status
 * Messages). The count was only visible in the "This week" card, never
 * announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the count from `data.totalEvents` with
 * singular/plural forms, and the line still clears when there is no result
 * (`data`) or the load failed (`error`), so the region never announces
 * something that is not on screen. The line keeps `role="status"`,
 * `aria-live="polite"` and `sr-only`, remains the page's only polite live
 * region next to the bare loading line, and no state, handler, live region,
 * focus move, server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'progress.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The polite status line in the learner picker card, whitespace-flattened. */
const cardClassStart = page.indexOf('className="glass-card p-5 mb-6"');
assert.ok(cardClassStart > 0, 'the learner picker card is rendered');
const cardStart = page.lastIndexOf('<div', cardClassStart);
assert.ok(cardStart > 0, 'the picker card wrapper is present');
const statusStart = page.indexOf('<p role="status" aria-live="polite"', cardStart);
assert.ok(statusStart > cardStart, 'the polite status line is present');
const statusEnd = page.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = page.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/progress: the status line announces the finished result', () => {
  it('keeps the one sr-only polite status line', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
    assert.equal(count(page, /role="status"/g), 2, 'the loading line and the refresh line only');
    assert.equal(count(page, /aria-live="polite"/g), 1, 'the one polite live region on the page');
    assert.equal(count(page, /aria-live/g), 1, 'no other live region appears');
  });

  it('keeps the busy branch and announces the count when the load finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{loading ? 'Refreshing your progress…' : data && !error ? `${data.totalEvents} ${data.totalEvents === 1 ? 'learning event' : 'learning events'} in the last eight weeks` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing your progress…/g), 1, 'the refresh copy appears once');
  });

  it('takes the count from data.totalEvents with singular and plural forms', () => {
    assert.ok(
      statusFlat.includes('`${data.totalEvents} '),
      'the announcement starts with the progress count',
    );
    assert.ok(
      statusFlat.includes(
        "data.totalEvents === 1 ? 'learning event' : 'learning events'",
      ),
      'the noun agrees with the count',
    );
    assert.ok(statusFlat.includes(" in the last eight weeks`"), 'the announcement ends with the weeks copy');
  });

  it('stays silent without a result or when the load failed', () => {
    assert.ok(
      statusFlat.includes('data && !error'),
      'the count is only announced for a result that is not an error',
    );
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/progress: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 5, 'the five existing states stay');
    assert.equal(count(page, /useRef[<(]/g), 1, 'the request sequence stays the only ref');
    assert.equal(count(page, /\.focus\(/g), 0, 'no focus move is added');
  });

  it('keeps the flow, the refresh button and the loading line untouched', () => {
    assert.ok(page.includes('getLearnerProgress({ data: { learnerId: selectedLearnerId } })'), 'the progress call stays');
    assert.ok(
      page.includes('<p role="status" className="text-muted-foreground">'),
      'the bare loading line keeps its own status role',
    );
    assert.ok(page.includes('Loading your progress…'), 'the loading copy stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('in the last eight weeks'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('progress-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});
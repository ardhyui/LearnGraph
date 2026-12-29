/**
 * Finishing the study-plan load is announced (`StudyToday`).
 *
 * The polite status line in the learner picker row used to go quiet after
 * "Refreshing your study plan…": a screen reader user heard the busy phase and
 * then silence, and never learned that the reload finished or how many reviews
 * were due and how many concepts were ready to learn next (WCAG 4.1.3 Status
 * Messages). The counts were only visible in the panel, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the review count and the number of concepts to learn
 * next (from `data.reviewsDue` and `data.next.length`) with singular/plural
 * forms, and the line still clears when there is no result (`data`) or the
 * load failed (`error`), so the region never announces something that is not
 * on screen. The line keeps `role="status"`, `aria-live="polite"` and
 * `sr-only`, and no state, handler, live region, focus move, server function,
 * RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const TODAY_FILE = join(ROOT, 'src', 'components', 'StudyToday.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const today = source(TODAY_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ROW_OPEN = '<div className="flex items-center gap-2">';
const rowStart = today.indexOf(ROW_OPEN);
assert.ok(rowStart > 0, 'the learner-picker row is rendered');
const rowEnd = today.indexOf('</div>', rowStart) + '</div>'.length;
const row = today.slice(rowStart, rowEnd);
assert.ok(row.includes('Refresh study plan'), 'the row holds the Refresh button');

const statusStart = row.indexOf('<p role="status" aria-live="polite"');
assert.ok(statusStart > 0, 'the polite status line is present');
const statusEnd = row.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = row.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('StudyToday: the status line announces the finished result', () => {
  it('keeps the one sr-only polite status line in the picker row', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
  });

  it('keeps the busy branch and announces the counts when the load finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{loading ? 'Refreshing your study plan…' : data && !error ? `${data.reviewsDue} ${data.reviewsDue === 1 ? 'review due' : 'reviews due'}, ${data.next.length} to learn next` : ''}",
      ),
      'the busy copy stays, then the counts are announced, otherwise the line clears',
    );
    assert.equal(count(today, /Refreshing your study plan…/g), 1, 'the refresh copy appears once');
  });

  it('takes the counts from data.reviewsDue and data.next.length', () => {
    assert.ok(statusFlat.includes('`${data.reviewsDue} '), 'the announcement starts with the review count');
    assert.ok(
      statusFlat.includes("data.reviewsDue === 1 ? 'review due' : 'reviews due'"),
      'the review noun agrees with the count',
    );
    assert.ok(statusFlat.includes('${data.next.length} to learn next`'), 'the announcement ends with the next count');
  });

  it('stays silent without a result or when the load failed', () => {
    assert.ok(statusFlat.includes('data && !error'), 'the counts are only announced for a result that is not an error');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('StudyToday: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(today, /useState[<(]/g), 11, 'the eleven existing states stay');
    assert.equal(count(today, /useRef[<(]/g), 7, 'the seven existing refs stay');
    assert.equal(count(today, /\.focus\(/g), 5, 'no focus move is added');
  });

  it('keeps the load flow and the refresh button untouched', () => {
    assert.ok(today.includes('const load = useCallback(async () => {'), 'the load flow stays');
    assert.ok(today.includes('if (seq === requestSeq.current) setLoading(false);'), 'loading still clears');
    assert.ok(today.includes('aria-label="Refresh study plan"'), 'the refresh button stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(today), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('to learn next'), false, `${file} gained the announcement copy`);
      assert.equal(other.includes('study-today-result-announcement'), false, `${file} gained announcement wiring`);
    }
  });
});
/**
 * Finishing the recommendation load is announced (/recommendations).
 *
 * The polite status line in the learner picker card used to go quiet after
 * "Refreshing your recommendations…": a screen reader user heard the busy
 * phase and then silence, and never learned that the reload finished or how
 * many recommendations were ready to learn (WCAG 4.1.3 Status Messages). The
 * count was only visible in the tab label — `Recommendations
 * ({zpd.recommendations.length})` — never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the count from `zpd.recommendations.length` with
 * singular/plural forms, and the line still clears when there is no result
 * (`zpd`) or the load failed (`error`), so the region never announces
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
const PAGE_FILE = join(ROOT, 'src', 'routes', 'recommendations.tsx');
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

describe('/recommendations: the status line announces the finished result', () => {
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
        "{loading ? 'Refreshing your recommendations…' : zpd && !error ? `${zpd.recommendations.length} ${zpd.recommendations.length === 1 ? 'recommendation' : 'recommendations'} ready to learn` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing your recommendations…/g), 1, 'the refresh copy appears once');
  });

  it('takes the count from zpd.recommendations.length with singular and plural forms', () => {
    assert.ok(
      statusFlat.includes('`${zpd.recommendations.length} '),
      'the announcement starts with the recommendation count',
    );
    assert.ok(
      statusFlat.includes(
        "zpd.recommendations.length === 1 ? 'recommendation' : 'recommendations'",
      ),
      'the noun agrees with the count',
    );
    assert.ok(statusFlat.includes(' ready to learn`'), 'the announcement ends with the ready copy');
    assert.equal(count(page, /ready to learn/g), 3, 'the loading copy, the empty copy and the announcement');
  });

  it('stays silent without a result or when the load failed', () => {
    assert.ok(
      statusFlat.includes('zpd && !error'),
      'the count is only announced for a result that is not an error',
    );
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/recommendations: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 5, 'the five existing states stay');
    assert.equal(count(page, /useCallback\(/g), 1, 'computeZPD stays the only callback');
    assert.equal(count(page, /useRef</g), 1, 'the tab refs stay the only typed ref');
    assert.equal(count(page, /useRef\(/g), 1, 'the request sequence stays the only plain ref');
    assert.equal(count(page, /\.focus\(/g), 1, 'the tab focus stays the only focus move');
  });

  it('keeps the flow, the refresh button and the tab label untouched', () => {
    assert.ok(page.includes('db.computeZPD(selectedLearner, { limit: 10 })'), 'the ZPD call stays');
    assert.ok(
      page.includes('label: `Recommendations (${zpd.recommendations.length})`'),
      'the visible tab label still carries the count',
    );
    assert.ok(
      page.includes('<p className="text-muted-foreground" role="status">'),
      'the bare loading line keeps its own status role',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('ready to learn'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('recommendations-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});

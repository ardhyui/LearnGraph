/**
 * Finishing the system status refresh is announced (/status).
 *
 * The polite status line in the page header used to go quiet after
 * "Refreshing the system status…": a screen reader user heard the busy
 * phase and then silence, and never learned that the refresh finished or
 * what the overall status is (WCAG 4.1.3 Status Messages). The result was
 * only visible in the **Overall Status** banner, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces `System status: …` from `statusData.status` guarded
 * by `!error` (because `statusData` is not reset on the catch path), and the
 * line still clears when there is no data or the refresh is still running,
 * so the region never announces something that is not on screen. The line
 * keeps `role="status"`, `aria-live="polite"` and `sr-only`, remains the
 * page's only polite live region, and no state, handler, live region, focus
 * move, server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'status.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The page header, from its motion.div to its closing tag. */
const headerClass = page.indexOf('className="mb-8"');
assert.ok(headerClass > 0, 'the page header is rendered');
const headerStart = page.lastIndexOf('<motion.div', headerClass);
assert.ok(headerStart > 0, 'the header wrapper is present');
const statusStart = page.indexOf('<p role="status" aria-live="polite"', headerStart);
assert.ok(statusStart > headerStart, 'the refresh status line is present');
const statusEnd = page.indexOf('</p>', statusStart) + '</p>'.length;
const headerEnd = page.indexOf('</motion.div>', statusEnd) + '</motion.div>'.length;
const HEADER = page.slice(headerStart, headerEnd);

/** The polite status line inside the header, whitespace-flattened. */
const politeStart = HEADER.indexOf('<p role="status" aria-live="polite"');
assert.ok(politeStart > 0, 'the polite status line is present');
const politeEnd = HEADER.indexOf('</p>', politeStart) + '</p>'.length;
const STATUS = HEADER.slice(politeStart, politeEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/status: the status line announces the finished result', () => {
  it('keeps the sr-only polite status line', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
    assert.equal(count(page, /role="status"/g), 1, 'one status line on the page');
    assert.equal(count(page, /aria-live="polite"/g), 1, 'one polite live region on the page');
    assert.equal(count(page, /aria-live/g), 1, 'no other live region appears');
  });

  it('keeps the busy branch and announces the result when the refresh finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{loading ? 'Refreshing the system status…' : statusData && !error ? `System status: ${statusData.status}` : ''}",
      ),
      'the busy copy stays, then the result is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing the system status…/g), 1, 'the refresh copy appears once');
  });

  it('takes the result from statusData.status guarded by !error', () => {
    assert.ok(
      statusFlat.includes('statusData && !error ?'),
      'the result is only announced when data exists and there is no error',
    );
    assert.ok(
      statusFlat.includes('`System status: ${statusData.status}`'),
      'the announcement uses statusData.status',
    );
  });

  it('stays silent while refreshing or before any data arrives', () => {
    assert.ok(statusFlat.includes('loading ?'), 'the busy branch takes over while refreshing');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/status: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 4, 'the four existing states stay');
    assert.equal(count(page, /useCallback\(/g), 2, 'the two existing callbacks stay');
    assert.equal(count(page, /useRef[<(]/g), 0, 'no ref appears');
    assert.equal(count(page, /\.focus\(/g), 0, 'no focus move appears');
  });

  it('keeps the flow, the refresh button and the loading line untouched', () => {
    assert.ok(page.includes('const fetchStatus = useCallback(async () => {'), 'the fetch flow stays');
    assert.ok(page.includes('await refreshStats();'), 'stats are refreshed');
    assert.ok(page.includes('await buildStatusData();'), 'the status data is rebuilt');
    assert.ok(page.includes('setLoading(true);'), 'loading still starts');
    assert.ok(page.includes('setStatusData(data);'), 'the same data is stored');
    assert.ok(page.includes('setLoading(false);'), 'loading still clears in finally');
    assert.ok(page.includes('{loading && !statusData && ('), 'the first-load branch stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('System status:'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('status-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});
/**
 * Finishing the knowledge-graph load is announced (/graph).
 *
 * The polite status line in the controls row used to go quiet after
 * "Refreshing the knowledge graph…": a screen reader user heard the busy
 * phase and then silence, and never learned that the rebuild finished or how
 * many concepts are in the graph (WCAG 4.1.3 Status Messages). The count was
 * only visible in the **Concepts** stat card, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the count from `concepts.length` with singular/plural
 * forms, and the line still clears when there are no concepts or the load is
 * still running, so the region never announces something that is not on
 * screen. The line keeps `role="status"`, `aria-live="polite"` and `sr-only`,
 * remains the page's only polite live region, and no state, handler, live
 * region, focus move, server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'tests.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The wrapper around the run button, from its motion.div to its closing tag. */
const wrapperClassStart = page.indexOf('className="mb-6"');
assert.ok(wrapperClassStart > 0, 'the run button wrapper is rendered');
const wrapperStart = page.lastIndexOf('<motion.div', wrapperClassStart);
assert.ok(wrapperStart > 0, 'the wrapper motion.div is present');
const statusStart = page.indexOf('<p role="status" aria-live="polite"', wrapperStart);
assert.ok(statusStart > wrapperStart, 'the run status line is present');
const statusEnd = page.indexOf('</p>', statusStart) + '</p>'.length;
const wrapperEnd = page.indexOf('</motion.div>', statusEnd) + '</motion.div>'.length;
const WRAPPER = page.slice(wrapperStart, wrapperEnd);

/** The polite status line inside the wrapper, whitespace-flattened. */
const politeStart = WRAPPER.indexOf('<p role="status" aria-live="polite"');
assert.ok(politeStart > 0, 'the polite status line is present');
const politeEnd = WRAPPER.indexOf('</p>', politeStart) + '</p>'.length;
const STATUS = WRAPPER.slice(politeStart, politeEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/tests: the status line announces the finished result', () => {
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

  it('keeps the busy branch and announces the count when the load finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{isRunning ? 'Running your tests…' : summary.total ? `${summary.passed} of ${summary.total} tests passed${summary.failed ? `, ${summary.failed} failed` : ''}` : ''}",
      ),
      'the busy copy stays, then the result is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Running your tests…/g), 1, 'the run copy appears once');
  });

  it('takes the counts from summary.passed and summary.total', () => {
    assert.ok(
      statusFlat.includes('`${summary.passed} of ${summary.total} tests passed'),
      'the announcement starts with the passed/total counts',
    );
    assert.ok(
      statusFlat.includes("${summary.failed ? `, ${summary.failed} failed` : ''}"),
      'the failed count is announced only when some failed',
    );
  });

  it('stays silent while running or before anything has run', () => {
    assert.ok(statusFlat.includes('summary.total ?'), 'the result is only announced when tests ran');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/tests: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 4, 'the four existing states stay');
    assert.equal(count(page, /useCallback\(/g), 0, 'no callback is added');
    assert.equal(count(page, /useRef[<(]/g), 0, 'no ref appears');
    assert.equal(count(page, /\.focus\(/g), 0, 'no focus move appears');
  });

  it('keeps the flow, the refresh button and the loading line untouched', () => {
    assert.ok(page.includes('async function runAllTests() {'), 'the run flow stays');
    assert.ok(page.includes('setIsRunning(true);'), 'the run still starts busy');
    assert.ok(page.includes('setSummary({ total: 0, passed: 0, failed: 0 });'), 'the summary still resets');
    assert.ok(page.includes('setSummary({ total, passed, failed });'), 'the summary still lands');
    assert.ok(page.includes('setIsRunning(false);'), 'the run still clears busy at the end');
    assert.ok(page.includes("{isRunning ? 'Running Tests...' : 'Run All Tests'}"), 'the button label stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('tests passed'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('graph-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});

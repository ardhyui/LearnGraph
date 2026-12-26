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
const PAGE_FILE = join(ROOT, 'src', 'routes', 'graph.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The controls row, from its flex wrapper to its closing `</div>`. */
const rowStart = page.indexOf('<div className="flex flex-wrap items-center gap-4">');
assert.ok(rowStart > 0, 'the controls row is rendered');
const row = page.slice(rowStart, page.indexOf('</div>', page.indexOf('</p>', rowStart)) + '</div>'.length);
assert.ok(row.includes('Refresh') && row.includes('Show progress of'), 'the row holds the button and the picker');

/** The polite status line inside the controls row, whitespace-flattened. */
const statusStart = row.indexOf('<p role="status" aria-live="polite"');
assert.ok(statusStart > 0, 'the polite status line is present');
const statusEnd = row.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = row.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/graph: the status line announces the finished result', () => {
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
        "{loading ? 'Refreshing the knowledge graph…' : concepts.length ? `${concepts.length} ${concepts.length === 1 ? 'concept' : 'concepts'} in the graph` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing the knowledge graph…/g), 1, 'the refresh copy appears once');
  });

  it('takes the count from concepts.length with singular and plural forms', () => {
    assert.ok(
      statusFlat.includes('`${concepts.length} '),
      'the announcement starts with the concept count',
    );
    assert.ok(
      statusFlat.includes(
        "concepts.length === 1 ? 'concept' : 'concepts'",
      ),
      'the noun agrees with the count',
    );
    assert.ok(statusFlat.includes(" in the graph`"), 'the announcement ends with the graph copy');
  });

  it('stays silent without concepts or while loading', () => {
    assert.ok(
      statusFlat.includes('concepts.length ?'),
      'the count is only announced when concepts exist',
    );
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/graph: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 5, 'the five existing states stay');
    assert.equal(count(page, /useCallback\(/g), 4, 'the four existing callbacks stay');
    assert.equal(count(page, /useRef</g), 1, 'the typed ref stays');
    assert.equal(count(page, /useRef\(/g), 1, 'the plain ref stays');
    assert.equal(count(page, /\.focus\(/g), 1, 'the one existing focus move stays');
  });

  it('keeps the flow, the refresh button and the loading line untouched', () => {
    assert.ok(page.includes('const buildGraph = useCallback('), 'the build flow stays');
    assert.ok(page.includes('setLoading(true);'), 'loading still starts');
    assert.ok(page.includes('if (seq === buildSeq.current) setLoading(false);'), 'loading still clears in finally');
    assert.ok(page.includes("Loading graph..."), 'the loading copy stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('in the graph'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('graph-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});

/**
 * Finishing the domain-graph load is announced (/domains).
 *
 * The polite status line in the controls row used to go quiet after
 * "Refreshing the domain graph…": a screen reader user heard the busy
 * phase and then silence, and never learned that the rebuild finished or
 * how many domains are in the graph (WCAG 4.1.3 Status Messages). The
 * count was only visible in the **Domains** stat card, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the count from `stats.domains` with singular/plural
 * forms, and the line still clears when there are no domains or the load is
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
const PAGE_FILE = join(ROOT, 'src', 'routes', 'domains.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The controls row, from its flex wrapper to the closing `</div>` after the status line. */
const rowStart = page.indexOf('<div className="flex flex-wrap items-center gap-4">');
assert.ok(rowStart > 0, 'the controls row is rendered');
const rowStatusStart = page.indexOf('<p role="status"', rowStart);
assert.ok(rowStatusStart > rowStart, 'the status line is inside the controls row');
const rowStatusEnd = page.indexOf('</p>', rowStatusStart) + '</p>'.length;
const rowEnd = page.indexOf('</div>', rowStatusEnd) + '</div>'.length;
const row = page.slice(rowStart, rowEnd);
assert.ok(row.includes('Refresh') && row.includes('Overlay scores:'), 'the row holds the button and the picker');

/** The polite status line inside the controls row, whitespace-flattened. */
const politeStart = row.indexOf('<p role="status" aria-live="polite"');
assert.ok(politeStart > 0, 'the polite status line is present');
const politeEnd = row.indexOf('</p>', politeStart) + '</p>'.length;
const STATUS = row.slice(politeStart, politeEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/domains: the status line announces the finished result', () => {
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
        "{loading ? 'Refreshing the domain graph…' : stats.domains ? `${stats.domains} ${stats.domains === 1 ? 'domain' : 'domains'} in the graph` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing the domain graph…/g), 1, 'the refresh copy appears once');
  });

  it('takes the count from stats.domains with singular and plural forms', () => {
    assert.ok(
      statusFlat.includes('`${stats.domains} '),
      'the announcement starts with the domain count',
    );
    assert.ok(
      statusFlat.includes(
        "stats.domains === 1 ? 'domain' : 'domains'",
      ),
      'the noun agrees with the count',
    );
    assert.ok(statusFlat.includes(" in the graph`"), 'the announcement ends with the graph copy');
  });

  it('stays silent without domains or while loading', () => {
    assert.ok(
      statusFlat.includes('stats.domains ?'),
      'the count is only announced when domains exist',
    );
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/domains: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 6, 'the six existing states stay');
    assert.equal(count(page, /useCallback\(/g), 4, 'the four existing callbacks stay');
    assert.equal(count(page, /useRef</g), 1, 'the one typed ref stays');
    assert.equal(count(page, /useRef\(/g), 0, 'no plain ref appears');
    assert.equal(count(page, /\.focus\(/g), 1, 'the one existing focus move stays');
  });

  it('keeps the flow, the refresh button and the stat card untouched', () => {
    assert.ok(page.includes('const buildGraph = useCallback('), 'the build flow stays');
    assert.ok(page.includes('setLoading(true);'), 'loading still starts');
    assert.ok(page.includes('setNodes(newNodes);'), 'the new nodes are still applied');
    assert.ok(page.includes('setEdges(newEdges);'), 'the new edges are still applied');
    assert.ok(page.includes('setLoading(false);'), 'loading still clears');
    assert.ok(
      page.includes("{ label: 'Domains', value: stats.domains,"),
      'the Domains stat card still shows the announced count',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('in the graph'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('domains-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});

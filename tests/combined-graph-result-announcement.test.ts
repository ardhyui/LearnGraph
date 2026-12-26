/**
 * Finishing the combined-graph load is announced (/combined-graph).
 *
 * The polite status line in the controls row used to go quiet after
 * "Refreshing the combined graph…": a screen reader user heard the busy
 * phase and then silence, and never learned that the rebuild finished or
 * how many nodes are in the graph (WCAG 4.1.3 Status Messages). The count
 * (learner + domain + concept + bridge nodes) was only visible inside the
 * graph itself, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the count from `nodes.length` with singular/plural
 * forms, and the line still clears when there is no learner selected (the
 * early branch of `buildGraph` resets `nodes` to `[]`) or the load is still
 * running, so the region never announces something that is not on screen.
 * The line keeps `role="status"`, `aria-live="polite"` and `sr-only`,
 * remains the page's only polite live region, and no state, handler, live
 * region, focus move, server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'combined-graph.tsx');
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
assert.ok(row.includes('Refresh') && row.includes('Select Learner:'), 'the row holds the button and the picker');

/** The polite status line inside the controls row, whitespace-flattened. */
const politeStart = row.indexOf('<p role="status" aria-live="polite"');
assert.ok(politeStart > 0, 'the polite status line is present');
const politeEnd = row.indexOf('</p>', politeStart) + '</p>'.length;
const STATUS = row.slice(politeStart, politeEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

/** `buildGraph`, from its declaration to the effect that calls it. */
const buildStart = page.indexOf('const buildGraph = useCallback(');
const effectStart = page.indexOf('useEffect(() => {', buildStart);
assert.ok(buildStart > 0 && effectStart > buildStart, 'the build flow is present');
const BUILD = page.slice(buildStart, effectStart);

describe('/combined-graph: the status line announces the finished result', () => {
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
        "{loading ? 'Refreshing the combined graph…' : nodes.length ? `${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'} in the graph` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Refreshing the combined graph…/g), 1, 'the refresh copy appears once');
  });

  it('takes the count from nodes.length with singular and plural forms', () => {
    assert.ok(
      statusFlat.includes('`${nodes.length} '),
      'the announcement starts with the node count',
    );
    assert.ok(
      statusFlat.includes(
        "nodes.length === 1 ? 'node' : 'nodes'",
      ),
      'the noun agrees with the count',
    );
    assert.ok(statusFlat.includes(" in the graph`"), 'the announcement ends with the graph copy');
  });

  it('stays silent without a learner or while loading', () => {
    assert.ok(
      statusFlat.includes('nodes.length ?'),
      'the count is only announced when nodes exist',
    );
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
    assert.ok(BUILD.includes('if (!selectedLearnerData) {'), 'the guard stays');
    assert.ok(BUILD.includes('setNodes([]);'), 'nodes are still reset without a learner');
  });
});

describe('/combined-graph: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 7, 'the seven existing states stay');
    assert.equal(count(page, /useCallback\(/g), 2, 'the two existing callbacks stay');
    assert.equal(count(page, /useRef[<(]/g), 0, 'no ref appears');
    assert.equal(count(page, /\.focus\(/g), 0, 'no focus move appears');
  });

  it('keeps the flow, the refresh button and the loading line untouched', () => {
    assert.ok(page.includes('const buildGraph = useCallback('), 'the build flow stays');
    assert.ok(page.includes('setLoading(true);'), 'loading still starts');
    assert.ok(page.includes('setNodes(newNodes);'), 'the new nodes are still applied');
    assert.ok(page.includes('setEdges(newEdges);'), 'the new edges are still applied');
    assert.ok(page.includes('setLoading(false);'), 'loading still clears');
    assert.ok(
      page.includes('Loading combined graph...'),
      'the loading copy stays',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('in the graph'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('combined-graph-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});

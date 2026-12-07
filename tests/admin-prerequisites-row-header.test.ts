/**
 * Both identity cells of every `/admin/prerequisites` row name their row.
 *
 * `src/routes/admin/prerequisites.tsx` already gives its five column headers
 * `scope="col"` and its table a `sr-only` caption, but the two ends of the
 * relation (Prerequisite and Dependent) were plain `<td role="cell">`. A
 * screen reader browsing cell by cell then announced each concept only as
 * data, not as the name of the row (WCAG 1.3.1). This file locks the two
 * `<th scope="row" role="rowheader">` cells, the three remaining data cells,
 * the mobile stacking rule that now also draws `th[data-label]` labels, the
 * per-file and four-table counts, and the untouched data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const TABLE_FILES = [
  join(ROOT, 'src', 'routes', 'admin', 'learners.tsx'),
  PAGE_FILE,
  join(ROOT, 'src', 'routes', 'admin', 'states.tsx'),
  join(ROOT, 'src', 'routes', 'about.tsx'),
];
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);
const styles = source(STYLES_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ROW_MAP = '{edges.map((edge, index) => (';
const rowMapStart = page.indexOf(ROW_MAP);
assert.ok(rowMapStart > 0, 'the prerequisite rows are mapped');
const rowMapEnd = page.indexOf('</motion.tr>', rowMapStart) + '</motion.tr>'.length;
const row = page.slice(rowMapStart, rowMapEnd);

const PREREQUISITE_HEADER =
  '<th scope="row" role="rowheader" data-label="Prerequisite" className="px-6 py-4 whitespace-nowrap">';
const DEPENDENT_HEADER =
  '<th scope="row" role="rowheader" data-label="Dependent" className="px-6 py-4 whitespace-nowrap">';
const RELATIONSHIP_CELL = '<td role="cell" data-label="Relationship" className="px-6 py-4 whitespace-nowrap">';
const REASON_CELL =
  '<td role="cell" data-label="Reason" className="px-6 py-4 text-sm text-muted-foreground max-w-xs truncate">';
const ACTIONS_CELL = '<td role="cell" className="px-6 py-4 whitespace-nowrap text-right">';

describe('/admin/prerequisites rows: both identity cells are row headers', () => {
  it('renders each row header template once with scope and role before data-label and class', () => {
    for (const [label, header] of [
      ['Prerequisite', PREREQUISITE_HEADER],
      ['Dependent', DEPENDENT_HEADER],
    ] as const) {
      assert.equal(count(page, new RegExp(escape(header), 'g')), 1, `${label} has one locked row header`);
      const open = row.indexOf(header);
      assert.ok(open >= 0, `${label} is inside the row map`);
      const close = row.indexOf('</th>', open);
      assert.ok(close > open, `${label} is closed as a header`);
      const cell = row.slice(open, close + '</th>'.length);
      assert.ok(cell.includes('data-label='), `${label} keeps its mobile data label`);
      assert.equal(cell.includes('role="cell"'), false, `${label} is not a plain data cell`);
      const scopeAt = header.indexOf('scope="row"');
      const roleAt = header.indexOf('role="rowheader"');
      const labelAt = header.indexOf('data-label=');
      const classAt = header.indexOf('className=');
      assert.ok(scopeAt < roleAt, `${label}: scope comes before role`);
      assert.ok(roleAt < labelAt, `${label}: role comes before data-label`);
      assert.ok(labelAt < classAt, `${label}: data-label comes before the class`);
    }
  });

  it('keeps the concept name and code inside each row header', () => {
    const prerequisiteStart = row.indexOf(PREREQUISITE_HEADER);
    const prerequisiteEnd = row.indexOf('</th>', prerequisiteStart);
    const prerequisite = row.slice(prerequisiteStart, prerequisiteEnd);
    assert.ok(prerequisite.includes('{getConceptName(edge.from)}'), 'the prerequisite name stays');
    assert.ok(prerequisite.includes('<code className="text-xs text-muted-foreground">{edge.from}</code>'), 'the prerequisite id stays');
    assert.ok(prerequisite.includes('<div className="font-medium text-foreground">'), 'the name keeps its strong text');

    const dependentStart = row.indexOf(DEPENDENT_HEADER);
    const dependentEnd = row.indexOf('</th>', dependentStart);
    const dependent = row.slice(dependentStart, dependentEnd);
    assert.ok(dependent.includes('{getConceptName(edge.to)}'), 'the dependent name stays');
    assert.ok(dependent.includes('<code className="text-xs text-muted-foreground">{edge.to}</code>'), 'the dependent id stays');
    assert.ok(dependent.includes('<div className="font-medium text-foreground">'), 'the name keeps its strong text');
  });

  it('keeps the three other cells as plain data cells', () => {
    assert.equal(count(row, /<td\b[^>]*>/g), 3, 'three data cells stay');
    assert.equal(count(row, /<td role="cell"/g), 3, 'the data cells keep their role');
    assert.equal(count(row, /<th\b[^>]*>/g), 2, 'only the two identity cells are headers');
    assert.ok(row.includes(RELATIONSHIP_CELL), 'the Relationship cell is exact');
    assert.ok(row.includes(REASON_CELL), 'the Reason cell is exact');
    assert.ok(row.includes(ACTIONS_CELL), 'the Actions cell keeps no data label');
    for (const cell of row.match(/<td\b[^>]*>/g) ?? []) {
      assert.equal(cell.includes('scope='), false, `no scope on "${cell}"`);
    }
  });
});

describe('/admin/prerequisites rows: the Delete action and the table shell stay', () => {
  it('keeps the per-row Delete button and its busy wiring', () => {
    assert.ok(row.includes('aria-label={`Delete ${getConceptName(edge.from)} to ${getConceptName(edge.to)}`}'), 'the accessible name stays');
    assert.ok(row.includes('onClick={(e) => handleDelete(edge.from, edge.to, e.currentTarget)}'), 'the delete handler stays');
    assert.ok(row.includes('disabled={deleting !== null}'), 'the row guard stays');
    assert.ok(row.includes('aria-busy={deleting === `${edge.from}:${edge.to}`}'), 'the busy marker stays');
    assert.ok(row.includes('title="Delete"'), 'the tooltip stays');
    assert.ok(row.includes('<Trash2 className="w-4 h-4" aria-hidden="true" />'), 'the icon stays hidden');
  });

  it('keeps the caption, five column headers and the motion row', () => {
    assert.ok(page.includes('<caption className="sr-only">Prerequisites</caption>'), 'the caption stays');
    assert.equal(count(page, /scope="col"/g), 5, 'five column headers stay scoped');
    assert.equal(count(page, /role="columnheader"/g), 5, 'the column header roles stay');
    assert.ok(row.includes('<motion.tr'), 'the animated row stays');
    assert.ok(row.includes('key={`${edge.from}-${edge.to}`}'), 'the row key stays');
  });
});

describe('/admin/prerequisites rows: mobile cards keep both labels', () => {
  it('draws the data-label prefix for th as well as td', () => {
    const pair =
      '  .stack-table > tbody > tr > td[data-label]::before,\n' +
      '  .stack-table > tbody > tr > th[data-label]::before {';
    assert.ok(styles.includes(pair), 'the th and td prefixes share one rule');
    const open = styles.indexOf(pair);
    const close = styles.indexOf('}', open);
    const declarations = styles.slice(open + pair.length, close);
    for (const declaration of [
      'content: attr(data-label);',
      'flex-shrink: 0;',
      'color: var(--color-muted-foreground);',
      'font-size: 0.75rem;',
      'font-weight: 600;',
      'letter-spacing: 0.05em;',
      'text-transform: uppercase;',
    ]) {
      assert.ok(declarations.includes(declaration), `the prefix keeps ${declaration}`);
    }
  });

  it('leaves the other stacking rules alone', () => {
    assert.ok(styles.includes('.stack-table > tbody > tr > td:last-child'), 'the last-cell alignment stays');
    assert.ok(styles.includes('.stack-table > thead {'), 'the visually hidden header stays');
    assert.ok(styles.includes('.stack-table > tbody > tr > td,\n  .stack-table > tbody > tr > th {'), 'the flex rule still covers both cells');
  });
});

describe('/admin/prerequisites rows: counts and the data path stay locked', () => {
  it('matches the prerequisites file-wide counts', () => {
    assert.equal(count(page, /<th\b[^>]*>/g), 7, 'five column headers plus two row headers');
    assert.equal(count(page, /scope="col"/g), 5, 'five column scopes');
    assert.equal(count(page, /scope="row"/g), 2, 'two row scopes');
    assert.equal(count(page, /role="rowheader"/g), 2, 'two row header roles');
    assert.equal(count(page, /<td\b[^>]*>/g), 3, 'three data cells');
    assert.equal(count(page, /role="cell"/g), 3, 'three data cell roles');
    assert.equal(count(page, /data-label=/g), 4, 'two labels on headers plus two on cells');
  });

  it('keeps the four-table totals', () => {
    let headers = 0;
    let columnScopes = 0;
    let rowScopes = 0;
    let rowHeaderRoles = 0;
    for (const file of TABLE_FILES) {
      const text = source(file);
      headers += count(text, /<th\b[^>]*>/g);
      columnScopes += count(text, /scope="col"/g);
      rowScopes += count(text, /scope="row"/g);
      rowHeaderRoles += count(text, /role="rowheader"/g);
    }
    assert.equal(headers, 23, 'twenty-three table headers across the four tables');
    assert.equal(columnScopes, 17, 'seventeen column scopes across the four tables');
    assert.equal(rowScopes, 6, 'six row scopes across the four tables');
    assert.equal(rowHeaderRoles, 6, 'six row header roles across the four tables');
    assert.equal(count(styles, /th\[data-label\]::before/g), 1, 'one th data-label rule');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes('scope="row"'), false, `${file} gained a row scope`);
      assert.equal(text.includes('role="rowheader"'), false, `${file} gained a row header role`);
      assert.equal(text.includes('th[data-label]'), false, `${file} gained a mobile label rule`);
    }
  });
});

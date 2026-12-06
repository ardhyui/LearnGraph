/**
 * Both identity cells of every `/admin/states` row name their row.
 *
 * `src/routes/admin/states.tsx` already gives its six column headers
 * `scope="col"` and its table a `sr-only` caption, but the learner and concept
 * cells were plain `<td role="cell">`. A screen reader browsing cell by cell
 * then announced each name only as data, not as part of the name of the row
 * (WCAG 1.3.1). This file locks the two `<th scope="row" role="rowheader">`
 * cells, the four remaining data cells, the mobile stacking rule that already
 * draws `th[data-label]` labels, the per-file and four-table counts, and the
 * untouched data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'states.tsx');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const TABLE_FILES = [
  join(ROOT, 'src', 'routes', 'admin', 'learners.tsx'),
  join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx'),
  PAGE_FILE,
  join(ROOT, 'src', 'routes', 'about.tsx'),
];
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);
const styles = source(STYLES_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ROW_MAP = '{filteredStates.map((state, index) => (';
const rowMapStart = page.indexOf(ROW_MAP);
assert.ok(rowMapStart > 0, 'the knowledge state rows are mapped');
const rowMapEnd = page.indexOf('</motion.tr>', rowMapStart) + '</motion.tr>'.length;
const row = page.slice(rowMapStart, rowMapEnd);

const LEARNER_HEADER = '<th scope="row" role="rowheader" className="px-6 py-4 whitespace-nowrap">';
const CONCEPT_HEADER =
  '<th scope="row" role="rowheader" data-label="Concept" className="px-6 py-4 whitespace-nowrap">';
const MASTERY_CELL = '<td role="cell" data-label="Mastery" className="px-6 py-4 whitespace-nowrap">';
const BLOOM_CELL = '<td role="cell" data-label="Bloom level" className="px-6 py-4 whitespace-nowrap">';
const ACCESSED_CELL =
  '<td role="cell" data-label="Last accessed" className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">';
const ACTIONS_CELL = '<td role="cell" className="px-6 py-4 whitespace-nowrap text-right">';

describe('/admin/states rows: both identity cells are row headers', () => {
  it('renders each row header template once with scope and role before data-label and class', () => {
    for (const [label, header] of [
      ['Learner', LEARNER_HEADER],
      ['Concept', CONCEPT_HEADER],
    ] as const) {
      assert.equal(count(page, new RegExp(escape(header), 'g')), 1, `${label} has one locked row header`);
      const open = row.indexOf(header);
      assert.ok(open >= 0, `${label} is inside the row map`);
      const close = row.indexOf('</th>', open);
      assert.ok(close > open, `${label} is closed as a header`);
      const cell = row.slice(open, close + '</th>'.length);
      assert.equal(cell.includes('role="cell"'), false, `${label} is not a plain data cell`);
      const scopeAt = header.indexOf('scope="row"');
      const roleAt = header.indexOf('role="rowheader"');
      assert.ok(scopeAt < roleAt, `${label}: scope comes before role`);
      const classAt = header.indexOf('className=');
      assert.ok(roleAt < classAt, `${label}: role comes before the class`);
      if (header.includes('data-label=')) {
        const labelAt = header.indexOf('data-label=');
        assert.ok(roleAt < labelAt, `${label}: role comes before data-label`);
        assert.ok(labelAt < classAt, `${label}: data-label comes before the class`);
      } else {
        assert.equal(cell.includes('data-label='), false, `${label} keeps its cell free of a data label`);
      }
    }
  });

  it('keeps the learner identity (avatar and name) inside the first header', () => {
    const start = row.indexOf(LEARNER_HEADER);
    const end = row.indexOf('</th>', start);
    const cell = row.slice(start, end);
    assert.ok(cell.includes('<div className="flex items-center gap-3">'), 'the avatar and name row stays');
    assert.ok(
      cell.includes(
        '<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">',
      ),
      'the gradient avatar stays',
    );
    assert.ok(cell.includes('<User className="w-4 h-4 text-white" aria-hidden="true" />'), 'the decorative icon stays hidden');
    assert.ok(
      cell.includes('<span className="font-medium text-foreground">{getLearnerName(state.userId)}</span>'),
      'the learner name stays the row name',
    );
  });

  it('keeps the concept name inside the second header', () => {
    const start = row.indexOf(CONCEPT_HEADER);
    const end = row.indexOf('</th>', start);
    const cell = row.slice(start, end);
    assert.ok(
      cell.includes('<span className="text-foreground">{getConceptName(state.conceptId)}</span>'),
      'the concept name stays the row name',
    );
  });

  it('keeps the four other cells as plain data cells', () => {
    assert.equal(count(row, /<td\b[^>]*>/g), 4, 'four data cells stay');
    assert.equal(count(row, /<td role="cell"/g), 4, 'the data cells keep their role');
    assert.equal(count(row, /<th\b[^>]*>/g), 2, 'only the two identity cells are headers');
    assert.ok(row.includes(MASTERY_CELL), 'the Mastery cell is exact');
    assert.ok(row.includes(BLOOM_CELL), 'the Bloom level cell is exact');
    assert.ok(row.includes(ACCESSED_CELL), 'the Last accessed cell is exact');
    assert.ok(row.includes(ACTIONS_CELL), 'the Actions cell keeps no data label');
    for (const cell of row.match(/<td\b[^>]*>/g) ?? []) {
      assert.equal(cell.includes('scope='), false, `no scope on "${cell}"`);
    }
  });
});

describe('/admin/states rows: the cells, Delete action and table shell stay', () => {
  it('keeps the mastery bar, Bloom badge and access date', () => {
    assert.ok(row.includes("<div className=\"w-24 h-2 bg-muted rounded-full overflow-hidden\">"), 'the mastery bar stays');
    assert.ok(row.includes('style={{ width: `${state.mastery}%` }}'), 'the mastery width stays');
    assert.ok(row.includes('getMasteryBadgeStyle(state.mastery)'), 'the mastery badge style stays');
    assert.ok(row.includes('{state.bloomLevel || \'—\'}'), 'the Bloom fallback stays');
    assert.ok(row.includes('new Date(state.lastAccessed).toLocaleDateString()'), 'the access date stays');
  });

  it('keeps the per-row Delete button and its busy wiring', () => {
    assert.ok(
      row.includes(
        'aria-label={`Delete the knowledge state for ${getLearnerName(state.userId)} on ${getConceptName(state.conceptId)}`}',
      ),
      'the accessible name stays',
    );
    assert.ok(row.includes('onClick={(e) => handleDelete(state.userId, state.conceptId, e.currentTarget)}'), 'the delete handler stays');
    assert.ok(row.includes('disabled={deleting !== null}'), 'the row guard stays');
    assert.ok(row.includes('aria-busy={deleting === `${state.userId}:${state.conceptId}`}'), 'the busy marker stays');
    assert.ok(row.includes('title="Delete"'), 'the tooltip stays');
    assert.ok(row.includes('<Trash2 className="w-4 h-4" aria-hidden="true" />'), 'the icon stays hidden');
  });

  it('keeps the caption, six column headers and the motion row', () => {
    assert.ok(page.includes('<caption className="sr-only">Knowledge States</caption>'), 'the caption stays');
    assert.equal(count(page, /scope="col"/g), 6, 'six column headers stay scoped');
    assert.equal(count(page, /role="columnheader"/g), 6, 'the column header roles stay');
    assert.ok(row.includes('<motion.tr'), 'the animated row stays');
    assert.ok(row.includes('key={`${state.userId}-${state.conceptId}`}'), 'the row key stays');
  });
});

describe('/admin/states rows: mobile cards keep the Concept label', () => {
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

describe('/admin/states rows: counts and the data path stay locked', () => {
  it('matches the states file-wide counts', () => {
    assert.equal(count(page, /<th\b[^>]*>/g), 8, 'six column headers plus two row headers');
    assert.equal(count(page, /scope="col"/g), 6, 'six column scopes');
    assert.equal(count(page, /scope="row"/g), 2, 'two row scopes');
    assert.equal(count(page, /role="rowheader"/g), 2, 'two row header roles');
    assert.equal(count(page, /<td\b[^>]*>/g), 4, 'four data cells');
    assert.equal(count(page, /role="cell"/g), 4, 'four data cell roles');
    assert.equal(count(page, /data-label=/g), 4, 'one label on a header plus three on cells');
    assert.equal(count(page, /role=/g), 19, 'the table semantics and status roles stay');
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

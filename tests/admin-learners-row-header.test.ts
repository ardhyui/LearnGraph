/**
 * The first cell of every Learners row names the row.
 *
 * After the caption and `scope="col"` passes, a screen-reader user moving
 * cell by cell still heard the learner name in the first column as plain
 * data. `src/routes/admin/learners.tsx` now renders that first cell as
 * `<th scope="row" role="rowheader">` (WCAG 1.3.1), while the other four
 * cells stay `<td role="cell">`. The stacked mobile layout in
 * `src/styles.css` gains the matching `th` selectors so the row header keeps
 * filling the card on narrow screens. This file locks the exact row-header
 * template, its contents, the untouched cells and headers, the two mobile
 * selectors, the per-file counts, and that no data path or migration was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const LEARNERS = 'src/routes/admin/learners.tsx';
const STYLES = 'src/styles.css';
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (relative: string) => readFileSync(join(ROOT, relative), 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ROW_HEADER =
  '<th scope="row" role="rowheader" className="px-6 py-4 whitespace-nowrap">';

describe('admin learners row header: the first cell names its row', () => {
  const text = source(LEARNERS);

  it('renders the exact row-header template once in the learner row', () => {
    assert.equal(count(text, /<th scope="row"/g), 1, 'one row header template');
    assert.equal(count(text, /role="rowheader"/g), 1, 'one row-header role');
    assert.equal(count(text, new RegExp(ROW_HEADER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, 'the template is exact');

    const rowHeaderAt = text.indexOf(ROW_HEADER);
    const mapAt = text.indexOf('{learners.map((learner, index) => (');
    const actionsCellAt = text.indexOf('<td role="cell" className="px-6 py-4 whitespace-nowrap text-right">');
    assert.ok(mapAt >= 0 && mapAt < rowHeaderAt, 'the row header lives in the learner row map');
    assert.ok(rowHeaderAt < actionsCellAt, 'the row header is the first cell of the row');
  });

  it('keeps the avatar and learner name inside the row header', () => {
    const start = text.indexOf(ROW_HEADER);
    const end = text.indexOf('</th>', start);
    assert.ok(start >= 0 && end > start, 'the row header is closed');
    const cell = text.slice(start, end);

    assert.ok(cell.includes('<div className="flex items-center gap-3">'), 'the avatar wrapper stays');
    assert.ok(
      cell.includes(
        '<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">',
      ),
      'the avatar box stays',
    );
    assert.ok(cell.includes('<User className="w-5 h-5 text-white" aria-hidden="true" />'), 'the User icon stays decorative');
    assert.ok(cell.includes('<span className="font-medium text-foreground">{learner.name}</span>'), 'the learner name stays');
  });

  it('leaves the four data cells as role="cell"', () => {
    assert.equal(count(text, /<td\b/g), 4, 'four data cells remain');
    assert.equal(count(text, /<td role="cell"/g), 4, 'each data cell keeps role="cell"');
    assert.equal(count(text, /<th scope="row"/g), 1, 'no other cell became a row header');
    assert.equal(count(text, /<\/th>/g), 6, 'the five column headers and row header are closed');
  });

  it('keeps the caption and the five column headers', () => {
    assert.ok(text.includes('<caption className="sr-only">Learners</caption>'), 'the caption stays first');
    assert.equal(count(text, /<th\b/g), 6, 'five column headers plus the row header');
    assert.equal(count(text, /scope="col"/g), 5, 'the five column scopes stay');
    assert.equal(count(text, /role="columnheader"/g), 5, 'the five column roles stay');
    assert.ok(
      text.includes(
        '<th scope="col" role="columnheader" className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">',
      ),
      'the Actions header stays unchanged',
    );
  });
});

describe('admin learners row header: the stacked mobile layout follows', () => {
  const text = source(STYLES);

  it('adds the row header to both mobile cell selectors', () => {
    const selector = '> td,\n  .stack-table > tbody > tr > th {';
    assert.equal(count(text, /\.stack-table > tbody > tr > th/g), 2, 'the row header appears in both selectors');
    assert.equal(count(text, new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 2, 'both selectors pair td with th');
  });

  it('keeps the existing mobile td, thead and label rules', () => {
    assert.ok(text.includes('.stack-table > thead {'), 'the hidden thead rule stays');
    assert.ok(text.includes('.stack-table > tbody > tr > td[data-label]::before {'), 'the data-label rule stays');
    assert.ok(text.includes('.stack-table > tbody > tr > td:last-child {'), 'the last-child rule stays');
  });

  it('changes no other table', () => {
    const others = [
      'src/routes/admin/prerequisites.tsx',
      'src/routes/admin/states.tsx',
      'src/routes/about.tsx',
    ];
    const all = [LEARNERS, ...others].map((file) => source(file));
    assert.equal(all.reduce((sum, file) => sum + count(file, /scope="col"/g), 0), 17, 'the seventeen column scopes stay');
    assert.equal(all.reduce((sum, file) => sum + count(file, /scope="row"/g), 0), 1, 'only the Learners first cell is a row header');
    for (const file of others) {
      assert.equal(count(source(file), /scope="row"/g), 0, `${file} gains no row header`);
    }
  });
});

describe('admin learners row header: no new data path', () => {
  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(source(LEARNERS)),
      false,
      'learners.tsx adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = readFileSync(file, 'utf8');
      assert.equal(text.includes('scope="row"'), false, `${file} gained a row scope`);
    }
  });
});

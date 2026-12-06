/**
 * The first cell of every admin Learners row names its row (`scope="row"`).
 *
 * `src/routes/admin/learners.tsx` already gives its five column headers
 * `scope="col"` and its table a `sr-only` caption, but the learner name cell
 * was a plain `<td role="cell">`. A screen reader browsing cell by cell then
 * announced the name only as data, not as the name of the row (WCAG 1.3.1).
 * This file locks the row-header template, the four remaining data cells, the
 * mobile stacking rules that must include `th`, the per-file counts, the
 * expected row scope of the other three tables, and the untouched data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const LEARNERS_FILE = join(ROOT, 'src', 'routes', 'admin', 'learners.tsx');
const STYLES_FILE = join(ROOT, 'src', 'styles.css');
const OTHER_TABLES = [
  join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx'),
  join(ROOT, 'src', 'routes', 'admin', 'states.tsx'),
  join(ROOT, 'src', 'routes', 'about.tsx'),
];
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const learners = source(LEARNERS_FILE);
const styles = source(STYLES_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

describe('/admin/learners: the first cell names its row', () => {
  it('renders the row header with scope and role before the class', () => {
    const expected = '<th scope="row" role="rowheader" className="px-6 py-4 whitespace-nowrap">';
    assert.equal(count(learners, new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, 'the row header template appears once');
    const open = learners.indexOf(expected);
    const close = learners.indexOf('</th>', open);
    assert.ok(close > open, 'the row header is closed');
    const cell = learners.slice(open, close + '</th>'.length);
    assert.ok(cell.includes('flex items-center gap-3'), 'the avatar and name row stays in the cell');
    assert.ok(cell.includes('<User className="w-5 h-5 text-white" aria-hidden="true" />'), 'the decorative icon stays hidden');
    assert.ok(cell.includes('{learner.name}'), 'the learner name stays the row name');
    assert.equal(cell.includes('role="cell"'), false, 'the row header is not a plain cell');
  });

  it('keeps the four other cells as plain data cells', () => {
    assert.equal(count(learners, /<td role="cell"/g), 4, 'the four data cells stay');
    assert.equal(count(learners, /<td\b[^>]*>/g), 4, 'no td is turned into a header');
    for (const label of ['User ID', 'Email', 'Created']) {
      assert.equal(count(learners, new RegExp(`<td role="cell" data-label="${label}"`, 'g')), 1, `${label} keeps its cell and label`);
    }
  });

  it('keeps the caption and the five column headers', () => {
    assert.ok(learners.includes('<caption className="sr-only">Learners</caption>'), 'the caption stays');
    assert.equal(count(learners, /scope="col"/g), 5, 'the five column headers stay scoped');
    assert.equal(count(learners, /role="columnheader"/g), 5, 'the column header roles stay');
  });
});

describe('/admin/learners: mobile stacking keeps the row header full width', () => {
  it('lists th in the block/width rule and the flex rule', () => {
    assert.ok(
      styles.includes(
        '  .stack-table > tbody > tr,\n  .stack-table > tbody > tr > td,\n  .stack-table > tbody > tr > th {\n    display: block;\n    width: 100%;\n  }',
      ),
      'the row header is part of the block rule',
    );
    assert.ok(
      styles.includes(
        '  .stack-table > tbody > tr > td,\n  .stack-table > tbody > tr > th {\n    display: flex;\n    align-items: center;',
      ),
      'the row header is part of the flex rule',
    );
    assert.equal(
      count(styles, /\.stack-table > tbody > tr > th/g),
      3,
      'th appears in the block rule, the flex rule and the data-label prefix',
    );
  });

  it('leaves the other stacking rules alone', () => {
    assert.ok(styles.includes('.stack-table > tbody > tr > td[data-label]::before'), 'the mobile data labels stay');
    assert.ok(styles.includes('.stack-table > tbody > tr > td:last-child'), 'the last-cell alignment stays');
    assert.ok(styles.includes('.stack-table > thead {'), 'the visually hidden header stays');
  });
});

describe('/admin/learners: the other tables and the data path stay', () => {
  it('keeps scope="col" on the other three tables and their expected row scope', () => {
    let columnScopes = 0;
    for (const file of OTHER_TABLES) {
      const text = source(file);
      columnScopes += count(text, /scope="col"/g);
      const expectedRowScopes = file.endsWith('prerequisites.tsx')
        ? 2
        : file.endsWith('states.tsx')
          ? 2
          : file.endsWith('about.tsx')
            ? 1
            : 0;
      assert.equal(count(text, /scope="row"/g), expectedRowScopes, `${file} keeps its expected row scope`);
    }
    assert.equal(columnScopes, 12, 'prerequisites 5 + states 6 + about 1 stay scoped');
    assert.equal(count(learners, /scope="col"/g) + columnScopes, 17, 'seventeen column scopes in total');
    const prerequisites = source(join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx'));
    const about = source(join(ROOT, 'src', 'routes', 'about.tsx'));
    const states = source(join(ROOT, 'src', 'routes', 'admin', 'states.tsx'));
    assert.equal(
      count(learners, /scope="row"/g) +
        count(prerequisites, /scope="row"/g) +
        count(states, /scope="row"/g) +
        count(about, /scope="row"/g),
      6,
      'six row scopes in the repo tables',
    );
  });

  it('matches the learners file-wide counts', () => {
    assert.equal(count(learners, /<th\b[^>]*>/g), 6, 'five column headers plus one row header');
    assert.equal(count(learners, /scope="col"/g), 5, 'five column scopes');
    assert.equal(count(learners, /scope="row"/g), 1, 'one row scope');
    assert.equal(count(learners, /role="cell"/g), 4, 'four data cells');
    assert.equal(count(learners, /role="rowheader"/g), 1, 'one row header role');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(learners), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes('scope="row"'), false, `${file} gained a row scope`);
      assert.equal(text.includes('role="rowheader"'), false, `${file} gained a row header role`);
    }
  });
});

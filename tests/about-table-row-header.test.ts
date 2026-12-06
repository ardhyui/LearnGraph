/**
 * The first cell of every `/about` table row is a row header
 * (`src/routes/about.tsx`).
 *
 * `Table` rendered every row cell as a `<td>`, even though the first column of
 * all three tables is the row label (If You Are..., Aspect, Entry point). A
 * screen reader walking cells therefore announced the label as ordinary data.
 * This file locks the first cell as `<th scope="row" role="rowheader">` with
 * `font-normal` so it looks like the old `<td>`, keeps the column header and
 * every other cell unchanged, and pins the per-file and four-table counts. No
 * data path, new attribute on `<table>`/`<td>`, state or handler is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const ABOUT_FILE = join(ROOT, 'src', 'routes', 'about.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const about = source(ABOUT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const TABLE_OPEN = 'function Table({ caption, headers, rows }';
const tableStart = about.indexOf(TABLE_OPEN);
assert.ok(tableStart > 0, 'the Table component is rendered');
const tableTagEnd = about.indexOf('</table>', tableStart);
assert.ok(tableTagEnd > tableStart, 'the Table component renders a table');
const tableEnd = about.indexOf('\n}', tableTagEnd) + '\n}'.length;
assert.ok(tableEnd > tableTagEnd, 'the Table component closes after its table');
const table = about.slice(tableStart, tableEnd);

const COLUMN_HEADER_CLASS = 'border border-border/50 px-4 py-2 text-left font-semibold';
const ROW_HEADER_CLASS = 'border border-border/50 px-4 py-2 text-left font-normal';
const ROW_HEADER = `<th key={j} scope="row" role="rowheader" className="${ROW_HEADER_CLASS}">`;
const ROW_CELL = `<td key={j} className="border border-border/50 px-4 py-2">`;

/** The opening tag of every `<th>` or `<td>` in the table template. */
const tags = (name: string) => table.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];

describe('/about Table: the first cell of a row is a row header', () => {
  it('renders exactly one row-header template from the j === 0 branch', () => {
    assert.equal(count(table, /j === 0 \? \(/g), 1, 'the first-cell branch runs once');
    assert.equal(
      count(table, new RegExp(ROW_HEADER_CLASS, 'g')),
      1,
      'the row-header class appears once',
    );
    assert.equal(count(table, /scope="row"/g), 1, 'one row scope in the template');
    assert.equal(count(table, /role="rowheader"/g), 1, 'one row header role in the template');
    assert.ok(table.includes('{rows.map((row, i) => ('), 'the row map stays');
    assert.ok(table.includes('{row.map((cell, j) =>'), 'the cell map stays inside the row map');
  });

  it('puts scope, role and the row-header class in the locked order', () => {
    assert.ok(table.includes(ROW_HEADER), 'the row-header tag is exact');
    const tag = tags('th').find((candidate) => candidate.includes('scope="row"'));
    assert.ok(tag, 'the row header is a <th>');
    const scopeAt = tag.indexOf('scope="row"');
    const roleAt = tag.indexOf('role="rowheader"');
    const classAt = tag.indexOf('className=');
    assert.ok(scopeAt < roleAt, 'scope comes before role');
    assert.ok(roleAt < classAt, 'role comes before the class');
    assert.ok(tag.includes('key={j}'), 'the row header keeps its key');
    assert.ok(
      tag.includes('text-left font-normal'),
      'the row header stays visually like the old cell',
    );
    assert.equal(tag.includes('<td'), false, 'the row header is never a data cell');
  });

  it('keeps the first cell and the other cells mutually exclusive', () => {
    assert.equal(count(table, /<td\b[^>]*>/g), 1, 'only the non-first branch is a <td>');
    assert.ok(
      table.includes(`) : (\n                  ${ROW_CELL}`),
      'the remaining cells keep their exact tag',
    );
    assert.ok(
      table.indexOf(ROW_HEADER) < table.indexOf(ROW_CELL),
      'the row header branch comes before the data-cell branch',
    );
  });
});

describe('/about Table: the column header and the three tables stay locked', () => {
  it('keeps the column header scope, key and class', () => {
    assert.ok(
      table.includes(`<th key={i} scope="col" className="${COLUMN_HEADER_CLASS}">`),
      'the column header keeps its key, scope and class',
    );
    assert.ok(table.includes('{headers.map((header, i) => ('), 'the header map stays');
    assert.equal(count(table, /scope="col"/g), 1, 'one column scope in the template');
    assert.equal(count(table, /font-semibold/g), 1, 'the column header keeps its weight');
  });

  it('keeps the table, caption, rowgroup structure and wrapper', () => {
    assert.ok(table.includes('<div className="overflow-x-auto my-4">'), 'the wrapper stays');
    assert.ok(
      table.includes('<table className="w-full border-collapse text-sm">'),
      'the table stays',
    );
    assert.ok(
      table.includes('<caption className="sr-only">{caption}</caption>'),
      'the caption stays',
    );
    assert.ok(table.includes('<thead>'), 'the head stays');
    assert.ok(table.includes('<tbody>'), 'the body stays');
    assert.ok(table.includes('<tr key={i} className="hover:bg-muted/30">'), 'the row class stays');
  });

  it('keeps the three captions and their row labels', () => {
    assert.equal(count(about, /caption="/g), 3, 'all three tables still pass a caption');
    for (const caption of [
      'How psychometric traits adjust recommendations',
      'Traditional assessment compared with LearnGraph',
      'Server entry points',
    ]) {
      assert.ok(about.includes(`caption="${caption}"`), `"${caption}" stays`);
    }
    for (const label of ['If You Are...', 'Aspect', 'Entry point']) {
      assert.ok(about.includes(`'${label}'`), `the "${label}" column stays`);
    }
  });
});

describe('/about Table: counts and no new data path', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(about, /<th\b[^>]*>/g), 2, 'one column header and one row header template');
    assert.equal(count(about, /scope="col"/g), 1, 'one column scope');
    assert.equal(count(about, /scope="row"/g), 1, 'one row scope');
    assert.equal(count(about, /role="rowheader"/g), 1, 'one row header role');
    assert.equal(count(about, /<td\b[^>]*>/g), 1, 'one data-cell template');
    assert.equal(count(about, /<caption\b/g), 1, 'one caption template');
    assert.equal(count(about, /<table\b/g), 1, 'one table template');
  });

  it('adds no name, keyboard or role attribute to the table and its cells', () => {
    assert.equal(
      count(table, /aria-label=|aria-labelledby=|tabIndex=|tabindex=/g),
      0,
      'the table adds no naming or keyboard attribute',
    );
    const tableTag = table.match(/<table\b[^>]*>/)?.[0] ?? '';
    assert.equal(tableTag.includes('role='), false, 'the table keeps its implicit role');
    const cellTags = table.match(/<td\b[^>]*>/g) ?? [];
    for (const cell of cellTags) {
      assert.equal(cell.includes('role='), false, `no role on "${cell}"`);
    }
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|rpc-schemas|ALTER TABLE|migration/i.test(about),
      false,
      '/about adds no data path implementation',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes('scope="row"'), false, `${file} gained a row scope`);
      assert.equal(text.includes('role="rowheader"'), false, `${file} gained a row header`);
    }
  });
});

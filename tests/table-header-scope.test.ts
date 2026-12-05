/**
 * Column scope is explicit on the seventeen table headers of the four tables
 * (`src/routes/admin/learners.tsx`, `src/routes/admin/prerequisites.tsx`,
 * `src/routes/admin/states.tsx`, `src/routes/about.tsx`).
 *
 * None of these `<th>` elements had a `scope`, so a screen reader had to guess
 * which header belonged to which column. The three admin tables render plain
 * semantic tables with `role="columnheader"` on every header, and `/about`
 * renders a small data table from a `headers.map`. This file locks
 * `scope="col"` as the first attribute after `<th` on every header, keeps the
 * existing `key={i}` on the `/about` template, and pins the per-file counts so
 * a future edit cannot drop a header or move the attribute after `role`/
 * `className`. No `<td>`, `<thead>`, key, class or copy changes, and no data
 * path is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (relative: string) => readFileSync(join(ROOT, relative), 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** Every opening `<th ...>` tag in a source file (never `<thead>`). */
const headerTags = (text: string) => text.match(/<th\b[^>]*>/g) ?? [];

interface TableFile {
  path: string;
  headers: number;
  roleHeaders: number;
  rowHeaders?: number;
}

const FILES: TableFile[] = [
  { path: 'src/routes/admin/learners.tsx', headers: 6, roleHeaders: 5, rowHeaders: 1 },
  { path: 'src/routes/admin/prerequisites.tsx', headers: 5, roleHeaders: 5 },
  { path: 'src/routes/admin/states.tsx', headers: 6, roleHeaders: 6 },
  { path: 'src/routes/about.tsx', headers: 1, roleHeaders: 0 },
];

describe('table headers: scope="col" on every header', () => {
  for (const file of FILES) {
    const text = source(file.path);

    it(`${file.path} has ${file.headers} headers, each scoped once`, () => {
      const tags = headerTags(text);
      assert.equal(tags.length, file.headers, 'the header count stays');
      const columnTags = tags.filter((tag) => tag.includes('scope="col"'));
      const rowTags = tags.filter((tag) => tag.includes('scope="row"'));
      assert.equal(
        columnTags.length + rowTags.length,
        file.headers,
        'every header carries exactly one scope',
      );
      for (const tag of columnTags) {
        assert.equal(
          (tag.match(/scope=/g) ?? []).length,
          1,
          `exactly one scope on "${tag}"`,
        );
        const scopeAt = tag.indexOf('scope="col"');
        for (const later of ['role=', 'className=']) {
          const laterAt = tag.indexOf(later);
          if (laterAt >= 0) {
            assert.ok(scopeAt < laterAt, `scope comes before ${later} on "${tag}"`);
          }
        }
      }
      for (const tag of rowTags) {
        assert.equal(
          (tag.match(/scope=/g) ?? []).length,
          1,
          `exactly one scope on "${tag}"`,
        );
        const scopeAt = tag.indexOf('scope="row"');
        for (const later of ['role=', 'className=']) {
          const laterAt = tag.indexOf(later);
          if (laterAt >= 0) {
            assert.ok(scopeAt < laterAt, `scope comes before ${later} on "${tag}"`);
          }
        }
      }
      assert.equal(
        count(text, /scope="col"/g),
        file.headers - (file.rowHeaders ?? 0),
        'one scope per column header',
      );
      assert.equal(
        count(text, /scope="row"/g),
        file.rowHeaders ?? 0,
        'one scope per row header',
      );
      assert.equal(
        count(text, /role="rowheader"/g),
        file.rowHeaders ?? 0,
        'the row role stays unchanged',
      );
      assert.equal(
        count(text, /role="columnheader"/g),
        file.roleHeaders,
        'the existing role stays unchanged',
      );
    });
  }

  it('/about keeps key={i} before scope and the single header template', () => {
    const text = source('src/routes/about.tsx');
    assert.ok(
      text.includes('<th key={i} scope="col" className='),
      'the mapped header keeps its key and gains scope',
    );
    assert.equal(count(text, /<th\b[^>]*>/g), 1, 'the template stays a single header');
    assert.ok(text.includes('{headers.map((header, i) => ('), 'the header map stays');
  });

  it('no <td> gains a scope attribute', () => {
    for (const file of FILES) {
      const text = source(file.path);
      const cells = text.match(/<td\b[^>]*>/g) ?? [];
      assert.ok(cells.length > 0, `${file.path} still renders data cells`);
      for (const cell of cells) {
        assert.equal(cell.includes('scope='), false, `no scope on "${cell}"`);
      }
    }
  });
});

describe('table headers: the tables and data paths stay', () => {
  it('keeps the table wrappers and rowgroup semantics', () => {
    for (const file of FILES.slice(0, 3)) {
      const text = source(file.path);
      assert.ok(text.includes('<thead role="rowgroup">'), `${file.path} keeps its rowgroup`);
      assert.ok(text.includes('<table className="stack-table w-full" role="table">'), `${file.path} keeps its table`);
    }
    assert.ok(source('src/routes/about.tsx').includes('<table className="w-full border-collapse text-sm">'), 'the about table stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const file of FILES.slice(0, 3)) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(source(file.path)),
        false,
        `${file.path} adds no data path`,
      );
    }
    // `/about` documents the existing `graphCall` entry point as table text,
    // so only the implementation markers of a new data path are rejected here.
    assert.equal(
      /createServerFn|rpc-schemas|ALTER TABLE|migration/i.test(source('src/routes/about.tsx')),
      false,
      '/about adds no data path implementation',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = readFileSync(file, 'utf8');
      assert.equal(text.includes('scope="col"'), false, `${file} gained a table scope`);
    }
  });
});

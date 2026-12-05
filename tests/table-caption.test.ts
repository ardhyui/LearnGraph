/**
 * Every rendered table has an accessible name of its own
 * (`src/routes/admin/learners.tsx`, `src/routes/admin/prerequisites.tsx`,
 * `src/routes/admin/states.tsx`, `src/routes/about.tsx`).
 *
 * After the `scope="col"` pass every header says which column it owns, but a
 * screen reader still announced only "table, 5 columns" when a learner jumped
 * to a table outside the reading flow. Each table now starts with a
 * `<caption className="sr-only">` (WCAG 1.3.1), and the `/about` `Table`
 * component takes a required `caption` prop so its three uses cannot drift
 * into tables without a name. This file locks the caption as the first child
 * of each `<table>`, the exact wording, the required `/about` prop and its
 * three distinct values, the file-wide counts, and that no `aria-label`/
 * `aria-labelledby`, data path or migration was added.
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

interface AdminTable {
  path: string;
  caption: string;
}

const ADMIN_TABLES: AdminTable[] = [
  { path: 'src/routes/admin/learners.tsx', caption: 'Learners' },
  { path: 'src/routes/admin/prerequisites.tsx', caption: 'Prerequisites' },
  { path: 'src/routes/admin/states.tsx', caption: 'Knowledge States' },
];

const ABOUT_USES = [
  'How psychometric traits adjust recommendations',
  'Traditional assessment compared with LearnGraph',
  'Server entry points',
];

/** Opening `<table ...>` tags in a file (never `</table>`). */
const tableTags = (text: string) => text.match(/<table\b[^>]*>/g) ?? [];

describe('table captions: every admin table starts with its name', () => {
  for (const table of ADMIN_TABLES) {
    const text = source(table.path);

    it(`${table.path} opens with the "${table.caption}" caption`, () => {
      assert.equal(tableTags(text).length, 1, 'the single table stays');
      assert.equal(count(text, /<caption\b/g), 1, 'exactly one caption');
      assert.equal(count(text, /<\/caption>/g), 1, 'the caption is closed');

      const opened = /<table\b[^>]*>\s*<caption className="sr-only">([^<]*)<\/caption>/.exec(text);
      assert.ok(opened, 'the caption is the first child of the table');
      assert.equal(opened[1], table.caption, 'the caption wording is exact');

      const tag = tableTags(text)[0]!;
      assert.equal(tag.includes('aria-label'), false, 'the table adds no aria-label');
      assert.equal(tag.includes('aria-labelledby'), false, 'the table adds no aria-labelledby');
    });
  }
});

describe('table captions: the /about component requires a name', () => {
  const text = source('src/routes/about.tsx');

  it('declares caption as a required string prop and renders it', () => {
    assert.ok(
      text.includes(
        'function Table({ caption, headers, rows }: { caption: string; headers: string[]; rows: (string | React.ReactNode)[][] })',
      ),
      'the component signature takes a required caption',
    );
    assert.ok(
      text.includes('<caption className="sr-only">{caption}</caption>'),
      'the template renders the caption first',
    );
    assert.equal(tableTags(text).length, 1, 'the single table template stays');
    const tag = tableTags(text)[0]!;
    assert.equal(tag.includes('aria-label'), false, 'the table adds no aria-label');
    assert.equal(tag.includes('aria-labelledby'), false, 'the table adds no aria-labelledby');
  });

  it('passes a distinct caption to each of the three uses', () => {
    assert.equal(count(text, /<Table\b/g), 3, 'three uses of the component');
    assert.equal(count(text, /caption="/g), 3, 'every use passes a caption');
    for (const caption of ABOUT_USES) {
      const literal = `caption="${caption}"`;
      assert.equal(count(text, new RegExp(`\\b${literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g')), 1, `"${caption}" is used once`);
      const idx = text.indexOf(literal);
      const open = text.lastIndexOf('<Table', idx);
      const captionAt = text.indexOf(literal);
      const headersAt = text.indexOf('headers={[', open);
      assert.ok(open >= 0 && open < captionAt, `"${caption}" belongs to a <Table`);
      assert.ok(captionAt < headersAt, `"${caption}" comes before headers on its <Table`);
    }
  });

  it('keeps the mapped header and cell templates', () => {
    assert.ok(text.includes('<th key={i} scope="col" className='), 'the scoped header stays');
    assert.ok(text.includes('{headers.map((header, i) => ('), 'the header map stays');
    assert.ok(text.includes('{rows.map((row, i) => ('), 'the row map stays');
  });
});

describe('table captions: counts and boundaries', () => {
  it('closes every caption once and keeps the four tables', () => {
    let tables = 0;
    let captions = 0;
    for (const file of [...ADMIN_TABLES.map((t) => t.path), 'src/routes/about.tsx']) {
      const text = source(file);
      tables += tableTags(text).length;
      captions += count(text, /<caption\b/g);
      assert.equal(count(text, /<caption\b/g), count(text, /<\/caption>/g), `${file} closes its caption`);
    }
    assert.equal(tables, 4, 'the four rendered tables stay');
    assert.equal(captions, 4, 'one caption template per table');
  });

  it('adds no data path or migration', () => {
    for (const table of ADMIN_TABLES) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(source(table.path)),
        false,
        `${table.path} adds no data path`,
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
      assert.equal(text.includes('<caption'), false, `${file} gained a table caption`);
    }
  });
});

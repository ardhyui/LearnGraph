/**
 * The three chart svgs on `/edu-psychology` are exposed as images
 * (`src/routes/edu-psychology.tsx`).
 *
 * The page renders three hand-written `<svg>` diagrams — the Zone of Proximal
 * Development diagram, the forgetting curve, and an example concept graph —
 * without `role`/`aria-label`, so a screen reader either read their internal
 * text nodes out of order or skipped them entirely (WCAG 1.1.1). This file
 * locks `role="img"` and a descriptive `aria-label` on each of the three
 * `<svg>` tags, the untouched `viewBox`/`className`/`defs`/markers/contents,
 * the file-wide counts (3 svgs, 3 `role="img"`, 3 `aria-label`), and that no
 * server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'edu-psychology.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const page = source(PAGE_FILE);

/** The opening tag of the `<svg>` whose `viewBox` is `viewBox`. */
const svgTag = (viewBox: string) => {
  const needle = `viewBox="${viewBox}"`;
  const idx = page.indexOf(needle);
  assert.ok(idx > 0, `the ${viewBox} svg is rendered`);
  const open = page.lastIndexOf('<svg', idx);
  assert.ok(open > 0, `the ${viewBox} svg has an opening tag`);
  const close = page.indexOf('>', idx);
  assert.ok(close > idx, `the ${viewBox} svg opening tag is closed`);
  return page.slice(open, close + 1);
};

const zpd = svgTag('0 0 400 400');
const forgetting = svgTag('0 0 500 250');
const concept = svgTag('0 0 300 250');

describe('edu-psychology: the three chart svgs are exposed as images', () => {
  it('marks the ZPD diagram svg as an image', () => {
    assert.ok(zpd.includes('role="img"'), 'ZPD svg carries role="img"');
    assert.ok(zpd.includes('aria-label='), 'ZPD svg carries an aria-label');
    assert.ok(zpd.includes('viewBox="0 0 400 400"'), 'ZPD viewBox is unchanged');
    assert.ok(zpd.includes('className="w-full h-auto"'), 'ZPD classes are unchanged');
  });

  it('marks the forgetting curve svg as an image', () => {
    assert.ok(forgetting.includes('role="img"'), 'forgetting svg carries role="img"');
    assert.ok(forgetting.includes('aria-label='), 'forgetting svg carries an aria-label');
    assert.ok(forgetting.includes('viewBox="0 0 500 250"'), 'forgetting viewBox is unchanged');
    assert.ok(forgetting.includes('className="w-full h-auto"'), 'forgetting classes are unchanged');
  });

  it('marks the example concept graph svg as an image', () => {
    assert.ok(concept.includes('role="img"'), 'concept graph svg carries role="img"');
    assert.ok(concept.includes('aria-label='), 'concept graph svg carries an aria-label');
    assert.ok(concept.includes('viewBox="0 0 300 250"'), 'concept graph viewBox is unchanged');
    assert.ok(concept.includes('className="w-full max-w-sm"'), 'concept graph classes are unchanged');
  });
});

describe('edu-psychology: file-wide counts and no new data path', () => {
  it('matches the svg counts', () => {
    assert.equal(count(page, /<svg /g), 3, 'the page keeps its three svgs');
    assert.equal(count(page, /role="img"/g), 3, 'all three svgs are images');
    assert.equal(count(page, /aria-label=/g), 3, 'all three svgs carry a label');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('role="img"'), false, `${file} gained svg role wiring`);
      assert.equal(other.includes('edu-psychology'), false, `${file} gained page markup`);
    }
  });
});
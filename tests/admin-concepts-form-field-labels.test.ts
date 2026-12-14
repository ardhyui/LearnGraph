/**
 * The six text fields of the concept form on `/admin/concepts` carry a real
 * visible label (`src/routes/admin/concepts.tsx`).
 *
 * The Create/Update Concept form renders six fields (Concept ID, Name, Domain,
 * Subdomain, Description, Tags) that only relied on a sibling `<label
 * className="form-label">` with no `htmlFor`, while the field had no `id`. A
 * screen reader therefore announced "edit text" / "combo box" without a name,
 * and clicking the visible label did not focus its field (WCAG 1.3.1/4.1.2).
 *
 * Each pair is now wired with one generated id:
 *
 * - the six `useId()` calls live in a single `const ids = { ... }` object right
 *   after the existing `filterSelectId`,
 * - every label gains `htmlFor={ids.x}` as its first attribute before
 *   `className="form-label"`,
 * - every field gains `id={ids.x}` as its first attribute before `type`/
 *   `value`/`className`.
 *
 * The three range sliders named by `aria-label` in the previous cycle stay
 * untouched, as do the filter select label, the field behaviour
 * (`value`/`onChange`/`required`/`disabled`/`className`/placeholder), the
 * visible label copy (including the required `*`), and the absent data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'concepts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** Every self-closing `<input … />` tag in the page. */
const inputTags: string[] = [];
{
  let cursor = page.indexOf('<input');
  while (cursor !== -1) {
    const end = page.indexOf('/>', cursor);
    assert.notEqual(end, -1, 'every <input> tag is self-closing');
    inputTags.push(page.slice(cursor, end + 2));
    cursor = page.indexOf('<input', end);
  }
}

/** The only input tag bound to a given `value` expression. */
const inputOf = (valueBinding: string) => {
  const hits = inputTags.filter((tag) => tag.includes(valueBinding));
  assert.equal(hits.length, 1, `the ${valueBinding} input appears once`);
  return hits[0];
};

/** The whole `<select …>…</select>` element bound to a given value. */
const selectOf = (valueBinding: string) => {
  assert.equal(
    page.split(valueBinding).length - 1,
    1,
    `the ${valueBinding} select binding appears once`,
  );
  const binding = page.indexOf(valueBinding);
  const open = page.lastIndexOf('<select', binding);
  assert.ok(open >= 0, `the ${valueBinding} select has an opening tag`);
  const close = page.indexOf('</select>', open);
  assert.ok(close > open, `the ${valueBinding} select is closed`);
  return page.slice(open, close + '</select>'.length);
};

/** The whole `<textarea … />` element bound to a given value. */
const textareaOf = (valueBinding: string) => {
  assert.equal(
    page.split(valueBinding).length - 1,
    1,
    `the ${valueBinding} textarea binding appears once`,
  );
  const binding = page.indexOf(valueBinding);
  const open = page.lastIndexOf('<textarea', binding);
  assert.ok(open >= 0, `the ${valueBinding} textarea has an opening tag`);
  const end = page.indexOf('/>', open);
  assert.ok(end > open, `the ${valueBinding} textarea is self-closing`);
  return page.slice(open, end + 2);
};

const EXPECTED = [
  { key: 'conceptId', value: 'value={formData.conceptId}' },
  { key: 'name', value: 'value={formData.name}' },
  { key: 'domain', value: 'value={formData.domain}' },
  { key: 'subdomain', value: 'value={formData.subdomain}' },
  { key: 'description', value: 'value={formData.description}' },
  { key: 'tags', value: 'value={formData.tags}' },
] as const;

const fieldOf = (key: string, value: string) =>
  key === 'domain' ? selectOf(value) : key === 'description' ? textareaOf(value) : inputOf(value);

describe('/admin/concepts: the six concept-form labels point at their fields', () => {
  it('wires each visible label to a field through the same generated id', () => {
    for (const { key, value } of EXPECTED) {
      const label = `<label htmlFor={ids.${key}} className="form-label">`;
      assert.equal(
        page.split(label).length - 1,
        1,
        `the ${key} label carries htmlFor={ids.${key}} first`,
      );
      const field = fieldOf(key, value);
      assert.ok(
        new RegExp(`^<(input|select|textarea)\\s+id=\\{ids\\.${key}\\}`).test(field),
        `the ${key} field carries id={ids.${key}} as its first attribute`,
      );
      assert.equal(
        count(field, /id=\{ids\./g),
        1,
        `the ${key} field has exactly one generated id`,
      );
    }
  });

  it('keeps the visible labels, including the required asterisks', () => {
    assert.ok(page.includes('Concept ID <span className="text-destructive">*</span>'), 'Concept ID copy stays');
    assert.ok(page.includes('Name <span className="text-destructive">*</span>'), 'Name copy stays');
    assert.ok(page.includes('Domain <span className="text-destructive">*</span>'), 'Domain copy stays');
    assert.ok(page.includes('Subdomain</label>'), 'Subdomain copy stays');
    assert.ok(page.includes('Description</label>'), 'Description copy stays');
    assert.ok(page.includes('Tags (comma-separated)</label>'), 'Tags copy stays');
  });

  it('declares the ids in one object right after the filter select id', () => {
    assert.ok(
      page.includes("import { useState, useMemo, useId, useRef } from 'react';"),
      'useId stays imported from react',
    );
    const lines = page.split('\n').filter((line) => line.includes('const ids = {'));
    assert.equal(lines.length, 1, 'the ids object is declared once');
    const idsLine = lines[0];
    assert.ok(idsLine, 'the ids object is declared');
    for (const { key } of EXPECTED) {
      assert.ok(idsLine.includes(`${key}: useId()`), `the ids object declares ${key}`);
    }
    assert.equal(count(idsLine, /useId\(\)/g), 6, 'the ids object holds exactly six useId calls');
    assert.ok(idsLine.trim().endsWith('};'), 'the ids object is a single-line object');
    const callAt = page.indexOf('const ids = {');
    const filterAt = page.indexOf('const filterSelectId = useId();');
    assert.ok(filterAt >= 0 && callAt > filterAt, 'the ids object follows filterSelectId');
    assert.equal(count(page, /useId\(\)/g), 7, 'the filter select keeps its one useId call');
  });

  it('keeps the filter select label and wiring untouched', () => {
    assert.ok(
      page.includes(
        '<label htmlFor={filterSelectId} className="text-sm font-medium text-foreground">',
      ),
      'the filter label keeps its htmlFor',
    );
    const filter = selectOf('value={filterDomain}');
    assert.ok(filter.includes('id={filterSelectId}'), 'the filter select keeps its generated id');
    assert.ok(filter.includes('className="form-input py-2 min-w-[180px]"'), 'the filter styling stays');
  });
});

describe('/admin/concepts: field behaviour stays locked', () => {
  it('keeps the Concept ID, Name and Domain fields', () => {
    const conceptId = inputOf('value={formData.conceptId}');
    assert.ok(conceptId.includes('type="text"'), 'Concept ID stays a text input');
    assert.ok(conceptId.includes('disabled={!!editingConcept}'), 'Concept ID stays disabled while editing');
    assert.ok(conceptId.includes('required'), 'Concept ID stays required');
    assert.ok(conceptId.includes('className="form-input disabled:opacity-50"'), 'Concept ID styling stays');
    assert.ok(conceptId.includes('placeholder="e.g., linear-equations"'), 'Concept ID placeholder stays');

    const name = inputOf('value={formData.name}');
    assert.ok(name.includes('type="text"'), 'Name stays a text input');
    assert.ok(name.includes('required'), 'Name stays required');
    assert.ok(name.includes('className="form-input"'), 'Name styling stays');
    assert.ok(name.includes('placeholder="e.g., Linear Equations"'), 'Name placeholder stays');

    const domain = selectOf('value={formData.domain}');
    assert.ok(domain.includes('required'), 'Domain stays required');
    assert.ok(domain.includes('className="form-input"'), 'Domain styling stays');
    assert.ok(domain.includes('{DOMAINS.map((d) => ('), 'Domain options stay');
  });

  it('keeps the Subdomain, Description and Tags fields', () => {
    const subdomain = inputOf('value={formData.subdomain}');
    assert.ok(subdomain.includes('type="text"'), 'Subdomain stays a text input');
    assert.ok(subdomain.includes('className="form-input"'), 'Subdomain styling stays');
    assert.ok(subdomain.includes('placeholder="e.g., Algebra"'), 'Subdomain placeholder stays');

    const description = textareaOf('value={formData.description}');
    assert.ok(
      description.includes('className="form-input min-h-[80px] resize-none"'),
      'Description styling stays',
    );
    assert.ok(
      description.includes('placeholder="Describe what this concept covers..."'),
      'Description placeholder stays',
    );

    const tags = inputOf('value={formData.tags}');
    assert.ok(tags.includes('type="text"'), 'Tags stays a text input');
    assert.ok(tags.includes('className="form-input"'), 'Tags styling stays');
    assert.ok(
      tags.includes('placeholder="e.g., algebra, equations, foundational"'),
      'Tags placeholder stays',
    );
  });

  it('does not replace the visible labels with aria-label or aria-labelledby', () => {
    for (const { key, value } of EXPECTED) {
      const field = fieldOf(key, value);
      assert.equal(field.includes('aria-label='), false, `${key} gains no aria-label`);
      assert.equal(field.includes('aria-labelledby='), false, `${key} gains no aria-labelledby`);
      assert.equal(field.includes('role='), false, `${key} gains no role`);
      assert.equal(field.includes('name='), false, `${key} gains no name`);
    }
  });

  it('leaves the three range sliders of the previous cycle untouched', () => {
    const sliders = inputTags.filter((tag) => tag.includes('type="range"'));
    assert.equal(sliders.length, 3, 'three range sliders stay');
    for (const tag of sliders) {
      assert.equal(count(tag, /aria-label=/g), 1, 'each slider keeps exactly one aria-label');
      assert.equal(tag.includes(' id='), false, 'no slider gains an id');
      assert.equal(tag.includes('htmlFor='), false, 'no slider gains htmlFor');
    }
    assert.ok(page.includes('aria-label="Difficulty (1-10)"'), 'Difficulty name stays');
    assert.ok(page.includes('aria-label="Cognitive load"'), 'Cognitive load name stays');
    assert.ok(page.includes('aria-label="Abstractness"'), 'Abstractness name stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /htmlFor=/g), 7, 'one filter label plus six field labels');
    assert.equal(count(page, / id=/g), 7, 'one filter id plus six field ids');
    assert.equal(count(page, /useId\(\)/g), 7, 'one filter id plus six field ids');
    assert.equal(count(page, /aria-label=/g), 7, 'four icon-only buttons and three sliders stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three sliders stay');
    assert.equal(count(page, /<input/g), 7, 'seven inputs stay');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button stays');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'the id, save and delete guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(readFileSync(file, 'utf8').includes('ids.conceptId'), false, `${file} gained form ids`);
    }
  });
});

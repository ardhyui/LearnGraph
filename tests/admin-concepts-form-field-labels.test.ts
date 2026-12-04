/**
 * The six Create/Update Concept form fields on `/admin/concepts` are wired to
 * their visible labels (`src/routes/admin/concepts.tsx`).
 *
 * Until the 2026-12-05 cycle the form's Concept ID, Name, Domain, Subdomain,
 * Description and Tags fields only had a sibling `<label
 * className="form-label">` with no `htmlFor`; the fields carried no `id`, so a
 * screen reader announced "edit text"/"combo box" without a name and clicking
 * a label did not focus its field (WCAG 1.3.1/4.1.2). Each field now gets a
 * generated id from one `const ids = { … }` block next to the existing filter
 * id, and every label points at it with `htmlFor={ids.x}` as its first
 * attribute while the field keeps `id={ids.x}` as its first attribute.
 *
 * This file locks the six matching label/field pairs, the single `useId`
 * block with exactly six calls after `filterSelectId`, the untouched core of
 * every field (`type`/`value`/`onChange`/`required`/`disabled`/`className`/
 * placeholder), the visible label texts including the `*` markers, the three
 * praised range sliders from PR #298, the filter select wiring, the file-wide
 * counts, and that no data path was added. The icon-only button names, the
 * focus pairs and the filter select label are locked separately by
 * `tests/admin-concepts-icon-button-aria.test.ts`,
 * `tests/admin-concepts-button-focus.test.ts` and
 * `tests/admin-concepts-domain-filter-label.test.ts`.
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

/** Every self-closing `<input … />` tag: four form text inputs plus three sliders. */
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

/** The text input anchored on its unique value binding. */
const textInput = (valueBinding: string) => {
  const hits = inputTags.filter((tag) => tag.includes(valueBinding));
  assert.equal(hits.length, 1, `the ${valueBinding} input appears once`);
  return hits[0];
};

/** The whole `<select …>…</select>` element of the form's Domain field. */
const domainSelect = (() => {
  const binding = page.indexOf('value={formData.domain}');
  const open = page.lastIndexOf('<select', binding);
  assert.ok(open >= 0, 'the form Domain select has an opening tag');
  const close = page.indexOf('</select>', open);
  assert.ok(close > open, 'the form Domain select is closed');
  return page.slice(open, close + '</select>'.length);
})();

/** The whole `<textarea … />` element of the Description field. */
const descriptionTextarea = (() => {
  const binding = page.indexOf('value={formData.description}');
  const open = page.lastIndexOf('<textarea', binding);
  assert.ok(open >= 0, 'the Description textarea has an opening tag');
  const end = page.indexOf('/>', open);
  assert.ok(end > open, 'the Description textarea is self-closing');
  return page.slice(open, end + 2);
})();

/** The six label/field pairs wired this cycle. */
const PAIRS = [
  {
    key: 'conceptId',
    label: '<label htmlFor={ids.conceptId} className="form-label">',
    field: textInput('value={formData.conceptId}'),
  },
  {
    key: 'name',
    label: '<label htmlFor={ids.name} className="form-label">',
    field: textInput('value={formData.name}'),
  },
  {
    key: 'domain',
    label: '<label htmlFor={ids.domain} className="form-label">',
    field: domainSelect,
  },
  {
    key: 'subdomain',
    label: '<label htmlFor={ids.subdomain} className="form-label">',
    field: textInput('value={formData.subdomain}'),
  },
  {
    key: 'description',
    label: '<label htmlFor={ids.description} className="form-label">',
    field: descriptionTextarea,
  },
  {
    key: 'tags',
    label: '<label htmlFor={ids.tags} className="form-label">',
    field: textInput('value={formData.tags}'),
  },
] as const;

describe('/admin/concepts: one ids block keeps the six form fields named', () => {
  it('imports useId and keeps the filter id declaration first', () => {
    assert.ok(
      page.includes("import { useState, useMemo, useId } from 'react';"),
      'useId is imported from react',
    );
    assert.equal(
      page.split('const filterSelectId = useId();').length - 1,
      1,
      'the filter id keeps its single call',
    );
    assert.ok(
      page.includes('<select\n                id={filterSelectId}'),
      'the filter select keeps its generated id',
    );
  });

  it('declares one ids object right after filterSelectId with six useId calls', () => {
    const block = page.match(/const ids = \{[\s\S]*?\n {2}\};/);
    assert.ok(block, 'the ids object is declared');
    const body = block[0];
    for (const key of ['conceptId', 'name', 'domain', 'subdomain', 'description', 'tags']) {
      assert.ok(body.includes(`${key}: useId(),`), `the ids object declares ${key}`);
    }
    assert.equal(count(body, /useId\(\)/g), 6, 'the ids object holds exactly six calls');
    assert.equal(page.split('useId()').length - 1, 7, 'the filter id plus six form-field ids');
    const filterAt = page.indexOf('const filterSelectId = useId();');
    const idsAt = page.indexOf('const ids = {');
    assert.ok(idsAt > filterAt, 'the ids object follows the filter id');
  });
});

describe('/admin/concepts: each visible label points at its field', () => {
  it('renders each label with its exact class first and its visible text', () => {
    const labels = [
      {
        tag: '<label htmlFor={ids.conceptId} className="form-label">',
        text: /Concept ID <span className="text-destructive">\*<\/span>/,
      },
      {
        tag: '<label htmlFor={ids.name} className="form-label">',
        text: /Name <span className="text-destructive">\*<\/span>/,
      },
      {
        tag: '<label htmlFor={ids.domain} className="form-label">',
        text: /Domain <span className="text-destructive">\*<\/span>/,
      },
      { tag: '<label htmlFor={ids.subdomain} className="form-label">', text: /Subdomain/ },
      { tag: '<label htmlFor={ids.description} className="form-label">', text: /Description/ },
      {
        tag: '<label htmlFor={ids.tags} className="form-label">',
        text: /Tags \(comma-separated\)/,
      },
    ];
    for (const { tag, text } of labels) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears exactly once`);
      assert.match(
        page.slice(page.indexOf(tag), page.indexOf('</label>', page.indexOf(tag))),
        text,
      );
    }
  });

  it('wires every field with the matching id as its first attribute', () => {
    for (const pair of PAIRS) {
      assert.match(
        pair.field,
        new RegExp(`^<(input|select|textarea)\\s+id=\\{ids\\.${pair.key}\\}`),
        `${pair.key}: id is the first field attribute`,
      );
      assert.equal(
        page.split(`id={ids.${pair.key}}`).length - 1,
        1,
        `${pair.key}: the field id binding appears exactly once`,
      );
      assert.equal(
        count(page, new RegExp(`htmlFor=\\{ids\\.${pair.key}\\}`, 'g')),
        1,
        `${pair.key}: exactly one label points at the field`,
      );
    }
    assert.equal(count(page, /htmlFor=\{ids\./g), 6, 'six form labels are wired');
    assert.equal(count(page, /id=\{ids\./g), 6, 'six form fields carry the matching id');
  });
});

describe('/admin/concepts: the six fields keep their behaviour', () => {
  it('keeps the Concept ID input core and its required marker', () => {
    const tag = PAIRS[0].field;
    assert.ok(tag.includes('type="text"'), 'type stays');
    assert.ok(tag.includes('value={formData.conceptId}'), 'value stays');
    assert.ok(
      tag.includes('onChange={(e) => setFormData({ ...formData, conceptId: e.target.value })}'),
      'handler stays',
    );
    assert.ok(tag.includes('disabled={!!editingConcept}'), 'disabled stays');
    assert.ok(tag.includes('required'), 'required stays');
    assert.ok(tag.includes('className="form-input disabled:opacity-50"'), 'class stays');
    assert.ok(tag.includes('placeholder="e.g., linear-equations"'), 'placeholder stays');
  });

  it('keeps the Name input core', () => {
    const tag = PAIRS[1].field;
    assert.ok(tag.includes('type="text"'), 'type stays');
    assert.ok(tag.includes('value={formData.name}'), 'value stays');
    assert.ok(
      tag.includes('onChange={(e) => setFormData({ ...formData, name: e.target.value })}'),
      'handler stays',
    );
    assert.ok(tag.includes('required'), 'required stays');
    assert.ok(tag.includes('className="form-input"'), 'class stays');
    assert.ok(tag.includes('placeholder="e.g., Linear Equations"'), 'placeholder stays');
  });

  it('keeps the Domain select core', () => {
    const tag = PAIRS[2].field;
    assert.ok(tag.includes('value={formData.domain}'), 'value stays');
    assert.ok(
      tag.includes('onChange={(e) => setFormData({ ...formData, domain: e.target.value })}'),
      'handler stays',
    );
    assert.ok(tag.includes('required'), 'required stays');
    assert.ok(tag.includes('className="form-input"'), 'class stays');
    assert.ok(tag.includes('{DOMAINS.map((d) => ('), 'domain options stay');
  });

  it('keeps the Subdomain input core', () => {
    const tag = PAIRS[3].field;
    assert.ok(tag.includes('type="text"'), 'type stays');
    assert.ok(tag.includes('value={formData.subdomain}'), 'value stays');
    assert.ok(
      tag.includes('onChange={(e) => setFormData({ ...formData, subdomain: e.target.value })}'),
      'handler stays',
    );
    assert.ok(tag.includes('className="form-input"'), 'class stays');
    assert.ok(tag.includes('placeholder="e.g., Algebra"'), 'placeholder stays');
  });

  it('keeps the Description textarea core', () => {
    const tag = PAIRS[4].field;
    assert.ok(tag.includes('value={formData.description}'), 'value stays');
    assert.ok(
      tag.includes('onChange={(e) => setFormData({ ...formData, description: e.target.value })}'),
      'handler stays',
    );
    assert.ok(tag.includes('className="form-input min-h-[80px] resize-none"'), 'class stays');
    assert.ok(
      tag.includes('placeholder="Describe what this concept covers..."'),
      'placeholder stays',
    );
  });

  it('keeps the Tags input core', () => {
    const tag = PAIRS[5].field;
    assert.ok(tag.includes('type="text"'), 'type stays');
    assert.ok(tag.includes('value={formData.tags}'), 'value stays');
    assert.ok(
      tag.includes('onChange={(e) => setFormData({ ...formData, tags: e.target.value })}'),
      'handler stays',
    );
    assert.ok(tag.includes('className="form-input"'), 'class stays');
    assert.ok(
      tag.includes('placeholder="e.g., algebra, equations, foundational"'),
      'placeholder stays',
    );
  });
});

describe('/admin/concepts: no extra naming and the sliders stay untouched', () => {
  it('adds no aria-label or aria-labelledby to the six wired fields', () => {
    for (const pair of PAIRS) {
      assert.equal(pair.field.includes('aria-label='), false, `${pair.key}: no aria-label`);
      assert.equal(
        pair.field.includes('aria-labelledby='),
        false,
        `${pair.key}: no aria-labelledby`,
      );
    }
  });

  it('keeps the three range sliders named by aria-label only', () => {
    const sliders = inputTags.filter((tag) => tag.includes('type="range"'));
    assert.equal(sliders.length, 3, 'exactly three range sliders');
    for (const tag of sliders) {
      assert.equal(count(tag, /aria-label=/g), 1, 'each slider keeps one aria-label');
      assert.equal(tag.includes('id='), false, 'no range slider gained an id');
      assert.equal(tag.includes('htmlFor='), false, 'no range slider gained an htmlFor');
    }
    assert.ok(
      sliders.some((tag) => tag.includes('aria-label="Difficulty (1-10)"')),
      'Difficulty keeps its name',
    );
    assert.ok(
      sliders.some((tag) => tag.includes('aria-label="Cognitive load"')),
      'Cognitive load keeps its name',
    );
    assert.ok(
      sliders.some((tag) => tag.includes('aria-label="Abstractness"')),
      'Abstractness keeps its name',
    );
  });

  it('keeps the filter select label and the filter logic', () => {
    assert.ok(page.includes('<label htmlFor={filterSelectId}'), 'the filter label stays');
    assert.ok(page.includes('id={filterSelectId}'), 'the filter select id stays');
    assert.ok(page.includes('const filteredConcepts = useMemo(() => {'), 'the filter logic stays');
  });
});

describe('/admin/concepts: counts and no data path', () => {
  it('matches the file-wide counts after the wiring', () => {
    assert.equal(count(page, /htmlFor=/g), 7, 'the filter label plus six form labels');
    assert.equal(count(page, / id=/g), 7, 'the filter select plus six form-field ids');
    assert.equal(count(page, /aria-label=/g), 7, 'four icon-only buttons plus three sliders');
    assert.equal(count(page, /useId\(\)/g), 7, 'the filter plus six form fields');
    assert.equal(count(page, /type="range"/g), 3, 'three sliders stay');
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
      const other = readFileSync(file, 'utf8');
      assert.equal(
        other.includes('admin-concepts-form-field-labels'),
        false,
        `${file} gained form ids`,
      );
      assert.equal(other.includes('conceptId: useId()'), false, `${file} gained the ids block`);
    }
  });
});

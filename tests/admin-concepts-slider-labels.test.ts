/**
 * The three concept-form range sliders on `/admin/concepts` have accessible
 * names (`src/routes/admin/concepts.tsx`).
 *
 * The Create/Update Concept form renders exactly three `<input
 * type="range">` elements in the `grid grid-cols-3` block: **Difficulty**,
 * **Cognitive Load** and **Abstractness**. Until the 2026-12-05 cycle they
 * relied on a sibling `<label className="form-label">` that is not wired to
 * them (no `htmlFor` on the label, no `id`/`aria-label` on the input), so a
 * screen reader announced only "slider" with no field name (WCAG 4.1.2).
 * Each slider now carries exactly one static `aria-label`:
 *
 * - difficulty:     `aria-label="Difficulty (1-10)"`
 * - cognitive load: `aria-label="Cognitive load"`
 * - abstractness:   `aria-label="Abstractness"`
 *
 * The labels sit between `onChange` and `className`, the house position for
 * input labels (the pattern of PR #297 on `/profile`). This file locks the
 * three tags with their exact texts, the untouched
 * `type`/`min`/`max`/`value`/`onChange`/`className` core, the fact that no
 * `htmlFor`, `aria-labelledby`, `id`, `role` or `name` was added to them,
 * that the form's four text inputs, the Domain select and the Description
 * textarea now carry their own generated ids and labels (wired by the next
 * cycle without aria-labels), the file-wide counts, and that no data path was
 * added. The icon-only button names and the filter select label are locked
 * separately by
 * `tests/admin-concepts-icon-button-aria.test.ts` and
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

/**
 * Every self-closing `<input … />` tag in the page: the four form text
 * inputs plus the three range sliders under test.
 */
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

/** The three range sliders, in document order (Difficulty, Load, Abstractness). */
const sliders = inputTags.filter((tag) => tag.includes('type="range"'));
const [difficultySlider, cognitiveLoadSlider, abstractnessSlider] = sliders;

/** The four form text inputs, anchored on their unique value bindings. */
const textInput = (valueBinding: string) => {
  const hits = inputTags.filter((tag) => tag.includes(valueBinding));
  assert.equal(hits.length, 1, `the ${valueBinding} input appears once`);
  return hits[0];
};

/** The whole `<select …>…</select>` element of the form's Domain field. */
const domainSelect = (() => {
  assert.equal(
    page.split('value={formData.domain}').length - 1,
    1,
    'the form Domain select value binding appears once',
  );
  const binding = page.indexOf('value={formData.domain}');
  const open = page.lastIndexOf('<select', binding);
  assert.ok(open >= 0, 'the form Domain select has an opening tag');
  const close = page.indexOf('</select>', open);
  assert.ok(close > open, 'the form Domain select is closed');
  return page.slice(open, close + '</select>'.length);
})();

/** The whole `<textarea … />` element of the Description field. */
const descriptionTextarea = (() => {
  assert.equal(
    page.split('value={formData.description}').length - 1,
    1,
    'the Description textarea value binding appears once',
  );
  const binding = page.indexOf('value={formData.description}');
  const open = page.lastIndexOf('<textarea', binding);
  assert.ok(open >= 0, 'the Description textarea has an opening tag');
  const end = page.indexOf('/>', open);
  assert.ok(end > open, 'the Description textarea is self-closing');
  return page.slice(open, end + 2);
})();

describe('/admin/concepts: the three form sliders have accessible names', () => {
  it('renders exactly seven inputs and three of them are range sliders', () => {
    assert.equal(inputTags.length, 7, 'the page renders exactly seven inputs');
    assert.equal(sliders.length, 3, 'exactly three of them are range sliders');
    assert.equal(count(page, /type="range"/g), 3, 'the file keeps exactly three range sliders');
  });

  it('names the Difficulty slider', () => {
    assert.equal(
      count(difficultySlider, /aria-label=/g),
      1,
      'the Difficulty slider carries exactly one aria-label',
    );
    assert.ok(
      difficultySlider.includes('aria-label="Difficulty (1-10)"'),
      'the Difficulty slider is named "Difficulty (1-10)"',
    );
    assert.equal(
      page.split('aria-label="Difficulty (1-10)"').length - 1,
      1,
      'the Difficulty label appears exactly once in the page',
    );
  });

  it('names the Cognitive Load slider', () => {
    assert.equal(
      count(cognitiveLoadSlider, /aria-label=/g),
      1,
      'the Cognitive Load slider carries exactly one aria-label',
    );
    assert.ok(
      cognitiveLoadSlider.includes('aria-label="Cognitive load"'),
      'the Cognitive Load slider is named "Cognitive load"',
    );
    assert.equal(
      page.split('aria-label="Cognitive load"').length - 1,
      1,
      'the Cognitive Load label appears exactly once in the page',
    );
  });

  it('names the Abstractness slider', () => {
    assert.equal(
      count(abstractnessSlider, /aria-label=/g),
      1,
      'the Abstractness slider carries exactly one aria-label',
    );
    assert.ok(
      abstractnessSlider.includes('aria-label="Abstractness"'),
      'the Abstractness slider is named "Abstractness"',
    );
    assert.equal(
      page.split('aria-label="Abstractness"').length - 1,
      1,
      'the Abstractness label appears exactly once in the page',
    );
  });

  it('places each label between onChange and className', () => {
    for (const tag of sliders) {
      assert.ok(
        tag.indexOf('aria-label=') > tag.indexOf('onChange='),
        'the label comes after the handler',
      );
      assert.ok(
        tag.indexOf('aria-label=') < tag.indexOf('className='),
        'the label comes before the class string',
      );
    }
  });
});

describe('/admin/concepts: the slider behaviour stays locked', () => {
  it('keeps the type, range and value of the Difficulty slider', () => {
    assert.ok(difficultySlider.includes('type="range"'), 'the type stays');
    assert.ok(difficultySlider.includes('min="1"'), 'the 1–10 minimum stays');
    assert.ok(difficultySlider.includes('max="10"'), 'the 1–10 maximum stays');
    assert.ok(difficultySlider.includes('value={formData.difficulty}'), 'the value stays');
    assert.ok(
      difficultySlider.includes(
        'setFormData({ ...formData, difficulty: parseInt(e.target.value) })',
      ),
      'the integer handler stays',
    );
    assert.ok(
      difficultySlider.includes('className="w-full accent-emerald-500"'),
      'the slider styling stays',
    );
  });

  it('keeps the type, range and value of the Cognitive Load slider', () => {
    assert.ok(cognitiveLoadSlider.includes('type="range"'), 'the type stays');
    assert.ok(cognitiveLoadSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(cognitiveLoadSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(
      cognitiveLoadSlider.includes('value={formData.cognitiveLoad * 100}'),
      'the 0–1 load mapped to 0–100 stays',
    );
    assert.ok(
      cognitiveLoadSlider.includes(
        'setFormData({ ...formData, cognitiveLoad: parseInt(e.target.value) / 100 })',
      ),
      'the divide-by-100 handler stays',
    );
    assert.ok(
      cognitiveLoadSlider.includes('className="w-full accent-emerald-500"'),
      'the slider styling stays',
    );
  });

  it('keeps the type, range and value of the Abstractness slider', () => {
    assert.ok(abstractnessSlider.includes('type="range"'), 'the type stays');
    assert.ok(abstractnessSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(abstractnessSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(
      abstractnessSlider.includes('value={formData.abstractness * 100}'),
      'the 0–1 abstractness mapped to 0–100 stays',
    );
    assert.ok(
      abstractnessSlider.includes(
        'setFormData({ ...formData, abstractness: parseInt(e.target.value) / 100 })',
      ),
      'the divide-by-100 handler stays',
    );
    assert.ok(
      abstractnessSlider.includes('className="w-full accent-emerald-500"'),
      'the slider styling stays',
    );
  });

  it('adds no other naming or wiring attribute to the sliders', () => {
    for (const tag of sliders) {
      assert.equal(tag.includes('htmlFor='), false, 'no htmlFor is added');
      assert.equal(tag.includes('aria-labelledby='), false, 'no aria-labelledby is added');
      assert.equal(tag.includes(' id='), false, 'no id is added');
      assert.equal(tag.includes('role='), false, 'no role is added');
      assert.equal(tag.includes('name='), false, 'no name is added');
      assert.equal(tag.includes('tabIndex'), false, 'no tab order change is added');
    }
  });

  it('keeps the visible labels and the form structure around the sliders', () => {
    assert.ok(page.includes("Difficulty (1-10):{' '}"), 'the visible Difficulty label stays');
    assert.ok(page.includes('Cognitive Load:{\' \'}'), 'the visible Cognitive Load label stays');
    assert.ok(page.includes('{formData.cognitiveLoad.toFixed(2)}'), 'the visible load value stays');
    assert.ok(page.includes('Abstractness:{\' \'}'), 'the visible Abstractness label stays');
    assert.ok(
      page.includes('{formData.abstractness.toFixed(2)}'),
      'the visible abstractness value stays',
    );
    assert.ok(page.includes('<div className="grid grid-cols-3 gap-4">'), 'the slider grid stays');
  });

  it('keeps the other form fields labelled by id without aria-labels', () => {
    for (const [binding, key] of [
      ['value={formData.conceptId}', 'conceptId'],
      ['value={formData.name}', 'name'],
      ['value={formData.subdomain}', 'subdomain'],
      ['value={formData.tags}', 'tags'],
    ] as const) {
      const tag = textInput(binding);
      assert.match(tag, new RegExp(`^<input\\s+id=\\{ids\\.${key}\\}`), `the ${key} input starts with its id`);
      assert.equal(tag.includes('aria-label='), false, `the ${key} input gained no aria-label`);
      assert.equal(
        tag.includes('aria-labelledby='),
        false,
        `the ${key} input gained no aria-labelledby`,
      );
    }
    assert.match(
      domainSelect,
      /^<select\s+id=\{ids\.domain\}/,
      'the form Domain select starts with its id',
    );
    assert.equal(domainSelect.includes('aria-label='), false, 'the form Domain select gained no label');
    assert.match(
      descriptionTextarea,
      /^<textarea\s+id=\{ids\.description\}/,
      'the Description textarea starts with its id',
    );
    assert.equal(
      descriptionTextarea.includes('aria-label='),
      false,
      'the Description textarea gained no label',
    );
    assert.equal(count(page, /htmlFor/g), 7, 'the filter label plus six form-field labels');
    assert.equal(count(page, / id=/g), 7, 'the filter select plus six form-field ids');
    assert.ok(page.includes('<label htmlFor={filterSelectId}'), 'the filter label keeps wiring the select');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-label=/g), 7, 'four old labels plus the three slider names');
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
      assert.equal(readFileSync(file, 'utf8').includes('aria-label'), false, `${file} gained slider labels`);
    }
  });
});

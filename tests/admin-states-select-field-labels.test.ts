/**
 * The five selects of `/admin/states` are wired to their visible labels
 * (`src/routes/admin/states.tsx`).
 *
 * The page renders five `<select>` elements: two toolbar filters (**Learner:**
 * and **Concept:**) and three form fields under **Track Knowledge State**
 * (**Learner**, **Concept**, **Bloom Level**). Until this cycle each one only
 * relied on a sibling `<label>` with no `htmlFor`, while the select had no
 * `id` — so a screen reader announced a nameless "combo box" and clicking the
 * visible label did not focus the select (WCAG 1.3.1/4.1.2).
 *
 * Each pair is now wired through one generated id:
 *
 * - the five `useId()` calls live in a single `const ids = { ... }` object right
 *   after the last state declaration,
 * - every label gains `htmlFor={ids.x}` as its first attribute before
 *   `className`,
 * - every select gains `id={ids.x}` as its first attribute before `value`.
 *
 * The mastery slider named by `aria-label="Mastery level"` in PR #303 stays
 * untouched, as do the select behaviour (`value`/`onChange`/`required`/
 * `className`/options), the visible label copy (including the `*` and the
 * colons), and the absent data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'states.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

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

const EXPECTED = [
  {
    key: 'filterLearner',
    value: 'value={filterUser}',
    label: '<label htmlFor={ids.filterLearner} className="text-sm text-muted-foreground">Learner:</label>',
  },
  {
    key: 'filterConcept',
    value: 'value={filterConcept}',
    label: '<label htmlFor={ids.filterConcept} className="text-sm text-muted-foreground">Concept:</label>',
  },
  {
    key: 'learner',
    value: 'value={formData.userId}',
    label: '<label htmlFor={ids.learner} className="form-label">',
  },
  {
    key: 'concept',
    value: 'value={formData.conceptId}',
    label: '<label htmlFor={ids.concept} className="form-label">',
  },
  {
    key: 'bloomLevel',
    value: 'value={formData.bloomLevel}',
    label: '<label htmlFor={ids.bloomLevel} className="form-label">Bloom Level</label>',
  },
] as const;

describe('/admin/states: the five selects are named by their visible labels', () => {
  it('wires each visible label to its select through the same generated id', () => {
    for (const { key, value, label } of EXPECTED) {
      assert.equal(page.split(label).length - 1, 1, `${key}: label carries htmlFor={ids.${key}} first`);
      const field = selectOf(value);
      assert.ok(
        new RegExp(`^<select\\s+id=\\{ids\\.${key}\\}`).test(field),
        `${key}: the select carries id={ids.${key}} as its first attribute`,
      );
      assert.equal(count(field, /id=\{ids\./g), 1, `${key}: the select has exactly one generated id`);
    }
  });

  it('keeps the visible labels, including the required asterisks and colons', () => {
    assert.ok(
      page.includes('<label htmlFor={ids.filterLearner} className="text-sm text-muted-foreground">Learner:</label>'),
      'the Learner: filter label stays',
    );
    assert.ok(
      page.includes('<label htmlFor={ids.filterConcept} className="text-sm text-muted-foreground">Concept:</label>'),
      'the Concept: filter label stays',
    );
    assert.ok(
      page.includes('Learner <span className="text-destructive">*</span>'),
      'the required Learner asterisk stays',
    );
    assert.ok(
      page.includes('Concept <span className="text-destructive">*</span>'),
      'the required Concept asterisk stays',
    );
    assert.ok(page.includes('Bloom Level</label>'), 'the Bloom Level copy stays');
    assert.equal(page.split('>Learner:</label>').length - 1, 1, 'the Learner: filter label appears once');
    assert.equal(page.split('>Concept:</label>').length - 1, 1, 'the Concept: filter label appears once');
  });

  it('declares the ids in one object right after the last state declaration', () => {
    assert.ok(
      page.includes("import { useState, useMemo, useEffect, useCallback, useId, useRef } from 'react';"),
      'useId is imported once from react',
    );
    assert.equal(count(page, /from 'react'/g), 1, 'there is a single react import');
    const lines = page.split('\n').filter((line) => line.includes('const ids = {'));
    assert.equal(lines.length, 1, 'the ids object is declared once');
    const idsLine = lines[0];
    assert.ok(idsLine, 'the ids object is declared');
    for (const { key } of EXPECTED) {
      assert.ok(idsLine.includes(`${key}: useId()`), `the ids object declares ${key}`);
    }
    assert.equal(count(idsLine, /useId\(\)/g), 5, 'the ids object holds exactly five useId calls');
    assert.ok(idsLine.trim().endsWith('};'), 'the ids object is a single-line object');
    const callAt = page.indexOf('const ids = {');
    const lastStateAt = page.indexOf("const [filterConcept, setFilterConcept] = useState('');");
    const useEffectAt = page.indexOf('useEffect(');
    assert.ok(lastStateAt >= 0 && callAt > lastStateAt, 'the ids object follows the last state declaration');
    assert.ok(callAt < useEffectAt, 'the ids object comes before the first effect');
  });
});

describe('/admin/states: select behaviour stays locked', () => {
  it('keeps the two toolbar filters', () => {
    const learner = selectOf('value={filterUser}');
    assert.ok(learner.includes('onChange={(e) => setFilterUser(e.target.value)}'), 'the learner filter handler stays');
    assert.ok(learner.includes('className="form-input py-2 min-w-[160px]"'), 'the learner filter styling stays');
    assert.ok(learner.includes('<option value="">All Learners</option>'), 'the all-learners option stays');

    const concept = selectOf('value={filterConcept}');
    assert.ok(concept.includes('onChange={(e) => setFilterConcept(e.target.value)}'), 'the concept filter handler stays');
    assert.ok(concept.includes('className="form-input py-2 min-w-[160px]"'), 'the concept filter styling stays');
    assert.ok(concept.includes('<option value="">All Concepts</option>'), 'the all-concepts option stays');
  });

  it('keeps the three form selects', () => {
    const learner = selectOf('value={formData.userId}');
    assert.ok(learner.includes('onChange={(e) => setFormData({ ...formData, userId: e.target.value })}'), 'the learner handler stays');
    assert.ok(learner.includes('required'), 'the learner select stays required');
    assert.ok(learner.includes('className="form-input"'), 'the learner styling stays');
    assert.ok(learner.includes('<option value="">Select learner...</option>'), 'the learner placeholder option stays');

    const concept = selectOf('value={formData.conceptId}');
    assert.ok(concept.includes('onChange={(e) => setFormData({ ...formData, conceptId: e.target.value })}'), 'the concept handler stays');
    assert.ok(concept.includes('required'), 'the concept select stays required');
    assert.ok(concept.includes('className="form-input"'), 'the concept styling stays');
    assert.ok(concept.includes('<option value="">Select concept...</option>'), 'the concept placeholder option stays');

    const bloom = selectOf('value={formData.bloomLevel}');
    assert.ok(bloom.includes('onChange={(e) => setFormData({ ...formData, bloomLevel: e.target.value })}'), 'the bloom handler stays');
    assert.ok(bloom.includes('className="form-input"'), 'the bloom styling stays');
    assert.ok(bloom.includes('{BLOOM_LEVELS.map((level) => ('), 'the bloom options stay');
    assert.equal(bloom.includes('required'), false, 'the bloom select stays optional');
  });

  it('does not replace the visible labels with aria-label or aria-labelledby', () => {
    for (const { key, value } of EXPECTED) {
      const field = selectOf(value);
      assert.equal(field.includes('aria-label='), false, `${key} gains no aria-label`);
      assert.equal(field.includes('aria-labelledby='), false, `${key} gains no aria-labelledby`);
      assert.equal(field.includes('role='), false, `${key} gains no role`);
      assert.equal(field.includes('name='), false, `${key} gains no name`);
      assert.equal(field.includes('tabIndex'), false, `${key} gains no tab order change`);
    }
  });

  it('leaves the mastery slider of PR #303 untouched', () => {
    const sliders = page.match(/<input[\s\S]*?\/>/g) ?? [];
    assert.equal(sliders.length, 1, 'the page renders exactly one input');
    const slider = sliders[0];
    assert.ok(slider.includes('type="range"'), 'the input stays a range slider');
    assert.ok(slider.includes('aria-label="Mastery level"'), 'the slider keeps its accessible name');
    assert.equal(slider.includes(' id='), false, 'the slider gains no id');
    assert.equal(slider.includes('htmlFor='), false, 'the slider gains no htmlFor');
    assert.ok(page.includes('Mastery Level: {formData.mastery}%'), 'the visible mastery label stays');
  });
});

describe('/admin/states: file-wide counts and no new data path', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /htmlFor=/g), 5, 'five labels point at their select');
    assert.equal(count(page, / id=/g), 6, 'five selects carry a generated id plus the range hint row');
    assert.equal(count(page, /useId/g), 6, 'one import plus five useId calls');
    assert.equal(count(page, /useId\(\)/g), 5, 'five useId calls live in the ids object');
    assert.equal(count(page, /aria-label=/g), 5, 'three icon-only buttons plus the slider and progressbar names stay');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /<input/g), 1, 'the single input stays');
    assert.equal(count(page, /<select/g), 5, 'the five selects stay');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'the single submit button stays');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'both status lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'all four guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('ids.filterLearner'),
        false,
        `${file} gained select ids`,
      );
    }
  });
});

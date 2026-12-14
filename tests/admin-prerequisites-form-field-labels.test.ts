/**
 * The three form fields of `/admin/prerequisites` are wired to their visible
 * labels (`src/routes/admin/prerequisites.tsx`).
 *
 * The **New Prerequisite** form renders three field controls — **From
 * (Prerequisite)** select, **To (Dependent)** select, and **Reason
 * (optional)** input — that until this cycle only relied on a sibling
 * `<label className="form-label">` with no `htmlFor`, while the control had
 * no `id`. A screen reader announced a nameless "combo box"/"edit text" and
 * clicking the visible label did not focus the field (WCAG 1.3.1/4.1.2).
 *
 * Each pair is now wired through one generated id:
 *
 * - the three `useId()` calls live in a single `const ids = { ... }` object
 *   right after the last state declaration (`deleting`), before
 *   `const loading`,
 * - every label gains `htmlFor={ids.x}` as its first attribute before
 *   `className`,
 * - every select/input gains `id={ids.x}` as its first attribute before
 *   `value`/`type`.
 *
 * The **Strength** radio group is named by its own visible `<legend>` inside a
 * `<fieldset>` (three `<label>`s wrapping `<input type="radio" name="strength"
 * className="sr-only">`). The field behaviour
 * (`type`/`value`/`onChange`/`required`/`className`/`placeholder`/options and
 * the To filter), the visible label copy (including the `*`), the "must be
 * learned before" summary, the buttons, the table and the absent new data
 * path stay untouched.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The whole `<select …>…</select>` or `<input … />` element bound to a given value. */
const fieldOf = (valueBinding: string, tag: 'select' | 'input') => {
  assert.equal(
    page.split(valueBinding).length - 1,
    1,
    `the ${valueBinding} ${tag} binding appears once`,
  );
  const binding = page.indexOf(valueBinding);
  const open = page.lastIndexOf(`<${tag}`, binding);
  assert.ok(open >= 0, `the ${valueBinding} ${tag} has an opening tag`);
  const close = tag === 'select' ? page.indexOf('</select>', open) : page.indexOf('/>', open);
  assert.ok(close > open, `the ${valueBinding} ${tag} is closed`);
  return page.slice(open, close + (tag === 'select' ? '</select>'.length : '/>'.length));
};

const EXPECTED = [
  {
    key: 'from',
    tag: 'select',
    value: 'value={formData.from}',
    label: '<label htmlFor={ids.from} className="form-label">',
  },
  {
    key: 'to',
    tag: 'select',
    value: 'value={formData.to}',
    label: '<label htmlFor={ids.to} className="form-label">',
  },
  {
    key: 'reason',
    tag: 'input',
    value: 'value={formData.reason}',
    label: '<label htmlFor={ids.reason} className="form-label">Reason (optional)</label>',
  },
] as const;

describe('/admin/prerequisites: the three form fields are named by their visible labels', () => {
  it('wires each visible label to its field through the same generated id', () => {
    for (const { key, tag, value, label } of EXPECTED) {
      assert.equal(page.split(label).length - 1, 1, `${key}: label carries htmlFor={ids.${key}} first`);
      const field = fieldOf(value, tag);
      assert.ok(
        new RegExp(`^<${tag}\\s+id=\\{ids\\.${key}\\}`).test(field),
        `${key}: the ${tag} carries id={ids.${key}} as its first attribute`,
      );
      assert.equal(count(field, /id=\{ids\./g), 1, `${key}: the ${tag} has exactly one generated id`);
    }
  });

  it('keeps the visible labels, including the asterisks', () => {
    assert.equal(
      page.split('From (Prerequisite) <span className="text-destructive">*</span>').length - 1,
      1,
      'the From (Prerequisite) copy and asterisk stay',
    );
    assert.equal(
      page.split('To (Dependent) <span className="text-destructive">*</span>').length - 1,
      1,
      'the To (Dependent) copy and asterisk stay',
    );
    assert.equal(
      page.split('Strength <span className="text-destructive">*</span>').length - 1,
      1,
      'the Strength group label and asterisk stay',
    );
    assert.equal(
      page.split('Reason (optional)</label>').length - 1,
      1,
      'the Reason (optional) copy stays',
    );
  });

  it('declares the ids in one object right after the last state declaration', () => {
    assert.ok(
      page.includes("import { useState, useId, useRef } from 'react';"),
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
    assert.equal(count(idsLine, /useId\(\)/g), 3, 'the ids object holds exactly three useId calls');
    assert.ok(idsLine.trim().endsWith('};'), 'the ids object is a single-line object');
    const callAt = page.indexOf('const ids = {');
    const lastStateAt = page.indexOf('const [deleting, setDeleting] = useState<string | null>(null);');
    const loadingAt = page.indexOf('const loading = dbLoading');
    const handlerAt = page.indexOf('async function handleSubmit(e: React.FormEvent) {');
    assert.ok(lastStateAt >= 0 && callAt > lastStateAt, 'the ids object follows the last state declaration');
    assert.ok(loadingAt > callAt, 'the ids object comes before the loading flag');
    assert.ok(handlerAt > callAt, 'the ids object comes before handleSubmit');
  });
});

describe('/admin/prerequisites: form field behaviour stays locked', () => {
  it('keeps the From (Prerequisite) select', () => {
    const field = fieldOf('value={formData.from}', 'select');
    assert.ok(
      field.includes('onChange={(e) => setFormData({ ...formData, from: e.target.value })}'),
      'the From handler stays',
    );
    assert.ok(field.includes('required'), 'the From select stays required');
    assert.ok(field.includes('className="form-input"'), 'the From styling stays');
    assert.ok(field.includes('<option value="">Select concept...</option>'), 'the From placeholder option stays');
    assert.ok(field.includes('concepts.map((c) => ('), 'the From options still list every concept');
    assert.ok(
      field.includes('<option key={c.conceptId} value={c.conceptId}>'),
      'the From option markup stays',
    );
  });

  it('keeps the To (Dependent) select', () => {
    const field = fieldOf('value={formData.to}', 'select');
    assert.ok(
      field.includes('onChange={(e) => setFormData({ ...formData, to: e.target.value })}'),
      'the To handler stays',
    );
    assert.ok(field.includes('required'), 'the To select stays required');
    assert.ok(field.includes('className="form-input"'), 'the To styling stays');
    assert.ok(field.includes('<option value="">Select concept...</option>'), 'the To placeholder option stays');
    assert.ok(
      field.includes('.filter((c) => c.conceptId !== formData.from)'),
      'the To options still exclude the From concept',
    );
    assert.ok(
      field.includes('<option key={c.conceptId} value={c.conceptId}>'),
      'the To option markup stays',
    );
  });

  it('keeps the Reason (optional) input', () => {
    const field = fieldOf('value={formData.reason}', 'input');
    assert.ok(field.includes('type="text"'), 'the Reason input stays a text input');
    assert.ok(
      field.includes('onChange={(e) => setFormData({ ...formData, reason: e.target.value })}'),
      'the Reason handler stays',
    );
    assert.ok(field.includes('className="form-input"'), 'the Reason styling stays');
    assert.ok(
      field.includes('placeholder="e.g., Needed for understanding variable manipulation"'),
      'the Reason placeholder stays',
    );
    assert.equal(field.includes('required'), false, 'the Reason input stays optional');
  });

  it('keeps the "must be learned before" summary', () => {
    assert.ok(page.includes('must be learned'), 'the summary copy stays');
    assert.ok(
      page.includes("formData.from ? getConceptName(formData.from) : '...'"),
      'the summary still names the From concept',
    );
    assert.ok(
      page.includes("formData.to ? getConceptName(formData.to) : '...'"),
      'the summary still names the To concept',
    );
  });

  it('does not replace the visible labels with aria-label or aria-labelledby', () => {
    for (const { key, tag, value } of EXPECTED) {
      const field = fieldOf(value, tag);
      assert.equal(field.includes('aria-label='), false, `${key} gains no aria-label`);
      assert.equal(field.includes('aria-labelledby='), false, `${key} gains no aria-labelledby`);
      assert.equal(field.includes('role='), false, `${key} gains no role`);
      assert.equal(field.includes('name='), false, `${key} gains no name`);
      assert.equal(field.includes('tabIndex'), false, `${key} gains no tab order change`);
    }
  });

  it('names the Strength radio group with its legend and keeps the implicit radios', () => {
    assert.equal(
      page.split('<label className="form-label">').length - 1,
      0,
      'no bare form-label group label is left',
    );
    assert.equal(
      page.split('<legend className="form-label">').length - 1,
      1,
      'the Strength group is named by its legend',
    );
    assert.equal(page.split('<fieldset>').length - 1, 1, 'the Strength group is a fieldset');
    const open = page.search(/<label\s+key=\{option\.value\}/);
    assert.ok(open >= 0, 'the radio label template stays');
    const close = page.indexOf('</label>', open);
    assert.ok(close > open, 'the radio label template closes');
    const radioLabel = page.slice(open, close + '</label>'.length);
    assert.equal(radioLabel.includes('htmlFor='), false, 'the radio labels keep their implicit wrap');
    assert.equal(count(radioLabel, / id=/g), 0, 'the radio input gains no id');
    assert.ok(radioLabel.includes('type="radio"'), 'the radio input stays a radio');
    assert.ok(radioLabel.includes('name="strength"'), 'the radio group name stays');
    assert.ok(radioLabel.includes('className="sr-only"'), 'the radio input stays visually hidden');
    assert.ok(
      radioLabel.includes('checked={formData.strength === option.value}'),
      'the radio checked binding stays',
    );
  });
});

describe('/admin/prerequisites: file-wide counts and no new data path', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /htmlFor=/g), 3, 'three labels point at their field');
    assert.equal(count(page, / id=/g), 3, 'three fields carry a generated id');
    assert.equal(count(page, /useId/g), 4, 'one import plus three useId calls');
    assert.equal(count(page, /useId\(\)/g), 3, 'three useId calls live in the ids object');
    assert.equal(count(page, /<label/g), 4, 'three field labels plus the radio template stay');
    assert.equal(count(page, /<legend/g), 1, 'the Strength group legend stays');
    assert.equal(count(page, /<fieldset/g), 1, 'the Strength group fieldset stays');
    assert.equal(count(page, /<input/g), 2, 'the reason input plus the radio input stay');
    assert.equal(count(page, /<select/g), 2, 'the two selects stay');
    assert.equal(count(page, /type="radio"/g), 1, 'the single radio input stays');
    assert.equal(count(page, /type="text"/g), 1, 'the single text input stays');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'the single submit button stays');
    assert.equal(count(page, /aria-busy/g), 2, 'the two busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two live regions stay');
    assert.equal(count(page, /disabled=/g), 5, 'the five disabled bindings stay');
    assert.equal(count(page, /aria-label=/g), 3, 'the three aria-labels stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('ids.from'),
        false,
        `${file} gained prerequisite field ids`,
      );
    }
  });
});

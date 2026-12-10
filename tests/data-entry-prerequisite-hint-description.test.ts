/**
 * The two hint lines of the prerequisite form are announced with their selects
 * (`/data-entry`).
 *
 * The "Add Prerequisite Edge" form renders a "From (Prerequisite)" select and a
 * "To (Dependent)" select, each followed by a visible hint that explains which
 * concept belongs in it ("The concept that should be learned FIRST", "The
 * concept that requires the prerequisite"). The paragraphs had no `id` and
 * nothing referenced them, so a screen reader entering either select heard the
 * label and options without the explanation (WCAG 1.3.1/3.3.2).
 *
 * This file locks the two static hint ids as the first attribute of their
 * paragraphs, the matching `aria-describedby` right after each select `id` and
 * before `required`, the untouched label/required/value/onChange/class wiring
 * and hint copy, the surrounding "leads to" block, the Strength fieldset and
 * the other fields, the file-wide counts, and that no data path was added. A
 * static id is enough because the form renders one pair of fields.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FROM_SELECT_ID = 'data-entry-prereq-from';
const TO_SELECT_ID = 'data-entry-prereq-to';
const FROM_HINT_ID = 'data-entry-prereq-from-hint';
const TO_HINT_ID = 'data-entry-prereq-to-hint';

const HINTS = [
  {
    name: 'From',
    selectId: FROM_SELECT_ID,
    hintId: FROM_HINT_ID,
    copy: 'The concept that should be learned FIRST',
    value: 'prereqForm.from',
  },
  {
    name: 'To',
    selectId: TO_SELECT_ID,
    hintId: TO_HINT_ID,
    copy: 'The concept that requires the prerequisite',
    value: 'prereqForm.to',
  },
] as const;

/** The whole select element whose static `id` is `selectId`. */
const selectElement = (selectId: string) => {
  const idAt = page.indexOf(`id="${selectId}"`);
  assert.ok(idAt > 0, `the ${selectId} select is rendered`);
  const open = page.lastIndexOf('<select', idAt);
  assert.ok(open > 0, `the ${selectId} select has an opening tag`);
  const close = page.indexOf('</select>', idAt);
  assert.ok(close > idAt, `the ${selectId} select closes`);
  return page.slice(open, close + '</select>'.length);
};

/** The hint paragraph whose static `id` is `hintId`. */
const hintParagraph = (hintId: string) => {
  const open = page.indexOf(`<p id="${hintId}"`);
  assert.ok(open > 0, `the ${hintId} paragraph is rendered`);
  const close = page.indexOf('</p>', open);
  assert.ok(close > open, `the ${hintId} paragraph closes`);
  return page.slice(open, close + '</p>'.length);
};

const FORM_OPEN = '<form onSubmit={handleAddPrerequisite} className="space-y-4">';
const formStart = page.indexOf(FORM_OPEN);
assert.ok(formStart > 0, 'the prerequisite form is rendered');
const formEnd = page.indexOf('</form>', formStart) + '</form>'.length;
const form = page.slice(formStart, formEnd);

describe('/data-entry prerequisite form: each hint paragraph carries a static id', () => {
  it('puts the id first on each hint paragraph, exactly once', () => {
    for (const hint of HINTS) {
      const paragraph = hintParagraph(hint.hintId);
      assert.ok(
        paragraph.startsWith(`<p id="${hint.hintId}" className="text-xs text-muted-foreground mt-1">`),
        `${hint.name}: the id is the first attribute`,
      );
      assert.equal(
        count(paragraph, new RegExp(`\\bid="${hint.hintId}"`, 'g')),
        1,
        `${hint.name}: the hint id appears once`,
      );
      assert.ok(paragraph.includes(hint.copy), `${hint.name}: the visible hint copy stays`);
      assert.equal(count(form, new RegExp(`id="${hint.hintId}"`, 'g')), 1, `${hint.name}: the form renders the hint once`);
    }
  });

  it('keeps the two hint copies intact and in place', () => {
    assert.equal(count(page, /The concept that should be learned FIRST/g), 1, 'the From hint copy stays once');
    assert.equal(count(page, /The concept that requires the prerequisite/g), 1, 'the To hint copy stays once');
    const fromAt = page.indexOf('The concept that should be learned FIRST');
    const toAt = page.indexOf('The concept that requires the prerequisite');
    assert.ok(fromAt > 0 && toAt > fromAt, 'the hints stay in form order');
  });
});

describe('/data-entry prerequisite form: each select is described by its hint', () => {
  it('carries one matching aria-describedby right after the id and before required', () => {
    for (const hint of HINTS) {
      const tag = selectElement(hint.selectId);
      assert.equal(count(tag, /aria-describedby=/g), 1, `${hint.name}: the select carries the reference once`);
      const idAt = tag.indexOf(`id="${hint.selectId}"`);
      const describedAt = tag.indexOf(`aria-describedby="${hint.hintId}"`);
      const requiredAt = tag.indexOf('required');
      assert.ok(idAt !== -1, `${hint.name}: the select id stays`);
      assert.ok(describedAt > idAt, `${hint.name}: the reference follows the id`);
      assert.equal(
        tag.slice(idAt + `id="${hint.selectId}"`.length, describedAt).trim(),
        '',
        `${hint.name}: nothing sits between the id and the reference`,
      );
      assert.ok(requiredAt > describedAt, `${hint.name}: the reference sits before required`);
    }
  });

  it('keeps the label, required, value, onChange and class wiring', () => {
    for (const hint of HINTS) {
      const tag = selectElement(hint.selectId);
      assert.ok(page.includes(`<label htmlFor="${hint.selectId}" className="form-label">`), `${hint.name}: the label stays paired`);
      assert.ok(tag.includes('required'), `${hint.name}: the required guard stays`);
      assert.ok(tag.includes(`value={${hint.value}}`), `${hint.name}: the value stays bound`);
      assert.ok(
        tag.includes(`onChange={(e) => setPrereqForm({ ...prereqForm, ${hint.value.slice('prereqForm.'.length)}: e.target.value })}`),
        `${hint.name}: the change handler stays bound`,
      );
      assert.ok(tag.includes('className="form-input"'), `${hint.name}: the class stays`);
    }
  });

  it('adds no aria-invalid or aria-labelledby to the selects', () => {
    for (const hint of HINTS) {
      const tag = selectElement(hint.selectId);
      assert.equal(count(tag, /aria-invalid=/g), 0, `${hint.name}: no invalid state is invented`);
      assert.equal(count(tag, /aria-labelledby=/g), 0, `${hint.name}: the visible label already names it`);
    }
  });
});

describe('/data-entry prerequisite form: the surrounding blocks stay unchanged', () => {
  it('keeps the "leads to" connector and the Strength fieldset', () => {
    assert.equal(count(form, /leads to/g), 1, 'the leads-to connector stays once');
    assert.ok(
      form.includes('<ChevronDown className="w-6 h-6 animate-bounce" aria-hidden="true" />'),
      'the connector icon stays decorative',
    );
    assert.ok(form.includes('<fieldset>\n                      <legend className="form-label">Strength</legend>'), 'the Strength fieldset stays');
    assert.ok(
      form.includes("(['required', 'recommended', 'helpful'] as const)"),
      'the three strength options stay',
    );
    assert.ok(form.includes('value={s}'), 'the strength options stay mapped');
    assert.ok(form.includes('checked={prereqForm.strength === s}'), 'the strength selection stays bound');
  });

  it('keeps the Reason field and the submit button untouched', () => {
    assert.ok(
      form.includes('<label htmlFor="data-entry-prereq-reason" className="form-label">Reason (optional)</label>'),
      'the Reason label stays',
    );
    assert.ok(
      form.includes('placeholder="Why is this prerequisite needed?"'),
      'the Reason placeholder stays',
    );
    assert.ok(form.includes('disabled={savingPrerequisite}'), 'the submit guard stays');
    assert.ok(form.includes('aria-busy={savingPrerequisite}'), 'the submit busy state stays');
    assert.ok(form.includes("'Adding the prerequisite…'"), 'the submit status copy stays');
  });

  it('introduces no new state or handler in the form', () => {
    assert.equal(count(form, /useState/g), 0, 'the form adds no state hook');
    assert.equal(count(form, /setPrereqForm/g), 4, 'the four existing prereqForm setters stay');
    assert.equal(count(form, /handleAddPrerequisite/g), 1, 'the one submit handler stays');
  });
});

describe('/data-entry prerequisite form: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 4, 'the psychometric description, the scale hints and the two prerequisite hints');
    assert.equal(count(page, /\bid=/g), 38, 'the static and templated ids plus the two hint ids');
    assert.equal(count(page, /id="data-entry-prereq/g), 5, 'the three prereq fields and the two hint paragraphs');
    assert.equal(count(page, /id="data-entry-/g), 34, 'the two hint paragraphs add two static ids');
    assert.equal(count(page, /<select/g), 13, 'the selects stay');
    assert.equal(count(page, /htmlFor/g), 27, 'the label pairings stay');
    assert.equal(count(page, /\bid="data-entry-prereq-from-hint"/g), 1, 'one From hint id');
    assert.equal(count(page, /\bid="data-entry-prereq-to-hint"/g), 1, 'one To hint id');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = readFileSync(file, 'utf8');
      assert.equal(other.includes(FROM_HINT_ID), false, `${file} gained the From hint id`);
      assert.equal(other.includes(TO_HINT_ID), false, `${file} gained the To hint id`);
    }
  });
});

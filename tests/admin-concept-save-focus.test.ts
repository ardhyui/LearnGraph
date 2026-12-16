/**
 * Saving the add/edit concept form on `/admin/concepts` returns keyboard focus
 * to the button that opened it (`src/routes/admin/concepts.tsx`).
 *
 * The form is closed on a successful save with `setShowForm(false)`, which
 * removes the focused submit button from the DOM and drops focus to `<body>`
 * (WCAG 2.4.3). The trigger that opened the form is already remembered in
 * `formTriggerRef` and still mounted, so the success path now moves focus back
 * to it through `requestAnimationFrame`, mirroring `closeForm()`. The error
 * path keeps its error and does not move focus. This file locks the success
 * focus call after the three resets, the untouched catch / openers / closer,
 * the buttons, form fields, sliders and filter, the file-wide counts, and that
 * no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'concepts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The body of a two-space-indented top-level function. */
const functionOf = (signature: string) => {
  const start = page.indexOf(signature);
  assert.ok(start >= 0, `the page defines ${signature}`);
  const end = page.indexOf('\n  }', start);
  assert.ok(end > start, `${signature} is closed`);
  return page.slice(start, end + '\n  }'.length);
};

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return page.slice(open, close + '</button>'.length);
};

const SUBMIT = functionOf('async function handleSubmit(e: React.FormEvent) {');
const NEW_OPENER = functionOf('function openNewForm(trigger: HTMLButtonElement) {');
const EDIT_OPENER = functionOf(
  'function openEditForm(concept: ConceptNode, trigger: HTMLButtonElement) {',
);
const CLOSER = functionOf('function closeForm() {');

const SUCCESS_FOCUS = '      requestAnimationFrame(() => formTriggerRef.current?.focus());';

describe('admin concepts save: success returns focus to the form trigger', () => {
  it('schedules focus on the remembered trigger after the three resets', () => {
    assert.ok(
      SUBMIT.includes(
        `      setShowForm(false);
      setEditingConcept(null);
      resetForm();
${SUCCESS_FOCUS}`,
      ),
      'the success block resets the form state and then restores focus',
    );
    assert.equal(count(SUBMIT, /formTriggerRef/g), 1, 'one focus return on save');
    assert.equal(count(SUBMIT, /formTriggerRef\.current\?\.focus\(\)/g), 1, 'the trigger is focused once');
    assert.ok(
      SUBMIT.indexOf('setShowForm(false);') < SUBMIT.indexOf('formTriggerRef.current?.focus()'),
      'the form is hidden before focus returns',
    );
    assert.ok(
      SUBMIT.indexOf('resetForm();') <
        SUBMIT.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());'),
      'focus moves after all three resets',
    );
    assert.ok(
      SUBMIT.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());') <
        SUBMIT.indexOf('} catch (err)'),
      'focus is scheduled in the success block before the catch',
    );
  });

  it('keeps the saving guard, save flow and catch path intact', () => {
    assert.match(
      SUBMIT,
      /async function handleSubmit\(e: React\.FormEvent\) \{\s*if \(saving\) return;\s*e\.preventDefault\(\);\s*setError\(''\);\s*setSaving\(true\);/,
      'the guard and entry flow stay',
    );
    const catchStart = SUBMIT.indexOf('} catch (err) {');
    assert.ok(catchStart > SUBMIT.indexOf(SUCCESS_FOCUS), 'the catch follows the success block');
    const CATCH = SUBMIT.slice(catchStart);
    assert.equal(CATCH.includes('requestAnimationFrame'), false, 'the catch does not schedule focus');
    assert.equal(CATCH.includes('formTriggerRef'), false, 'the catch does not touch the trigger');
    assert.equal(CATCH.includes('.focus('), false, 'the catch does not move focus');
    assert.ok(CATCH.includes("setError(err instanceof Error ? err.message : 'An error occurred');"), 'the error copy stays');
    assert.match(
      SUBMIT,
      /finally \{\s*setSaving\(false\);\s*\}/,
      'saving still clears in the existing finally',
    );
    assert.equal(count(SUBMIT, /finally \{/g), 1, 'no extra finally is added');
    assert.ok(SUBMIT.includes('if (editingConcept) {'), 'the edit branch stays');
    assert.ok(SUBMIT.includes('await updateConcept(conceptData);'), 'the update call stays');
    assert.ok(SUBMIT.includes('await createConcept(conceptData);'), 'the create call stays');
    assert.ok(SUBMIT.includes('conceptId: formData.conceptId,'), 'the concept id stays');
    assert.ok(SUBMIT.includes('difficulty: {'), 'the difficulty block stays');
    assert.equal(SUBMIT.includes('closeForm'), false, 'the success path does not reuse the closer');
  });
});

describe('admin concepts save: openers, closer and trigger declarations stay unchanged', () => {
  it('keeps the ref declarations and both openers', () => {
    assert.ok(
      page.includes('  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);'),
      'the form refs stay adjacent',
    );
    for (const body of [NEW_OPENER, EDIT_OPENER]) {
      assert.ok(
        body.endsWith(`    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`),
        'the opener remembers the trigger and focuses the heading',
      );
    }
    assert.ok(NEW_OPENER.includes('setEditingConcept(null);'), 'new clears edit state');
    assert.ok(NEW_OPENER.includes('resetForm();'), 'new resets the form');
    assert.ok(EDIT_OPENER.includes('conceptId: concept.conceptId,'), 'edit fills the id');
    assert.ok(EDIT_OPENER.includes('name: concept.name,'), 'edit fills the name');
    assert.ok(EDIT_OPENER.includes('concept.difficulty.absolute,'), 'edit fills the difficulty');
    assert.ok(EDIT_OPENER.includes('setEditingConcept(concept);'), 'edit keeps the edited concept');
  });

  it('keeps closeForm and its two buttons', () => {
    assert.ok(
      CLOSER.endsWith(`    setShowForm(false);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
  }`),
      'the closer still hides the form then focuses the trigger',
    );
    assert.equal(count(page, /onClick=\{closeForm\}/g), 2, 'the close and Cancel buttons still use the closer');
    assert.equal(count(page, /onClick=\{\(\) => setShowForm\(false\)\}/g), 0, 'no bare setter closes the form');
    const closeButton = buttonAt('aria-label="Close the form"');
    assert.ok(closeButton.includes('type="button"'), 'the X button stays a plain button');
    assert.ok(closeButton.includes('onClick={closeForm}'), 'the X button still returns focus');
    const cancelButton = buttonAt('Cancel');
    assert.ok(cancelButton.includes('type="button"'), 'Cancel stays a plain button');
    assert.ok(cancelButton.includes('onClick={closeForm}'), 'Cancel still returns focus');
  });

  it('keeps the two Add triggers and the Edit trigger', () => {
    assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both Add buttons pass their element');
    assert.equal(count(page, /onClick=\{\(e\) => openEditForm\(concept, e\.currentTarget\)\}/g), 1, 'Edit passes its element');
    assert.equal(page.includes('onClick={openNewForm}'), false, 'no trigger keeps the argument-less handler');
    assert.equal(page.includes('onClick={() => openEditForm('), false, 'Edit no longer drops its element');
    assert.equal(count(page, /Add Concept/g), 3, 'the two Add labels and the empty-state copy stay');
    const editButton = buttonAt('title="Edit"');
    assert.ok(editButton.includes('type="button"'), 'Edit stays a plain button');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');
  });
});

describe('admin concepts save: buttons, fields and surrounding markup stay', () => {
  it('keeps the Delete button and its title', () => {
    const deleteButton = buttonAt('title="Delete"');
    assert.ok(deleteButton.includes('type="button"'), 'Delete stays a plain button');
    assert.ok(deleteButton.includes('disabled={deleting !== null}'), 'Delete keeps its disabled guard');
    assert.ok(deleteButton.includes('aria-busy={deleting === concept.conceptId}'), 'Delete keeps its busy marker');
  });

  it('keeps the submit and Cancel buttons', () => {
    const submitButton = buttonAt('type="submit"');
    assert.ok(
      submitButton.includes(
        'className="btn btn-success flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'submit classes stay',
    );
    assert.ok(submitButton.includes('disabled={saving}'), 'submit disables while saving');
    assert.ok(submitButton.includes('aria-busy={saving}'), 'submit announces busy while saving');
    assert.ok(submitButton.includes("{editingConcept ? 'Update' : 'Create'}"), 'the Create/Update label stays');
    assert.ok(submitButton.includes('<Save'), 'the save icon stays');
    const cancelButton = buttonAt('Cancel');
    assert.ok(
      cancelButton.includes(
        'className="btn btn-secondary focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'Cancel classes stay',
    );
    assert.ok(cancelButton.includes('disabled={saving}'), 'Cancel stays disabled while saving');
    assert.equal(cancelButton.includes('aria-busy'), false, 'no aria-busy on Cancel');
    assert.equal(
      page.includes('className="btn btn-primary flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"'),
      true,
      'the toolbar Add button stays',
    );
  });

  it('keeps the form fields, sliders and domain filter', () => {
    assert.ok(page.includes('<form onSubmit={handleSubmit} className="space-y-5">'), 'the form still submits to handleSubmit');
    for (const key of ['conceptId', 'name', 'domain', 'subdomain', 'description', 'tags']) {
      assert.ok(page.includes(`value={formData.${key}}`), `the ${key} field stays`);
    }
    assert.ok(page.includes('disabled={!!editingConcept}'), 'the id input stays disabled while editing');
    assert.ok(page.includes('placeholder="e.g., linear-equations"'), 'the id placeholder stays');
    assert.ok(page.includes('placeholder="e.g., Linear Equations"'), 'the name placeholder stays');
    assert.equal(count(page, /type="range"/g), 3, 'the three difficulty sliders stay');
    assert.ok(page.includes('min="1"') && page.includes('max="10"'), 'the difficulty range stays');
    assert.equal(count(page, /accent-emerald-500/g), 3, 'each slider keeps its accent class');
    assert.ok(page.includes('const filterSelectId = useId();'), 'the filter id stays');
    assert.ok(
      page.includes('<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />'),
      'the filter icon stays',
    );
    assert.ok(page.includes('const filteredConcepts = useMemo(() => {'), 'the domain filter stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 5, 'banner dismiss, two openers, closer and save focus');
    assert.equal(count(page, /formTriggerRef/g), 5, 'declaration, two openers, closer focus and save focus');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 2, 'closer and save focus calls');
    assert.equal(count(page, /formHeadingRef/g), 4, 'declaration, two openers and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'the page heading and form heading are focusable');
    assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
    assert.equal(count(page, /focus-visible/g), 25, 'existing focus styles stay');
    assert.equal(count(page, /<button/g), 8, 'eight buttons stay');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button stays');
    assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'two live regions stay');
    assert.equal(count(page, /role=/g), 3, 'no roles are added');
    assert.equal(count(page, /useRef/g), 4, 'import plus three refs');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('admin-concept-save-focus'), false, `${file} gained save focus wiring`);
    }
  });
});

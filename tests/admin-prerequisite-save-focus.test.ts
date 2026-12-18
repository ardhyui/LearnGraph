/**
 * Saving the add prerequisite form on `/admin/prerequisites` returns keyboard
 * focus to the button that opened it (`src/routes/admin/prerequisites.tsx`).
 *
 * The form is closed on a successful save with `setShowForm(false)`, which
 * removes the focused submit button from the DOM and drops focus to `<body>`
 * (WCAG 2.4.3). The trigger that opened the form is already remembered in
 * `formTriggerRef` and still mounted, so the success path now moves focus back
 * to it through `requestAnimationFrame`, mirroring `closeForm()`. The error
 * path keeps its error and does not move focus. This file locks the success
 * focus call after the form reset, the untouched catch / opener / closer /
 * delete flow, the buttons, the form fields, the table, the file-wide counts,
 * and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx');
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
const OPENER = functionOf('function openNewForm(trigger: HTMLButtonElement) {');
const CLOSER = functionOf('function closeForm() {');
const DELETE = functionOf('async function handleDelete(from: string, to: string, button?: HTMLElement) {');

const SUCCESS_FOCUS = '      requestAnimationFrame(() => formTriggerRef.current?.focus());';

describe('admin prerequisites save: success returns focus to the form trigger', () => {
  it('schedules focus on the remembered trigger after the form reset', () => {
    assert.ok(
      SUBMIT.includes(
        `      setShowForm(false);
      setFormData({ from: '', to: '', strength: 'required', reason: '' });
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
      SUBMIT.indexOf("setFormData({ from: '', to: '', strength: 'required', reason: '' });") <
        SUBMIT.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());'),
      'focus moves after the form reset',
    );
    assert.ok(
      SUBMIT.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());') <
        SUBMIT.indexOf('} catch (err)'),
      'focus is scheduled in the success block before the catch',
    );
  });

  it('keeps the catch path and the save flow intact', () => {
    const catchStart = SUBMIT.indexOf('} catch (err) {');
    assert.ok(catchStart > SUBMIT.indexOf(SUCCESS_FOCUS), 'the catch follows the success block');
    const CATCH = SUBMIT.slice(catchStart);
    assert.equal(CATCH.includes('requestAnimationFrame'), false, 'the catch does not schedule focus');
    assert.equal(CATCH.includes('formTriggerRef'), false, 'the catch does not touch the trigger');
    assert.equal(CATCH.includes('.focus('), false, 'the catch does not move focus');
    assert.ok(CATCH.includes("setError(err instanceof Error ? err.message : 'An error occurred');"), 'the error copy stays');
    assert.ok(SUBMIT.includes('if (saving) return;'), 'the double-submit guard stays');
    assert.ok(SUBMIT.includes('if (formData.from === formData.to) {'), 'the self-prerequisite validation stays');
    assert.ok(
      SUBMIT.includes("setError('A concept cannot be a prerequisite of itself');"),
      'the validation copy stays',
    );
    assert.ok(SUBMIT.includes('await createEdge({'), 'the edge save call stays');
    assert.ok(SUBMIT.includes('reason: formData.reason || undefined,'), 'the optional reason stays');
    assert.ok(SUBMIT.includes('finally {\n      setSaving(false);\n    }'), 'setSaving(false) stays in finally');
    assert.equal(SUBMIT.includes('closeForm'), false, 'the success path does not reuse the closer');
  });
});

describe('admin prerequisites save: opener, closer and delete flow stay unchanged', () => {
  it('keeps the trigger ref declaration and the opener', () => {
    assert.ok(
      page.includes('  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);'),
      'the form refs stay adjacent',
    );
    assert.ok(
      OPENER.endsWith(`    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`),
      'the opener remembers the trigger and focuses the heading',
    );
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
    assert.ok(cancelButton.includes('disabled={saving}'), 'Cancel stays disabled while saving');
    assert.equal(cancelButton.includes('aria-busy'), false, 'Cancel stays without a busy marker');
  });

  it('keeps the row delete flow free of form focus wiring', () => {
    assert.equal(DELETE.includes('formTriggerRef'), false, 'the delete flow does not touch the trigger');
    assert.equal(DELETE.includes('requestAnimationFrame'), false, 'the delete flow schedules no focus');
    assert.ok(DELETE.includes("if (!confirm('Are you sure you want to delete this prerequisite?')) return;"), 'the confirm guard stays');
    assert.ok(DELETE.includes('rememberRowFocus(button)'), 'the row focus is still remembered');
    assert.ok(DELETE.includes('restoreRowFocus(focus);'), 'the row focus is still restored');
    assert.ok(DELETE.includes('finally {\n      setDeleting(null);\n    }'), 'setDeleting(null) stays in finally');
  });
});

describe('admin prerequisites save: buttons, fields and surrounding markup stay', () => {
  it('keeps both Add buttons and the row Delete button', () => {
    assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both Add buttons pass their element');
    assert.equal(count(page, /disabled=\{concepts\.length < 2\}/g), 2, 'both Add buttons keep the two-concept guard');
    assert.ok(page.includes('Add Prerequisite'), 'the Add label stays');
    const deleteButton = buttonAt('title="Delete"');
    assert.ok(deleteButton.includes('type="button"'), 'Delete stays a plain button');
    assert.ok(deleteButton.includes('disabled={deleting !== null}'), 'Delete keeps its disabled guard');
    assert.ok(deleteButton.includes('aria-busy={deleting === `${edge.from}:${edge.to}`}'), 'Delete keeps its busy marker');
    assert.ok(deleteButton.includes('onClick={(e) => handleDelete(edge.from, edge.to, e.currentTarget)}'), 'Delete keeps its handler');
  });

  it('keeps the submit button and its label', () => {
    const submitButton = buttonAt('type="submit"');
    assert.ok(submitButton.includes('className="btn btn-success flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"'), 'submit classes stay');
    assert.ok(submitButton.includes('disabled={saving}'), 'submit stays disabled while saving');
    assert.ok(submitButton.includes('aria-busy={saving}'), 'submit keeps its busy marker');
    assert.ok(submitButton.includes('<Save'), 'the save icon stays');
    assert.ok(submitButton.includes('Create'), 'the submit label stays');
    assert.ok(page.includes('className="btn btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-primary"'), 'the toolbar Add button stays');
  });

  it('keeps the form fields and the table', () => {
    assert.ok(page.includes('<label htmlFor={ids.from} className="form-label">'), 'the From label stays');
    assert.ok(page.includes('<label htmlFor={ids.to} className="form-label">'), 'the To label stays');
    assert.ok(page.includes('<label htmlFor={ids.reason} className="form-label">Reason (optional)</label>'), 'the Reason label stays');
    assert.ok(page.includes('value={formData.from}'), 'the From select stays');
    assert.ok(page.includes('value={formData.to}'), 'the To select stays');
    assert.ok(page.includes('value={formData.reason}'), 'the Reason input stays');
    assert.ok(page.includes('name="strength"'), 'the strength radio group stays');
    assert.ok(page.includes('<form onSubmit={handleSubmit} className="space-y-5">'), 'the form still submits to handleSubmit');
    assert.equal(count(page, /role="table"/g), 1, 'the table semantics stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 4, 'banner dismiss, opener, closer and save focus');
    assert.equal(count(page, /formTriggerRef/g), 4, 'declaration, opener, closer focus and save focus');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 2, 'closer and save focus calls');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, opener focus and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'the page heading and form heading are focusable');
    assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
    assert.equal(count(page, /focus-visible/g), 14, 'existing focus styles stay');
    assert.equal(count(page, /<button/g), 7, 'seven buttons stay');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button stays');
    assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
    assert.equal(count(page, /role=/g), 18, 'no roles are added');
    assert.equal(count(page, /aria-live/g), 2, 'two live regions stay');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(page, /useRef/g), 4, 'import plus three refs');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('admin-prerequisite-save-focus'), false, `${file} gained save focus wiring`);
    }
  });
});

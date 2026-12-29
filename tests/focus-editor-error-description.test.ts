/**
 * The subject-editor error is tied to its subject fieldset (`FocusEditor`).
 *
 * `src/components/FocusEditor.tsx` renders a visible `role="alert"` paragraph
 * below the subject fieldset. Before this change it had no `id`, and the
 * fieldset's `aria-describedby` pointed only at the hint paragraph, so when
 * saving failed ("Could not save your subjects: …") or loading failed
 * ("Could not load subjects. Please try again."), a screen-reader user who
 * returned to the subject checkboxes heard the hint but not the error sitting
 * under the fieldset (WCAG 3.3.1/3.3.3).
 *
 * The paragraph now carries `id="focus-editor-error"`, and the fieldset
 * references it conditionally through `aria-describedby` — the hint is always
 * announced, the error follows only while it is present.
 *
 * This file locks the error id as the paragraph's first attribute, the exact
 * conditional `aria-describedby` expression in its original position on the
 * fieldset, the untouched hint paragraph, heading, `SubjectChoices`, loading
 * line, two buttons and their busy wiring, the untouched handlers and copy,
 * the file-wide counts, and that no server function, RPC schema or migration
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const EDITOR_FILE = join(ROOT, 'src', 'components', 'FocusEditor.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const editor = source(EDITOR_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ERROR_ID = 'focus-editor-error';
const HINT_PARAGRAPH = '<p id={ids.hint} className="text-xs text-muted-foreground">';
const ERROR_OPEN =
  '<p id="focus-editor-error" role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">';
const FIELDSET_OPEN =
  '<fieldset aria-describedby={error ? `${ids.hint} focus-editor-error` : ids.hint} aria-invalid={error ? true : undefined} className="mt-1">';

/** The whole editor form, from `<form>` to its closing `</form>`. */
const formStart = editor.indexOf('<form');
assert.ok(formStart > 0, 'the focus editor form is rendered');
const formEnd = editor.indexOf('</form>', formStart) + '</form>'.length;
const form = editor.slice(formStart, formEnd);
assert.ok(form.includes('Save subjects'), 'the form holds the submit button');

/** The error paragraph, from its opening `<p>` to its closing `</p>`. */
const errorStart = editor.indexOf(ERROR_OPEN);
assert.ok(errorStart > 0, 'the editor error line is rendered');
const errorEnd = editor.indexOf('</p>', errorStart) + '</p>'.length;
const error = editor.slice(errorStart, errorEnd);

describe('FocusEditor: the error line carries a static id', () => {
  it('puts the id first on its paragraph, exactly once', () => {
    assert.equal(editor.split(ERROR_OPEN).length - 1, 1, 'the error paragraph matches exactly once');
    assert.equal(count(editor, new RegExp(ERROR_ID, 'g')), 2, 'one id and one fieldset reference');
    assert.equal(
      editor.indexOf(` id="${ERROR_ID}"`),
      editor.indexOf(ERROR_OPEN) + '<p'.length,
      'the id is the first attribute',
    );
    assert.ok(error.includes('{error}'), 'the paragraph still renders the error text');
    assert.ok(error.includes('role="alert"'), 'the alert role stays');
  });

  it('leaves the hint paragraph from the previous cycle untouched', () => {
    assert.equal(editor.split(HINT_PARAGRAPH).length - 1, 1, 'the hint paragraph matches exactly once');
    assert.ok(
      editor.includes(
        'Progress and “Learn next” follow these subjects. Reviews always include everything you have learned. Leave all\n          unticked to see every subject.',
      ),
      'the visible hint copy stays',
    );
  });
});

describe('FocusEditor: the fieldset is described by the hint and the error', () => {
  it('keeps the conditional reference right before its className', () => {
    assert.equal(editor.split(FIELDSET_OPEN).length - 1, 1, 'the fieldset opening tag matches exactly once');
    assert.ok(
      editor.indexOf(FIELDSET_OPEN) < editor.indexOf('<legend className="sr-only">'),
      'the conditional reference stays on the fieldset',
    );
    assert.equal(count(editor, /aria-describedby=/g), 1, 'the reference appears once in the component');
    assert.ok(
      FIELDSET_OPEN.indexOf('aria-describedby') < FIELDSET_OPEN.indexOf('className="mt-1"'),
      'the reference stays before the fieldset className',
    );
  });

  it('announces the hint always and the error only while present', () => {
    assert.equal(
      editor.split('${ids.hint} focus-editor-error').length - 1,
      1,
      'the error follows the hint when present',
    );
    assert.ok(FIELDSET_OPEN.includes(': ids.hint}'), 'the hint alone is used when idle');
    const expressionStart = FIELDSET_OPEN.indexOf('aria-describedby=');
    const expression = FIELDSET_OPEN.slice(expressionStart, FIELDSET_OPEN.indexOf(' aria-invalid'));
    assert.equal(expression.includes('undefined'), false, 'the hint is always announced, error or not');
  });

  it('adds one invalid line but no error-message channel on the fieldset', () => {
    assert.equal(count(FIELDSET_OPEN, /aria-invalid=\{error \? true : undefined\}/g), 1, 'the fieldset is marked invalid while the error is shown');
    assert.equal(FIELDSET_OPEN.includes('aria-errormessage'), false, 'no separate error-message channel is added');
    assert.equal(FIELDSET_OPEN.includes('aria-labelledby'), false, 'no extra heading is referenced');
    assert.equal(FIELDSET_OPEN.includes('role='), false, 'no role is added to the fieldset');
  });
});

describe('FocusEditor: heading, choices, buttons and flows stay locked', () => {
  it('keeps the heading, legend, hint and choices', () => {
    assert.ok(
      form.includes(
        '<h3 ref={headingRef} id={ids.heading} tabIndex={-1} className="text-sm font-semibold text-foreground focus:outline-none">',
      ),
      'the editor heading stays focusable and named',
    );
    assert.ok(form.includes('What should {learnerName}’s plan focus on?'), 'the heading copy stays');
    assert.ok(form.includes('<legend className="sr-only">Subjects</legend>'), 'the legend stays');
    assert.ok(form.includes(HINT_PARAGRAPH), 'the hint paragraph keeps its id and classes');
    assert.ok(
      form.includes('<SubjectChoices domains={domains} chosen={chosen} onToggle={toggle} disabled={saving} />'),
      'the choices stay disabled while saving',
    );
    assert.ok(form.includes('data-testid="focus-editor"'), 'the editor keeps its test id');
  });

  it('keeps the two buttons and their wiring', () => {
    assert.equal(count(form, /<button/g), 2, 'the form holds the submit and cancel buttons');
    assert.ok(form.includes('type="submit"') && form.includes('Save subjects'), 'the submit button stays');
    assert.ok(
      form.includes('disabled={saving || domains === null}') && form.includes('aria-busy={saving}'),
      'the submit busy wiring stays',
    );
    assert.ok(form.includes('type="button"') && form.includes('Cancel'), 'the cancel button stays');
    assert.ok(form.includes('disabled={saving}'), 'Cancel still disables while saving');
    assert.ok(
      form.includes('{saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'),
      'the submit spinner stays hidden and unchanged',
    );
  });

  it('keeps the loading line and the form branch', () => {
    assert.ok(
      form.includes('<p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground" role="status">'),
      'the loading status stays',
    );
    assert.ok(form.includes('Loading subjects…'), 'the loading copy stays');
    assert.ok(form.includes('No subjects yet — add concepts first.'), 'the empty copy stays');
    assert.ok(form.includes('{error && ('), 'the error branch stays');
    assert.ok(
      form.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the saving status line stays',
    );
  });

  it('keeps the save, toggle and escape flows intact', () => {
    assert.ok(editor.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(editor.includes('if (!db || saving || domains === null) return;'), 'the guard stays');
    assert.ok(editor.includes('if (sameSubjects(chosen, focus)) {'), 'the unchanged check stays');
    assert.ok(editor.includes('setSaving(true);'), 'saving still starts with the request');
    assert.ok(editor.includes('setError(null);'), 'the error still clears first');
    assert.ok(editor.includes('await db.getLearnerProfile(learnerId);'), 'the fresh profile read stays');
    assert.ok(
      editor.includes('await db.setLearnerProfile(learnerId, { tags: withFocus(profile.tags, chosen) });'),
      'the save call stays',
    );
    assert.ok(editor.includes('await onSaved(learnerId, chosen);'), 'the parent callback stays');
    assert.ok(editor.includes('setError(`Could not save your subjects:'), 'the save error copy stays');
    assert.ok(editor.includes('setError(\'Could not load subjects. Please try again.\');'), 'the load error copy stays');
    assert.ok(editor.includes('const toggle = (domain: string, on: boolean) =>'), 'toggle stays');
    assert.ok(editor.includes('const onKeyDown = (e: KeyboardEvent) => {'), 'onKeyDown stays');
    assert.ok(editor.includes("if (e.key === 'Escape' && !saving) {"), 'Escape still waits for saving');
  });

  it('adds no aria-label, extra aria-labelledby or aria-atomic', () => {
    assert.equal(count(editor, /aria-label=/g), 0, 'no aria-label is added');
    assert.equal(count(editor, /aria-labelledby=/g), 1, 'the form keeps its single heading label');
    assert.equal(count(editor, /aria-atomic=/g), 0, 'no aria-atomic is added');
  });
});

describe('FocusEditor: file-wide counts and no new data path', () => {
  it('matches the expected attribute counts', () => {
    assert.equal(count(editor, /aria-describedby/g), 1, 'only the fieldset reference');
    assert.equal(count(editor, new RegExp(ERROR_ID, 'g')), 2, 'one id and one reference');
    assert.equal(count(editor, /ids\.hint/g), 3, 'the hint id plus both branches');
    assert.equal(count(editor, / id="/g), 1, 'the single static error id');
    assert.equal(count(editor, / id=/g), 4, 'heading, hint, panel and the static error id');
    assert.equal(count(editor, /id=\{ids\./g), 2, 'the heading and hint ids stay');
    assert.equal(count(editor, /useId/g), 3, 'the two ids plus their import stay');
    assert.equal(count(editor, /<form/g), 1, 'one form');
    assert.equal(count(editor, /<input/g), 0, 'no text input is introduced');
    assert.equal(count(editor, /<button/g), 2, 'the two buttons stay');
    assert.equal(count(editor, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(editor, /type="button"/g), 1, 'one plain button');
    assert.equal(count(editor, /aria-busy/g), 1, 'the submit busy marker stays');
    assert.equal(count(editor, /aria-live/g), 1, 'the saving live region stays');
    assert.equal(count(editor, /disabled=/g), 3, 'the three disabled guards stay');
    assert.equal(count(editor, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(editor, /role="alert"/g), 1, 'the single error alert stays');
    assert.equal(count(editor, /role="status"/g), 2, 'the loading line and the saving line stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(editor), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(ERROR_ID), false, `${file} gained the editor error id`);
      assert.equal(other.includes('Could not load subjects. Please try again.'), false, `${file} gained the load copy`);
    }
  });
});

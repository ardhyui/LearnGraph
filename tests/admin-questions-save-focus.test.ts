/**
 * Saving the add/edit form on `/admin/questions` returns keyboard focus to
 * the button that opened it (`src/routes/admin/questions.tsx`).
 *
 * The form is closed on a successful save with `setDraft(null)`, which removes
 * the focused **Save question** button from the DOM and drops focus to
 * `<body>` (WCAG 2.4.3). The trigger that opened the form (toolbar **Add
 * question** or a row's pencil **Edit**) is already remembered in
 * `formTriggerRef` and still mounted, so the success path now moves focus back
 * to it through `requestAnimationFrame`, mirroring `closeForm()`. The error
 * path keeps its error and does not move focus. This file locks the success
 * focus call after the draft close and before the reload, the untouched
 * catch / validations / guard / AI-draft branch / opener / closer / edit, the
 * buttons, the form fields, the file-wide counts, and that no data path was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'questions.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The body of a two-space-indented page-local const arrow. */
const arrowOf = (signature: string) => {
  const start = page.indexOf(signature);
  assert.ok(start >= 0, `the page defines ${signature}`);
  const end = page.indexOf('\n  };', start);
  assert.ok(end > start, `${signature} is closed`);
  return page.slice(start, end + '\n  };'.length);
};

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(page.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const close = page.indexOf('>', page.indexOf('className=', open));
  return page.slice(open, close + 1);
};

const SUBMIT = arrowOf('const submit = async (e: FormEvent) => {');
const OPEN_FORM = arrowOf('const openForm = (next: Draft, trigger: HTMLButtonElement) => {');
const CLOSE_FORM = arrowOf('const closeForm = () => {');
const REMOVE = arrowOf('const remove = async (q: QuizQuestion, button?: HTMLElement) => {');

const SUCCESS_FOCUS = '      requestAnimationFrame(() => formTriggerRef.current?.focus());';

describe('admin questions save: success returns focus to the form trigger', () => {
  it('schedules focus on the remembered trigger after the draft closes', () => {
    assert.ok(
      SUBMIT.includes(
        `      setNotice(draft.id ? 'Question updated.' : 'Question added.');
      setDraft(null);
${SUCCESS_FOCUS}
      await load();`,
      ),
      'the success block closes the form, restores focus, then reloads',
    );
    assert.equal(count(SUBMIT, /formTriggerRef/g), 1, 'one focus return on save');
    assert.equal(count(SUBMIT, /formTriggerRef\.current\?\.focus\(\)/g), 1, 'the trigger is focused once');
    assert.ok(
      SUBMIT.indexOf('setDraft(null);') < SUBMIT.indexOf('formTriggerRef.current?.focus()'),
      'the form closes before focus returns',
    );
    assert.ok(
      SUBMIT.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());') < SUBMIT.indexOf('await load();'),
      'focus moves before the list reloads',
    );
    assert.ok(
      SUBMIT.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());') < SUBMIT.indexOf('} catch (err)'),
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
    assert.ok(
      CATCH.includes("setError(err instanceof Error ? err.message : 'Could not save the question.');"),
      'the error copy stays',
    );
    assert.ok(SUBMIT.includes('if (!draft || !conceptId || saving) return;'), 'the double-submit guard stays');
    assert.ok(SUBMIT.includes("return setError('Write the question first.');"), 'the prompt validation stays');
    assert.ok(
      SUBMIT.includes('return setError(`Give at least ${MIN_OPTIONS} options.`);'),
      'the option count validation stays',
    );
    assert.ok(
      SUBMIT.includes("return setError('Fill in or remove the empty options.');"),
      'the empty option validation stays',
    );
    assert.ok(SUBMIT.includes("return setError('Each option must be different.');"), 'the duplicate validation stays');
    assert.ok(
      SUBMIT.includes('await reviewQuestionDraft({ data: { draft: aiOriginal, decision: \'edited\', final } });'),
      'the edited AI draft branch stays',
    );
    assert.ok(SUBMIT.includes('setAiOriginal(null);'), 'the AI draft is still cleared after saving it');
    assert.ok(SUBMIT.includes('void loadAi();'), 'the AI counters still refresh');
    assert.ok(SUBMIT.includes('await saveQuizQuestion({'), 'the save call stays');
    assert.ok(SUBMIT.includes('await load();'), 'the list still reloads on success');
    assert.ok(SUBMIT.includes('finally {\n      setSaving(false);\n    }'), 'setSaving(false) stays in finally');
    assert.equal(SUBMIT.includes('closeForm'), false, 'the success path does not reuse the closer');
  });
});

describe('admin questions save: opener, closer and edit stay unchanged', () => {
  it('keeps the trigger ref declarations and openForm', () => {
    assert.ok(
      page.includes(
        '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);\n  const addButtonRef = useRef<HTMLButtonElement | null>(null);',
      ),
      'the form refs stay in order',
    );
    assert.ok(OPEN_FORM.includes('formTriggerRef.current = trigger;'), 'openForm stores the trigger');
    const store = OPEN_FORM.indexOf('formTriggerRef.current = trigger;');
    const draft = OPEN_FORM.indexOf('setDraft(next);');
    const clearError = OPEN_FORM.indexOf('setError(null);');
    const clearNotice = OPEN_FORM.indexOf('setNotice(null);');
    const focus = OPEN_FORM.indexOf('requestAnimationFrame(() => formHeadingRef.current?.focus());');
    assert.ok(store > 0 && draft > store, 'the trigger is stored before the draft is set');
    assert.ok(draft < clearError && clearError < clearNotice && clearNotice < focus, 'the old openForm body stays in order');
    assert.ok(
      OPEN_FORM.endsWith('requestAnimationFrame(() => formHeadingRef.current?.focus());\n  };'),
      'openForm still ends by focusing the heading',
    );
  });

  it('keeps edit forwarding the row and the trigger', () => {
    assert.ok(
      page.includes('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>\n    openForm('),
      'edit still forwards to openForm',
    );
    const editStart = page.indexOf('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>');
    const editEnd = page.indexOf('\n    );', editStart);
    assert.ok(editEnd > editStart, 'the edit call is closed');
    const edit = page.slice(editStart, editEnd + '\n    );'.length);
    assert.ok(edit.includes('id: q.id,'), 'edit keeps the row id');
    assert.ok(edit.includes('      trigger,'), 'edit still passes the trigger last');
  });

  it('keeps closeForm and the Cancel button', () => {
    assert.ok(CLOSE_FORM.includes('const trigger = formTriggerRef.current;'), 'closeForm still reads the trigger');
    assert.ok(CLOSE_FORM.includes('if (trigger?.isConnected) trigger.focus();'), 'closeForm focuses a mounted trigger');
    assert.ok(CLOSE_FORM.includes('else addButtonRef.current?.focus();'), 'closeForm still falls back to Add question');
    assert.ok(
      CLOSE_FORM.indexOf('setDraft(null);') < CLOSE_FORM.indexOf('requestAnimationFrame('),
      'the closer still closes the draft before focus returns',
    );
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
    assert.equal(count(page, /onClick=\{closeForm\}/g), 1, 'only Cancel uses the closer');
    const cancelButton = buttonAt('Cancel');
    assert.ok(cancelButton.includes('type="button"'), 'Cancel stays a plain button');
    assert.ok(cancelButton.includes('onClick={closeForm}'), 'Cancel still returns focus');
    assert.ok(cancelButton.includes('disabled={saving}'), 'Cancel stays disabled while saving');
    assert.ok(cancelButton.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
  });
});

describe('admin questions save: buttons, fields and surrounding markup stay', () => {
  it('keeps the Add question, Edit and Delete buttons', () => {
    assert.equal(
      count(page, /onClick=\{\(e\) => openForm\(\{ \.\.\.EMPTY_DRAFT, options: \[\.\.\.EMPTY_DRAFT\.options\] \}, e\.currentTarget\)\}/g),
      1,
      'one Add question trigger',
    );
    const addButton = buttonAt('Add question');
    assert.ok(addButton.includes('ref={addButtonRef}'), 'Add question keeps the fallback ref');
    assert.ok(addButton.includes('type="button"'), 'Add question stays a plain button');
    assert.ok(addButton.includes('className="btn btn-primary flex items-center gap-2"'), 'Add question keeps its classes');

    const editButton = buttonAt('aria-label={`Edit question ${n + 1}`}');
    assert.ok(editButton.includes('onClick={(e) => edit(q, e.currentTarget)}'), 'Edit passes its element to edit');
    assert.ok(editButton.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');

    const deleteButton = buttonAt('aria-label={`Delete question ${n + 1}`}');
    assert.ok(deleteButton.includes('type="button"'), 'Delete stays a plain button');
    assert.ok(deleteButton.includes('aria-label={`Delete question ${n + 1}`}'), 'Delete keeps its label');
    assert.ok(deleteButton.includes('disabled={deleting !== null}'), 'Delete keeps its disabled guard');
    assert.ok(deleteButton.includes('aria-busy={deleting === q.id}'), 'Delete keeps its busy marker');
  });

  it('keeps the submit button and its label', () => {
    const submitButton = buttonAt('Save question');
    assert.ok(submitButton.includes('type="submit"'), 'Save question stays the only submit');
    assert.ok(submitButton.includes('disabled={saving}'), 'Save question stays disabled while saving');
    assert.ok(submitButton.includes('aria-busy={saving}'), 'Save question keeps its busy marker');
    assert.ok(
      submitButton.includes('className="btn btn-primary flex items-center gap-2 disabled:opacity-60"'),
      'Save question keeps its classes',
    );
    assert.ok(
      page.includes(
        '{saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}',
      ),
      'the spinner and save icon stay',
    );
  });

  it('keeps the form fields and the delete flow', () => {
    assert.ok(page.includes('<form onSubmit={submit}'), 'the form still submits to submit');
    assert.ok(page.includes('aria-labelledby={ids.form}'), 'the form keeps its heading label');
    assert.ok(page.includes('ref={formHeadingRef}'), 'the heading still receives focus');
    for (const fieldId of ['prompt', 'explanation']) {
      assert.ok(page.includes(`htmlFor={ids.${fieldId}}`), `the ${fieldId} label stays`);
    }
    assert.ok(page.includes('<legend className="mb-1 text-sm font-medium text-foreground">Options — pick the correct one</legend>'), 'the options fieldset stays');
    assert.ok(REMOVE.includes('if (!confirm(`Delete this question?\\n\\n${q.prompt}`)) return;'), 'the delete confirmation stays');
    assert.ok(REMOVE.includes('rememberRowFocus(button)'), 'the row focus is still remembered');
    assert.ok(REMOVE.includes('restoreRowFocus(focus);'), 'the row focus is still restored');
    assert.equal(REMOVE.includes('formTriggerRef'), false, 'the delete path does not touch the trigger');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 3, 'openForm, closeForm and save focus');
    assert.equal(count(page, /formTriggerRef/g), 4, 'declaration, openForm store, closeForm read and save focus');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 1, 'the save focus call; closeForm keeps its isConnected pattern');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /addButtonRef/g), 3, 'declaration, Add ref and closeForm fallback');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /focus:outline-none/g), 2, 'the field constant and the form heading keep their outline pairs');
    assert.equal(count(page, /focus-visible/g), 10, 'existing focus styles stay');
    assert.equal(count(page, /<button/g), 7, 'Remove option, Add option, Add question, Save, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save question and per-row Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /aria-live/g), 3, 'the three live regions stay');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(page, /useRef/g), 4, 'import plus three refs');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('admin-questions-save-focus'), false, `${file} gained save focus wiring`);
    }
  });
});

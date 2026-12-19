/**
 * Closing the add/edit form on `/admin/questions` returns keyboard focus to
 * the button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still ran an inline handler calling `setDraft(null)` directly and
 * the three openers (**Add question** in the toolbar, the per-row pencil
 * **Edit**, and **Edit first** in the AI drafts panel) were not remembered, so
 * the form card (holding focus) left the DOM and focus fell to `<body>` (WCAG
 * 2.4.3). Because the Add and AI triggers can be detached by the time the form
 * closes, closing falls back to the freshly mounted **Add question** button.
 *
 * This file locks the trigger refs declared after the heading ref, `openForm`
 * saving the trigger before moving focus to the heading, `edit` receiving the
 * trigger as its last argument and forwarding it, `closeForm` preserving the
 * AI-draft discard then closing the draft and focusing the remembered trigger
 * (or the Add fallback), the three openers passing `e.currentTarget`,
 * **Cancel** wired to `closeForm`, the save success path closing the draft
 * then returning focus to the trigger (locked in detail in
 * `tests/admin-questions-save-focus.test.ts`), the untouched `setDraft(null)`
 * paths on the concept select and row deletion, the file-wide counts of both
 * files, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'questions.tsx');
const DRAFTS_FILE = join(ROOT, 'src', 'components', 'AiQuestionDrafts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);
const drafts = source(DRAFTS_FILE);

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
const buttonAt = (text: string, anchor: string) => {
  const anchorIdx = text.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = text.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(text.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const close = text.indexOf('>', text.indexOf('className=', open));
  return text.slice(open, close + 1);
};

const OPEN_FORM = arrowOf('const openForm = (next: Draft, trigger: HTMLButtonElement) => {');
const CLOSE_FORM = arrowOf('const closeForm = () => {');
const SUBMIT = arrowOf('const submit = async (e: FormEvent) => {');
const REMOVE = arrowOf('const remove = async (q: QuizQuestion, button?: HTMLElement) => {');

describe('admin questions form: closing it returns focus to the trigger', () => {
  it('declares the trigger refs right after the heading ref', () => {
    assert.ok(
      page.includes(
        '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);\n  const addButtonRef = useRef<HTMLButtonElement | null>(null);',
      ),
      'the trigger refs sit directly after the heading ref in order',
    );
    assert.equal(
      count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/),
      1,
      'one trigger ref',
    );
    assert.equal(count(page, /const addButtonRef = useRef<HTMLButtonElement \| null>\(null\);/), 1, 'one Add fallback ref');
    assert.equal(count(page, /formTriggerRef/g), 4, 'declaration, openForm store, closeForm read and save focus');
    assert.equal(count(page, /addButtonRef/g), 3, 'declaration, Add ref and closeForm fallback');
  });

  it('openForm remembers the trigger before moving focus to the heading', () => {
    assert.ok(OPEN_FORM.includes('formTriggerRef.current = trigger;'), 'openForm stores the trigger');
    const store = OPEN_FORM.indexOf('formTriggerRef.current = trigger;');
    const draft = OPEN_FORM.indexOf('setDraft(next);');
    const clearError = OPEN_FORM.indexOf('setError(null);');
    const clearNotice = OPEN_FORM.indexOf('setNotice(null);');
    const focus = OPEN_FORM.indexOf('requestAnimationFrame(() => formHeadingRef.current?.focus());');
    assert.ok(store > 0 && draft > store, 'the trigger is stored before the draft is set');
    assert.ok(draft < clearError && clearError < clearNotice && clearNotice < focus, 'the old openForm body stays in order');
    assert.ok(OPEN_FORM.endsWith('requestAnimationFrame(() => formHeadingRef.current?.focus());\n  };'), 'openForm still ends by focusing the heading');
  });

  it('edit receives the trigger as its last argument and forwards it to openForm', () => {
    assert.ok(
      page.includes('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>'),
      'edit accepts the trigger as its last parameter',
    );
    const editStart = page.indexOf('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>');
    const editEnd = page.indexOf('\n    );', editStart);
    assert.ok(editEnd > editStart, 'the edit call is closed');
    const edit = page.slice(editStart, editEnd + '\n    );'.length);
    for (const line of [
      'openForm(',
      'prompt: q.prompt,',
      'options: [...q.options],',
      'correct: Math.max(0, q.options.indexOf(q.answer)),',
      'explanation: q.explanation,',
      'trigger,',
    ]) {
      assert.ok(edit.includes(line), `edit keeps ${line}`);
    }
    assert.equal(count(page, /const edit = /g), 1, 'one edit helper');
  });

  it('closeForm discards an opened AI draft, closes, then focuses the trigger or Add fallback', () => {
    assert.ok(CLOSE_FORM.includes('const trigger = formTriggerRef.current;'), 'closeForm reads the remembered trigger');
    assert.ok(
      CLOSE_FORM.includes("reviewQuestionDraft({ data: { draft: aiOriginal, decision: 'discarded' } }).then(loadAi, () => {})"),
      'closeForm still discards an opened AI draft',
    );
    assert.ok(CLOSE_FORM.includes('setAiOriginal(null);'), 'closeForm still clears the AI draft');
    assert.ok(CLOSE_FORM.includes('setDraft(null);'), 'closeForm closes the draft');
    assert.ok(CLOSE_FORM.includes('if (trigger?.isConnected) trigger.focus();'), 'closeForm focuses a still-mounted trigger');
    assert.ok(CLOSE_FORM.includes('else addButtonRef.current?.focus();'), 'closeForm falls back to Add question');
    assert.ok(
      CLOSE_FORM.indexOf('setDraft(null);') < CLOSE_FORM.indexOf('requestAnimationFrame('),
      'the draft closes before focus returns',
    );
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
    assert.equal(count(page, /requestAnimationFrame/g), 3, 'openForm, closeForm and the save focus');
  });

  it('Add question and the per-row Edit button pass their own element', () => {
    const add = buttonAt(page, 'Add question');
    assert.ok(
      add.includes('ref={addButtonRef}'),
      'Add question keeps the fallback ref',
    );
    assert.ok(
      add.includes('onClick={(e) => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] }, e.currentTarget)}'),
      'Add question passes its element to openForm',
    );
    assert.equal(add.includes('onClick={() => openForm('), false, 'Add question no longer drops its element');
    assert.equal(count(page, /onClick=\{\(e\) => openForm\(\{ \.\.\.EMPTY_DRAFT, options: \[\.\.\.EMPTY_DRAFT\.options\] \}, e\.currentTarget\)\}/g), 1, 'one Add question trigger');

    const editButton = buttonAt(page, 'aria-label={`Edit question ${n + 1}`}');
    assert.ok(editButton.includes('onClick={(e) => edit(q, e.currentTarget)}'), 'Edit passes its element to edit');
    assert.equal(count(page, /onClick=\{\(e\) => edit\(q, e\.currentTarget\)\}/g), 1, 'one row Edit trigger');
    assert.equal(count(page, /onClick=\{\(\) => edit\(q\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(editButton.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');
    assert.equal(count(page, /openForm/g), 4, 'declaration, edit, AI panel and Add question');
    assert.equal(count(page, /edit\b/g), 2, 'declaration and Edit trigger');
  });

  it('Cancel uses closeForm instead of a bare setter', () => {
    const cancel = buttonAt(page, 'Cancel');
    assert.ok(cancel.includes('onClick={closeForm}'), 'Cancel returns focus');
    assert.ok(cancel.includes('disabled={saving}'), 'Cancel still disables while saving');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
    assert.equal(cancel.includes('aria-busy'), false, 'Cancel gains no aria-busy');
    assert.equal(count(page, /onClick=\{closeForm\}/g), 1, 'only Cancel uses closeForm');
    assert.equal(count(page, /onClick=\{\(\) => setDraft\(null\)\}/g), 0, 'no bare setter closes the form');
  });

  it('keeps setDraft(null) with exactly one focus return on success, none on select and delete', () => {
    assert.ok(SUBMIT.includes('setDraft(null);'), 'the form still closes on success');
    assert.equal(count(SUBMIT, /formTriggerRef/g), 1, 'the success path adds exactly one focus move');
    assert.ok(
      SUBMIT.indexOf('setDraft(null);') < SUBMIT.indexOf('formTriggerRef.current?.focus()'),
      'the draft closes before focus returns on save',
    );
    assert.equal(SUBMIT.includes('closeForm'), false, 'the success path does not use the closer');

    const selectStart = page.indexOf('<select\n              id={ids.concept}');
    assert.ok(selectStart > 0, 'the concept select stays');
    const selectEnd = page.indexOf('</select>', selectStart);
    const select = page.slice(selectStart, selectEnd);
    assert.ok(select.includes('setDraft(null);'), 'changing concept still closes the form');
    assert.equal(select.includes('formTriggerRef'), false, 'changing concept adds no focus move');
    assert.equal(select.includes('closeForm'), false, 'changing concept does not use the closer');

    assert.ok(REMOVE.includes('if (draft?.id === q.id) setDraft(null);'), 'deleting the open draft still closes it');
    assert.equal(REMOVE.includes('formTriggerRef'), false, 'the delete path adds no focus move');
    assert.equal(REMOVE.includes('closeForm'), false, 'the delete path does not use the closer');
  });

  it('keeps form/answer counts and surrounding structure', () => {
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /<button/g), 7, 'Remove option, Add option, Add question, Save, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save question and per-row Delete');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 10, 'the existing focus pairs stay');
    assert.equal(count(page, /setDraft\(null\)/g), 4, 'closeForm, submit success, concept select and remove');
  });
});

describe('AiQuestionDrafts: Edit first hands its trigger to the page', () => {
  it('accepts a trigger in onEdit and forwards it from edit', () => {
    assert.ok(
      drafts.includes('onEdit: (draft: QuestionInput, trigger: HTMLButtonElement) => void;'),
      'onEdit prop type accepts the trigger',
    );
    assert.ok(
      drafts.includes('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {'),
      'edit accepts the trigger',
    );
    assert.ok(drafts.includes('onEdit(d, trigger);'), 'edit forwards the trigger');
    assert.equal(drafts.includes('onEdit(d);'), false, 'edit no longer drops the trigger');
  });

  it('keeps the Edit first button wired to its own element', () => {
    const editFirst = buttonAt(drafts, 'Edit first');
    assert.ok(editFirst.includes('onClick={(e) => edit(d, e.currentTarget)}'), 'Edit first passes its element');
    assert.equal(editFirst.includes('onClick={() => edit(d)}'), false, 'Edit first no longer drops its element');
    assert.equal(drafts.includes('onClick={() => edit(d)}'), false, 'no bare Edit first handler remains');
    assert.equal(count(drafts, /<button/g), 4, 'Draft 4 questions, Approve, Edit first and Discard');
    assert.equal(count(drafts, /type="button"/g), 4, 'all four stay plain buttons');
    assert.equal(count(drafts, /focus-visible/g), 8, 'the existing focus pairs stay');
    assert.equal(count(drafts, /onEdit/g), 3, 'prop type, destructure and call');
    assert.equal(count(drafts, /edit\b/g), 2, 'declaration and Edit first');
  });

  it('keeps the page prop forwarding the trigger to openForm', () => {
    assert.ok(page.includes('onEdit={(d, trigger) => {'), 'the AI panel callback accepts the trigger');
    assert.ok(page.includes('setAiOriginal(d);'), 'the AI draft is still remembered');
    assert.ok(
      page.includes(
        "openForm({\n                        prompt: d.prompt,\n                        options: [...d.options],\n                        correct: Math.max(0, d.options.indexOf(d.answer)),\n                        explanation: d.explanation ?? '',\n                      }, trigger);",
      ),
      'the AI panel forwards the trigger to openForm',
    );
  });
});

describe('admin questions form: no new data path', () => {
  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'the page adds no data path');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(drafts), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('admin-questions-form-close-focus'), false, `${file} gained form focus wiring`);
    }
  });
});

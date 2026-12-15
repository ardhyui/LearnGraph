/**
 * Closing the add/edit form on `/admin/questions` returns keyboard focus to
 * the button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still ran an inline handler that called `setDraft(null)` directly
 * and the three triggers — the toolbar **Add question** button, each row's
 * pencil **Edit** button and the AI panel's **Edit first** button — were not
 * remembered, so the card (holding focus) left the DOM and focus fell to
 * `<body>` (WCAG 2.4.3). Add question is hidden while the draft is open and
 * the AI draft card is removed once edited, so their element may already be
 * detached when the form closes; the closer falls back to the freshly mounted
 * **Add question** button.
 *
 * This file locks the trigger refs declared after the heading ref, `openForm`
 * saving the trigger before moving focus to the heading, `edit` receiving the
 * trigger as its last argument and forwarding it, `closeForm` keeping the AI
 * discard behaviour and closing the draft before focusing the remembered
 * trigger with the `addButtonRef` fallback, the three triggers passing
 * `e.currentTarget` (including `Edit first` in `AiQuestionDrafts`), **Cancel**
 * wired to `closeForm`, the untouched `setDraft(null)` paths on save success,
 * the concept select and row deletion, the file-wide counts, and that no data
 * path was added.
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
const arrowOf = (text: string, signature: string) => {
  const start = text.indexOf(signature);
  assert.ok(start >= 0, `the page defines ${signature}`);
  const end = text.indexOf('\n  };', start);
  assert.ok(end > start, `${signature} is closed`);
  return text.slice(start, end + '\n  };'.length);
};

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (text: string, anchor: string) => {
  const anchorIdx = text.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = text.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, `the anchor "${anchor}" has a button opening tag`);
  assert.equal(text.slice(open, anchorIdx).includes('</button>'), false, `the anchor "${anchor}" is inside its button`);
  const close = text.indexOf('>', text.indexOf('className=', open));
  return text.slice(open, close + 1);
};

const OPEN_FORM = arrowOf(page, 'const openForm = (next: Draft, trigger: HTMLButtonElement) => {');
const CLOSE_FORM = arrowOf(page, 'const closeForm = () => {');
const SUBMIT = arrowOf(page, 'const submit = async (e: FormEvent) => {');
const REMOVE = arrowOf(page, 'const remove = async (q: QuizQuestion, button?: HTMLElement) => {');

describe('admin questions form: closing it returns focus to the trigger', () => {
  it('declares both refs right after the heading ref', () => {
    assert.ok(
      page.includes(
        '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);\n  const addButtonRef = useRef<HTMLButtonElement | null>(null);',
      ),
      'the trigger refs sit directly after the heading ref',
    );
    assert.equal(
      count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/),
      1,
      'one trigger ref',
    );
    assert.equal(
      count(page, /const addButtonRef = useRef<HTMLButtonElement \| null>\(null\);/),
      1,
      'one Add question ref',
    );
    assert.equal(count(page, /formTriggerRef/g), 3, 'declaration, openForm store and closeForm focus');
    assert.equal(count(page, /addButtonRef/g), 3, 'declaration, Add question ref and closeForm fallback');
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
    assert.ok(
      page.includes('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>\n    openForm('),
      'edit forwards to openForm',
    );
    const editStart = page.indexOf('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>');
    const editEnd = page.indexOf('\n    );', editStart);
    assert.ok(editEnd > editStart, 'the edit call is closed');
    const edit = page.slice(editStart, editEnd + '\n    );'.length);
    for (const line of [
      'id: q.id,',
      'prompt: q.prompt,',
      'options: [...q.options],',
      'correct: Math.max(0, q.options.indexOf(q.answer)),',
      'explanation: q.explanation,',
      '      trigger,',
    ]) {
      assert.ok(edit.includes(line), `edit keeps ${line}`);
    }
  });

  it('closeForm keeps the AI discard and closes the draft before focusing with fallback', () => {
    assert.ok(
      CLOSE_FORM.includes("if (aiOriginal) void reviewQuestionDraft({ data: { draft: aiOriginal, decision: 'discarded' } }).then(loadAi, () => {});"),
      'closeForm still discards an opened AI draft',
    );
    assert.ok(CLOSE_FORM.includes('setAiOriginal(null);'), 'closeForm clears the AI draft');
    assert.ok(CLOSE_FORM.includes('setDraft(null);'), 'closeForm closes the draft');
    assert.ok(CLOSE_FORM.includes('requestAnimationFrame(() => {'), 'closeForm waits for the DOM to settle');
    assert.ok(CLOSE_FORM.includes('if (trigger?.isConnected) trigger.focus();'), 'a connected trigger regains focus');
    assert.ok(CLOSE_FORM.includes('else addButtonRef.current?.focus();'), 'a detached trigger falls back to Add question');
    assert.ok(
      CLOSE_FORM.indexOf('setDraft(null);') < CLOSE_FORM.indexOf('requestAnimationFrame(() => {'),
      'the draft closes before focus returns',
    );
    assert.ok(
      CLOSE_FORM.indexOf('if (trigger?.isConnected) trigger.focus();') <
        CLOSE_FORM.indexOf('else addButtonRef.current?.focus();'),
      'the fallback follows the connected-trigger check',
    );
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /\bcloseForm\b/g), 2, 'declaration and Cancel');
  });

  it('Add question, per-row Edit and Edit first pass their own element', () => {
    const add = buttonAt(page, 'Add question');
    assert.ok(add.includes('ref={addButtonRef}'), 'Add question carries the fallback ref');
    assert.ok(
      add.includes('onClick={(e) => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] }, e.currentTarget)}'),
      'Add question passes its element to openForm',
    );
    assert.equal(
      add.includes('onClick={() => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] })}'),
      false,
      'Add question no longer drops its element',
    );

    const editButton = buttonAt(page, 'aria-label={`Edit question ${n + 1}`}');
    assert.ok(
      editButton.includes('onClick={(e) => edit(q, e.currentTarget)}'),
      'Edit passes its element to edit',
    );
    assert.equal(count(page, /onClick=\{\(e\) => edit\(q, e\.currentTarget\)\}/g), 1, 'one Edit trigger');
    assert.equal(count(page, /onClick=\{\(\) => edit\(q\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(editButton.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');

    assert.ok(page.includes('onEdit={(d, trigger) => {'), 'the AI panel callback receives the trigger');
    const onEditStart = page.indexOf('onEdit={(d, trigger) => {');
    const onEditEnd = page.indexOf('}}', onEditStart) + 2;
    const onEdit = page.slice(onEditStart, onEditEnd);
    assert.ok(onEdit.includes('setAiOriginal(d);'), 'the edited draft is still recorded');
    assert.ok(onEdit.includes('trigger,'), 'the trigger is forwarded to openForm');
    assert.equal(count(onEdit, /openForm\(/g), 1, 'one openForm call in the callback');
  });

  it('Cancel uses closeForm instead of a bare setter', () => {
    const cancel = buttonAt(page, 'Cancel');
    assert.ok(cancel.includes('onClick={closeForm}'), 'Cancel returns focus');
    assert.ok(cancel.includes('disabled={saving}'), 'Cancel still disables while saving');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
    assert.equal(count(page, /onClick=\{closeForm\}/g), 1, 'only Cancel uses closeForm');
    assert.equal(count(page, /onClick=\{\(\) => setDraft\(null\)\}/g), 0, 'no bare setter closes the form');
  });

  it('keeps setDraft(null) without focus on the success, select and delete paths', () => {
    assert.ok(SUBMIT.includes('setDraft(null);'), 'the form still closes on success');
    assert.equal(SUBMIT.includes('formTriggerRef'), false, 'the success path adds no focus move');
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

  it('AiQuestionDrafts forwards the Edit first trigger through onEdit', () => {
    assert.ok(
      drafts.includes('onEdit: (draft: QuestionInput, trigger: HTMLButtonElement) => void;'),
      'the onEdit prop accepts the trigger',
    );
    assert.ok(
      drafts.includes('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {'),
      'edit accepts the trigger as its last parameter',
    );
    const editStart = drafts.indexOf('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {');
    const editEnd = drafts.indexOf('\n  };', editStart) + '\n  };'.length;
    const edit = drafts.slice(editStart, editEnd);
    assert.ok(edit.includes("setDrafts((prev) => prev?.filter((x) => x !== d) ?? null);"), 'the edited draft is still removed');
    assert.ok(edit.includes('onEdit(d, trigger);'), 'the trigger is forwarded to onEdit');

    const editFirst = buttonAt(drafts, 'Edit first');
    assert.ok(editFirst.includes('onClick={(e) => edit(d, e.currentTarget)}'), 'Edit first passes its element');
    assert.equal(count(drafts, /onClick=\{\(e\) => edit\(d, e\.currentTarget\)\}/g), 1, 'one Edit first trigger');
    assert.equal(count(drafts, /onClick=\{\(\) => edit\(d\)\}/g), 0, 'Edit first no longer drops its element');
    assert.ok(editFirst.includes('aria-label=') === false, 'Edit first still relies on its visible label');
    assert.equal(editFirst.includes('disabled='), false, 'no disabled on Edit first');
    assert.equal(editFirst.includes('aria-busy='), false, 'no aria-busy on Edit first');
    assert.equal(count(drafts, /onEdit/g), 3, 'prop, type and forwarding call');
    assert.equal(count(drafts, /\bedit\b/g), 2, 'declaration and Edit first trigger');
  });

  it('keeps the surrounding structure and counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'openForm and closeForm only');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /<button/g), 7, 'Add question, Remove option, Add an option, Save, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save question and per-row Delete');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 10, 'the field constant and four focus pairs stay');
    assert.equal(count(page, /\bopenForm\b/g), 4, 'declaration, Add question, edit and onEdit');
    assert.equal(count(page, /\bedit\b/g), 2, 'declaration and per-row Edit trigger');
    assert.equal(count(page, /setDraft\(null\)/g), 4, 'closeForm, save success, concept select and row delete');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no new data path');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(drafts), false, 'the panel adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-questions-form-close-focus'),
        false,
        `${file} gained form focus wiring`,
      );
    }
  });
});

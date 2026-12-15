/**
 * Closing the add/edit form on `/admin/questions` returns keyboard focus to
 * the button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still called `setDraft(null)` directly and the toolbar **Add
 * question**, per-row **Edit** and AI-draft **Edit first** triggers were not
 * remembered, so the card (holding focus) left the DOM and focus fell to
 * `<body>` (WCAG 2.4.3). Because **Add question** is hidden while the form is
 * open and **Edit first** removes its draft card, a disconnected trigger falls
 * back to the freshly mounted **Add question** button.
 *
 * This file locks the trigger refs declared after the heading ref, `openForm`
 * saving the trigger before moving focus to the heading, `edit` receiving the
 * trigger as its last argument and forwarding it, `closeForm` preserving the
 * old Cancel behaviour (discard an opened AI draft, clear state, close) then
 * focusing the remembered trigger with the **Add question** fallback, the three
 * triggers passing `e.currentTarget`, **Cancel** wired to `closeForm`, the
 * untouched `setDraft(null)` paths on save success, the concept select and row
 * deletion, the `AiQuestionDrafts` trigger forwarding, both file-wide counts,
 * and that no data path was added.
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
const ADD_BUTTON = buttonAt(page, 'Add question');
const EDIT_BUTTON = buttonAt(page, 'aria-label={`Edit question ${n + 1}`}');
const CANCEL_BUTTON = buttonAt(page, 'Cancel');
const AI_EDIT_BUTTON = buttonAt(drafts, 'Edit first');

describe('admin questions form: closing it returns focus to the trigger', () => {
  it('declares the trigger refs right after the heading ref', () => {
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
      'one add-button fallback ref',
    );
    assert.equal(count(page, /formTriggerRef/g), 3, 'declaration, openForm store and closeForm read');
    assert.equal(
      count(page, /addButtonRef/g),
      3,
      'declaration, Add question ref and closeForm fallback',
    );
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
    const editEnd = page.indexOf('}, trigger);', editStart);
    assert.ok(editEnd > editStart, 'the edit call is closed');
    const edit = page.slice(editStart, editEnd + '}, trigger);'.length);
    for (const line of [
      'id: q.id,',
      'prompt: q.prompt,',
      'options: [...q.options],',
      'correct: Math.max(0, q.options.indexOf(q.answer)),',
      'explanation: q.explanation,',
      '}, trigger);',
    ]) {
      assert.ok(edit.includes(line), `edit keeps ${line}`);
    }
  });

  it('closeForm preserves the old Cancel behaviour then focuses the remembered trigger', () => {
    assert.ok(
      CLOSE_FORM.includes("reviewQuestionDraft({ data: { draft: aiOriginal, decision: 'discarded' } })"),
      'closeForm still discards an opened AI draft',
    );
    assert.ok(CLOSE_FORM.includes('.then(loadAi, () => {});'), 'the discard callback stays quiet on failure');
    assert.ok(CLOSE_FORM.includes('setAiOriginal(null);'), 'closeForm clears the AI draft');
    assert.ok(CLOSE_FORM.includes('setDraft(null);'), 'closeForm closes the form');
    assert.ok(CLOSE_FORM.includes('const trigger = formTriggerRef.current;'), 'closeForm reads the remembered trigger');
    assert.ok(CLOSE_FORM.includes('if (trigger?.isConnected) trigger.focus();'), 'a still-mounted trigger receives focus');
    assert.ok(CLOSE_FORM.includes('else addButtonRef.current?.focus();'), 'a detached trigger falls back to Add question');
    const discard = CLOSE_FORM.indexOf('reviewQuestionDraft(');
    const clearAi = CLOSE_FORM.indexOf('setAiOriginal(null);');
    const close = CLOSE_FORM.indexOf('setDraft(null);');
    const frame = CLOSE_FORM.indexOf('requestAnimationFrame(() => {');
    assert.ok(discard > 0 && discard < clearAi && clearAi < close && close < frame, 'the old Cancel body stays in order');
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 0, 'focus goes through the local trigger and fallback');
  });

  it('Add question and the per-row Edit button pass their own element', () => {
    assert.ok(ADD_BUTTON.includes('ref={addButtonRef}'), 'Add question keeps the fallback ref');
    assert.ok(
      ADD_BUTTON.includes(
        'onClick={(e) => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] }, e.currentTarget)}',
      ),
      'Add question passes its element to openForm',
    );
    assert.equal(
      ADD_BUTTON.includes('onClick={() => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] })}'),
      false,
      'Add question no longer drops its element',
    );

    assert.ok(
      EDIT_BUTTON.includes('onClick={(e) => edit(q, e.currentTarget)}'),
      'Edit passes its element to edit',
    );
    assert.equal(EDIT_BUTTON.includes('onClick={() => edit(q)}'), false, 'Edit no longer drops its element');
    assert.ok(EDIT_BUTTON.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(EDIT_BUTTON.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(EDIT_BUTTON.includes('aria-busy'), false, 'no aria-busy on Edit');
    assert.equal(count(page, /\bedit\b/g), 2, 'declaration and Edit trigger');
  });

  it('Cancel uses closeForm instead of a bare setter', () => {
    assert.ok(CANCEL_BUTTON.includes('type="button"'), 'Cancel stays a plain button');
    assert.ok(CANCEL_BUTTON.includes('onClick={closeForm}'), 'Cancel returns focus');
    assert.ok(CANCEL_BUTTON.includes('disabled={saving}'), 'Cancel still disables while saving');
    assert.ok(CANCEL_BUTTON.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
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
});

describe('AiQuestionDrafts: Edit first forwards its button to the page', () => {
  it('threads the trigger through onEdit into openForm', () => {
    assert.ok(
      drafts.includes('onEdit: (draft: QuestionInput, trigger: HTMLButtonElement) => void;'),
      'the onEdit prop carries the trigger',
    );
    assert.ok(
      drafts.includes('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {'),
      'edit accepts the trigger',
    );
    assert.ok(drafts.includes('onEdit(d, trigger);'), 'edit forwards the trigger');
    assert.ok(
      AI_EDIT_BUTTON.includes('onClick={(e) => edit(d, e.currentTarget)}'),
      'Edit first passes its element to edit',
    );
    assert.equal(AI_EDIT_BUTTON.includes('onClick={() => edit(d)}'), false, 'Edit first no longer drops its element');
    assert.equal(count(drafts, /onClick=\{\(e\) => edit\(d, e\.currentTarget\)\}/g), 1, 'one Edit first trigger');
    assert.equal(count(drafts, /onEdit/g), 3, 'prop type, destructuring and call');
    assert.equal(count(drafts, /\bedit\b/g), 2, 'declaration and Edit first trigger');

    assert.ok(page.includes('onEdit={(d, trigger) => {'), 'the page edit callback receives the trigger');
    const callback = page.slice(page.indexOf('onEdit={(d, trigger) => {'), page.indexOf('}}', page.indexOf('onEdit={(d, trigger) => {')));
    assert.ok(callback.includes('setAiOriginal(d);'), 'the AI original is still recorded');
    assert.ok(callback.includes('openForm({'), 'the callback still opens the form');
    assert.ok(callback.includes('}, trigger);'), 'the callback forwards the trigger as the second argument');
  });
});

describe('admin questions form: the surrounding structure stays locked', () => {
  it('keeps the form heading, fields and draft form identity', () => {
    assert.ok(page.includes('aria-labelledby={ids.form}'), 'the form keeps its heading label');
    assert.ok(
      page.includes('aria-describedby="quiz-questions-intro"'),
      'the form keeps its intro description',
    );
    assert.ok(
      page.includes('<h3 id={ids.form} ref={formHeadingRef} tabIndex={-1} className="font-semibold text-foreground focus:outline-none">'),
      'the form heading stays focusable',
    );
    assert.ok(page.includes("{draft.id ? 'Edit question' : 'New question'}"), 'the form heading copy stays');
    assert.ok(page.includes('<AiQuestionDrafts'), 'the AI draft panel stays');
    assert.ok(page.includes('onSaved={() => {'), 'the panel keeps its save callback');
  });

  it('keeps the file-wide counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'openForm and closeForm only');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /<button/g), 7, 'Add question, two form literals, submit, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save question and per-row Delete');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 10, 'the focus pairs stay');
    assert.equal(count(page, /setDraft\(null\)/g), 4, 'closeForm, submit success, concept select and row delete');

    assert.equal(count(drafts, /onEdit/g), 3, 'prop type, destructuring and call');
    assert.equal(count(drafts, /\bedit\b/g), 2, 'declaration and Edit first trigger');
    assert.equal(count(drafts, /<button/g), 4, 'trigger and three decision buttons stay');
    assert.equal(count(drafts, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(drafts, /focus-visible/g), 8, 'the focus pairs stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'no new data path');
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(drafts), false, 'no new data path in the panel');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-questions-form-close-focus'),
        false,
        `${file} gained form focus wiring`,
      );
    }
  });
});

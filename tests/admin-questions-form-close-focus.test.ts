/**
 * Closing the add/edit form on `/admin/questions` returns keyboard focus to
 * the button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still called `setDraft(null)` directly and the triggers **Add
 * question**, the per-row **Edit** pencil and **Edit first** in the AI drafts
 * panel were not remembered, so the card (holding focus) left the DOM and
 * focus fell to `<body>` (WCAG 2.4.3). The Add question and AI draft buttons
 * are removed when the form opens, so closeForm falls back to the re-mounted
 * **Add question** button when the remembered trigger is no longer connected.
 *
 * This file locks the trigger/add refs declared after the heading ref,
 * `openForm` saving the trigger before moving focus to the heading, `edit`
 * receiving the trigger as its last argument and forwarding it, `closeForm`
 * keeping the AI-discard behavior then closing the draft and focusing the
 * remembered trigger with the Add question fallback, the three triggers
 * passing `e.currentTarget`, **Cancel** wired to `closeForm`, the untouched
 * `setDraft(null)` paths on save success, the concept select and row deletion,
 * the AiQuestionDrafts prop threading, the file-wide counts, and that no data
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
const draftsComponent = source(DRAFTS_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The body of a two-space-indented page-local const arrow. */
const arrowOf = (text: string, signature: string) => {
  const start = text.indexOf(signature);
  assert.ok(start >= 0, `the file defines ${signature}`);
  const end = text.indexOf('\n  };', start);
  assert.ok(end > start, `${signature} is closed`);
  return text.slice(start, end + '\n  };'.length);
};

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (markup: string, anchor: string) => {
  const anchorIdx = markup.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = markup.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(markup.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const close = markup.indexOf('>', markup.indexOf('className=', open));
  return markup.slice(open, close + 1);
};

const OPEN_FORM = arrowOf(page, 'const openForm = (next: Draft, trigger: HTMLButtonElement) => {');
const CLOSE_FORM = arrowOf(page, 'const closeForm = () => {');
const SUBMIT = arrowOf(page, 'const submit = async (e: FormEvent) => {');
const REMOVE = arrowOf(page, 'const remove = async (q: QuizQuestion, button?: HTMLElement) => {');

describe('admin questions form: closing it returns focus to the trigger', () => {
  it('declares the trigger and add-button refs right after the heading ref', () => {
    assert.ok(
      page.includes(
        '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);\n  const addButtonRef = useRef<HTMLButtonElement | null>(null);',
      ),
      'both refs sit directly after the heading ref',
    );
    assert.equal(
      count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/),
      1,
      'one trigger ref',
    );
    assert.equal(
      count(page, /const addButtonRef = useRef<HTMLButtonElement \| null>\(null\);/),
      1,
      'one add-button ref',
    );
    assert.equal(count(page, /formTriggerRef/g), 3, 'declaration, openForm store and closeForm focus');
    assert.equal(count(page, /addButtonRef/g), 3, 'declaration, ref and closeForm fallback');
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
    assert.ok(OPEN_FORM.endsWith('requestAnimationFrame(() => formHeadingRef.current?.focus());\n  };'));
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

  it('closeForm keeps the AI discard, closes the draft, then restores focus with a fallback', () => {
    const discard = CLOSE_FORM.indexOf(
      "reviewQuestionDraft({ data: { draft: aiOriginal, decision: 'discarded' } })",
    );
    const clearOriginal = CLOSE_FORM.indexOf('setAiOriginal(null);');
    const clearDraft = CLOSE_FORM.indexOf('setDraft(null);');
    const frame = CLOSE_FORM.indexOf('requestAnimationFrame(() => {');
    assert.ok(discard > 0, 'closeForm still discards an opened AI draft');
    assert.ok(clearOriginal > discard, 'the AI original clears after the discard call');
    assert.ok(clearDraft > clearOriginal, 'the draft closes after the AI original clears');
    assert.ok(frame > clearDraft, 'focus is restored after the draft closes');
    assert.ok(CLOSE_FORM.includes('const trigger = formTriggerRef.current;'), 'the remembered trigger is captured');
    assert.ok(
      CLOSE_FORM.includes('if (trigger?.isConnected) trigger.focus();'),
      'a connected trigger receives focus',
    );
    assert.ok(
      CLOSE_FORM.includes('else addButtonRef.current?.focus();'),
      'the re-mounted Add question button is the fallback',
    );
    assert.ok(
      CLOSE_FORM.indexOf('if (trigger?.isConnected)') < CLOSE_FORM.indexOf('else addButtonRef.current?.focus();'),
      'the fallback only runs when the trigger is gone',
    );
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
  });

  it('Add question, the row Edit button and the AI Edit first pass their element', () => {
    const add = buttonAt(page, 'Add question');
    assert.ok(
      add.includes('ref={addButtonRef}'),
      'Add question registers the fallback ref',
    );
    assert.ok(
      add.includes(
        'onClick={(e) => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] }, e.currentTarget)}',
      ),
      'Add question passes its element to openForm',
    );
    assert.equal(
      count(page, /onClick=\{\(e\) => openForm\(\{ \.\.\.EMPTY_DRAFT, options: \[\.\.\.EMPTY_DRAFT\.options\] \}, e\.currentTarget\)\}/g),
      1,
      'one Add question trigger',
    );

    const editButton = buttonAt(page, 'aria-label={`Edit question ${n + 1}`}');
    assert.ok(editButton.includes('onClick={(e) => edit(q, e.currentTarget)}'), 'Edit passes its element to edit');
    assert.equal(count(page, /onClick=\{\(e\) => edit\(q, e\.currentTarget\)\}/g), 1, 'one row Edit trigger');
    assert.equal(count(page, /onClick=\{\(\) => edit\(q\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(editButton.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');

    const onEditStart = page.indexOf('onEdit={(d, trigger) => {');
    assert.ok(onEditStart > 0, 'the AI panel receives the trigger');
    const onEditEnd = page.indexOf('\n                    }}', onEditStart) + '\n                    }}'.length;
    const onEditBlock = page.slice(onEditStart, onEditEnd);
    assert.ok(onEditBlock.includes('setAiOriginal(d);'), 'the edited AI draft is recorded');
    assert.ok(onEditBlock.includes('trigger,'), 'the trigger is forwarded to openForm');

    assert.equal(count(page, /openForm/g), 4, 'declaration, Add question, AI callback and edit');
    assert.equal(count(page, /\bedit\b/g), 2, 'declaration and row Edit trigger');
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

  it('keeps the surrounding structure and counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'openForm and closeForm only');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /<button/g), 7, 'Add, two option controls, Save, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save question and per-row Delete');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 10, 'the focus pairs stay');
    assert.equal(count(page, /setDraft\(null\)/g), 4, 'success, select, remove and closeForm');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-questions-form-close-focus'),
        false,
        `${file} gained form focus wiring`,
      );
    }
  });
});

describe('AiQuestionDrafts: Edit first forwards its element to onEdit', () => {
  it('types onEdit with the trigger and passes it through edit', () => {
    assert.ok(
      draftsComponent.includes('onEdit: (draft: QuestionInput, trigger: HTMLButtonElement) => void;'),
      'onEdit accepts the trigger',
    );
    assert.ok(
      draftsComponent.includes('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {'),
      'edit accepts the trigger',
    );
    assert.ok(draftsComponent.includes('onEdit(d, trigger);'), 'edit forwards the trigger');
    assert.ok(
      draftsComponent.includes('onClick={(e) => edit(d, e.currentTarget)}'),
      'Edit first passes its element',
    );
    assert.equal(count(draftsComponent, /onClick=\{\(\) => edit\(d\)\}/g), 0, 'Edit first no longer drops its element');
  });

  it('keeps the panel structure and counts', () => {
    assert.equal(count(draftsComponent, /onEdit/g), 3, 'prop type, destructure and call');
    assert.equal(count(draftsComponent, /\bedit\b/g), 2, 'handler and Edit first trigger');
    assert.equal(count(draftsComponent, /<button/g), 4, 'trigger, Approve, Edit first and Discard');
    assert.equal(count(draftsComponent, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(draftsComponent, /focus-visible/g), 8, 'the focus pairs stay');
    assert.equal(
      draftsComponent.includes('className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary"'),
      true,
      'Edit first keeps its exact classes',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(draftsComponent), false, 'no new data path');
  });
});

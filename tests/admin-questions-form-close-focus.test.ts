/**
 * Closing the add/edit form on `/admin/questions` returns keyboard focus to the
 * button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still called `setDraft(null)` directly and none of the triggers
 * (**Add question**, the per-row pencil **Edit**, and **Edit first** in the AI
 * draft panel) were remembered, so the card holding focus left the DOM and
 * focus fell to `<body>` (WCAG 2.4.3). Because the toolbar **Add question**
 * button is hidden while the draft is open (`!draft &&`) and the clicked AI
 * draft card is removed when editing it, the closer falls back to the
 * (newly mounted) **Add question** button when the remembered trigger is no
 * longer connected.
 *
 * This file locks the trigger and add-button refs declared after the heading
 * ref, `openForm` saving the trigger before focusing the heading, `edit`
 * receiving the trigger as its last argument and forwarding it, `closeForm`
 * keeping the AI-discard behaviour then closing and focusing the remembered
 * trigger with the Add-question fallback, all three triggers passing
 * `e.currentTarget` (through `AiQuestionDrafts`'s `onEdit`), **Cancel** wired
 * to `closeForm`, the untouched `setDraft(null)` paths on save success, the
 * concept select and row deletion, the file-wide counts of both files, and
 * that no data path was added.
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
const buttonAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(page.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const close = page.indexOf('>', page.indexOf('className=', open));
  return page.slice(open, close + 1);
};

const OPEN_FORM = arrowOf('const openForm = (next: Draft, trigger: HTMLButtonElement) => {');
const CLOSE_FORM = arrowOf('const closeForm = () => {');
const SUBMIT = arrowOf('const submit = async (e: FormEvent) => {');
const REMOVE = arrowOf('const remove = async (q: QuizQuestion, button?: HTMLElement) => {');

const EDIT_START = page.indexOf('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>');
assert.ok(EDIT_START > 0, 'edit accepts the trigger as its last parameter');
const EDIT_END = page.indexOf('\n    );', EDIT_START) + '\n    );'.length;
assert.ok(EDIT_END > EDIT_START, 'the edit call is closed');
const EDIT = page.slice(EDIT_START, EDIT_END);

describe('admin questions form: closing it returns focus to the trigger', () => {
  it('declares the trigger and add-button refs right after the heading ref', () => {
    assert.ok(
      page.includes(
        '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);\n  const addButtonRef = useRef<HTMLButtonElement | null>(null);',
      ),
      'the two refs sit directly after the heading ref',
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
    assert.equal(count(page, /formTriggerRef/g), 3, 'declaration, openForm store and closeForm read');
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
    assert.ok(OPEN_FORM.endsWith(focusLine()), 'openForm still ends by focusing the heading');
  });

  it('edit receives the trigger as its last argument and forwards it to openForm', () => {
    assert.ok(
      page.includes('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>\n    openForm('),
      'edit forwards to openForm',
    );
    for (const line of [
      'id: q.id,',
      'prompt: q.prompt,',
      'options: [...q.options],',
      'correct: Math.max(0, q.options.indexOf(q.answer)),',
      'explanation: q.explanation,',
      '      trigger,',
    ]) {
      assert.ok(EDIT.includes(line), `edit keeps ${line}`);
    }
    assert.ok(EDIT.indexOf('trigger,') < EDIT.lastIndexOf(');'), 'the trigger is passed after the draft');
    assert.equal(count(page, /const edit = /g), 1, 'one edit helper');
    assert.equal(count(page, /openForm/g), 4, 'declaration, edit, Add question and AI panel');
  });

  it('closeForm keeps the AI-discard behaviour, closes, then focuses with the Add-question fallback', () => {
    assert.ok(CLOSE_FORM.includes('setDraft(null);'), 'closeForm closes the draft');
    assert.ok(
      CLOSE_FORM.includes(
        "if (aiOriginal) void reviewQuestionDraft({ data: { draft: aiOriginal, decision: 'discarded' } }).then(loadAi, () => {});",
      ),
      'closeForm still discards an opened AI draft',
    );
    assert.ok(CLOSE_FORM.includes('setAiOriginal(null);'), 'closeForm still clears the AI draft');
    const discard = CLOSE_FORM.indexOf('reviewQuestionDraft');
    const clearAi = CLOSE_FORM.indexOf('setAiOriginal(null);');
    const close = CLOSE_FORM.indexOf('setDraft(null);');
    const frame = CLOSE_FORM.indexOf('requestAnimationFrame(() => {');
    const remember = CLOSE_FORM.indexOf('const trigger = formTriggerRef.current;');
    const connected = CLOSE_FORM.indexOf('if (trigger?.isConnected) trigger.focus();');
    const fallback = CLOSE_FORM.indexOf('else addButtonRef.current?.focus();');
    assert.ok(discard > 0 && discard < clearAi && clearAi < close, 'the old Cancel body stays in order');
    assert.ok(close < frame && frame < remember && remember < connected && connected < fallback, 'the draft closes before focus returns');
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 0, 'the trigger focus checks connection first');
    assert.equal(count(page, /\.focus\(\)/g), 3, 'trigger connected, Add-question fallback and heading focus');
  });

  it('Add question and the per-row Edit button pass their own element', () => {
    assert.ok(page.includes('{!draft && ('), 'Add question stays hidden while the draft is open');
    const add = buttonAt('Add question');
    assert.match(add, /^<button\s+type="button"/, 'Add question keeps type first');
    assert.ok(add.includes('ref={addButtonRef}'), 'Add question carries the fallback ref');
    assert.ok(
      add.includes('onClick={(e) => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] }, e.currentTarget)}'),
      'Add question passes its element to openForm',
    );
    assert.equal(
      count(page, /onClick=\{\(e\) => openForm\(\{ \.\.\.EMPTY_DRAFT, options: \[\.\.\.EMPTY_DRAFT\.options\] \}, e\.currentTarget\)\}/g),
      1,
      'one Add question trigger',
    );

    const editButton = buttonAt('aria-label={`Edit question ${n + 1}`}');
    assert.ok(
      editButton.includes('onClick={(e) => edit(q, e.currentTarget)}'),
      'Edit passes its element to edit',
    );
    assert.equal(count(page, /onClick=\{\(\) => edit\(q\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(editButton.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');
  });

  it('the AI panel edit callback and Edit first button forward the clicked element', () => {
    const onEditStart = page.indexOf('onEdit={(d, trigger) => {');
    assert.ok(onEditStart > 0, 'the page passes the trigger to the AI panel callback');
    const onEditEnd = page.indexOf('}}', onEditStart);
    assert.ok(onEditEnd > onEditStart, 'the AI panel callback is closed');
    const onEdit = page.slice(onEditStart, onEditEnd);
    assert.ok(onEdit.includes('setAiOriginal(d);'), 'the AI original draft is still recorded');
    assert.ok(onEdit.includes('openForm('), 'the callback still opens the form');
    assert.ok(onEdit.includes('trigger,'), 'the clicked Edit first button is forwarded as the trigger');
    assert.ok(
      page.includes('<AiQuestionDrafts\n                    conceptId={conceptId}'),
      'the panel keeps its concept',
    );

    assert.ok(
      drafts.includes('onEdit: (draft: QuestionInput, trigger: HTMLButtonElement) => void;'),
      'the panel prop type accepts the trigger',
    );
    assert.ok(
      drafts.includes('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {'),
      'the panel edit helper accepts the trigger',
    );
    assert.ok(drafts.includes('onEdit(d, trigger);'), 'the panel forwards the trigger');
    assert.ok(
      drafts.includes('<button type="button" onClick={(e) => edit(d, e.currentTarget)}'),
      'Edit first passes its element',
    );
    assert.equal(count(drafts, /onEdit/g), 3, 'prop type, destructure and call');
  });

  it('Cancel uses closeForm instead of a bare setter', () => {
    const cancel = buttonAt('Cancel');
    assert.ok(cancel.includes('type="button"'), 'Cancel stays a plain button');
    assert.ok(cancel.includes('onClick={closeForm}'), 'Cancel returns focus');
    assert.ok(cancel.includes('disabled={saving}'), 'Cancel still disables while saving');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
    assert.equal(count(page, /onClick=\{closeForm\}/g), 1, 'only Cancel uses closeForm');
    assert.equal(count(page, /onClick=\{\(\) => setDraft\(null\)\}/g), 0, 'no bare setter closes the form');
    assert.equal(count(page, /decision: 'discarded'/g), 1, 'one AI-discard path stays, inside closeForm');
  });

  it('keeps setDraft(null) without focus on the success, select and delete paths', () => {
    assert.ok(SUBMIT.includes('setDraft(null);'), 'the form still closes on success');
    assert.equal(SUBMIT.includes('formTriggerRef'), false, 'the success path adds no focus move');
    assert.equal(SUBMIT.includes('addButtonRef'), false, 'the success path adds no fallback');
    assert.equal(SUBMIT.includes('closeForm'), false, 'the success path does not use the closer');

    const selectStart = page.indexOf('<select\n              id={ids.concept}');
    assert.ok(selectStart > 0, 'the concept select stays');
    const selectEnd = page.indexOf('</select>', selectStart);
    const select = page.slice(selectStart, selectEnd);
    assert.ok(select.includes('setDraft(null);'), 'changing concept still closes the form');
    assert.equal(select.includes('formTriggerRef'), false, 'changing concept adds no focus move');
    assert.equal(select.includes('addButtonRef'), false, 'changing concept adds no fallback');
    assert.equal(select.includes('closeForm'), false, 'changing concept does not use the closer');

    assert.ok(REMOVE.includes('if (draft?.id === q.id) setDraft(null);'), 'deleting the open draft still closes it');
    assert.equal(REMOVE.includes('formTriggerRef'), false, 'the delete path adds no focus move');
    assert.equal(REMOVE.includes('addButtonRef'), false, 'the delete path adds no fallback');
    assert.equal(REMOVE.includes('closeForm'), false, 'the delete path does not use the closer');

    assert.equal(count(page, /setDraft\(null\)/g), 4, 'submit, remove, concept select and closeForm only');
  });

  it('keeps the surrounding structure and counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'openForm and closeForm only');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /<button/g), 7, 'Add question, option remove/add, Save, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy=/g), 2, 'Save question and the per-row Delete marker');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 10, 'two in the field constant plus four focus pairs');
    assert.equal(count(page, /useId\(\)/g), 4, 'the four existing ids stay');
    assert.equal(count(page, /aria-live=/g), 3, 'notice, saving line and deleting line');
    assert.equal(count(page, /aria-expanded/g), 0, 'no expanded state is introduced');
    assert.equal(count(drafts, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(drafts, /type="button"/g), 4, 'every draft button declares its type');
    assert.equal(count(drafts, /focus-visible/g), 8, 'two in the API key input plus three focus pairs');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no new data path on the page');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(drafts), false, 'no new data path in the panel');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-questions-form-close-focus'),
        false,
        `${file} gained form focus wiring`,
      );
    }
  });
});

function focusLine(): string {
  return 'requestAnimationFrame(() => formHeadingRef.current?.focus());\n  };';
}

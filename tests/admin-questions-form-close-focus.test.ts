/**
 * Closing the add/edit form on `/admin/questions` returns keyboard focus to
 * the button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still ran an inline handler calling `setDraft(null)` directly and
 * the **Add question**, per-row **Edit** and AI-panel **Edit first** triggers
 * were not remembered, so the card (holding focus) left the DOM and focus fell
 * to `<body>` (WCAG 2.4.3). Because the toolbar **Add question** button is
 * hidden while the form is open and the AI draft card is removed once edited,
 * both can be detached by the time the form closes, so the closer falls back
 * to the newly mounted **Add question** button.
 *
 * This file locks the trigger refs declared after the heading ref, `openForm`
 * saving the trigger before moving focus to the heading, `edit` receiving the
 * trigger as its last argument and forwarding it, `closeForm` keeping the AI
 * discard flow and closing the draft before focusing the trigger (or the Add
 * fallback), **Add question** / row **Edit** / AI **Edit first** passing
 * `e.currentTarget`, **Cancel** wired to `closeForm`, the untouched
 * `setDraft(null)` paths on save success, the concept select and row deletion,
 * the file-wide counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'questions.tsx');
const PANEL_FILE = join(ROOT, 'src', 'components', 'AiQuestionDrafts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);
const panel = source(PANEL_FILE);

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

/** The opening tag of the panel button whose visible label is `label`. */
const panelButtonOf = (label: string) => {
  const labelIdx = panel.indexOf(label);
  assert.ok(labelIdx > 0, `the "${label}" button is rendered`);
  const open = panel.lastIndexOf('<button', labelIdx);
  assert.ok(open > 0, `the "${label}" button has an opening tag`);
  assert.equal(panel.slice(open, labelIdx).includes('</button>'), false, `the "${label}" label is inside its button`);
  const close = panel.indexOf('>', panel.indexOf('className=', open));
  return panel.slice(open, close + 1);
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
      'the trigger refs sit directly after the heading ref',
    );
    assert.equal(count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/), 1, 'one trigger ref');
    assert.equal(count(page, /const addButtonRef = useRef<HTMLButtonElement \| null>\(null\);/), 1, 'one fallback ref');
    assert.equal(count(page, /formTriggerRef/g), 3, 'declaration, openForm store and closeForm read');
    assert.equal(count(page, /addButtonRef/g), 3, 'declaration, Add question ref and fallback focus');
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
      page.includes('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>'),
      'edit accepts the trigger as its last parameter',
    );
    assert.ok(
      page.includes('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>\n    openForm('),
      'edit forwards to openForm',
    );
    const editStart = page.indexOf('const edit = (q: QuizQuestion, trigger: HTMLButtonElement) =>');
    const editEnd = page.indexOf('    }, trigger);', editStart);
    assert.ok(editEnd > editStart, 'the edit call is closed');
    const edit = page.slice(editStart, editEnd + '    }, trigger);'.length);
    for (const line of [
      'id: q.id,',
      'prompt: q.prompt,',
      'options: [...q.options],',
      'correct: Math.max(0, q.options.indexOf(q.answer)),',
      'explanation: q.explanation,',
      '    }, trigger);',
    ]) {
      assert.ok(edit.includes(line), `edit keeps ${line}`);
    }
  });

  it('closeForm keeps the AI discard flow then closes the draft and focuses the trigger', () => {
    assert.ok(
      CLOSE_FORM.includes(
        "if (aiOriginal) void reviewQuestionDraft({ data: { draft: aiOriginal, decision: 'discarded' } }).then(loadAi, () => {});",
      ),
      'closing an AI draft still records it as discarded',
    );
    const discard = CLOSE_FORM.indexOf('reviewQuestionDraft');
    const clearAi = CLOSE_FORM.indexOf('setAiOriginal(null);');
    const close = CLOSE_FORM.indexOf('setDraft(null);');
    const frame = CLOSE_FORM.indexOf('requestAnimationFrame(() => {');
    const connected = CLOSE_FORM.indexOf('if (trigger?.isConnected) trigger.focus();');
    const fallback = CLOSE_FORM.indexOf('else addButtonRef.current?.focus();');
    assert.ok(discard > 0 && discard < clearAi && clearAi < close, 'the discard flow runs before closing');
    assert.ok(close < frame && frame < connected && connected < fallback, 'focus returns after the draft closes');
    assert.ok(CLOSE_FORM.includes('const trigger = formTriggerRef.current;'), 'closeForm reads the remembered trigger');
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 0, 'focus goes through the connectivity check');
  });

  it('Add question and the per-row Edit button pass their own element', () => {
    const add = buttonAt('Add question');
    assert.ok(add.includes('ref={addButtonRef}'), 'Add question holds the fallback ref');
    assert.ok(
      add.includes('onClick={(e) => openForm({ ...EMPTY_DRAFT, options: [...EMPTY_DRAFT.options] }, e.currentTarget)}'),
      'Add question passes its element to openForm',
    );
    assert.equal(
      count(page, /onClick=\{\(\) => openForm\(\{ \.\.\.EMPTY_DRAFT, options: \[\.\.\.EMPTY_DRAFT\.options\] \}\)\}/g),
      0,
      'Add question no longer drops its element',
    );

    const editButton = buttonAt('aria-label={`Edit question ${n + 1}`}');
    assert.ok(
      editButton.includes('onClick={(e) => edit(q, e.currentTarget)}'),
      'Edit passes its element to edit',
    );
    assert.equal(count(page, /onClick=\{\(e\) => edit\(q, e\.currentTarget\)\}/g), 1, 'one Edit trigger');
    assert.equal(count(page, /onClick=\{\(\) => edit\(q\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(editButton.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');
    assert.equal(count(page, /openForm/g), 4, 'declaration, Add question, edit and AI panel');
    assert.equal(count(page, /edit\b/g), 2, 'declaration and Edit trigger');
  });

  it('the AI panel forwards the Edit first trigger to openForm', () => {
    assert.ok(page.includes('onEdit={(d, trigger) => {'), 'the panel callback receives the trigger');
    assert.ok(page.includes('onEdit={(d, trigger) => {\n                      setAiOriginal(d);'), 'setAiOriginal stays');
    const callbackStart = page.indexOf('onEdit={(d, trigger) => {');
    const callbackEnd = page.indexOf('}}', callbackStart) + '}}'.length;
    const callback = page.slice(callbackStart, callbackEnd);
    assert.ok(callback.includes('prompt: d.prompt,'), 'the AI draft prompt is kept');
    assert.ok(callback.includes('options: [...d.options],'), 'the AI draft options are kept');
    assert.ok(callback.includes("explanation: d.explanation ?? '',"), 'the AI draft explanation is kept');
    assert.ok(callback.includes('}, trigger);'), 'the callback forwards the trigger to openForm');
    assert.equal(count(page, /onEdit=/g), 1, 'one onEdit prop');
  });

  it('AiQuestionDrafts forwards the Edit first element to onEdit', () => {
    assert.ok(
      panel.includes('onEdit: (draft: QuestionInput, trigger: HTMLButtonElement) => void;'),
      'the onEdit prop accepts the trigger as its second argument',
    );
    assert.ok(
      panel.includes('const edit = (d: QuestionInput, trigger: HTMLButtonElement) => {\n    setDrafts((prev) => prev?.filter((x) => x !== d) ?? null);\n    onEdit(d, trigger);\n  };'),
      'edit keeps filtering the draft then forwards the trigger',
    );
    const editFirst = panelButtonOf('Edit first');
    assert.ok(editFirst.includes('onClick={(e) => edit(d, e.currentTarget)}'), 'Edit first passes its element');
    assert.equal(count(panel, /onClick=\{\(\) => edit\(d\)\}/g), 0, 'Edit first no longer drops its element');
    assert.equal(count(panel, /onEdit/g), 3, 'prop declaration, edit call and questions callback');
    assert.equal(count(panel, /\bedit\b/g), 2, 'handler declaration and Edit first');
    assert.equal(count(panel, /<button/g), 4, 'Draft, Approve, Edit first and Discard');
    assert.equal(count(panel, /type="button"/g), 4, 'every panel button declares its type');
    assert.equal(count(panel, /focus-visible/g), 8, 'the focus pairs stay');
    assert.ok(panel.includes('<Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit first'), 'Edit first keeps its icon');
    assert.equal(editFirst.includes('disabled'), false, 'no disabled on Edit first');
    assert.equal(editFirst.includes('aria-busy'), false, 'no aria-busy on Edit first');
  });

  it('Cancel uses closeForm instead of a bare setter', () => {
    const cancel = buttonAt('Cancel');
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
    assert.equal(count(page, /<button/g), 7, 'Add, two form pairs, submit, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save question and per-row Delete');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 10, 'the focus pairs and field ring stay');
    assert.equal(count(page, /setDraft\(null\)/g), 4, 'closeForm, success, select and remove');
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const text of [page, panel]) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(text), false, 'no new data path');
    }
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

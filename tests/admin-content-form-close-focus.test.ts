/**
 * Closing the add/edit form on `/admin/content` returns keyboard focus to the
 * button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still called `setDraft(null)` directly and the per-row **Edit**
 * trigger was not remembered, so the card (holding focus) left the DOM and
 * focus fell to `<body>` (WCAG 2.4.3). The toolbar **Add item** button and each
 * row's pencil **Edit** button can open the form, so the page now remembers
 * whichever one was last clicked.
 *
 * This file locks the trigger ref declared after the heading ref, `openForm`
 * saving the trigger before moving focus to the heading, `edit` receiving the
 * trigger as its last argument and forwarding it, `closeForm` closing the
 * draft then focusing the remembered trigger, **Add item** and **Edit** passing
 * `e.currentTarget`, **Cancel** wired to `closeForm`, the save success path
 * closing the draft then returning focus to the trigger (locked in detail in
 * `tests/admin-content-save-focus.test.ts`), the untouched `setDraft(null)`
 * paths on the concept select and row deletion, the file-wide counts, and
 * that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'content.tsx');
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

const OPEN_FORM = arrowOf('const openForm = (next: Draft, trigger: HTMLButtonElement) => {');
const CLOSE_FORM = arrowOf('const closeForm = () => {');
const SUBMIT = arrowOf('const submit = async (e: FormEvent) => {');
const REMOVE = arrowOf('const remove = async (c: ContentItem, button?: HTMLElement) => {');

describe('admin content form: closing it returns focus to the trigger', () => {
  it('declares the trigger ref right after the heading ref', () => {
    assert.ok(
      page.includes(
        '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);',
      ),
      'the trigger ref sits directly after the heading ref',
    );
    assert.equal(
      count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/),
      1,
      'one trigger ref',
    );
    assert.equal(count(page, /formTriggerRef/g), 4, 'declaration, openForm store, closeForm focus and save focus');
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
      page.includes('const edit = (c: ContentItem, trigger: HTMLButtonElement) =>'),
      'edit accepts the trigger as its last parameter',
    );
    assert.ok(
      page.includes('const edit = (c: ContentItem, trigger: HTMLButtonElement) =>\n    openForm('),
      'edit forwards to openForm',
    );
    const editStart = page.indexOf('const edit = (c: ContentItem, trigger: HTMLButtonElement) =>');
    const editEnd = page.indexOf('\n  );', editStart);
    assert.ok(editEnd > editStart, 'the edit call is closed');
    const edit = page.slice(editStart, editEnd + '\n  );'.length);
    for (const line of [
      'id: c.id,',
      'kind: c.kind,',
      'title: c.title,',
      'body: c.body,',
      'solution: c.solution,',
      "url: c.url ?? '',",
      "minutes: c.minutes ? String(c.minutes) : '',",
      'source: c.source,',
      'position: String(c.position),',
      '      trigger,',
    ]) {
      assert.ok(edit.includes(line), `edit keeps ${line}`);
    }
  });

  it('closeForm closes the draft then focuses the remembered trigger', () => {
    assert.ok(CLOSE_FORM.includes('setDraft(null);'), 'closeForm closes the draft');
    assert.ok(CLOSE_FORM.includes('requestAnimationFrame(() => formTriggerRef.current?.focus());'), 'closeForm focuses the trigger');
    assert.ok(
      CLOSE_FORM.indexOf('setDraft(null);') < CLOSE_FORM.indexOf('formTriggerRef.current?.focus()'),
      'the draft closes before focus returns',
    );
    assert.equal(count(page, /const closeForm = \(\) => \{/g), 1, 'one closer');
    assert.equal(count(page, /closeForm/g), 2, 'declaration and Cancel');
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 2, 'closer and save focus calls');
  });

  it('Add item and the per-row Edit button pass their own element', () => {
    const add = buttonAt('Add item');
    assert.ok(
      add.includes('onClick={(e) => openForm({ ...EMPTY }, e.currentTarget)}'),
      'Add item passes its element to openForm',
    );
    assert.equal(add.includes('onClick={() => openForm({ ...EMPTY })}'), false, 'Add item no longer drops its element');
    assert.equal(count(page, /onClick=\{\(e\) => openForm\(\{ \.\.\.EMPTY \}, e\.currentTarget\)\}/g), 1, 'one Add item trigger');

    const editButton = buttonAt('aria-label={`Edit ${c.title}`}');
    assert.ok(
      editButton.includes('onClick={(e) => edit(c, e.currentTarget)}'),
      'Edit passes its element to edit',
    );
    assert.equal(count(page, /onClick=\{\(e\) => edit\(c, e\.currentTarget\)\}/g), 1, 'one Edit trigger');
    assert.equal(count(page, /onClick=\{\(\) => edit\(c\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(editButton.includes('aria-label={`Edit ${c.title}`}'), 'Edit keeps its label');
    assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');
    assert.equal(count(page, /openForm/g), 3, 'declaration, Add item and edit');
    assert.equal(count(page, /edit\b/g), 2, 'declaration and Edit trigger');
  });

  it('Cancel uses closeForm instead of a bare setter', () => {
    const cancel = buttonAt('Cancel');
    assert.ok(cancel.includes('onClick={closeForm}'), 'Cancel returns focus');
    assert.ok(cancel.includes('disabled={saving}'), 'Cancel still disables while saving');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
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

    assert.ok(REMOVE.includes('if (draft?.id === c.id) setDraft(null);'), 'deleting the open draft still closes it');
    assert.equal(REMOVE.includes('formTriggerRef'), false, 'the delete path adds no focus move');
    assert.equal(REMOVE.includes('closeForm'), false, 'the delete path does not use the closer');
  });

  it('keeps the surrounding structure and counts', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 3, 'openForm, closeForm and save focus');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, focus call and heading ref');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the form heading is focusable');
    assert.equal(count(page, /<button/g), 5, 'Add item, Save item, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 4, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save item stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'Save item and per-row Delete');
    assert.equal(count(page, /disabled=/g), 4, 'concept select, Save item, Cancel and Delete');
    assert.equal(count(page, /role=/g), 5, 'notice, alert, loading, saving and deleting');
    assert.equal(count(page, /focus-visible/g), 8, 'the focus pairs stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-content-form-close-focus'),
        false,
        `${file} gained form focus wiring`,
      );
    }
  });
});

function focusLine(): string {
  return 'requestAnimationFrame(() => formHeadingRef.current?.focus());\n  };';
}

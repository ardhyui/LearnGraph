/**
 * Closing the add/edit form on `/admin/content` returns keyboard focus to the
 * button that opened it.
 *
 * The page already moved focus to the form heading when the card opened, but
 * **Cancel** still called `setDraft(null)` directly and the per-row **Edit**
 * trigger was not remembered. The card (which held focus) then left the DOM
 * and focus fell to `<body>`, so a keyboard or screen-reader user lost their
 * place (WCAG 2.4.3). Two buttons can open the form — **Add item** in the
 * toolbar or a row's **Edit** button — so the page now remembers whichever one
 * was last used.
 *
 * This file locks the trigger ref declared after the heading ref, `openForm`
 * accepting and saving the trigger before requesting focus on the heading,
 * `edit` accepting the trigger and passing it to `openForm`, `closeForm`
 * hiding the form then focusing the remembered trigger, both triggers passing
 * `e.currentTarget`, **Cancel** wired to `closeForm`, the untouched
 * `setDraft(null)` paths of `submit`/the concept select/`remove`, the
 * file-wide counts, and that no data path was added.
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

/** A slice of the component from `startMarker` up to the next `endMarker`. */
const slice = (startMarker: string, endMarker: string) => {
  const start = page.indexOf(startMarker);
  assert.ok(start >= 0, `the page defines ${startMarker}`);
  const end = page.indexOf(endMarker, start);
  assert.ok(end > start, `${startMarker} is closed`);
  return page.slice(start, end + endMarker.length);
};

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(page.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const classAt = page.indexOf('className=', open);
  assert.ok(classAt > open, 'the button has a class');
  const close = page.indexOf('>', classAt);
  return page.slice(open, close + 1);
};

const openForm = slice('  const openForm = (next: Draft, trigger: HTMLButtonElement) => {', '\n  };');
const edit = slice('  const edit = (c: ContentItem, trigger: HTMLButtonElement) =>', '}, trigger);');
const closeForm = slice('  const closeForm = () => {', '\n  };');
const submit = slice('  const submit = async (e: FormEvent) => {', '\n  };');
const remove = slice('  const remove = async (c: ContentItem, button?: HTMLElement) => {', '\n  };');

describe('Lesson Content form: closing it returns focus to the trigger', () => {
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
    assert.equal(count(page, /formTriggerRef/g), 3, 'declaration, save in openForm and focus in closeForm');
  });

  it('openForm remembers the trigger before moving focus to the heading', () => {
    assert.ok(openForm.includes('formTriggerRef.current = trigger;'), 'openForm stores the trigger');
    assert.ok(
      openForm.indexOf('formTriggerRef.current = trigger;') < openForm.indexOf('setDraft(next);'),
      'the trigger is remembered before the draft is set',
    );
    assert.ok(
      openForm.indexOf('formTriggerRef.current = trigger;') <
        openForm.indexOf('requestAnimationFrame(() => formHeadingRef.current?.focus());'),
      'the trigger is remembered before the heading focus frame',
    );
    assert.ok(
      openForm.endsWith(`    setDraft(next);
    setError(null);
    setNotice(null);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  };`),
      'the previous openForm body stays intact',
    );
  });

  it('edit accepts the trigger as its last argument and hands it to openForm', () => {
    assert.equal(count(page, /\bedit\b/g), 2, 'the declaration and the single Edit trigger');
    assert.ok(edit.includes('openForm({'), 'edit still opens the form with its draft');
    assert.ok(edit.endsWith(`      position: String(c.position),
    }, trigger);`), 'edit passes the trigger as the last argument');
    for (const field of [
      'id: c.id',
      'kind: c.kind',
      'title: c.title',
      'body: c.body',
      'solution: c.solution',
      "url: c.url ?? ''",
      "minutes: c.minutes ? String(c.minutes) : ''",
      'source: c.source',
      'position: String(c.position)',
    ]) {
      assert.ok(edit.includes(field), `edit keeps ${field}`);
    }
  });

  it('closeForm hides the form then focuses the remembered trigger', () => {
    assert.ok(
      closeForm.endsWith(`    setDraft(null);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
  };`),
      'the closer clears the draft then returns focus in the next frame',
    );
    assert.ok(
      closeForm.indexOf('setDraft(null);') < closeForm.indexOf('formTriggerRef.current?.focus()'),
      'the form is hidden before focus returns',
    );
    assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 1, 'one trigger focus call');
  });

  it('both triggers pass their own element to the opener', () => {
    const add = buttonAt('Add item');
    assert.ok(
      add.includes('onClick={(e) => openForm({ ...EMPTY }, e.currentTarget)}'),
      'Add item passes its own element',
    );
    assert.ok(
      page.includes('onClick={(e) => openForm({ ...EMPTY }, e.currentTarget)}'),
      'the Add item handler stays',
    );
    assert.equal(count(page, /onClick=\{\(\) => openForm\(/g), 0, 'Add item no longer drops its element');

    const rowEdit = buttonAt('aria-label={`Edit ${c.title}`}');
    assert.ok(
      rowEdit.includes('onClick={(e) => edit(c, e.currentTarget)}'),
      'Edit passes its own element',
    );
    assert.equal(count(page, /onClick=\{\(e\) => edit\(c, e\.currentTarget\)\}/g), 1, 'one Edit trigger passes itself');
    assert.equal(count(page, /onClick=\{\(\) => edit\(c\)\}/g), 0, 'Edit no longer drops its element');
    assert.ok(rowEdit.includes('type="button"'), 'Edit stays a plain button');
    assert.ok(rowEdit.includes('aria-label={`Edit ${c.title}`}'), 'Edit keeps its label');
    assert.equal(rowEdit.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(rowEdit.includes('aria-busy'), false, 'no aria-busy on Edit');
  });

  it('the Cancel button uses closeForm', () => {
    const cancel = buttonAt('Cancel');
    assert.ok(cancel.includes('onClick={closeForm}'), 'Cancel returns focus through the closer');
    assert.ok(cancel.includes('disabled={saving}'), 'Cancel stays disabled while saving');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its classes');
    assert.ok(cancel.includes('type="button"'), 'Cancel stays a plain button');
    assert.equal(count(page, /onClick=\{closeForm\}/g), 1, 'Cancel is the only closeForm call site');
    assert.equal(count(page, /onClick=\{\(\) => setDraft\(null\)\}/g), 0, 'no bare setter closes the form');
  });

  it('non-manual closing paths still clear the draft without moving focus', () => {
    assert.ok(submit.includes('setDraft(null);'), 'the success path still closes the form');
    assert.equal(submit.includes('formTriggerRef'), false, 'submit adds no focus move');
    assert.equal(submit.includes('closeForm'), false, 'submit does not use the closer');
    assert.ok(
      page.includes(`                setConceptId(e.target.value);
                setDraft(null);
                setNotice(null);
                setError(null);`),
      'the concept select still clears the draft directly',
    );
    assert.ok(remove.includes('if (draft?.id === c.id) setDraft(null);'), 'the open draft still closes on delete');
    assert.equal(remove.includes('formTriggerRef'), false, 'remove adds no focus move');
    assert.equal(remove.includes('closeForm'), false, 'remove does not use the closer');
  });

  it('the surrounding structure and counts stay', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'openForm and closeForm focus frames');
    assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, ref on h3 and openForm focus');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'the form heading keeps its single tabIndex');
    assert.equal(count(page, /<button/g), 5, 'the button count stays');
    assert.equal(count(page, /type="button"/g), 4, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save item stays the only submit');
    assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 3, 'no extra live region is added');
    assert.equal(count(page, /role=/g), 5, 'no extra role is added');
    assert.equal(count(page, /disabled=/g), 4, 'concept select, Save item, Cancel and Delete');
    assert.equal(count(page, /focus-visible/g), 8, 'the focus pairs stay');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.ok(
      page.includes(
        '<form onSubmit={submit} aria-labelledby={ids.form} aria-describedby="lesson-content-intro"',
      ),
      'the form keeps its heading label and intro description',
    );
    assert.ok(page.includes('rememberRowFocus(button)'), 'Delete row focus is still remembered');
    assert.ok(page.includes('restoreRowFocus(focus)'), 'Delete row focus is still restored');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('formTriggerRef'), false, `${file} gained form focus wiring`);
    }
  });
});

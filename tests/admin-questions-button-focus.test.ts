/**
 * Keyboard focus is visible on the four literal-class buttons of the admin
 * Quiz Questions page (`src/routes/admin/questions.tsx`).
 *
 * The toolbar **Add question**, the submit **Save question** and **Cancel**
 * compose the shared `btn` class and therefore already get their `focus:ring`,
 * and the `field` constant carries its own `focus-visible:ring` pair — but
 * **Remove option {i + 1}** and **Add an option** inside the draft form, and
 * the per-row **Edit question** and **Delete question** inside the question
 * list are literal-class buttons with no `:focus-visible` style — and
 * `src/styles.css` has no global rule — so a keyboard user tabbing to them saw
 * no focus indicator. This file locks the exact class strings now ending with
 * the two focus classes, `type="button"` staying the first attribute before
 * the handler and class, and the untouched handlers, `aria-label`s,
 * `disabled`/`aria-busy` wiring, icons, the three shared-`btn` buttons, the
 * draft form structure, the file-wide counts, and that no server function, RPC
 * schema or migration was added.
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

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag plus inner content of the button carrying `label`. */
const buttonOf = (label: string) => {
  assert.ok(page.indexOf(label) > 0, `the "${label}" button is rendered`);
  const labelIdx = page.indexOf(label);
  const open = page.lastIndexOf('<button', labelIdx);
  assert.ok(open > 0, `the "${label}" button has an opening tag`);
  assert.equal(
    page.slice(open, labelIdx).includes('</button>'),
    false,
    `the "${label}" label is inside its button`,
  );
  const close = page.indexOf('</button>', labelIdx) + '</button>'.length;
  return page.slice(open, close);
};

/** The draft form, from its `<form` to its `</form>`. */
const formStart = page.indexOf('<form onSubmit={submit}');
assert.ok(formStart > 0, 'the draft form is rendered');
const formEnd = page.indexOf('</form>', formStart) + '</form>'.length;
const form = page.slice(formStart, formEnd);

/** The question list, from its `<ol>` to its `</ol>`. */
const listStart = page.indexOf('<ol className="space-y-3"');
assert.ok(listStart > 0, 'the question list is rendered');
const listEnd = page.indexOf('</ol>', listStart) + '</ol>'.length;
const list = page.slice(listStart, listEnd);

interface Target {
  name: string;
  element: string;
  className: string;
  icon: string;
  handler: string;
}

const REMOVE: Target = {
  name: 'Remove option',
  element: buttonOf('aria-label={`Remove option ${i + 1}`}'),
  className: `rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40 ${FOCUS_PAIR}`,
  icon: 'X',
  handler: 'onClick={() =>',
};

const ADD_OPTION: Target = {
  name: 'Add an option',
  element: buttonOf('Add an option'),
  className: `mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}`,
  icon: 'Plus',
  handler: "onClick={() => setDraft({ ...draft, options: [...draft.options, ''] })}",
};

const EDIT: Target = {
  name: 'Edit question',
  element: buttonOf('aria-label={`Edit question ${n + 1}`}'),
  className: `rounded-lg p-2 text-muted-foreground hover:bg-primary/10 hover:text-primary ${FOCUS_PAIR}`,
  icon: 'Pencil',
  handler: 'onClick={(e) => edit(q, e.currentTarget)}',
};

const DELETE: Target = {
  name: 'Delete question',
  element: buttonOf('aria-label={`Delete question ${n + 1}`}'),
  className: `rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive ${FOCUS_PAIR}`,
  icon: 'Trash2',
  handler: 'onClick={(e) => remove(q, e.currentTarget)}',
};

describe('Quiz Questions: the four literal-class buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of [REMOVE, ADD_OPTION, EDIT, DELETE]) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each declares type="button" as the first attribute, before the handler, aria and class', () => {
    for (const { name, element } of [REMOVE, ADD_OPTION, EDIT, DELETE]) {
      assert.match(element, /^<button\s+type="button"/, `${name} starts with its button type`);
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt < element.indexOf('onClick='), `${name} puts type before its handler`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
      if (element.includes('aria-label=')) {
        assert.ok(typeAt < element.indexOf('aria-label='), `${name} puts type before its label`);
      }
    }
  });

  it('keeps each handler, icon and accessible label untouched', () => {
    for (const { name, element, icon, handler } of [REMOVE, ADD_OPTION, EDIT, DELETE]) {
      assert.ok(element.includes(handler), `${name} keeps its handler`);
      assert.ok(element.includes(`<${icon} className="h-`), `${name} keeps its icon`);
    }
    assert.ok(REMOVE.element.includes('aria-label={`Remove option ${i + 1}`}'), 'Remove option keeps its label');
    assert.equal(REMOVE.element.includes('disabled={draft.options.length <= MIN_OPTIONS}'), true, 'Remove option keeps its disabled guard');
    assert.ok(EDIT.element.includes('aria-label={`Edit question ${n + 1}`}'), 'Edit keeps its label');
    assert.equal(EDIT.element.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(EDIT.element.includes('aria-busy'), false, 'no aria-busy on Edit');
    assert.ok(DELETE.element.includes('aria-label={`Delete question ${n + 1}`}'), 'Delete keeps its label');
    assert.ok(DELETE.element.includes('disabled={deleting !== null}'), 'Delete keeps its disabled guard');
    assert.ok(DELETE.element.includes('aria-busy={deleting === q.id}'), 'Delete keeps its busy marker');
    assert.equal(count(ADD_OPTION.element, /aria-label=/g), 0, 'Add an option gains no aria-label');
    assert.equal(count(ADD_OPTION.element, /disabled/g), 0, 'Add an option gains no disabled');
  });

  it('the shared-btn buttons keep their classes without an explicit focus pair', () => {
    const add = buttonOf('Add question');
    assert.ok(
      add.includes('className="btn btn-primary flex items-center gap-2"'),
      'the toolbar Add question keeps its btn classes',
    );
    assert.equal(count(add, /focus-visible/g), 0, 'the toolbar Add question relies on the shared btn focus ring');

    const save = buttonOf('Save question');
    assert.ok(
      save.includes('className="btn btn-primary flex items-center gap-2 disabled:opacity-60"'),
      'Save question keeps its btn classes',
    );
    assert.equal(count(save, /focus-visible/g), 0, 'Save question relies on the shared btn focus ring');

    const cancel = buttonOf('Cancel');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its btn classes');
    assert.equal(count(cancel, /focus-visible/g), 0, 'Cancel relies on the shared btn focus ring');
  });
});

describe('Quiz Questions: the form and question list stay locked', () => {
  it('keeps the draft form structure with its fieldset and correct-option radios', () => {
    assert.ok(form.includes('<fieldset>'), 'the options fieldset stays');
    assert.ok(
      form.includes('<legend className="mb-1 text-sm font-medium text-foreground">Options — pick the correct one</legend>'),
      'the options legend stays',
    );
    assert.ok(
      form.includes('checked={draft.correct === i}'),
      'the correct-option radio stays driven by draft.correct',
    );
    assert.ok(form.includes('aria-label={`Option ${i + 1}`}'), 'the option input keeps its label');
    assert.ok(
      form.includes('className={field}'),
      'the option inputs keep using the field class with its own focus ring',
    );
    assert.ok(form.includes('{draft.options.length < MAX_OPTIONS && ('), 'Add an option stays conditional on MAX_OPTIONS');
  });

  it('keeps the question list rows and the saving/deleting status lines', () => {
    assert.ok(list.includes('onClick={(e) => edit(q, e.currentTarget)}'), 'the list still holds the Edit buttons');
    assert.ok(list.includes('onClick={(e) => remove(q, e.currentTarget)}'), 'the list still holds the Delete buttons');
    assert.ok(form.includes("{saving ? 'Saving the question…' : ''}"), 'the saving status stays');
    assert.ok(list.includes("{deleting ? 'Deleting the question…' : ''}"), 'the deleting status stays');
  });

  it('adds no focus handler, pressed state or new control', () => {
    for (const { name, element } of [REMOVE, ADD_OPTION, EDIT, DELETE]) {
      assert.doesNotMatch(element, /tabIndex|tabindex/, `${name} gains no tabIndex`);
      assert.doesNotMatch(element, /\.focus\(/, `${name} gains no focus call`);
      assert.doesNotMatch(element, /aria-pressed/, `${name} gains no pressed toggle`);
    }
    assert.equal(count(page, /tabIndex/g), 1, 'only the form heading keeps its tabIndex');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 10, 'two in the field constant plus the four focus pairs');
    assert.equal(count(page, /<button/g), 7, 'toolbar, two form literal pairs, submit, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 6, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save question stays the only submit');
    assert.equal(count(page, /aria-busy=/g), 2, 'Save question and the per-row Delete marker');
    assert.equal(count(page, /aria-live=/g), 3, 'notice, saving line and deleting line');
    assert.equal(count(page, /disabled=/g), 5, 'concept select, Remove option, Save, Cancel and Delete');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

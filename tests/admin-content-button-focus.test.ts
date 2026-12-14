/**
 * Keyboard focus is visible on the two literal-class buttons of the admin
 * Lesson Content page (`src/routes/admin/content.tsx`).
 *
 * The toolbar **Add item**, the submit **Save item** and **Cancel** compose
 * the shared `btn` class and therefore already get their `focus:ring`, and
 * the `field` constant carries its own `focus-visible:ring` pair — but the
 * per-row **Edit ${c.title}** and **Delete ${c.title}** inside the item list
 * are literal-class buttons with no `:focus-visible` style — and
 * `src/styles.css` has no global rule — so a keyboard user tabbing to them
 * saw no focus indicator. This file locks the exact class strings now ending
 * with the two focus classes, `type="button"` staying the first attribute
 * before the handler, label and class, and the untouched handlers,
 * `aria-label`s, `disabled`/`aria-busy` wiring, icons, the three shared-`btn`
 * buttons, the draft form structure, the item list rows, the file-wide
 * counts, and that no server function, RPC schema or migration was added.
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

/** The item list, from its `<ol>` to its `</ol>`. */
const listStart = page.indexOf('<ol className="space-y-3"');
assert.ok(listStart > 0, 'the item list is rendered');
const listEnd = page.indexOf('</ol>', listStart) + '</ol>'.length;
const list = page.slice(listStart, listEnd);

interface Target {
  name: string;
  element: string;
  className: string;
  icon: string;
  handler: string;
  label: string;
}

const EDIT: Target = {
  name: 'Edit',
  element: buttonOf('aria-label={`Edit ${c.title}`}'),
  className: `rounded-lg p-2 text-muted-foreground hover:bg-primary/10 hover:text-primary ${FOCUS_PAIR}`,
  icon: 'Pencil',
  handler: 'onClick={(e) => edit(c, e.currentTarget)}',
  label: 'aria-label={`Edit ${c.title}`}',
};

const DELETE: Target = {
  name: 'Delete',
  element: buttonOf('aria-label={`Delete ${c.title}`}'),
  className: `rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive ${FOCUS_PAIR}`,
  icon: 'Trash2',
  handler: 'onClick={(e) => remove(c, e.currentTarget)}',
  label: 'aria-label={`Delete ${c.title}`}',
};

describe('Lesson Content: the two literal-class buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of [EDIT, DELETE]) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each declares type="button" as the first attribute, before the handler, label and class', () => {
    for (const { name, element } of [EDIT, DELETE]) {
      assert.match(element, /^<button\s+type="button"/, `${name} starts with its button type`);
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt < element.indexOf('onClick='), `${name} puts type before its handler`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
      assert.ok(typeAt < element.indexOf('aria-label='), `${name} puts type before its label`);
    }
  });

  it('keeps each handler, icon and accessible label untouched', () => {
    for (const { name, element, icon, handler, label } of [EDIT, DELETE]) {
      assert.ok(element.includes(handler), `${name} keeps its handler`);
      assert.ok(element.includes(`<${icon} className="h-4 w-4" aria-hidden="true" />`), `${name} keeps its icon`);
      assert.ok(element.includes(label), `${name} keeps its label`);
    }
    assert.equal(EDIT.element.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(EDIT.element.includes('aria-busy'), false, 'no aria-busy on Edit');
    assert.ok(DELETE.element.includes('disabled={deleting !== null}'), 'Delete keeps its disabled guard');
    assert.ok(DELETE.element.includes('aria-busy={deleting === c.id}'), 'Delete keeps its busy marker');
    assert.ok(
      DELETE.element.indexOf('className=') < DELETE.element.indexOf('disabled={deleting !== null}'),
      'disabled sits after className',
    );
    assert.ok(
      DELETE.element.indexOf('disabled={deleting !== null}') < DELETE.element.indexOf('aria-busy={deleting === c.id}'),
      'aria-busy sits after disabled',
    );
  });

  it('the shared-btn buttons keep their classes without an explicit focus pair', () => {
    const add = buttonOf('Add item');
    assert.ok(
      add.includes('className="btn btn-primary flex items-center gap-2"'),
      'the toolbar Add item keeps its btn classes',
    );
    assert.equal(count(add, /focus-visible/g), 0, 'the toolbar Add item relies on the shared btn focus ring');

    const save = buttonOf('Save item');
    assert.ok(
      save.includes('className="btn btn-primary flex items-center gap-2 disabled:opacity-60"'),
      'Save item keeps its btn classes',
    );
    assert.equal(count(save, /focus-visible/g), 0, 'Save item relies on the shared btn focus ring');

    const cancel = buttonOf('Cancel');
    assert.ok(cancel.includes('className="btn btn-secondary"'), 'Cancel keeps its btn classes');
    assert.equal(count(cancel, /focus-visible/g), 0, 'Cancel relies on the shared btn focus ring');
  });
});

describe('Lesson Content: the form and item list stay locked', () => {
  it('keeps the draft form structure with its heading and field constant', () => {
    assert.ok(
      form.includes('<h3 id={ids.form} ref={formHeadingRef} tabIndex={-1}'),
      'the form heading keeps its focus target',
    );
    assert.ok(
      page.includes(
        "'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';",
      ),
      'the field constant keeps its own focus pair',
    );
    assert.ok(
      form.includes('<button type="submit" disabled={saving} aria-busy={saving}'),
      'the submit stays busy-wired',
    );
    assert.ok(form.includes("{saving ? 'Saving the item…' : ''}"), 'the saving status stays');
  });

  it('keeps the item list rows, the deleting status and the compact previews', () => {
    assert.ok(list.includes('onClick={(e) => edit(c, e.currentTarget)}'), 'the list still holds the Edit buttons');
    assert.ok(list.includes('onClick={(e) => remove(c, e.currentTarget)}'), 'the list still holds the Delete buttons');
    assert.ok(list.includes('aria-label={`Lesson content for ${concept.name}`}'), 'the list keeps its aria-label');
    assert.ok(
      list.includes('<RichText text={c.body} className="mt-2 line-clamp-4 text-sm text-muted-foreground" />'),
      'the compact preview stays',
    );
    assert.ok(
      list.includes('{c.url && <p className="mt-1 break-all text-xs text-muted-foreground">{c.url}</p>}'),
      'the URL line stays',
    );
    assert.ok(list.includes("{deleting ? 'Deleting the item…' : ''}"), 'the deleting status stays');
  });

  it('adds no focus handler, pressed state or new control', () => {
    for (const { name, element } of [EDIT, DELETE]) {
      assert.doesNotMatch(element, /tabIndex|tabindex/, `${name} gains no tabIndex`);
      assert.doesNotMatch(element, /\.focus\(/, `${name} gains no focus call`);
      assert.doesNotMatch(element, /aria-pressed/, `${name} gains no pressed toggle`);
    }
    assert.equal(count(page, /tabIndex/g), 1, 'only the form heading keeps its tabIndex');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 8, 'two in the field constant, two focus pairs and the lesson page link');
    assert.equal(count(page, /<button/g), 5, 'toolbar, submit, Cancel, Edit and Delete');
    assert.equal(count(page, /type="button"/g), 4, 'every non-submit button declares its type');
    assert.equal(count(page, /type="submit"/g), 1, 'Save item stays the only submit');
    assert.equal(count(page, /aria-busy=/g), 2, 'Save item and the per-row Delete marker');
    assert.equal(count(page, /aria-live=/g), 3, 'notice, saving line and deleting line');
    assert.equal(count(page, /disabled=/g), 4, 'concept select, Save item, Cancel and Delete');
    assert.equal(count(page, /aria-label=/g), 3, 'the list label plus Edit and Delete');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

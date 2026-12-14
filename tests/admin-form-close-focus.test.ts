/**
 * Closing the add/edit form on `/admin/concepts` and `/admin/learners`
 * returns keyboard focus to the button that opened it.
 *
 * PR #418 moved focus to the form heading when the card opened, but the **X**
 * and **Cancel** buttons still called `setShowForm(false)` directly. The card
 * (which held focus) then left the DOM and focus fell to `<body>`, so a
 * keyboard or screen-reader user lost their place (WCAG 2.4.3). Both Add
 * buttons — header and empty state — and each row's **Edit** button can open
 * the form, so each page now remembers which trigger was last used.
 *
 * This file locks, per page: the trigger ref declared after the heading ref,
 * both openers saving the trigger before they reveal the form and still moving
 * focus to the heading, `closeForm()` hiding the form and then focusing the
 * remembered trigger, both Add buttons and the row Edit button passing
 * `e.currentTarget`, the X and Cancel buttons wired to `closeForm`, the
 * untouched success path of `handleSubmit`, the file-wide counts, and that no
 * data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const PAGES = [
  {
    name: 'concepts',
    file: join(ROOT, 'src', 'routes', 'admin', 'concepts.tsx'),
    editSignature: 'function openEditForm(concept: ConceptNode, trigger: HTMLButtonElement) {',
    editTrigger: 'onClick={(e) => openEditForm(concept, e.currentTarget)}',
    editOld: 'onClick={() => openEditForm(concept)}',
    addLabel: 'Add Concept',
    buttons: 8,
    roles: 3,
    ariaLive: 2,
    focusVisible: 25,
  },
  {
    name: 'learners',
    file: join(ROOT, 'src', 'routes', 'admin', 'learners.tsx'),
    editSignature:
      'function openEditForm(learner: { userId: string; name?: string; email?: string }, trigger: HTMLButtonElement) {',
    editTrigger: 'onClick={(e) => openEditForm(learner, e.currentTarget)}',
    editOld: 'onClick={() => openEditForm(learner)}',
    addLabel: 'Add Learner',
    buttons: 8,
    roles: 19,
    ariaLive: 3,
    focusVisible: 16,
  },
] as const;

/** The body of a two-space-indented top-level function. */
const functionOf = (page: string, signature: string) => {
  const start = page.indexOf(signature);
  assert.ok(start >= 0, `the page defines ${signature}`);
  const end = page.indexOf('\n  }', start);
  assert.ok(end > start, `${signature} is closed`);
  return page.slice(start, end + '\n  }'.length);
};

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (page: string, anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(page.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const close = page.indexOf('>', page.indexOf('className=', open));
  return page.slice(open, close + 1);
};

const FOCUS_TAIL = `    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`;

const CLOSE_BODY = `function closeForm() {
    setShowForm(false);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
  }`;

describe('admin CRUD form: closing it returns focus to the trigger', () => {
  for (const spec of PAGES) {
    const page = source(spec.file);

    it(`${spec.name}: declares the trigger ref right after the heading ref`, () => {
      assert.ok(
        page.includes(
          '  const formHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formTriggerRef = useRef<HTMLButtonElement | null>(null);',
        ),
        'the trigger ref sits directly after the heading ref',
      );
      assert.equal(
        count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/), 1,
        'one trigger ref',
      );
      assert.equal(count(page, /formTriggerRef/g), 4, 'declaration, two saves and focus');
    });

    it(`${spec.name}: both openers remember the trigger before revealing the form`, () => {
      for (const [label, signature] of [
        ['edit', spec.editSignature],
        ['new', 'function openNewForm(trigger: HTMLButtonElement) {'],
      ] as const) {
        const opener = functionOf(page, signature);
        assert.ok(opener.includes('formTriggerRef.current = trigger;'), `${label} stores the trigger`);
        assert.ok(
          opener.indexOf('formTriggerRef.current = trigger;') < opener.indexOf('setShowForm(true);'),
          `${label} remembers the trigger before the form is revealed`,
        );
        assert.ok(opener.endsWith(FOCUS_TAIL), `${label} still moves focus to the heading`);
      }
      const edit = functionOf(page, spec.editSignature);
      assert.ok(edit.includes('setEditing'), 'the edit opener still restores the row');
      assert.ok(edit.includes('setFormData('), 'the edit opener still fills the form');
    });

    it(`${spec.name}: the closer hides the form then focuses the trigger`, () => {
      const close = functionOf(page, 'function closeForm() {');
      assert.equal(close, CLOSE_BODY, 'the closer hides the form then focuses the remembered trigger');
      assert.ok(
        close.indexOf('setShowForm(false);') < close.indexOf('formTriggerRef.current?.focus()'),
        'the form is hidden before focus returns',
      );
      assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), 1, 'one trigger focus call');
    });

    it(`${spec.name}: both Add buttons pass their own element to the opener`, () => {
      assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both triggers pass themselves');
      assert.equal(count(page, /onClick=\{openNewForm\}/g), 0, 'no trigger keeps the argument-less handler');
      assert.ok(page.includes(spec.addLabel), 'the Add label stays');
    });

    it(`${spec.name}: the row Edit button passes its own element to the edit opener`, () => {
      assert.equal(count(page, new RegExp(spec.editTrigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, 'Edit passes itself');
      assert.equal(
        count(page, new RegExp(spec.editOld.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 0,
        'Edit no longer uses the argument-less handler',
      );
      const editButton = buttonAt(page, spec.editTrigger);
      assert.ok(editButton.includes('title="Edit"'), 'Edit keeps its title');
      assert.ok(editButton.includes('type="button"'), 'Edit stays a plain button');
    });

    it(`${spec.name}: the X and Cancel buttons use closeForm`, () => {
      assert.equal(count(page, /onClick=\{closeForm\}/g), 2, 'the close button and Cancel call the closer');
      assert.equal(count(page, /onClick=\{\(\) => setShowForm\(false\)\}/g), 0, 'no bare setter closes the card');
      assert.ok(buttonAt(page, 'aria-label="Close the form"').includes('onClick={closeForm}'), 'the X button returns focus');
      assert.ok(buttonAt(page, 'Cancel').includes('onClick={closeForm}'), 'Cancel returns focus');
      assert.equal(count(page, /aria-label="Close the form"/g), 1, 'the close button stays');
      assert.equal(count(page, /Cancel\s*<\/button>/g), 1, 'Cancel stays');
    });

    it(`${spec.name}: the success path still hides the form without moving focus`, () => {
      const submit = functionOf(page, 'async function handleSubmit(e: React.FormEvent) {');
      assert.ok(submit.includes('setShowForm(false);'), 'the form still closes on success');
      assert.equal(submit.includes('formTriggerRef'), false, 'the success path adds no focus move');
    });

    it(`${spec.name}: the surrounding structure and counts stay`, () => {
      assert.equal(count(page, /requestAnimationFrame/g), 4, 'banner dismiss, both openers and closer');
      assert.equal(count(page, /formHeadingRef/g), 4, 'declaration, two opener focus calls and heading ref');
      assert.equal(count(page, /openNewForm\(/g), 3, 'declaration and two Add triggers');
      assert.equal(count(page, /openEditForm\(/g), 2, 'declaration and Edit trigger');
      assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'the page heading and the form heading are focusable');
      assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
      assert.equal(count(page, /<button/g), spec.buttons, 'the button count stays');
      assert.equal(count(page, /role=/g), spec.roles, 'no extra role is added');
      assert.equal(count(page, /aria-live/g), spec.ariaLive, 'no extra live region is added');
      assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
      assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
      assert.equal(count(page, /focus-visible/g), spec.focusVisible, 'the focus pairs stay');
    });
  }
});

describe('admin CRUD form close focus: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    for (const spec of PAGES) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(source(spec.file)),
        false,
        `${spec.name}: the page adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('formTriggerRef'), false, `${file} gained form focus wiring`);
    }
  });
});

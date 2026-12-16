/**
 * Closing the add/edit form on `/admin/concepts` and `/admin/learners`
 * returns keyboard focus to the button that opened it.
 *
 * PR #418 moved focus to the form heading when the card opened, but the **X**
 * and **Cancel** buttons still called `setShowForm(false)` directly and the
 * per-row **Edit** trigger was not remembered. The card (which held focus)
 * then left the DOM and focus fell to `<body>`, so a keyboard or
 * screen-reader user lost their place (WCAG 2.4.3). Three buttons can open
 * the form — the header Add button, the empty-state Add button, or a row's
 * Edit button — so each page now remembers whichever one was last used.
 *
 * This file locks, per page: the trigger ref declared after the heading ref,
 * both `openNewForm(trigger)` and `openEditForm(..., trigger)` saving the
 * trigger before they reveal the form, `closeForm()` hiding the form and then
 * focusing the remembered trigger, both Add buttons and the Edit button
 * passing `e.currentTarget`, the X and Cancel buttons wired to `closeForm`,
 * the untouched success path of `handleSubmit`, the file-wide counts, and
 * that no data path was added.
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
    buttons: 8,
    roles: 3,
    ariaLive: 2,
    focusVisible: 25,
    requestFrames: 4,
    triggerRefs: 4,
    saveReturnsFocus: false,
  },
  {
    name: 'learners',
    file: join(ROOT, 'src', 'routes', 'admin', 'learners.tsx'),
    editSignature:
      'function openEditForm(learner: { userId: string; name?: string; email?: string }, trigger: HTMLButtonElement) {',
    editTrigger: 'onClick={(e) => openEditForm(learner, e.currentTarget)}',
    buttons: 8,
    roles: 19,
    ariaLive: 3,
    focusVisible: 16,
    requestFrames: 5,
    triggerRefs: 5,
    saveReturnsFocus: true,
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

const OPENER_TAIL = `    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`;

const CLOSE_TAIL = `    setShowForm(false);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
  }`;

describe('admin concepts/learners form: closing it returns focus to the trigger', () => {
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
        count(page, /const formTriggerRef = useRef<HTMLButtonElement \| null>\(null\);/),
        1,
        'one trigger ref',
      );
      assert.equal(count(page, /formTriggerRef/g), spec.triggerRefs, 'declaration, two openers, closer and save focus');
    });

    it(`${spec.name}: both openers remember the trigger before revealing the form`, () => {
      const create = functionOf(page, 'function openNewForm(trigger: HTMLButtonElement) {');
      const edit = functionOf(page, spec.editSignature);
      for (const [kind, body] of [
        ['new', create],
        ['edit', edit],
      ] as const) {
        assert.ok(body.includes('formTriggerRef.current = trigger;'), `${kind} opener stores the trigger`);
        assert.ok(
          body.indexOf('formTriggerRef.current = trigger;') < body.indexOf('setShowForm(true);'),
          `${kind} opener remembers the trigger before the form is revealed`,
        );
        assert.ok(body.endsWith(OPENER_TAIL), `${kind} opener still moves focus to the heading`);
      }
      assert.ok(edit.includes('setEditingConcept(concept);') || edit.includes('setEditingLearner({'), 'the edit body stays');
      assert.ok(edit.includes('setFormData({'), 'the edit form data stays');
    });

    it(`${spec.name}: the closer hides the form then focuses the trigger`, () => {
      const close = functionOf(page, 'function closeForm() {');
      assert.ok(close.endsWith(CLOSE_TAIL), 'the closer ends with the focus frame');
      assert.ok(
        close.indexOf('setShowForm(false);') < close.indexOf('formTriggerRef.current?.focus()'),
        'the form is hidden before focus returns',
      );
      assert.equal(count(page, /formTriggerRef\.current\?\.focus\(\)/g), spec.saveReturnsFocus ? 2 : 1, 'closer focus and optional save focus');
    });

    it(`${spec.name}: both Add buttons pass their own element to the opener`, () => {
      assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both triggers pass themselves');
      assert.equal(count(page, /onClick=\{openNewForm\}/g), 0, 'no trigger keeps the argument-less handler');
      assert.ok(
        page.includes('Add Concept') || page.includes('Add Learner'),
        'the Add label stays',
      );
    });

    it(`${spec.name}: the Edit button passes its own element to the edit opener`, () => {
      assert.equal(count(page, new RegExp(spec.editTrigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1);
      assert.equal(page.includes('onClick={() => openEditForm('), false, 'Edit no longer drops its element');
      const editButton = buttonAt(page, spec.editTrigger);
      assert.ok(editButton.includes('title="Edit"'), 'Edit keeps its title');
      assert.equal(editButton.includes('disabled'), false, 'no disabled on Edit');
      assert.equal(editButton.includes('aria-busy'), false, 'no aria-busy on Edit');
    });

    it(`${spec.name}: the X and Cancel buttons use closeForm`, () => {
      assert.equal(count(page, /onClick=\{closeForm\}/g), 2, 'the close button and Cancel call the closer');
      assert.equal(count(page, /onClick=\{\(\) => setShowForm\(false\)\}/g), 0, 'no bare setter closes the card');
      assert.ok(buttonAt(page, 'aria-label="Close the form"').includes('onClick={closeForm}'), 'the X button returns focus');
      assert.ok(buttonAt(page, 'Cancel').includes('onClick={closeForm}'), 'Cancel returns focus');
      assert.equal(count(page, /aria-label="Close the form"/g), 1, 'the close button stays');
      assert.equal(count(page, /Cancel\s*<\/button>/g), 1, 'Cancel stays');
    });

    it(`${spec.name}: the success path hides the form and ${spec.saveReturnsFocus ? 'returns focus to the trigger' : 'leaves focus alone'}`, () => {
      const submit = functionOf(page, 'async function handleSubmit(e: React.FormEvent) {');
      assert.ok(submit.includes('setShowForm(false);'), 'the form still closes on success');
      assert.equal(submit.includes('closeForm'), false, 'the success path does not use the closer');
      if (spec.saveReturnsFocus) {
        assert.equal(count(submit, /formTriggerRef/g), 1, 'one focus return on save');
        assert.ok(
          submit.includes('      requestAnimationFrame(() => formTriggerRef.current?.focus());'),
          'the saved form restores focus via requestAnimationFrame',
        );
      } else {
        assert.equal(submit.includes('formTriggerRef'), false, 'the success path adds no focus move');
      }
    });

    it(`${spec.name}: the surrounding structure and counts stay`, () => {
      assert.equal(count(page, /requestAnimationFrame/g), spec.requestFrames, 'banner dismiss, two openers, closer and optional save focus');
      assert.equal(count(page, /formHeadingRef/g), 4, 'declaration, two opener focuses and heading ref');
      assert.equal(count(page, /tabIndex={-1}/g), 2, 'the page heading and the form heading are focusable');
      assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
      assert.equal(count(page, /<button/g), spec.buttons, 'the button count stays');
      assert.equal(count(page, /type="button"/g), 7, 'the plain-button count stays');
      assert.equal(count(page, /type="submit"/g), 1, 'one submit stays');
      assert.equal(count(page, /role=/g), spec.roles, 'no extra role is added');
      assert.equal(count(page, /aria-live/g), spec.ariaLive, 'no extra live region is added');
      assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
      assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
      assert.equal(count(page, /focus-visible/g), spec.focusVisible, 'the focus pairs stay');
    });
  }
});

describe('admin concepts/learners form close focus: no new data path', () => {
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
      assert.equal(other.includes('form-close-focus'), false, `${file} gained form focus wiring`);
    }
  });
});

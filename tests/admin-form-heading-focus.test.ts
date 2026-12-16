/**
 * Opening the add/edit form on `/admin/concepts` and `/admin/learners` moves
 * keyboard focus to the form heading.
 *
 * Both pages reveal the form card through `AnimatePresence`. Before this
 * change the trigger button (**Add Concept** / **Add Learner**, or a row's
 * **Edit**) kept focus while the new card appeared further down the page, so
 * a keyboard or screen-reader user was not told that the form had opened
 * (WCAG 2.4.3). Following the pattern of `/admin/content` (`openForm` →
 * `requestAnimationFrame` → `formHeadingRef.current?.focus()`), each page now
 * carries a second heading ref, both openers end with the focus call after
 * `setShowForm(true)`, and the form `<h2>` is programmatically focusable
 * (`tabIndex={-1}`) with a visible-focus-free `focus:outline-none` class.
 *
 * This file locks, per page: the ref declaration next to the banner ref, the
 * two opener bodies ending with the focus call, the exact `<h2>` attributes
 * and conditional text, the untouched triggers/close/Cancel/submit handlers,
 * the banner alert, the file-wide counts, and that no data path was added.
 * The banner-dismiss focus stays locked by
 * `tests/admin-error-banner-dismiss-focus.test.ts`.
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
    newTrigger: 'onClick={(e) => openNewForm(e.currentTarget)}',
    h2Text: "{editingConcept ? 'Edit Concept' : 'New Concept'}",
    buttons: 8,
    typeButton: 7,
    typeSubmit: 1,
    ariaBusy: 2,
    ariaLive: 2,
    roles: 3,
    disabled: 4,
    focusVisible: 25,
    requestFrames: 5,
  },
  {
    name: 'learners',
    file: join(ROOT, 'src', 'routes', 'admin', 'learners.tsx'),
    editSignature:
      'function openEditForm(learner: { userId: string; name?: string; email?: string }, trigger: HTMLButtonElement) {',
    editTrigger: 'onClick={(e) => openEditForm(learner, e.currentTarget)}',
    newTrigger: 'onClick={(e) => openNewForm(e.currentTarget)}',
    h2Text: "{editingLearner ? 'Edit Learner' : 'New Learner'}",
    buttons: 8,
    typeButton: 7,
    typeSubmit: 1,
    ariaBusy: 2,
    ariaLive: 3,
    roles: 19,
    disabled: 3,
    focusVisible: 16,
    requestFrames: 5,
  },
] as const;

const pageOf = (file: string) => source(file);

/** The body of a two-space-indented top-level function. */
const functionOf = (page: string, signature: string) => {
  const start = page.indexOf(signature);
  assert.ok(start >= 0, `the page defines ${signature}`);
  const end = page.indexOf('\n  }', start);
  assert.ok(end > start, `${signature} is closed`);
  return page.slice(start, end + '\n  }'.length);
};

const FOCUS_TAIL = `    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`;

/** The whole form heading. */
const formHeadingOf = (page: string) => {
  const open = page.indexOf('<h2');
  assert.ok(open >= 0, 'the page renders a form heading');
  const close = page.indexOf('</h2>', open);
  assert.ok(close > open, 'the form heading is closed');
  return page.slice(open, close + '</h2>'.length);
};

describe('admin CRUD form: opening it moves focus to the form heading', () => {
  for (const spec of PAGES) {
    const page = pageOf(spec.file);
    const heading = formHeadingOf(page);

    it(`${spec.name}: declares the form heading ref after the banner ref`, () => {
      assert.equal(
        page.includes(
          `  const bannerHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formHeadingRef = useRef<HTMLHeadingElement>(null);`,
        ),
        true,
        'the form ref sits directly after the banner ref',
      );
      assert.equal(count(page, /const formHeadingRef = useRef<HTMLHeadingElement>\(null\);/g), 1);
      assert.equal(count(page, /useRef<HTMLHeadingElement>\(null\)/g), 2, 'one ref per heading');
    });

    it(`${spec.name}: both openers refocus the heading after revealing the form`, () => {
      const edit = functionOf(page, spec.editSignature);
      const create = functionOf(page, 'function openNewForm(trigger: HTMLButtonElement) {');
      assert.ok(edit.endsWith(FOCUS_TAIL), 'the edit opener ends with the focus frame');
      assert.ok(create.endsWith(FOCUS_TAIL), 'the new opener ends with the focus frame');
      assert.equal(count(page, /requestAnimationFrame/g), spec.requestFrames, 'the banner, both openers, the closer and the learners save focus');
      assert.equal(count(page, /formHeadingRef\.current\?\.focus\(\)/g), 2, 'two focus calls');
      assert.ok(
        page.indexOf('setShowForm(true);') < page.indexOf('formHeadingRef.current?.focus()'),
        'the form is revealed before focus moves',
      );
    });

    it(`${spec.name}: the form heading is focusable with its text intact`, () => {
      assert.ok(
        heading.startsWith(
          '<h2 ref={formHeadingRef} tabIndex={-1} className="text-lg font-semibold text-foreground focus:outline-none">',
        ),
        'ref and tabIndex come before the literal class',
      );
      assert.ok(heading.includes(spec.h2Text), 'the conditional title stays');
      assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
      assert.equal(count(page, /tabIndex/g), 2, 'the page heading and the form heading are focusable');
    });

    it(`${spec.name}: the triggers and the form controls are untouched`, () => {
      assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both Add buttons still open the form');
      assert.equal(count(page, new RegExp(spec.editTrigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1);
      assert.equal(count(page, /aria-label="Close the form"/g), 1, 'the close button stays');
      assert.equal(count(page, /onClick=\{closeForm\}/g), 2, 'the close and Cancel still hide the form');
      assert.equal(count(page, /Cancel\s*<\/button>/g), 1, 'Cancel stays');
      assert.equal(count(page, /<button/g), spec.buttons, 'the button count stays');
      assert.equal(count(page, /type="button"/g), spec.typeButton, 'the plain-button count stays');
      assert.equal(count(page, /type="submit"/g), spec.typeSubmit, 'one submit stays');
      assert.equal(count(page, /aria-busy/g), spec.ariaBusy, 'the busy markers stay');
      assert.equal(count(page, /disabled=/g), spec.disabled, 'the disabled guards stay');
      assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    });

    it(`${spec.name}: the banner, roles and live regions stay`, () => {
      assert.equal(count(page, /role="alert"/g), 1, 'the error banner stays an alert');
      assert.equal(count(page, /role=/g), spec.roles, 'no extra role is added');
      assert.equal(count(page, /aria-live/g), spec.ariaLive, 'no extra live region is added');
      assert.equal(count(page, /focus-visible/g), spec.focusVisible, 'the focus pairs stay');
    });
  }
});

describe('admin CRUD form heading focus: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    for (const spec of PAGES) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(pageOf(spec.file)),
        false,
        `${spec.name}: the page adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('form-heading-focus'), false, `${file} gained form focus wiring`);
    }
  });
});

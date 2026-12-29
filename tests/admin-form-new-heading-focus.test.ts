/**
 * Opening the add form on `/admin/states` and `/admin/prerequisites` moves
 * keyboard focus to the form heading.
 *
 * Both pages reveal the form card through `AnimatePresence` from an **Add
 * Knowledge State** / **Add Prerequisite** button. Before this change the
 * trigger kept focus while the new card appeared further down the page, so a
 * keyboard or screen-reader user was not told that the form had opened
 * (WCAG 2.4.3). Following the pattern of PR #418 (`/admin/concepts` and
 * `/admin/learners`), each page now carries a second heading ref, both openers
 * call `openNewForm(trigger)` which remembers the trigger and ends with the
 * focus frame after `setShowForm(true)`, and the form `<h2>` is programmatically
 * focusable (`tabIndex={-1}`) with a visible-focus-free `focus:outline-none`
 * class.
 *
 * This file locks, per page: the ref declaration next to the banner ref, the
 * helper body ending with the focus call, the two triggers calling the helper
 * with their labels/icons/guards intact, the exact `<h2>` attributes and text,
 * the untouched close/Cancel controls (on `/admin/states` and
 * `/admin/prerequisites` the submit handler gained its own success focus
 * return, locked by `tests/admin-state-save-focus.test.ts` and
 * `tests/admin-prerequisite-save-focus.test.ts`), the banner alert, the
 * file-wide counts, and that no data path was added. The banner-dismiss focus
 * stays locked by `tests/admin-error-banner-dismiss-focus.test.ts`.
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
    name: 'states',
    file: join(ROOT, 'src', 'routes', 'admin', 'states.tsx'),
    h2Text: 'Track Knowledge State',
    addLabel: 'Add Knowledge State',
    headerGuard: 'disabled={!canCreateState}',
    emptyGuard: '',
    buttons: 7,
    typeButton: 6,
    typeSubmit: 1,
    ariaBusy: 2,
    ariaLive: 2,
    roles: 21,
    disabled: 4,
    focusVisible: 17,
    focusFrames: 4,
  },
  {
    name: 'prerequisites',
    file: join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx'),
    h2Text: 'New Prerequisite',
    addLabel: 'Add Prerequisite',
    headerGuard: 'disabled={concepts.length < 2}',
    emptyGuard: 'disabled={concepts.length < 2}',
    buttons: 7,
    typeButton: 6,
    typeSubmit: 1,
    ariaBusy: 2,
    ariaLive: 2,
    roles: 18,
    disabled: 5,
    focusVisible: 14,
    focusFrames: 4,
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

const FOCUS_TAIL = `    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`;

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

/** The whole form heading. */
const formHeadingOf = (page: string) => {
  const open = page.indexOf('<h2');
  assert.ok(open >= 0, 'the page renders a form heading');
  const close = page.indexOf('</h2>', open);
  assert.ok(close > open, 'the form heading is closed');
  return page.slice(open, close + '</h2>'.length);
};

describe('admin add form: opening it moves focus to the form heading', () => {
  for (const spec of PAGES) {
    const page = pageOf(spec.file);
    const heading = formHeadingOf(page);

    it(`${spec.name}: declares the form heading ref after the banner ref`, () => {
      assert.equal(
        page.includes(
          '  const bannerHeadingRef = useRef<HTMLHeadingElement>(null);\n  const formHeadingRef = useRef<HTMLHeadingElement>(null);',
        ),
        true,
        'the form ref sits directly after the banner ref',
      );
      assert.equal(count(page, /const formHeadingRef = useRef<HTMLHeadingElement>\(null\);/g), 1);
      assert.equal(count(page, /useRef<HTMLHeadingElement>\(null\)/g), 2, 'one ref per heading');
    });

    it(`${spec.name}: the opener refocuses the heading after revealing the form`, () => {
      const create = functionOf(page, 'function openNewForm(trigger: HTMLButtonElement) {');
      assert.ok(create.endsWith(FOCUS_TAIL), 'the opener ends with the focus frame');
      assert.equal(
        count(page, /requestAnimationFrame/g),
        spec.focusFrames,
        'the banner dismiss, the opener, the closer and the save focus',
      );
      assert.equal(count(page, /formHeadingRef\.current\?\.focus\(\)/g), 1, 'one heading focus call');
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
      assert.ok(heading.includes(spec.h2Text), 'the title stays');
      assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
      assert.equal(count(page, /tabIndex/g), 2, 'the page heading and the form heading are focusable');
    });

    it(`${spec.name}: both Add buttons call the opener and keep their labels and guards`, () => {
      assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both Add buttons open the form');
      assert.equal(count(page, /onClick=\{\(\) => setShowForm\(true\)\}/g), 0, 'no trigger keeps the bare setter');
      const header = buttonAt(page, spec.addLabel);
      assert.ok(header.includes('onClick={(e) => openNewForm(e.currentTarget)}'), 'the header trigger calls the helper');
      assert.ok(header.includes(spec.headerGuard), 'the header keeps its guard');
      assert.ok(page.includes(spec.addLabel), 'the trigger keeps its label');
      if (spec.emptyGuard) {
        assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both triggers call the helper');
        assert.equal(
          count(page, /disabled=\{concepts\.length < 2\}/g),
          2,
          'both triggers keep the guard',
        );
      }
    });

    it(`${spec.name}: the close, Cancel and submit controls are untouched`, () => {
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

describe('admin add form heading focus: no new data path', () => {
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
      assert.equal(other.includes('form-new-heading-focus'), false, `${file} gained form focus wiring`);
    }
  });
});

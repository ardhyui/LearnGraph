/**
 * Closing the add form on `/admin/states` and `/admin/prerequisites` returns
 * keyboard focus to the button that opened it.
 *
 * PR #419 moved focus to the form heading when the card opened, but the **X**
 * and **Cancel** buttons still called `setShowForm(false)` directly. The card
 * (which held focus) then left the DOM and focus fell to `<body>`, so a
 * keyboard or screen-reader user lost their place (WCAG 2.4.3). Both add
 * buttons — header and empty state — can open the form, so the page now
 * remembers which one was last used.
 *
 * This file locks, per page: the trigger ref declared after the heading ref,
 * `openNewForm(trigger)` saving the trigger before it reveals the form,
 * `closeForm()` hiding the form and then focusing the remembered trigger, both
 * Add buttons passing `e.currentTarget`, the X and Cancel buttons wired to
 * `closeForm`, the success path of `handleSubmit` (on `/admin/states` and
 * `/admin/prerequisites` a successful save now also returns focus to the
 * remembered trigger, after the resets and before the catch), the file-wide
 * counts, and that no data path was added.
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
    buttons: 7,
    roles: 20,
    ariaLive: 2,
    triggerRefs: 4,
    triggerFocusCalls: 2,
    focusFrames: 4,
    saveReturnsFocus: true,
    saveFocusAfter: '      fetchStates();',
  },
  {
    name: 'prerequisites',
    file: join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx'),
    buttons: 7,
    roles: 18,
    ariaLive: 2,
    triggerRefs: 4,
    triggerFocusCalls: 2,
    focusFrames: 4,
    saveReturnsFocus: true,
    saveFocusAfter: "      setFormData({ from: '', to: '', strength: 'required', reason: '' });",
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

const CLOSE_TAIL = `    setShowForm(false);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
  }`;

describe('admin add form: closing it returns focus to the trigger', () => {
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
      assert.equal(
        count(page, /formTriggerRef/g),
        spec.triggerRefs,
        'declaration, remember and focus calls',
      );
    });

    it(`${spec.name}: the opener remembers the trigger before revealing the form`, () => {
      const create = functionOf(page, 'function openNewForm(trigger: HTMLButtonElement) {');
      assert.ok(create.includes('formTriggerRef.current = trigger;'), 'the opener stores the trigger');
      assert.ok(
        create.indexOf('formTriggerRef.current = trigger;') < create.indexOf('setShowForm(true);'),
        'the trigger is remembered before the form is revealed',
      );
      assert.ok(
        create.endsWith(
          `    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }`,
        ),
        'the opener still moves focus to the heading',
      );
    });

    it(`${spec.name}: the closer hides the form then focuses the trigger`, () => {
      const close = functionOf(page, 'function closeForm() {');
      assert.ok(close.endsWith(CLOSE_TAIL), 'the closer ends with the focus frame');
      assert.ok(
        close.indexOf('setShowForm(false);') < close.indexOf('formTriggerRef.current?.focus()'),
        'the form is hidden before focus returns',
      );
      assert.equal(
        count(page, /formTriggerRef\.current\?\.focus\(\)/g),
        spec.triggerFocusCalls,
        'the closer and the save focus the trigger',
      );
    });

    it(`${spec.name}: both Add buttons pass their own element to the opener`, () => {
      assert.equal(count(page, /onClick=\{\(e\) => openNewForm\(e\.currentTarget\)\}/g), 2, 'both triggers pass themselves');
      assert.equal(count(page, /onClick=\{openNewForm\}/g), 0, 'no trigger keeps the argument-less handler');
      assert.ok(page.includes('Add Knowledge State') || page.includes('Add Prerequisite'), 'the Add label stays');
    });

    it(`${spec.name}: the X and Cancel buttons use closeForm`, () => {
      assert.equal(count(page, /onClick=\{closeForm\}/g), 2, 'the close button and Cancel call the closer');
      assert.equal(count(page, /onClick=\{\(\) => setShowForm\(false\)\}/g), 0, 'no bare setter closes the card');
      assert.ok(buttonAt(page, 'aria-label="Close the form"').includes('onClick={closeForm}'), 'the X button returns focus');
      assert.ok(buttonAt(page, 'Cancel').includes('onClick={closeForm}'), 'Cancel returns focus');
      assert.equal(count(page, /aria-label="Close the form"/g), 1, 'the close button stays');
      assert.equal(count(page, /Cancel\s*<\/button>/g), 1, 'Cancel stays');
    });

    it(`${spec.name}: the success path hides the form and ${spec.saveReturnsFocus ? 'returns focus to the trigger' : 'moves no focus'}`, () => {
      const submit = functionOf(page, 'async function handleSubmit(e: React.FormEvent) {');
      assert.ok(submit.includes('setShowForm(false);'), 'the form still closes on success');
      if (spec.saveReturnsFocus) {
        assert.equal(count(submit, /formTriggerRef/g), 1, 'exactly one focus return on save');
        assert.ok(
          submit.includes(
            `${spec.saveFocusAfter}\n      requestAnimationFrame(() => formTriggerRef.current?.focus());`,
          ),
          'focus is scheduled after the resets',
        );
        assert.ok(
          submit.indexOf('requestAnimationFrame(() => formTriggerRef.current?.focus());') <
            submit.indexOf('} catch (err)'),
          'focus is scheduled in the success block before the catch',
        );
      } else {
        assert.equal(submit.includes('formTriggerRef'), false, 'the success path adds no focus move');
      }
    });

    it(`${spec.name}: the surrounding structure and counts stay`, () => {
      assert.equal(
        count(page, /requestAnimationFrame/g),
        spec.focusFrames,
        'the banner dismiss, the opener, the closer and the save focus',
      );
      assert.equal(count(page, /formHeadingRef/g), 3, 'declaration, opener focus and heading ref');
      assert.equal(count(page, /tabIndex={-1}/g), 2, 'the page heading and the form heading are focusable');
      assert.equal(count(page, /focus:outline-none/g), 1, 'only the form heading suppresses its outline');
      assert.equal(count(page, /<button/g), spec.buttons, 'the button count stays');
      assert.equal(count(page, /role=/g), spec.roles, 'no extra role is added');
      assert.equal(count(page, /aria-live/g), spec.ariaLive, 'no extra live region is added');
      assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
      assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    });
  }
});

describe('admin add form close focus: no new data path', () => {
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
      assert.equal(other.includes('form-close-heading-focus'), false, `${file} gained form focus wiring`);
    }
  });
});

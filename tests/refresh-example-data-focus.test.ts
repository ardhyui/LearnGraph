/**
 * Keyboard focus is visible on all three buttons of the "Refresh example
 * data" component (`src/components/RefreshExampleData.tsx`).
 *
 * The component renders three buttons: the **Refresh example data** trigger
 * (only shown while an example state is stale), the **Refresh dates**
 * confirmation and **Cancel** inside the `role="group"` block. They already
 * had `type="button"`, `ref` focus management, `disabled` and (on the
 * trigger) `aria-busy` + a live status line (guarded by
 * `tests/demo-refresh.test.ts`), but no `:focus-visible` style, and
 * `src/styles.css` has no global rule, so a keyboard user tabbing through
 * them saw no focus indicator. This file locks the exact class strings with
 * the two focus classes appended at the end, each button's attributes in
 * order, its decorative icons and conditional labels, the focus management
 * refs and the file-wide counts. No server function, RPC schema or
 * migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'RefreshExampleData.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const component = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (anchor: string) => {
  assert.equal(component.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = component.indexOf(anchor);
  const open = component.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = component.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return component.slice(open, close + '</button>'.length);
};

const TRIGGER = buttonAt('data-testid="refresh-example-dates"');
const CONFIRM = buttonAt('onClick={() => void refresh()}');
const CANCEL = buttonAt('onClick={cancel}');

/** Literal-class buttons: exact class string with the focus pair at the end. */
const LITERAL_BUTTONS: Array<{ name: string; element: string; className: string }> = [
  {
    name: 'Refresh example data trigger',
    element: TRIGGER,
    className: `btn btn-secondary inline-flex min-h-10 items-center justify-center gap-2 disabled:opacity-60 ${FOCUS_PAIR}`,
  },
  {
    name: 'Refresh dates confirmation',
    element: CONFIRM,
    className: `btn btn-primary inline-flex min-h-10 items-center justify-center gap-2 disabled:opacity-60 ${FOCUS_PAIR}`,
  },
  {
    name: 'Cancel',
    element: CANCEL,
    className: `btn btn-secondary inline-flex min-h-10 items-center justify-center disabled:opacity-60 ${FOCUS_PAIR}`,
  },
];

describe('RefreshExampleData: every button shows keyboard focus', () => {
  it('each literal class ends with the focus pair exactly once', () => {
    for (const { name, element, className } of LITERAL_BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each button declares type="button" before its handler and class', () => {
    for (const { name, element } of LITERAL_BUTTONS) {
      assert.ok(element.includes('type="button"'), `${name} keeps type="button"`);
      assert.ok(
        element.indexOf('type="button"') < element.indexOf('onClick='),
        `${name} puts type before its handler`,
      );
      assert.ok(
        element.indexOf('type="button"') < element.indexOf('className='),
        `${name} puts type before its class`,
      );
      if (element.includes('ref=')) {
        assert.ok(
          element.indexOf('ref=') < element.indexOf('type="button"'),
          `${name} keeps its ref before type`,
        );
      }
    }
  });
});

describe('RefreshExampleData: the buttons keep their behaviour', () => {
  it('the trigger keeps its ref, inline handler, guards and testid', () => {
    assert.ok(TRIGGER.includes('ref={triggerRef}'), 'the trigger ref stays');
    assert.ok(
      TRIGGER.includes('onClick={() => {') && TRIGGER.includes("setNotice('');"),
      'the inline handler still clears the notice first',
    );
    assert.ok(TRIGGER.includes("setError('');"), 'the inline handler still clears the error');
    assert.ok(TRIGGER.includes('setConfirming(true);'), 'the inline handler still opens the confirm step');
    assert.ok(TRIGGER.includes('disabled={busy || confirming}'), 'disabled still follows busy and confirming');
    assert.ok(TRIGGER.includes('aria-busy={busy}'), 'aria-busy is still driven by busy');
    assert.ok(TRIGGER.includes('data-testid="refresh-example-dates"'), 'the test id stays');
  });

  it('the confirm and cancel buttons keep their handlers and guards', () => {
    assert.ok(CONFIRM.includes('ref={confirmRef}'), 'the confirm ref stays');
    assert.ok(CONFIRM.includes('onClick={() => void refresh()}'), 'the confirm handler stays');
    assert.ok(CONFIRM.includes('disabled={busy}'), 'the confirm guard stays');
    assert.ok(CANCEL.includes('onClick={cancel}'), 'the cancel handler stays');
    assert.ok(CANCEL.includes('disabled={busy}'), 'the cancel guard stays');
  });

  it('keeps the decorative icons and the conditional labels', () => {
    assert.ok(
      TRIGGER.includes('<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />'),
      'the trigger spinner stays decorative',
    );
    assert.ok(
      TRIGGER.includes('<CalendarClock className="h-4 w-4" aria-hidden="true" />'),
      'the trigger calendar icon stays decorative',
    );
    assert.ok(
      TRIGGER.includes("{busy ? 'Refreshing example data…' : 'Refresh example data'}"),
      'the trigger label stays conditional',
    );
    assert.ok(
      CONFIRM.includes('{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'),
      'the confirm spinner still renders only while busy',
    );
    assert.ok(
      CONFIRM.includes("{busy ? 'Refreshing…' : 'Refresh dates'}"),
      'the confirm label stays conditional',
    );
    assert.equal(count(CANCEL, />\s*Cancel\s*</g), 1, 'the Cancel label stays once');
  });
});

describe('RefreshExampleData: the flow and focus management stay intact', () => {
  it('keeps the confirm group and its label', () => {
    assert.ok(component.includes('role="group"'), 'the confirm group keeps its role');
    assert.ok(
      component.includes('aria-label="Refresh example data"'),
      'the confirm group keeps its label',
    );
    assert.ok(
      component.includes('Move the example learners’ review dates relative to today?'),
      'the confirm copy stays',
    );
  });

  it('keeps the ref-driven focus flow', () => {
    assert.ok(component.includes('if (confirming) confirmRef.current?.focus();'), 'confirming still focuses confirm');
    assert.ok(component.includes('triggerRef.current?.focus();'), 'cancel still returns focus to the trigger');
    assert.ok(component.includes('if (failed) alertRef.current?.focus();'), 'failure still focuses the alert');
    assert.ok(component.includes('statusRef.current?.focus();'), 'success still focuses the status');
  });

  it('keeps the status and alert paragraphs with their tabs', () => {
    assert.ok(component.includes('tabIndex={-1}'), 'the focusable paragraphs keep tabIndex');
    assert.ok(component.includes('role="status"'), 'the status role stays');
    assert.ok(component.includes('aria-live="polite"'), 'the polite live region stays');
    assert.ok(component.includes('role="alert"'), 'the alert role stays');
    assert.ok(component.includes('data-testid="refresh-example-dates-status"'), 'the status test id stays');
  });

  it('still writes through the existing trusted server function only', () => {
    assert.ok(component.includes('refreshExampleData'), 'the server call stays');
    assert.ok(component.includes('demoRefreshPlan'), 'the stale plan check stays');
    assert.equal(/createServerFn/.test(component), false, 'no server function is added');
  });
});

describe('RefreshExampleData: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(component, /focus-visible/g), 6, 'a focus pair on each of the three buttons');
    assert.equal(count(component, /<button/g), 3, 'the three buttons stay');
    assert.equal(count(component, /type="button"/g), 3, 'the three plain buttons stay');
    assert.equal(count(component, /aria-busy/g), 1, 'the single busy marker stays');
    assert.equal(count(component, /aria-live/g), 1, 'the single live region stays');
    assert.equal(count(component, /disabled=/g), 3, 'the three guards stay');
    assert.equal(count(component, /aria-label=/g), 1, 'the group label stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(component),
      false,
      'the component adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained component focus styles`);
    }
  });
});

/**
 * Keyboard focus is visible on the three buttons of "Connect an AI assistant"
 * (`src/components/ApiAccess.tsx`), used at the bottom of `/profile`.
 *
 * **Create a read-only key**, **Copy** and **Revoke** are literal-class buttons
 * with no `:focus-visible` style — and `src/styles.css` has no global rule — so
 * a keyboard user tabbing to them saw no focus indicator. This file locks the
 * exact class string of each now ending with the two focus classes (old classes
 * kept and not reordered), their correct existing `type` staying the first
 * attribute, and the untouched handlers, `disabled`/`aria-busy` wiring, icons,
 * labels, form, key-name input, secret block, key list, both `sr-only` statuses
 * and the error alert — plus the file-wide counts and that no server function,
 * RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'ApiAccess.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, `the anchor has a button opening tag`);
  const classAt = page.indexOf('className=', open);
  assert.ok(classAt > open, `the anchor's button has a class`);
  const classQuoteEnd = page.indexOf('"', classAt + 'className="'.length);
  const close = page.indexOf('>', classQuoteEnd);
  return page.slice(open, close + 1);
};

const BUTTONS: Array<{ name: string; element: string; className: string; type: string }> = [
  {
    name: 'Create a read-only key',
    element: buttonAt('Create a read-only key'),
    className: `inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 ${FOCUS_PAIR}`,
    type: 'submit',
  },
  {
    name: 'Copy',
    element: buttonAt('onClick={() => void copy()}'),
    className: `inline-flex items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium hover:bg-primary/10 ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'Revoke',
    element: buttonAt('onClick={() => void revoke(k)}'),
    className: `rounded-lg px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-500/10 dark:text-red-400 ${FOCUS_PAIR}`,
    type: 'button',
  },
];

describe('ApiAccess: the three panel buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each declares its existing type before the handler and class, after the Create ref', () => {
    for (const { name, element, type } of BUTTONS) {
      if (name === 'Create a read-only key') {
        assert.match(
          element,
          new RegExp(`^<button\\s+ref=\\{createButtonRef\\}\\s+type="${type}"`),
          `${name} keeps its ref first and type next`,
        );
      } else {
        assert.match(element, new RegExp(`^<button\\s+type="${type}"`), `${name} starts with its type`);
      }
      const typeAt = element.indexOf(`type="${type}"`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
      const handlerAt = element.indexOf('onClick=');
      if (handlerAt > 0) assert.ok(typeAt < handlerAt, `${name} puts type before its handler`);
    }
  });

  it('keeps each handler, icon and label untouched', () => {
    const [create, copy, revoke] = BUTTONS;
    assert.ok(create.element.includes('disabled={busy}'), 'Create keeps its busy guard');
    assert.ok(create.element.includes('aria-busy={busy}'), 'Create keeps its busy marker');
    assert.ok(
      page.includes('{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'),
      'Create keeps its spinner',
    );
    assert.equal(count(page, /Create a read-only key/g), 1, 'Create keeps its label once');

    assert.ok(copy.element.includes('onClick={() => void copy()}'), 'Copy keeps its handler');
    assert.ok(
      page.includes('{copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}'),
      'Copy keeps its conditional icon',
    );
    assert.ok(page.includes("{copied ? 'Copied' : 'Copy'}"), 'Copy keeps its conditional label');

    assert.ok(revoke.element.includes('onClick={() => void revoke(k)}'), 'Revoke keeps its handler');
    assert.ok(revoke.element.includes('disabled={revoking !== null}'), 'Revoke keeps disabling every key');
    assert.ok(revoke.element.includes('aria-busy={revoking === k.id}'), 'Revoke keeps its per-key busy marker');
    assert.ok(
      page.includes('Revoke<span className="sr-only"> {k.name}</span>'),
      'Revoke keeps its hidden key name',
    );
  });

  it('keeps the busy markers after the classes in order', () => {
    const [create, copy, revoke] = BUTTONS;
    assert.ok(create.element.indexOf('disabled={busy}') < create.element.indexOf('aria-busy={busy}'), 'Create disabled before aria-busy');
    assert.ok(create.element.indexOf('aria-busy={busy}') < create.element.indexOf('className='), 'Create aria-busy before class');
    assert.ok(revoke.element.indexOf('className=') < revoke.element.indexOf('disabled={revoking !== null}'), 'Revoke class before disabled');
    assert.ok(
      revoke.element.indexOf('disabled={revoking !== null}') < revoke.element.indexOf('aria-busy={revoking === k.id}'),
      'Revoke disabled before aria-busy',
    );
    assert.equal(copy.element.includes('aria-busy='), false, 'Copy gains no busy marker');
  });
});

describe('ApiAccess: the surrounding structure stays locked', () => {
  it('keeps the form, key-name input and secret block', () => {
    assert.ok(
      page.includes('<form onSubmit={create} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the create-key form stays',
    );
    assert.ok(page.includes('htmlFor={ids.name}'), 'the key-name label stays bound');
    assert.ok(page.includes('id={ids.name}'), 'the key-name input keeps its id');
    assert.ok(page.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(page.includes('Your new key — copy it now, it is not shown again'), 'the key label stays');
    assert.ok(page.includes('{`curl -H "Authorization: Bearer ${secret.slice(0, 10)}…"'), 'the curl hint stays');
  });

  it('keeps the key list, both statuses and the error alert', () => {
    assert.ok(page.includes('aria-label="Your API keys"'), 'the key list keeps its name');
    assert.ok(page.includes("{busy ? 'Creating your key…' : ''}"), 'the creating status stays');
    assert.ok(page.includes("{revoking ? 'Revoking the key…' : ''}"), 'the revoking status stays');
    assert.ok(
      page.includes('<p id="api-access-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error alert stays',
    );
  });

  it('adds no tab order change or pressed state and keeps only the revoke focus pickup', () => {
    assert.doesNotMatch(page, /tabIndex|tabindex/);
    assert.equal(count(page, /\.focus\(/g), 2, 'the remaining Revoke button and the create fallback');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 10, 'the key-name input, the three focus pairs and the privacy link');
    assert.equal(count(page, /<button/g), 3, 'create, copy and revoke stay');
    assert.equal(count(page, /type="button"/g), 2, 'copy and revoke stay plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'create stays a submit button');
    assert.equal(count(page, /aria-busy=/g), 2, 'create and revoke report busy');
    assert.equal(count(page, /aria-live/g), 2, 'creating and revoking statuses stay live');
    assert.equal(count(page, /disabled=/g), 2, 'create and revoke stay guarded');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained panel focus styles`);
    }
  });
});

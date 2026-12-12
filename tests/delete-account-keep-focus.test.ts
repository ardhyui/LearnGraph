/**
 * Keyboard focus is visible on the "Keep my account" cancel button of the
 * account deletion confirmation form (`DeleteAccount`).
 *
 * `src/components/DeleteAccount.tsx` renders three buttons: the closed-state
 * **Delete my account…** trigger, the submit **Delete my account and all
 * data**, and the cancel button **Keep my account**. The trigger, the submit
 * and both form inputs (the password and the DELETE confirmation word)
 * already carry `focus:outline-none focus-visible:ring-2 …`, but the cancel
 * button had no `:focus-visible` style at all and `src/styles.css` has no
 * global rule, so a keyboard user tabbing from the confirmation input to the
 * cancel button saw no focus indicator. This file locks the exact class
 * string now ending with the two focus classes (old classes kept and not
 * reordered), `type="button"` as the first attribute before the handler and
 * class, the untouched cancel handler, `disabled={busy}` guard and label with
 * no `aria-busy`, the two already-focused buttons and both inputs, the
 * `sr-only` busy line and the `role="alert"` error line, plus the file-wide
 * counts and that no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DELETE_FILE = join(ROOT, 'src', 'components', 'DeleteAccount.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const account = source(DELETE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The opening tag of the button whose visible label is `label`. */
const buttonOf = (label: string) => {
  const labelIdx = account.indexOf(label);
  assert.ok(labelIdx > 0, `the "${label}" button is rendered`);
  const open = account.lastIndexOf('<button', labelIdx);
  assert.ok(open > 0, `the "${label}" button has an opening tag`);
  assert.equal(account.slice(open, labelIdx).includes('</button>'), false, `the "${label}" label is inside its button`);
  return account.slice(open, labelIdx);
};

const KEEP_TAG = buttonOf('Keep my account');
const SUBMIT_TAG = buttonOf('Delete my account and all data');
const TRIGGER_TAG = buttonOf('Delete my account…');

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const KEEP_CLASS =
  'inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary';
const TRIGGER_CLASS =
  'mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-400';
const SUBMIT_CLASS =
  'inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-60';
const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';

describe('DeleteAccount: the Keep my account button shows keyboard focus', () => {
  it('keeps the exact class string with the focus pair at the end', () => {
    assert.ok(KEEP_TAG.includes(`className="${KEEP_CLASS}"`), 'the cancel classes keep the focus pair appended');
    assert.ok(KEEP_CLASS.endsWith(FOCUS_PAIR), 'the focus classes end the class string');
    assert.equal(count(KEEP_TAG, /focus-visible/g), 2, 'the focus pair appears exactly once');
  });

  it('keeps type="button" first, before the handler and the class', () => {
    assert.match(KEEP_TAG, /^<button\s+type="button"/, 'type="button" is the first attribute');
    assert.ok(KEEP_TAG.indexOf('type="button"') < KEEP_TAG.indexOf('onClick='), 'type sits before the handler');
    assert.ok(KEEP_TAG.indexOf('type="button"') < KEEP_TAG.indexOf('className='), 'type sits before the class');
  });

  it('keeps the cancel handler, busy guard and label untouched without aria-busy', () => {
    assert.ok(KEEP_TAG.includes('onClick={() => {'), 'the reset handler stays');
    for (const reset of ['setOpen(false);', "setPassword('');", "setConfirmText('');", 'setError(null);']) {
      assert.ok(KEEP_TAG.includes(reset), `the handler still calls ${reset}`);
    }
    assert.ok(KEEP_TAG.indexOf('onClick=') < KEEP_TAG.indexOf('disabled={busy}'), 'the handler stays before disabled');
    assert.ok(KEEP_TAG.indexOf('disabled={busy}') < KEEP_TAG.indexOf('className='), 'disabled stays before the class');
    assert.equal(count(account, /Keep my account/g), 1, 'the label stays once');
  });
});

describe('DeleteAccount: the already-focused controls stay unchanged', () => {
  it('keeps the closed-state trigger and the submit button as they were', () => {
    assert.match(TRIGGER_TAG, /^<button\s+type="button"/, 'the trigger stays a plain button first');
    assert.ok(TRIGGER_TAG.includes(`className="${TRIGGER_CLASS}"`), 'the trigger keeps its ring classes');
    assert.equal(TRIGGER_TAG.includes(FOCUS_PAIR), false, 'the trigger gains no outline pair');

    assert.match(SUBMIT_TAG, /^<button\s+type="submit"/, 'the submit stays first and a submit');
    assert.ok(SUBMIT_TAG.includes('disabled={busy}'), 'submit disabled stays driven by busy');
    assert.ok(SUBMIT_TAG.includes('aria-busy={busy}'), 'submit keeps its busy marker');
    assert.ok(
      SUBMIT_TAG.indexOf('disabled={busy}') < SUBMIT_TAG.indexOf('aria-busy={busy}'),
      'submit aria-busy sits after disabled',
    );
    assert.ok(SUBMIT_TAG.includes(`className="${SUBMIT_CLASS}"`), 'the submit keeps its ring classes');
    assert.equal(SUBMIT_TAG.includes(FOCUS_PAIR), false, 'the submit gains no outline pair');
    assert.ok(
      account.includes('{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'),
      'the spinner stays hidden and unchanged',
    );
  });

  it('keeps both inputs and their label wiring unchanged', () => {
    assert.equal(
      count(account, new RegExp(INPUT_CLASS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')),
      2,
      'both inputs keep their ring classes',
    );
    assert.ok(account.includes('htmlFor={ids.password}'), 'the password label stays bound');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'the confirm label stays bound');
    assert.ok(account.includes('id={ids.password}'), 'the password input keeps its id');
    assert.ok(account.includes('id={ids.confirm}'), 'the confirm input keeps its id');
  });
});

describe('DeleteAccount: the status, alert and shell stay locked', () => {
  it('keeps the sr-only busy line and the role="alert" error line', () => {
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy line stays a sr-only polite status',
    );
    assert.ok(account.includes("{busy ? 'Deleting your account…' : ''}"), 'the busy copy stays');
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error line keeps its role and classes',
    );
  });

  it('keeps the privacy link and the section shell', () => {
    assert.ok(account.includes('How your data is handled'), 'the privacy link stays');
    assert.ok(
      account.includes(
        '<section aria-labelledby={ids.heading} className="mt-10 rounded-xl border border-red-500/30 p-4 sm:p-6" data-testid="delete-account">',
      ),
      'the section shell stays',
    );
  });

  it('adds no focus handler or pressed state', () => {
    assert.doesNotMatch(account, /tabIndex|tabindex/);
    assert.equal(count(account, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /focus-visible/g), 13, 'nine existing focus classes, the cancel pair and the new link pair');
    assert.equal(count(account, /<button/g), 3, 'three literal buttons');
    assert.equal(count(account, /type="button"/g), 2, 'the trigger and the cancel button stay plain');
    assert.equal(count(account, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(account, /aria-busy=/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /aria-live=/g), 1, 'the busy line stays the only live region');
    assert.equal(count(account, /disabled=/g), 2, 'the submit and the cancel stay guarded');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained focus styles`);
    }
  });
});

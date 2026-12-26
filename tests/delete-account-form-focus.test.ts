/**
 * Opening the "Your account" deletion form moves keyboard focus to the
 * password field, and "Keep my account" returns it to the trigger.
 *
 * `src/components/DeleteAccount.tsx` swaps the closed-state **Delete my
 * account…** trigger for the confirmation form without moving focus, so after
 * activating it the focused button left the DOM and focus fell to `<body>`.
 * **Keep my account** closed the form back to `setOpen(false)` without
 * restoring focus to the freshly mounted trigger, dropping focus to `<body>`
 * again (WCAG 2.4.3).
 *
 * This file locks the two refs declared after `ids` and before the local-owner
 * guard, the trigger storing `ref={triggerRef}` and opening focus on the
 * password field after `setOpen(true)`, the password input carrying
 * `ref={passwordRef}` right after its id, **Keep my account** keeping its
 * four resets before focusing the trigger, the untouched submit flow, error
 * and status wiring, privacy link, file-wide counts, and that no data path was
 * added.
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
  const close = account.indexOf('>', account.indexOf('className=', open));
  return account.slice(open, close + 1);
};

const TRIGGER_TAG = buttonOf('Delete my account…');
const KEEP_TAG = buttonOf('Keep my account');

describe('DeleteAccount: opening and closing the form manages focus', () => {
  it('imports useRef and declares both refs after ids and before the local-owner guard', () => {
    assert.ok(
      account.includes("import { useId, useRef, useState, type FormEvent } from 'react';"),
      'the react import keeps useRef next to the existing hooks',
    );
    assert.equal(count(account, /useRef/g), 3, 'the import plus two ref declarations');
    const idsIdx = account.indexOf('const ids = { heading: useId(), password: useId(), confirm: useId(), hint: useId() };');
    const triggerRefIdx = account.indexOf('  const triggerRef = useRef<HTMLButtonElement | null>(null);');
    const passwordRefIdx = account.indexOf('  const passwordRef = useRef<HTMLInputElement | null>(null);');
    const guardIdx = account.indexOf('  // The local workstation owner has no password and is not deleted from here.');
    const earlyReturnIdx = account.indexOf('  if (!user || user.id === LOCAL_OWNER_ID) return null;');
    assert.ok(idsIdx > 0 && triggerRefIdx > idsIdx, 'the trigger ref is declared after ids');
    assert.ok(passwordRefIdx > triggerRefIdx, 'the password ref follows the trigger ref');
    assert.ok(guardIdx > passwordRefIdx, 'both refs sit before the local-owner guard comment');
    assert.ok(earlyReturnIdx > passwordRefIdx, 'both refs run before the early return');
    assert.equal(count(account, /const triggerRef = useRef<HTMLButtonElement \| null>\(null\);/g), 1, 'one trigger ref');
    assert.equal(count(account, /const passwordRef = useRef<HTMLInputElement \| null>\(null\);/g), 1, 'one password ref');
    assert.equal(count(account, /triggerRef/g), 3, 'declaration, ref attribute and focus call');
    assert.equal(count(account, /passwordRef/g), 3, 'declaration, ref attribute and focus call');
  });

  it('the trigger keeps ref and focuses the password field after opening', () => {
    assert.match(TRIGGER_TAG, /^<button\s+type="button"\s+ref=\{triggerRef\}/, 'ref sits right after type="button"');
    assert.ok(
      TRIGGER_TAG.includes(
        'onClick={() => {\n            setOpen(true);\n            requestAnimationFrame(() => passwordRef.current?.focus());\n          }}',
      ),
      'the trigger opens then moves focus to the password field',
    );
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'the trigger is the only opener');
    assert.equal(count(account, /onClick=\{\(\) => setOpen\(true\)\}/g), 0, 'the bare opener is gone');
  });

  it('the password input carries ref right after its id', () => {
    assert.ok(
      account.includes(
        '<input\n              id={ids.password}\n              ref={passwordRef}\n              aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}\n              aria-invalid={error ? true : undefined}',
      ),
      'passwordRef sits between id and aria-describedby',
    );
    assert.equal(count(account, /ref=\{passwordRef\}/g), 1, 'only the password input uses the ref');
  });

  it('Keep my account resets the form then focuses the trigger', () => {
    const handlerStart = KEEP_TAG.indexOf('onClick={() => {');
    assert.ok(handlerStart > 0, 'the cancel handler stays an inline block');
    const handlerEnd = KEEP_TAG.indexOf('}}', handlerStart) + '}}'.length;
    const handler = KEEP_TAG.slice(handlerStart, handlerEnd);
    const resetLines = ["setOpen(false);", "setPassword('');", "setConfirmText('');", 'setError(null);'];
    let last = -1;
    for (const reset of resetLines) {
      const at = handler.indexOf(reset);
      assert.ok(at > last, `${reset} stays in order`);
      last = at;
    }
    const focus = handler.indexOf('requestAnimationFrame(() => triggerRef.current?.focus());');
    assert.ok(focus > last, 'focus returns after all four resets');
  });
});

describe('DeleteAccount: surrounding flow stays locked', () => {
  it('keeps the submit guards, deletion call and local-owner guard', () => {
    assert.ok(account.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(account.includes('if (busy) return;'), 'busy guard stays');
    assert.ok(account.includes("return setError(`Type ${CONFIRM_WORD} to confirm.`);"), 'confirm guard stays');
    assert.ok(account.includes("return setError('Enter your password.');"), 'password guard stays');
    assert.ok(account.includes('await authClient.deleteUser({ password })'), 'deletion call stays');
    assert.ok(account.includes("window.location.assign('/sign-in?deleted=1');"), 'success redirect stays');
    assert.ok(account.includes('if (!user || user.id === LOCAL_OWNER_ID) return null;'), 'local-owner guard stays');
  });

  it('keeps the error line, busy status, privacy link and section shell', () => {
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'error line stays',
    );
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'busy status stays',
    );
    assert.ok(account.includes("{busy ? 'Deleting your account…' : ''}"), 'busy copy stays');
    assert.ok(
      account.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'privacy link stays',
    );
    assert.ok(
      account.includes(
        '<section aria-labelledby={ids.heading} className="mt-10 rounded-xl border border-red-500/30 p-4 sm:p-6" data-testid="delete-account">',
      ),
      'section shell stays',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /useRef/g), 3, 'import plus two ref declarations');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'open and close only');
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'one opener');
    assert.equal(count(account, /setOpen\(false\)/g), 1, 'one closer');
    assert.equal(count(account, /<button/g), 3, 'three literal buttons');
    assert.equal(count(account, /type="button"/g), 2, 'trigger and cancel');
    assert.equal(count(account, /type="submit"/g), 1, 'submit stays submit');
    assert.equal(count(account, /aria-busy/g), 1, 'only submit reports busy');
    assert.equal(count(account, /disabled=/g), 2, 'submit and cancel stay guarded');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line');
    assert.equal(count(account, /role="status"/g), 1, 'one status line');
    assert.equal(count(account, /aria-live/g), 1, 'one live region');
    assert.equal(count(account, /focus-visible/g), 13, 'focus classes stay as before');
    assert.equal(count(account, /data-testid="delete-account"/g), 1, 'section test id stays');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('triggerRef'), false, `${file} gained focus wiring`);
      assert.equal(other.includes('passwordRef'), false, `${file} gained focus wiring`);
    }
  });
});

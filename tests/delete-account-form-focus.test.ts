/**
 * Opening the "Your account" deletion form focuses its password input, and
 * closing it with "Keep my account" returns focus to the trigger
 * (`src/components/DeleteAccount.tsx`, rendered on `/profile`).
 *
 * The trigger button was swapped for the confirmation form without moving
 * focus, so after click or Enter focus fell to `<body>`; and **Keep my
 * account** closed the form without returning focus to the freshly mounted
 * trigger, so focus fell to `<body>` again (WCAG 2.4.3). Both refs are
 * declared before the local-owner guard because every hook must run
 * unconditionally. This file locks the import, the declarations, the trigger
 * ref and focus-on-open handler, the password input ref after its id, the
 * cancel handler preserving its four resets then focusing the trigger, the
 * untouched submit/local-owner guard/error/status/privacy link, the file-wide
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
  const classAt = account.indexOf('className=', open);
  assert.ok(classAt > open, `the "${label}" button has a class`);
  const classQuoteEnd = account.indexOf('"', classAt + 'className="'.length);
  const close = account.indexOf('>', classQuoteEnd);
  return account.slice(open, close + 1);
};

const TRIGGER_TAG = buttonOf('Delete my account…');
const KEEP_TAG = buttonOf('Keep my account');
const PASSWORD_INPUT = (() => {
  const idIdx = account.indexOf('id={ids.password}');
  assert.ok(idIdx > 0, 'the password input is rendered');
  const open = account.lastIndexOf('<input', idIdx);
  const close = account.indexOf('/>', idIdx) + '/>'.length;
  return account.slice(open, close);
})();

describe('DeleteAccount: opening and closing the form manages keyboard focus', () => {
  it('imports useRef alongside the existing React hook and type', () => {
    assert.ok(
      account.includes("import { useId, useRef, useState, type FormEvent } from 'react';"),
      'useRef is added without reordering or dropping the existing imports',
    );
  });

  it('declares both refs after ids and before the local-owner guard', () => {
    const idsAt = account.indexOf('const ids = { heading: useId(), password: useId(), confirm: useId(), hint: useId() };');
    const triggerAt = account.indexOf('const triggerRef = useRef<HTMLButtonElement | null>(null);');
    const passwordAt = account.indexOf('const passwordRef = useRef<HTMLInputElement | null>(null);');
    const guardAt = account.indexOf("if (!user || user.id === LOCAL_OWNER_ID) return null;");
    assert.ok(idsAt > 0 && triggerAt > idsAt, 'triggerRef comes after ids');
    assert.ok(passwordAt > triggerAt, 'passwordRef follows triggerRef');
    assert.ok(guardAt > passwordAt, 'both refs sit before the early return');
    assert.equal(count(account, /triggerRef/g), 3, 'declaration, ref and focus on close');
    assert.equal(count(account, /passwordRef/g), 3, 'declaration, ref and focus on open');
  });

  it('keeps the trigger ref and focuses the password input when opening', () => {
    assert.match(TRIGGER_TAG, /^<button\s+type="button"\s+ref=\{triggerRef\}/, 'ref={triggerRef} sits right after type="button"');
    assert.ok(
      TRIGGER_TAG.includes(
        'onClick={() => {\n            setOpen(true);\n            requestAnimationFrame(() => passwordRef.current?.focus());\n          }}',
      ),
      'the trigger opens the form then moves focus to the password input on the next frame',
    );
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'the form opens once');
    assert.equal(count(account, /onClick=\{\(\) => setOpen\(true\)\}/g), 0, 'the old one-line opener is gone');
  });

  it('puts ref={passwordRef} right after the password input id', () => {
    assert.ok(PASSWORD_INPUT.includes('id={ids.password}\n              ref={passwordRef}\n'), 'ref follows the id');
    assert.ok(
      PASSWORD_INPUT.indexOf('ref={passwordRef}') < PASSWORD_INPUT.indexOf('aria-describedby='),
      'the ref stays before aria-describedby',
    );
    assert.equal(count(PASSWORD_INPUT, /ref=/g), 1, 'only the password input gains a ref');
    assert.ok(account.includes('onChange={(e) => setPassword(e.target.value)}'), 'the password handler stays');
    assert.ok(account.includes('onChange={(e) => setConfirmText(e.target.value)}'), 'the confirm handler stays');
  });

  it('keeps the four resets and then returns focus to the trigger on Keep my account', () => {
    const resets = ['setOpen(false);', "setPassword('');", "setConfirmText('');", 'setError(null);'];
    for (const reset of resets) {
      assert.ok(KEEP_TAG.includes(reset), `the cancel handler still calls ${reset}`);
    }
    const lastReset = KEEP_TAG.indexOf('setError(null);');
    const focus = KEEP_TAG.indexOf('requestAnimationFrame(() => triggerRef.current?.focus());');
    assert.ok(focus > lastReset && lastReset > 0, 'focus is requested after all four resets');
    assert.ok(
      KEEP_TAG.includes(
        "setError(null);\n                requestAnimationFrame(() => triggerRef.current?.focus());\n              }}",
      ),
      'the focus request is the last line of the cancel handler',
    );
    assert.equal(count(account, /setOpen\(false\)/g), 1, 'the form closes once');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'one frame on open and one on close');
  });
});

describe('DeleteAccount: surrounding behaviour stays locked', () => {
  it('keeps the submit flow and local-owner guard untouched', () => {
    assert.ok(account.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(account.includes('if (busy) return;'), 'the busy guard stays');
    assert.ok(account.includes("return setError(`Type ${CONFIRM_WORD} to confirm.`);"), 'the confirm guard stays');
    assert.ok(account.includes("return setError('Enter your password.');"), 'the password guard stays');
    assert.ok(account.includes('await authClient.deleteUser({ password })'), 'the deletion call stays');
    assert.ok(account.includes("window.location.assign('/sign-in?deleted=1');"), 'the reload after success stays');
    assert.ok(account.includes("if (!user || user.id === LOCAL_OWNER_ID) return null;"), 'the local-owner guard stays');
  });

  it('keeps busy, error, status and privacy link wiring untouched', () => {
    assert.ok(account.includes('disabled={busy}'), 'busy guards stay');
    assert.ok(account.includes('aria-busy={busy}'), 'the submit keeps its busy marker');
    assert.ok(account.includes("{busy ? 'Deleting your account…' : ''}"), 'the busy line stays');
    assert.ok(account.includes('role="status" aria-live="polite"'), 'the polite status stays');
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the alert keeps its id, role and classes',
    );
    assert.ok(account.includes('How your data is handled'), 'the privacy link stays');
    assert.ok(account.includes('<Link to="/privacy"'), 'the privacy link destination stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /useRef/g), 3, 'import plus two ref declarations');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'open and close each request one frame');
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'one opener');
    assert.equal(count(account, /setOpen\(false\)/g), 1, 'one closer');
    assert.equal(count(account, /onClick=\{\(\) => setOpen\(true\)\}/g), 0, 'no bare opener remains');
    assert.equal(count(account, /<button/g), 3, 'three literal buttons');
    assert.equal(count(account, /type="button"/g), 2, 'the trigger and cancel stay plain buttons');
    assert.equal(count(account, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(account, /aria-busy/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /disabled=/g), 2, 'the submit and cancel stay guarded');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line');
    assert.equal(count(account, /role="status"/g), 1, 'one status line');
    assert.equal(count(account, /aria-live/g), 1, 'one live region');
    assert.equal(count(account, /focus-visible/g), 13, 'existing focus classes untouched');
    assert.equal(count(account, /data-testid="delete-account"/g), 1, 'the panel test id stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('triggerRef'), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('passwordRef'), false, `${file} gained focus wiring`);
    }
  });
});

/**
 * Opening and closing the account deletion confirmation form in
 * `DeleteAccount` moves keyboard focus to a meaningful control.
 *
 * On `/profile`, the trigger **Delete my account…** replaces itself with the
 * confirmation form (`{!open ? (...) : (<form ...>)}`) but previously did not
 * move focus, so after activating it focus fell to `<body>`. The **Keep my
 * account** cancel handler closed the form directly, removing the focused
 * form from the DOM and dropping focus to `<body>` again (WCAG 2.4.3).
 *
 * This file locks the trigger and password refs declared after `ids` and
 * before the local-owner guard, the trigger's ref and two-step `onClick`
 * (open then focus the password input), the password input ref right after
 * its id, the cancel handler keeping its four resets then focusing the
 * remembered trigger, the untouched submit/guard/error/status/privacy shell,
 * the file-wide counts, and that no data path was added.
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

const TRIGGER_TAG = buttonOf('Delete my account…');
const KEEP_TAG = buttonOf('Keep my account');
const SUBMIT_TAG = buttonOf('Delete my account and all data');

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const TRIGGER_CLASS =
  'mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-400';
const KEEP_CLASS =
  'inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary';
const SUBMIT_CLASS =
  'inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-60';

describe('DeleteAccount: opening the confirmation form focuses the password input', () => {
  it('imports useRef and declares both refs after ids and before the local-owner guard', () => {
    assert.ok(
      account.includes("import { useId, useRef, useState, type FormEvent } from 'react';"),
      'useRef is imported with the existing React imports',
    );
    assert.ok(
      account.includes(
        '  const ids = { heading: useId(), password: useId(), confirm: useId(), hint: useId() };\n  const triggerRef = useRef<HTMLButtonElement | null>(null);\n  const passwordRef = useRef<HTMLInputElement | null>(null);',
      ),
      'both refs sit directly after ids',
    );
    const triggerDecl = account.indexOf('const triggerRef = useRef<HTMLButtonElement | null>(null);');
    const passwordDecl = account.indexOf('const passwordRef = useRef<HTMLInputElement | null>(null);');
    const guard = account.indexOf('if (!user || user.id === LOCAL_OWNER_ID) return null;');
    assert.ok(triggerDecl > 0 && passwordDecl > triggerDecl, 'the refs are declared in order');
    assert.ok(passwordDecl < guard, 'both hooks are declared before the early return guard');
    assert.equal(count(account, /useRef/g), 3, 'the import plus two declarations');
  });

  it('keeps the trigger ref after type="button" and opens then focuses the input', () => {
    assert.match(TRIGGER_TAG, /^<button\s+type="button"\s+ref=\{triggerRef\}/, 'the ref follows type="button"');
    assert.ok(TRIGGER_TAG.includes(`className="${TRIGGER_CLASS}"`), 'the trigger keeps its ring classes');
    assert.ok(
      TRIGGER_TAG.includes(
        'onClick={() => {\n            setOpen(true);\n            requestAnimationFrame(() => passwordRef.current?.focus());\n          }}',
      ),
      'the trigger opens the form then focuses the password input',
    );
    assert.equal(TRIGGER_TAG.includes('onClick={() => setOpen(true)}'), false, 'the bare setter is gone');
    assert.equal(count(account, /onClick=\{\(\) => setOpen\(true\)\}/g), 0, 'no bare trigger handler remains');
  });

  it('puts ref={passwordRef} right after the password id without touching other attributes', () => {
    assert.ok(
      account.includes(
        '            <input\n              id={ids.password}\n              ref={passwordRef}\n              aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}',
      ),
      'the password input keeps its id, then ref, then describedby',
    );
    assert.equal(count(account, /ref=\{passwordRef\}/g), 1, 'only the password input carries the ref');
    assert.equal(account.includes('id={ids.confirm}\n              ref='), false, 'the confirm input gains no ref');
  });
});

describe('DeleteAccount: closing the form returns focus to the trigger', () => {
  it('keeps the four resets in order then focuses the remembered trigger', () => {
    assert.match(KEEP_TAG, /^<button\s+type="button"/, 'the cancel stays a plain button first');
    assert.ok(KEEP_TAG.includes(`className="${KEEP_CLASS}"`), 'the cancel keeps its focus pair');
    assert.ok(KEEP_CLASS.endsWith(FOCUS_PAIR), 'the focus pair ends the cancel classes');
    const handlerStart = KEEP_TAG.indexOf('onClick={() => {');
    assert.ok(handlerStart > 0, 'the cancel keeps a block handler');
    const body = KEEP_TAG.slice(handlerStart);
    const order = [
      'setOpen(false);',
      "setPassword('');",
      "setConfirmText('');",
      'setError(null);',
      'requestAnimationFrame(() => triggerRef.current?.focus());',
    ];
    let cursor = -1;
    for (const line of order) {
      const at = body.indexOf(line);
      assert.ok(at > cursor, `${line} stays in the handler after the previous step`);
      cursor = at;
    }
    assert.equal(body.includes('setOpen(true);'), false, 'the cancel does not reopen');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'one frame for open and one for close');
    assert.equal(count(account, /triggerRef/g), 3, 'declaration, trigger ref and close focus');
    assert.equal(count(account, /passwordRef/g), 3, 'declaration, password ref and open focus');
  });

  it('keeps the keep button guarded by busy and leaves submit untouched', () => {
    assert.ok(KEEP_TAG.includes('disabled={busy}'), 'cancel stays disabled while busy');
    assert.equal(KEEP_TAG.includes('aria-busy'), false, 'cancel adds no aria-busy');
    assert.match(SUBMIT_TAG, /^<button\s+type="submit"/, 'submit stays a submit');
    assert.ok(SUBMIT_TAG.includes('disabled={busy}'), 'submit disabled stays driven by busy');
    assert.ok(SUBMIT_TAG.includes('aria-busy={busy}'), 'submit keeps its busy marker');
    assert.ok(SUBMIT_TAG.includes(`className="${SUBMIT_CLASS}"`), 'submit keeps its classes');
    assert.equal(SUBMIT_TAG.includes(FOCUS_PAIR), false, 'submit gains no outline pair');
  });
});

describe('DeleteAccount: submit, alert, status and privacy shell stay locked', () => {
  it('keeps the submit flow, guard and message copy intact', () => {
    assert.ok(account.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(account.includes('if (busy) return;'), 'busy guard stays');
    assert.ok(account.includes('if (confirmText.trim() !== CONFIRM_WORD) return setError(`Type ${CONFIRM_WORD} to confirm.`);'), 'confirm validation stays');
    assert.ok(account.includes("if (!password) return setError('Enter your password.');"), 'password validation stays');
    assert.ok(account.includes('const { error: failed } = await authClient.deleteUser({ password });'), 'delete call stays');
    assert.ok(account.includes("window.location.assign('/sign-in?deleted=1');"), 'redirect stays');
    assert.ok(account.includes('Could not delete your account. Please try again.'), 'error copy stays');
  });

  it('keeps the guard before the return, the alert, status line and privacy link', () => {
    const guard = account.indexOf('if (!user || user.id === LOCAL_OWNER_ID) return null;');
    const ret = account.indexOf('return (');
    assert.ok(guard > 0 && guard < ret, 'the local-owner guard precedes the render');
    assert.ok(account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'), 'error line stays');
    assert.ok(account.includes('<p role="status" aria-live="polite" className="sr-only">'), 'busy status line stays');
    assert.ok(account.includes("{busy ? 'Deleting your account…' : ''}"), 'busy copy stays');
    assert.ok(account.includes('to="/privacy"'), 'privacy link stays');
    assert.ok(account.includes('How your data is handled'), 'privacy link label stays');
    assert.ok(account.includes('data-testid="delete-account"'), 'shell test id stays');
  });

  it('matches the file-wide counts and adds no data path', () => {
    assert.equal(count(account, /useRef/g), 3, 'import plus two refs');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'open and close focus moves');
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'one open');
    assert.equal(count(account, /setOpen\(false\)/g), 1, 'one close');
    assert.equal(count(account, /<button/g), 3, 'three literal buttons');
    assert.equal(count(account, /type="button"/g), 2, 'trigger and cancel');
    assert.equal(count(account, /type="submit"/g), 1, 'submit');
    assert.equal(count(account, /aria-busy/g), 1, 'submit only');
    assert.equal(count(account, /disabled=/g), 2, 'submit and cancel');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert');
    assert.equal(count(account, /role="status"/g), 1, 'one status');
    assert.equal(count(account, /aria-live/g), 1, 'one live region');
    assert.equal(count(account, /focus-visible/g), 13, 'focus styles stay');
    assert.equal(count(account, /data-testid="delete-account"/g), 1, 'one shell id');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(account), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('delete-account-form-focus'),
        false,
        `${file} gained form focus wiring`,
      );
    }
  });
});

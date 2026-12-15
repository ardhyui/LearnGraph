/**
 * Keyboard focus moves into and back out of the "Your account" deletion form
 * (`src/components/DeleteAccount.tsx`), rendered on `/profile`.
 *
 * The closed-state trigger **Delete my account…** replaced itself with the
 * confirmation form without moving focus, so after click or Tab+Enter focus
 * fell to `<body>`. **Keep my account** closed the form with `setOpen(false)`
 * and likewise dropped focus to `<body>` instead of returning it to the trigger
 * that is mounted again (WCAG 2.4.3). This file locks the two refs declared
 * before the local-owner guard (hooks must run on every render), the trigger
 * focusing the password input through `requestAnimationFrame`, the password
 * input carrying the ref right after its id, and the cancel handler keeping
 * all four resets before focusing the trigger through `requestAnimationFrame`
 * — plus the untouched submit flow, local-owner guard, error/status lines,
 * privacy link, file-wide counts, and that no server function, RPC schema or
 * migration was added.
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

const TRIGGER_ONCLICK = `onClick={() => {\n            setOpen(true);\n            requestAnimationFrame(() => passwordRef.current?.focus());\n          }}`;
const KEEP_ONCLICK = `onClick={() => {\n                setOpen(false);\n                setPassword('');\n                setConfirmText('');\n                setError(null);\n                requestAnimationFrame(() => triggerRef.current?.focus());\n              }}`;

describe('DeleteAccount: hooks are declared before the local-owner guard', () => {
  it('imports useRef alongside the existing hooks', () => {
    assert.ok(
      account.includes("import { useId, useRef, useState, type FormEvent } from 'react';"),
      'the react import keeps its existing names and adds useRef',
    );
    assert.equal(count(account, /useRef/g), 3, 'the import plus the two ref declarations');
  });

  it('declares both refs right after ids and before the guard', () => {
    const idsAt = account.indexOf('const ids = {');
    const triggerAt = account.indexOf('const triggerRef = useRef<HTMLButtonElement | null>(null);');
    const passwordAt = account.indexOf('const passwordRef = useRef<HTMLInputElement | null>(null);');
    const guardAt = account.indexOf('if (!user || user.id === LOCAL_OWNER_ID) return null;');
    assert.ok(idsAt > 0 && triggerAt > 0 && passwordAt > 0 && guardAt > 0, 'all anchors are present');
    assert.ok(idsAt < triggerAt, 'triggerRef comes after ids');
    assert.ok(triggerAt < passwordAt, 'triggerRef comes before passwordRef');
    assert.ok(passwordAt < guardAt, 'both refs come before the local-owner guard');
    assert.ok(
      account.slice(idsAt, guardAt).includes('const triggerRef = useRef<HTMLButtonElement | null>(null);\n  const passwordRef = useRef<HTMLInputElement | null>(null);'),
      'the two refs are declared together in order',
    );
  });
});

describe('DeleteAccount: opening the form focuses the password input', () => {
  it('puts ref={triggerRef} right after type="button" on the trigger', () => {
    assert.match(TRIGGER_TAG, /^<button\s+type="button"\s+ref=\{triggerRef\}/, 'type stays first, then the ref');
    assert.ok(TRIGGER_TAG.indexOf('ref={triggerRef}') < TRIGGER_TAG.indexOf('onClick='), 'the ref sits before the handler');
  });

  it('opens the form and schedules focus on the password input', () => {
    assert.ok(TRIGGER_TAG.includes(TRIGGER_ONCLICK), 'the trigger handler opens the form and focuses the password field');
    assert.ok(
      TRIGGER_TAG.indexOf('setOpen(true);') < TRIGGER_TAG.indexOf('requestAnimationFrame(() => passwordRef.current?.focus());'),
      'setOpen runs before the scheduled focus',
    );
    assert.ok(TRIGGER_TAG.includes('focus-visible:ring-2 focus-visible:ring-red-500'), 'the trigger keeps its existing focus ring');
  });

  it('puts ref={passwordRef} right after id={ids.password} before aria-describedby', () => {
    const passwordAt = account.indexOf('id={ids.password}');
    assert.ok(passwordAt > 0, 'the password input keeps its id');
    assert.ok(
      account.includes('id={ids.password}\n              ref={passwordRef}\n              aria-describedby='),
      'the password ref sits between id and aria-describedby',
    );
    assert.ok(
      account.indexOf('ref={passwordRef}') < account.indexOf('aria-describedby={error', passwordAt),
      'the ref precedes the describedby on the password input only',
    );
  });
});

describe('DeleteAccount: closing the form returns focus to the trigger', () => {
  it('keeps the four resets in order and then schedules focus on the trigger', () => {
    assert.ok(KEEP_TAG.includes(KEEP_ONCLICK), 'the cancel handler keeps all resets and restores focus');
    const handler = KEEP_TAG.slice(KEEP_TAG.indexOf('onClick='), KEEP_TAG.indexOf('disabled={busy}'));
    for (const reset of ['setOpen(false);', "setPassword('');", "setConfirmText('');", 'setError(null);']) {
      assert.ok(handler.includes(reset), `the handler still calls ${reset}`);
    }
    assert.ok(
      handler.indexOf('setError(null);') < handler.indexOf('requestAnimationFrame(() => triggerRef.current?.focus());'),
      'focus is scheduled after all resets',
    );
  });

  it('keeps the cancel button attributes untouched', () => {
    assert.match(KEEP_TAG, /^<button\s+type="button"\s+onClick=\{\(\) => \{/, 'type stays first and the handler stays a block');
    assert.ok(KEEP_TAG.indexOf('onClick=') < KEEP_TAG.indexOf('disabled={busy}'), 'the handler stays before disabled');
    assert.ok(KEEP_TAG.indexOf('disabled={busy}') < KEEP_TAG.indexOf('className='), 'disabled stays before the class');
    assert.equal(KEEP_TAG.includes('aria-busy'), false, 'the cancel button gains no aria-busy');
  });

  it('uses only the two expected requestAnimationFrame focus callbacks', () => {
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'one on open and one on close');
    assert.equal(count(account, /\.focus\(\)/g), 2, 'two focus calls in total');
    assert.equal(count(account, /triggerRef/g), 3, 'declaration, ref attribute and close focus');
    assert.equal(count(account, /passwordRef/g), 3, 'declaration, ref attribute and open focus');
  });
});

describe('DeleteAccount: the surrounding contract stays locked', () => {
  it('keeps the submit button and its busy wiring untouched', () => {
    assert.match(SUBMIT_TAG, /^<button\s+type="submit"/, 'the submit stays a submit');
    assert.ok(SUBMIT_TAG.includes('disabled={busy}'), 'submit disabled stays driven by busy');
    assert.ok(SUBMIT_TAG.includes('aria-busy={busy}'), 'submit keeps its busy marker');
    assert.ok(
      SUBMIT_TAG.indexOf('disabled={busy}') < SUBMIT_TAG.indexOf('aria-busy={busy}'),
      'submit aria-busy sits after disabled',
    );
  });

  it('keeps the submit flow, local-owner guard, error, status and privacy link', () => {
    assert.ok(account.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(account.includes('if (busy) return;'), 'the busy guard stays');
    assert.ok(account.includes("return setError(`Type ${CONFIRM_WORD} to confirm.`);"), 'the confirm guard stays');
    assert.ok(account.includes("return setError('Enter your password.');"), 'the password guard stays');
    assert.ok(account.includes('await authClient.deleteUser({ password })'), 'the deletion call stays');
    assert.ok(account.includes("window.location.assign('/sign-in?deleted=1');"), 'the reload after success stays');
    assert.ok(account.includes("if (!user || user.id === LOCAL_OWNER_ID) return null;"), 'the local-owner guard stays');
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error line keeps its role and classes',
    );
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy line stays a sr-only polite status',
    );
    assert.ok(account.includes("{busy ? 'Deleting your account…' : ''}"), 'the busy copy stays');
    assert.ok(account.includes('How your data is handled'), 'the privacy link stays');
    assert.ok(account.includes('data-testid="delete-account"'), 'the section test id stays');
  });

  it('does not add a reset on open or any new markup/ARIA', () => {
    assert.equal(account.includes('onClick={() => setOpen(true)}'), false, 'the plain open handler is replaced');
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'the form is opened from one place');
    assert.equal(count(account, /setOpen\(false\)/g), 1, 'the form is closed from one place');
    assert.equal(count(account, / aria-live=/g), 1, 'the busy line stays the only live region');
    assert.equal(count(account, /aria-expanded/g), 0, 'no expanded state is introduced');
    assert.equal(count(account, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(account, /tabIndex|tabindex/g), 0, 'no element becomes tabbable programmatically');
    assert.equal(count(account, / id="/g), 1, 'only the existing static error id remains');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /focus-visible/g), 13, 'the nine existing focus classes, the cancel pair and the link pair');
    assert.equal(count(account, /<button/g), 3, 'three literal buttons');
    assert.equal(count(account, /type="button"/g), 2, 'the trigger and the cancel button stay plain');
    assert.equal(count(account, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(account, /aria-busy=/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /disabled=/g), 2, 'the submit and the cancel stay guarded');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line');
    assert.equal(count(account, /role="status"/g), 1, 'one status line');
    assert.equal(count(account, /data-testid="delete-account"/g), 1, 'one section test id');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('triggerRef'), false, `${file} gained form focus wiring`);
      assert.equal(source(file).includes('passwordRef'), false, `${file} gained form focus wiring`);
    }
  });
});

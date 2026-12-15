/**
 * Opening and closing the account-deletion confirmation keeps keyboard focus
 * (`DeleteAccount`).
 *
 * In `src/components/DeleteAccount.tsx` the **Delete my account…** trigger
 * swaps itself for the confirmation form (`{!open ? (...) : (<form ...>)}`)
 * without moving focus, so after click or Tab+Enter focus fell to `<body>`.
 * Clicking **Keep my account** called `setOpen(false)` without returning focus
 * to the freshly mounted trigger, again dropping focus to `<body>` (WCAG
 * 2.4.3). Both inputs and all three buttons already had focus styles.
 *
 * This file locks the two refs declared after `ids` and before the local-owner
 * guard, the trigger's `ref={triggerRef}` and open handler that focuses the
 * password input on the next frame, the password input's `ref={passwordRef}`
 * right after its id, the cancel handler that keeps the four resets and then
 * focuses the trigger, the untouched submit flow, local guard, alert, status
 * and privacy link, the file-wide counts, and that no server function, RPC
 * schema or migration was added.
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

const PASSWORD_OPEN =
  '<input\n              id={ids.password}\n              ref={passwordRef}\n              aria-describedby=';

const FOCUS_TRIGGER = 'requestAnimationFrame(() => triggerRef.current?.focus());';
const FOCUS_PASSWORD = 'requestAnimationFrame(() => passwordRef.current?.focus());';

describe('DeleteAccount: refs live before the local-owner guard', () => {
  it('imports useRef and declares both refs right after ids', () => {
    assert.ok(
      account.includes("import { useId, useRef, useState, type FormEvent } from 'react';"),
      'useRef is imported with the existing hooks',
    );
    const idsAt = account.indexOf('const ids = ');
    const triggerAt = account.indexOf('const triggerRef = useRef<HTMLButtonElement | null>(null);');
    const passwordAt = account.indexOf('const passwordRef = useRef<HTMLInputElement | null>(null);');
    const guardAt = account.indexOf('if (!user || user.id === LOCAL_OWNER_ID) return null;');
    assert.ok(idsAt > 0, 'ids stays');
    assert.ok(triggerAt > idsAt, 'triggerRef follows ids');
    assert.ok(passwordAt > triggerAt, 'passwordRef follows triggerRef');
    assert.ok(guardAt > passwordAt, 'both refs are declared before the local-owner guard');
  });
});

describe('DeleteAccount: opening the form moves focus to the password input', () => {
  it('keeps the trigger ref after type and its multi-line open handler', () => {
    assert.match(TRIGGER_TAG, /^<button\s+type="button"/, 'type="button" stays the first attribute');
    assert.ok(TRIGGER_TAG.includes('ref={triggerRef}'), 'the trigger is stored in triggerRef');
    assert.ok(
      TRIGGER_TAG.indexOf('type="button"') < TRIGGER_TAG.indexOf('ref={triggerRef}'),
      'ref sits after type',
    );
    assert.ok(
      TRIGGER_TAG.indexOf('ref={triggerRef}') < TRIGGER_TAG.indexOf('onClick='),
      'ref sits before the handler',
    );
    assert.ok(
      TRIGGER_TAG.includes(
        'onClick={() => {\n            setOpen(true);\n            requestAnimationFrame(() => passwordRef.current?.focus());\n          }}',
      ),
      'opening sets open then focuses the password input on the next frame',
    );
    assert.ok(
      TRIGGER_TAG.indexOf('setOpen(true);') < TRIGGER_TAG.indexOf(FOCUS_PASSWORD),
      'focus follows setOpen(true)',
    );
    assert.equal(TRIGGER_TAG.includes("setPassword('');"), false, 'opening does not reset fields');
  });

  it('puts ref={passwordRef} right after the password input id', () => {
    assert.ok(account.includes(PASSWORD_OPEN), 'the password input carries ref right after its id');
    const passwordStart = account.indexOf(PASSWORD_OPEN);
    const describedAt = account.indexOf('aria-describedby=', passwordStart);
    const refAt = account.indexOf('ref={passwordRef}', passwordStart);
    assert.ok(refAt > passwordStart && refAt < describedAt, 'ref sits before aria-describedby');
  });
});

describe('DeleteAccount: closing the form returns focus to the trigger', () => {
  it('keeps the four resets in order then focuses the trigger', () => {
    const onClickStart = KEEP_TAG.indexOf('onClick={() => {');
    assert.ok(onClickStart > 0, 'the cancel handler stays');
    const ordered = [
      'setOpen(false);',
      "setPassword('');",
      "setConfirmText('');",
      'setError(null);',
      FOCUS_TRIGGER,
    ];
    let cursor = onClickStart;
    for (const line of ordered) {
      const at = KEEP_TAG.indexOf(line, cursor);
      assert.ok(at > cursor, `the cancel handler keeps ${line} in order`);
      cursor = at + line.length;
    }
    assert.ok(cursor < KEEP_TAG.indexOf('}}', cursor), 'the focus call sits before the handler closes');
  });

  it('leaves the cancel button type, busy guard, class and label untouched', () => {
    assert.match(KEEP_TAG, /^<button\s+type="button"/, 'type="button" stays first');
    assert.ok(KEEP_TAG.includes('disabled={busy}'), 'cancel stays disabled while busy');
    assert.equal(KEEP_TAG.includes('aria-busy='), false, 'cancel gains no aria-busy');
    assert.ok(
      KEEP_TAG.includes(
        'className="inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'cancel keeps its exact classes',
    );
    assert.equal(count(account, /Keep my account/g), 1, 'the cancel label stays once');
  });
});

describe('DeleteAccount: surrounding wiring stays locked', () => {
  it('keeps the submit flow, local guard, alert, status and privacy link', () => {
    assert.match(SUBMIT_TAG, /^<button\s+type="submit"/, 'the submit stays first and a submit');
    assert.ok(SUBMIT_TAG.includes('disabled={busy}'), 'submit stays guarded');
    assert.ok(SUBMIT_TAG.includes('aria-busy={busy}'), 'submit keeps aria-busy');
    assert.ok(
      account.includes('const submit = async (e: FormEvent) => {'),
      'submit stays',
    );
    assert.ok(account.includes('if (busy) return;'), 'the busy guard stays');
    assert.ok(account.includes("return setError(`Type ${CONFIRM_WORD} to confirm.`);"), 'the confirm guard stays');
    assert.ok(account.includes("return setError('Enter your password.');"), 'the password guard stays');
    assert.ok(account.includes('await authClient.deleteUser({ password })'), 'the deletion call stays');
    assert.ok(account.includes("window.location.assign('/sign-in?deleted=1');"), 'the reload stays');
    assert.ok(account.includes('if (!user || user.id === LOCAL_OWNER_ID) return null;'), 'the local guard stays');
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error alert stays',
    );
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy status stays',
    );
    assert.ok(account.includes('How your data is handled'), 'the privacy link stays');
    assert.ok(
      account.includes(
        '<section aria-labelledby={ids.heading} className="mt-10 rounded-xl border border-red-500/30 p-4 sm:p-6" data-testid="delete-account">',
      ),
      'the section shell stays',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /useRef/g), 3, 'the import plus two declarations');
    assert.equal(count(account, /triggerRef/g), 3, 'declaration, trigger ref and focus in close');
    assert.equal(count(account, /passwordRef/g), 3, 'declaration, input ref and focus in open');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'open and close each focus once');
    assert.equal(count(account, /setOpen\(true\)/g), 1, 'the trigger opens the form once');
    assert.equal(count(account, /setOpen\(false\)/g), 1, 'the cancel closes the form once');
    assert.equal(count(account, /onClick=\{\(\) => setOpen\(true\)\}/g), 0, 'the old inline open handler is gone');
    assert.equal(count(account, /<button/g), 3, 'three literal buttons');
    assert.equal(count(account, /type="button"/g), 2, 'the trigger and cancel stay plain buttons');
    assert.equal(count(account, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(account, /aria-busy/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /disabled=/g), 2, 'submit and cancel stay guarded');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line stays');
    assert.equal(count(account, /role="status"/g), 1, 'one status line stays');
    assert.equal(count(account, /aria-live=/g), 1, 'one live region stays');
    assert.equal(count(account, /focus-visible/g), 13, 'focus classes are unchanged');
    assert.equal(count(account, /data-testid="delete-account"/g), 1, 'the section keeps its test id');
  });

  it('adds no new ARIA wiring or data path', () => {
    assert.equal(count(account, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(account, /aria-expanded/g), 0, 'no expanded state is introduced');
    assert.equal(count(account, /tabIndex|tabindex/g), 0, 'no tabIndex is introduced');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('triggerRef'), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('passwordRef'), false, `${file} gained focus wiring`);
    }
  });
});

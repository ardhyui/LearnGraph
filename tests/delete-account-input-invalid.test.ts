/**
 * The account-deletion confirmation inputs are marked invalid while the
 * error is shown (`DeleteAccount`).
 *
 * `src/components/DeleteAccount.tsx` already ties both confirmation inputs
 * (**Your password** and **Type DELETE to confirm**) to the explainer and the
 * error paragraph with a conditional `aria-describedby` (PR #394/#395), but
 * no `aria-invalid` was set, so a screen reader returning to a field after
 * `submit` rejected heard the hint and the message, not the state of the
 * field itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the line right after the
 * existing `aria-describedby` on both inputs, the untouched error paragraph
 * with `role="alert"` and its stable id, the `htmlFor` labels, the file-wide
 * counts (`aria-invalid=` 2, no `aria-errormessage`), and that no server
 * function, RPC schema or migration was added.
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
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const account = source(DELETE_FILE);

const DESCRIBED_BY = 'aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}';
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

/** The opening tag of the `<input>` whose `id` is `id`. */
const inputTag = (id: string) => {
  const idIdx = account.indexOf(`id={${id}}`);
  assert.ok(idIdx > 0, `the "${id}" input is rendered`);
  const open = account.lastIndexOf('<input', idIdx);
  assert.ok(open > 0, `the "${id}" input has an opening tag`);
  const close = account.indexOf('/>', idIdx);
  assert.ok(close > idIdx, `the "${id}" input is self-closing`);
  return account.slice(open, close + '/>'.length);
};

describe('DeleteAccount: both confirmation inputs are marked invalid while the error is shown', () => {
  it('carries the invalid line right after the conditional describedby', () => {
    for (const id of ['ids.password', 'ids.confirm']) {
      const tag = inputTag(id);
      assert.ok(tag.includes(DESCRIBED_BY), `${id} keeps its conditional hint-and-error association`);
      assert.ok(tag.includes(INVALID_LINE), `${id} is marked invalid`);
      assert.ok(
        tag.indexOf(DESCRIBED_BY) < tag.indexOf(INVALID_LINE),
        `${id} puts aria-invalid right after aria-describedby`,
      );
      assert.equal(count(tag, /aria-invalid=/g), 1, `${id} has exactly one invalid line`);
      assert.equal(count(tag, /aria-errormessage/g), 0, `${id} gains no aria-errormessage`);
    }
  });

  it('keeps the id, ref, type, autocomplete, value and handler order around the new line', () => {
    const password = inputTag('ids.password');
    assert.ok(password.includes('id={ids.password}\n              ref={passwordRef}\n              ' + DESCRIBED_BY), 'the password input keeps id then ref then describedby');
    assert.ok(password.includes(`${INVALID_LINE}\n              type="password"`), 'the invalid line sits before the password type');
    assert.ok(password.includes('autoComplete="current-password"'), 'the password autocomplete stays');
    assert.ok(password.includes('value={password}'), 'the password value stays');
    assert.ok(password.includes('onChange={(e) => setPassword(e.target.value)}'), 'the password handler stays');

    const confirm = inputTag('ids.confirm');
    assert.ok(confirm.includes(`id={ids.confirm}\n              ${DESCRIBED_BY}`), 'the confirm input keeps id then describedby');
    assert.ok(confirm.includes(`${INVALID_LINE}\n              value={confirmText}`), 'the invalid line sits before the confirm value');
    assert.ok(confirm.includes('autoComplete="off"'), 'the confirm autocomplete stays');
    assert.ok(confirm.includes('onChange={(e) => setConfirmText(e.target.value)}'), 'the confirm handler stays');
  });
});

describe('DeleteAccount: the error paragraph, labels and status wiring stay locked', () => {
  it('keeps the error paragraph with its role and stable id', () => {
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph is unchanged',
    );
    assert.equal(count(account, /delete-account-error/g), 3, 'one id and two input references');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line stays');
    assert.ok(account.includes('{error}'), 'the paragraph still renders the error text');
  });

  it('keeps every label bound to its input and the busy wiring untouched', () => {
    assert.ok(account.includes('htmlFor={ids.password}'), 'the password label stays bound');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'the confirm label stays bound');
    assert.ok(account.includes('aria-labelledby={ids.heading}'), 'the section label stays');
    assert.ok(account.includes('<p role="status" aria-live="polite" className="sr-only">'), 'the busy status stays');
    assert.equal(count(account, /aria-live=/g), 1, 'one live region stays');
    assert.equal(count(account, /aria-busy=\{busy\}/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /disabled=\{busy\}/g), 2, 'the submit and the cancel stay guarded');
  });
});

describe('DeleteAccount: file-wide counts and no new data path', () => {
  it('matches the invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(account, /aria-invalid=\{error \? true : undefined\}/g), 2, 'both inputs are marked invalid');
    assert.equal(count(account, /aria-invalid=/g), 2, 'no extra invalid line appears');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is introduced');
    assert.equal(count(account, /aria-describedby=/g), 2, 'the two conditional associations stay');
    assert.equal(count(account, /<input/g), 2, 'the two text fields stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('delete-account-error'), false, `${file} gained the error id`);
    }
  });
});

/**
 * Account-deletion confirmation inputs are marked invalid while an error is
 * shown (`DeleteAccount`).
 *
 * The two confirmation inputs already point at the hint and the error
 * paragraph with a conditional `aria-describedby` (PR #394/#395), but no
 * `aria-invalid` was set, so a screen reader returning to a field only heard
 * the message, not the state of the field itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the line right after the
 * existing `aria-describedby` on both inputs, the untouched error paragraph
 * with `role="alert"` and its stable id, the `htmlFor` labels, the file-wide
 * counts (`aria-invalid=` 2, `aria-errormessage` 0), and that no server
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

const INVALID_LINE = 'aria-invalid={error ? true : undefined}';
const DESCRIBED_BY = 'aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}';

/** The opening tag of the `<input>` whose `id` is `id`. */
const inputTag = (id: string) => {
  const idToken = `id={ids.${id}}`;
  const idIdx = account.indexOf(idToken);
  assert.ok(idIdx > 0, `the "${id}" input is rendered`);
  const open = account.lastIndexOf('<input', idIdx);
  assert.ok(open > 0, `the "${id}" input has an opening tag`);
  const close = account.indexOf('/>', idIdx);
  assert.ok(close > idIdx, `the "${id}" input is self-closing`);
  return account.slice(open, close + '/>'.length);
};

describe('DeleteAccount: both inputs are marked invalid while the error is shown', () => {
  it('password and confirm carry the invalid line after their describedby', () => {
    for (const id of ['password', 'confirm']) {
      const tag = inputTag(id);
      assert.ok(tag.includes(DESCRIBED_BY), `${id} keeps its conditional hint-and-error association`);
      assert.ok(tag.includes(INVALID_LINE), `${id} is marked invalid`);
      assert.ok(
        tag.indexOf(DESCRIBED_BY) < tag.indexOf(INVALID_LINE),
        `${id} puts aria-invalid right after aria-describedby`,
      );
    }
  });
});

describe('DeleteAccount: the error paragraph and labels stay locked', () => {
  it('keeps the error paragraph with its role and stable id', () => {
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph is unchanged',
    );
  });

  it('keeps both labels bound to their inputs', () => {
    assert.ok(account.includes('htmlFor={ids.password}'), 'password label stays');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'confirm label stays');
  });
});

describe('DeleteAccount: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(account, /aria-invalid=/g), 2, 'both inputs are marked invalid');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(count(account, /aria-invalid=/g), count(account, /aria-describedby=/g), 'one invalid line per association');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('delete-account-error'), false, `${file} gained the error association`);
    }
  });
});
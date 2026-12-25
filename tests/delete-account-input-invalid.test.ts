/**
 * Account-deletion confirmation inputs are marked invalid while an error is
 * shown (`DeleteAccount`).
 *
 * Both confirmation inputs already point at the hint and the error paragraph
 * with a conditional `aria-describedby` (PR #394/#395), but no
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
const account = source(DELETE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const DESCRIBED_BY = 'aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}';
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

/** The opening tag of the `<input>` whose `id` is `ids.<name>`. */
const inputTag = (name: string) => {
  const needle = `id={ids.${name}}`;
  const idIdx = account.indexOf(needle);
  assert.ok(idIdx > 0, `the "${name}" input is rendered`);
  const open = account.lastIndexOf('<input', idIdx);
  assert.ok(open > 0, `the "${name}" input has an opening tag`);
  const close = account.indexOf('/>', idIdx);
  assert.ok(close > idIdx, `the "${name}" input is self-closing`);
  return account.slice(open, close + '/>'.length);
};

describe('DeleteAccount: both confirmation inputs are marked invalid while the error shows', () => {
  it('carries the invalid line right after the existing describedby on both inputs', () => {
    for (const name of ['password', 'confirm']) {
      const tag = inputTag(name);
      assert.ok(tag.includes(DESCRIBED_BY), `${name} keeps its conditional hint-and-error association`);
      assert.ok(tag.includes(INVALID_LINE), `${name} is marked invalid`);
      assert.ok(
        tag.indexOf(DESCRIBED_BY) < tag.indexOf(INVALID_LINE),
        `${name} puts aria-invalid right after aria-describedby`,
      );
    }
  });

  it('keeps the error paragraph with its role and stable id', () => {
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph keeps its id, role and classes',
    );
  });

  it('keeps both labels bound to their inputs', () => {
    assert.ok(account.includes('htmlFor={ids.password}'), 'the password label stays bound');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'the confirm label stays bound');
  });
});

describe('DeleteAccount: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(account, /aria-invalid=/g), 2, 'both inputs are marked invalid');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(count(account, /aria-describedby=/g), 2, 'one association per input');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('delete-account-error'), false, `${file} gained the error association`);
      assert.equal(other.includes('Deleting your account removes'), false, `${file} gained the explainer copy`);
    }
  });
});
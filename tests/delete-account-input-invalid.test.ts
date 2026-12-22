/**
 * The two confirmation inputs of the account-deletion form are marked invalid
 * while an error is shown (`DeleteAccount`).
 *
 * `src/components/DeleteAccount.tsx` already ties both inputs to the explainer
 * and the error paragraph through a conditional `aria-describedby` (PR #394/#395),
 * but no `aria-invalid` was set, so a screen reader returning to a field only
 * heard the messages, not the state of the field itself (WCAG 3.3.1). This file
 * locks `aria-invalid={error ? true : undefined}` as the line right after the
 * existing `aria-describedby` on both inputs, the untouched error paragraph with
 * `role="alert"` and its stable id, the `htmlFor` labels, the file-wide counts
 * (`aria-invalid=` 2, `aria-errormessage` 0), and that no server function, RPC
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

const DESCRIBED_BY = "aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}";
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

describe('DeleteAccount: both confirmation inputs are marked invalid while an error is shown', () => {
  it('puts aria-invalid right after aria-describedby on the password input', () => {
    const idIdx = account.indexOf('id={ids.password}');
    assert.ok(idIdx > 0, 'the password input is rendered');
    const segment = account.slice(idIdx, account.indexOf('className=', idIdx));
    assert.ok(segment.includes(DESCRIBED_BY), 'the password input keeps its conditional describedby');
    assert.ok(segment.includes(INVALID_LINE), 'the password input is marked invalid');
    assert.ok(
      segment.indexOf(DESCRIBED_BY) < segment.indexOf(INVALID_LINE),
      'aria-invalid sits right after aria-describedby on the password input',
    );
  });

  it('puts aria-invalid right after aria-describedby on the confirm input', () => {
    const idIdx = account.indexOf('id={ids.confirm}');
    assert.ok(idIdx > 0, 'the confirm input is rendered');
    const segment = account.slice(idIdx, account.indexOf('className=', idIdx));
    assert.ok(segment.includes(DESCRIBED_BY), 'the confirm input keeps its conditional describedby');
    assert.ok(segment.includes(INVALID_LINE), 'the confirm input is marked invalid');
    assert.ok(
      segment.indexOf(DESCRIBED_BY) < segment.indexOf(INVALID_LINE),
      'aria-invalid sits right after aria-describedby on the confirm input',
    );
  });

  it('keeps the error paragraph with role="alert" and its stable id', () => {
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph keeps its id and role',
    );
  });

  it('keeps both labels bound to their inputs', () => {
    assert.ok(account.includes('htmlFor={ids.password}'), 'the password label stays bound');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'the confirm label stays bound');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /aria-invalid=/g), 2, 'both inputs are marked invalid');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(count(account, /aria-describedby=/g), 2, 'one conditional reference per input');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('delete-account-error'), false, `${file} gained the error association`);
    }
  });
});
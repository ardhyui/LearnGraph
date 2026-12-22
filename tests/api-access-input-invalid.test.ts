/**
 * The "Connect an AI assistant" **Key name** input is marked invalid while an
 * error is shown (`src/components/ApiAccess.tsx`, used on `/profile`).
 *
 * The panel already ties the Key name input to the hint paragraph and the
 * error paragraph with a conditional `aria-describedby` (PR #386/#406), but
 * no `aria-invalid` was set, so a screen reader returning to the field after
 * **Create a read-only key** failed heard the hint and the message, not the
 * state of the field itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the line right after the
 * existing `aria-describedby`, the untouched error paragraph with
 * `role="alert"` and its stable id, the `htmlFor` label, the file-wide counts
 * (`aria-invalid=` 1, `aria-errormessage` 0), and that no server function, RPC
 * schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'ApiAccess.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const account = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const INVALID_LINE = 'aria-invalid={error ? true : undefined}';
const DESCRIBED_BY = "aria-describedby={error ? 'api-access-hint api-access-error' : 'api-access-hint'}";

/** The Key name input's opening tag, from `<input` to its closing `/>`. */
const nameStart = account.indexOf('<input\n            id={ids.name}');
assert.ok(nameStart > 0, 'the Key name input is rendered');
const nameEnd = account.indexOf('/>', nameStart) + '/>'.length;
const nameInput = account.slice(nameStart, nameEnd);

describe('ApiAccess: the Key name input is marked invalid while the error is shown', () => {
  it('carries the invalid line right after the conditional describedby', () => {
    assert.ok(nameInput.includes(DESCRIBED_BY), 'the input keeps its conditional describedby');
    assert.ok(nameInput.includes(INVALID_LINE), 'the input is marked invalid');
    assert.ok(
      nameInput.indexOf(DESCRIBED_BY) < nameInput.indexOf(INVALID_LINE),
      'the input puts aria-invalid right after aria-describedby',
    );
  });
});

describe('ApiAccess: the error paragraph and label stay locked', () => {
  it('keeps the error paragraph with its role and stable id', () => {
    assert.ok(
      account.includes('<p id="api-access-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph keeps its id, role and classes',
    );
  });

  it('keeps the label bound to the input', () => {
    assert.ok(account.includes('htmlFor={ids.name}'), 'the Key name label stays bound');
  });
});

describe('ApiAccess: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(account, /aria-invalid=/g), 1, 'the Key name input is marked invalid');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is added');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('api-access-error'), false, `${file} gained the error id`);
    }
  });
});
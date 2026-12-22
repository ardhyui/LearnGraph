/**
 * The "Ask an AI tutor" inputs are marked invalid while an error is shown
 * (`src/components/TutorContext.tsx`, used on `/learn/$conceptId`).
 *
 * The two inputs already point at their explainer and error paragraphs through a
 * conditional `aria-describedby` (PR #379/#385), but no `aria-invalid` was set,
 * so a screen reader returning to a field only heard the message, not the state
 * of the field itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` right after the existing
 * `aria-describedby` on **Your question**, and
 * `aria-invalid={chatError ? true : undefined}` right after it on **Anthropic API
 * key**, the untouched error paragraphs with `role="alert"` and their stable ids,
 * the `htmlFor` labels, the file-wide counts (`aria-invalid=` 2,
 * `aria-errormessage` 0), and that no server function, RPC schema or migration
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'TutorContext.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const tutor = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const PREPARE_DESCRIPTION = 'aria-describedby={error ? `${ids.hint} tutor-prepare-error` : ids.hint}';
const KEY_DESCRIPTION = `aria-describedby={chatError ? 'tutor-api-key-hint tutor-chat-error' : 'tutor-api-key-hint'}`;

const openingInput = (anchor: string) => {
  const anchorAt = tutor.indexOf(anchor);
  assert.ok(anchorAt > 0, `the input with ${anchor} is rendered`);
  const start = tutor.lastIndexOf('<input', anchorAt);
  assert.ok(start > 0, `the input with ${anchor} starts with <input`);
  return tutor.slice(start, tutor.indexOf('/>', anchorAt) + '/>'.length);
};
const queryInput = openingInput('id={ids.query}');
const keyInput = openingInput('id={ids.key}');

describe('TutorContext: both inputs are marked invalid while their error is shown', () => {
  it('carries the invalid line right after the existing aria-describedby on both inputs', () => {
    assert.ok(queryInput.includes(PREPARE_DESCRIPTION), 'Your question keeps its describedby');
    assert.ok(queryInput.includes('aria-invalid={error ? true : undefined}'), 'Your question is marked invalid');
    assert.ok(
      queryInput.indexOf(PREPARE_DESCRIPTION) < queryInput.indexOf('aria-invalid={error ? true : undefined}'),
      'Your question puts aria-invalid right after aria-describedby',
    );

    assert.ok(keyInput.includes(KEY_DESCRIPTION), 'Anthropic API key keeps its describedby');
    assert.ok(keyInput.includes('aria-invalid={chatError ? true : undefined}'), 'Anthropic API key is marked invalid');
    assert.ok(
      keyInput.indexOf(KEY_DESCRIPTION) < keyInput.indexOf('aria-invalid={chatError ? true : undefined}'),
      'Anthropic API key puts aria-invalid right after aria-describedby',
    );
  });

  it('keeps the error paragraphs with their role and stable ids', () => {
    assert.ok(tutor.includes('<p id="tutor-prepare-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'), 'prepare error stays');
    assert.ok(tutor.includes('<p id="tutor-chat-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'), 'chat error stays');
  });

  it('keeps both labels bound to their inputs', () => {
    assert.ok(tutor.includes('<label htmlFor={ids.query}'), 'the question label stays');
    assert.ok(tutor.includes('<label htmlFor={ids.key}'), 'the key label stays');
  });
});

describe('TutorContext: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(tutor, /aria-invalid=/g), 2, 'both inputs carry aria-invalid');
    assert.equal(count(tutor, /aria-errormessage/g), 0, 'no aria-errormessage is added');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tutor), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('tutor-prepare-error'), false, `${file} gained the prepare error id`);
    }
  });
});
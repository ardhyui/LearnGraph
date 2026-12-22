/**
 * The "Draft questions with Claude" API key input is marked invalid while an
 * error is shown (`AiQuestionDrafts`).
 *
 * The Anthropic API key input already points at the hint and the error
 * paragraph with a conditional `aria-describedby` (PR #389/#410), but no
 * `aria-invalid` was set, so a screen reader returning to the field only
 * heard the message, not the state of the field itself (WCAG 3.3.1). This
 * file locks `aria-invalid={error ? true : undefined}` as the line right after
 * the existing `aria-describedby` on the input, the untouched error paragraph
 * with `role="alert"` and its stable id, the `htmlFor` label, the file-wide
 * counts (`aria-invalid=` 1, `aria-errormessage` 0), and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'AiQuestionDrafts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const drafts = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const HINT_ID = 'ai-drafts-key-hint';
const ERROR_ID = 'ai-drafts-error';
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const KEY_DESCRIPTION = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

const keyStart = drafts.indexOf('<input\n            id={ids.key}');
assert.ok(keyStart > 0, 'the Anthropic API key input is rendered');
const keyEnd = drafts.indexOf('/>', keyStart) + '/>'.length;
const keyInput = drafts.slice(keyStart, keyEnd);

describe('AiQuestionDrafts: the API key input is marked invalid while the error is shown', () => {
  it('carries the invalid line right after its describedby', () => {
    assert.ok(keyInput.includes(KEY_DESCRIPTION), 'the input keeps its conditional describedby');
    assert.ok(keyInput.includes(INVALID_LINE), 'the input is marked invalid');
    assert.ok(
      keyInput.indexOf(KEY_DESCRIPTION) < keyInput.indexOf(INVALID_LINE),
      'the input puts aria-invalid right after aria-describedby',
    );
  });
});

describe('AiQuestionDrafts: the error paragraph and label stay locked', () => {
  it('keeps the error paragraph with its role and stable id', () => {
    assert.equal(countLiteral(drafts, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(drafts, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
  });

  it('keeps the label bound to the input', () => {
    assert.ok(drafts.includes('htmlFor={ids.key}'), 'the label stays bound');
  });
});

describe('AiQuestionDrafts: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(drafts, /aria-invalid=/g), 1, 'the API key input is marked invalid');
    assert.equal(count(drafts, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(count(drafts, /aria-describedby=/g), 1, 'one conditional reference stays');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(drafts), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('ai-drafts-error'), false, `${file} gained the error id`);
    }
  });
});
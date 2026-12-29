/**
 * The subject fieldset is marked invalid while an error is shown (`FocusEditor`).
 *
 * `src/components/FocusEditor.tsx` already ties the subject fieldset to the
 * hint and error paragraphs through a conditional `aria-describedby`
 * (PR #402), but no `aria-invalid` was set, so a screen reader returning to
 * the fieldset after **Save subjects** failed only heard the hint and the
 * message, not the state of the fieldset itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the attribute right after the
 * existing `aria-describedby` on the `<fieldset>`, the untouched error
 * paragraph with `role="alert"` and its stable id, the file-wide counts
 * (`aria-invalid=` 1, `aria-errormessage` 0), and that no server function,
 * RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const EDITOR_FILE = join(ROOT, 'src', 'components', 'FocusEditor.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const editor = source(EDITOR_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ERROR_ID = 'focus-editor-error';
const DESCRIBED_BY = 'aria-describedby={error ? `${ids.hint} focus-editor-error` : ids.hint}';
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

const fieldsetStart = editor.indexOf('<fieldset');
assert.ok(fieldsetStart > 0, 'the subject fieldset is rendered');
const fieldsetTagEnd = editor.indexOf('>', fieldsetStart) + 1;
const fieldsetTag = editor.slice(fieldsetStart, fieldsetTagEnd);

describe('FocusEditor: the subject fieldset is marked invalid while an error is shown', () => {
  it('puts aria-invalid right after aria-describedby on the fieldset', () => {
    assert.ok(fieldsetTag.includes(DESCRIBED_BY), 'the fieldset keeps its conditional describedby');
    assert.ok(fieldsetTag.includes(INVALID_LINE), 'the fieldset is marked invalid');
    assert.ok(
      fieldsetTag.indexOf(DESCRIBED_BY) < fieldsetTag.indexOf(INVALID_LINE),
      'aria-invalid sits right after aria-describedby',
    );
    assert.ok(fieldsetTag.indexOf(INVALID_LINE) < fieldsetTag.indexOf('>'), 'aria-invalid stays before the tag end');
  });

  it('keeps the error paragraph with role="alert" and its stable id', () => {
    assert.ok(
      editor.includes('<p id="focus-editor-error" role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph keeps its id and role',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(editor, /aria-invalid=/g), 1, 'the fieldset is marked invalid');
    assert.equal(count(editor, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(count(editor, /aria-describedby=/g), 1, 'one conditional reference on the fieldset');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(editor), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes(ERROR_ID), false, `${file} gained the editor error id`);
    }
  });
});
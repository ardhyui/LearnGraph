/**
 * The concept-quiz answer form is marked invalid while an error is shown
 * (`ConceptQuiz`).
 *
 * `src/components/ConceptQuiz.tsx` already ties the form to the pass-threshold
 * hint and the error paragraph through a conditional `aria-describedby`
 * (PR #378/#401), but no `aria-invalid` was set, so a screen reader returning
 * to the form after **Check my answers** failed only heard the hint and the
 * message, not the state of the form itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the attribute right after the
 * existing `aria-describedby` on the `<form>`, the untouched error paragraph
 * with `role="alert"` and its stable id, the file-wide counts
 * (`aria-invalid=` 1, `aria-errormessage` 0), and that no server function,
 * RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const QUIZ_FILE = join(ROOT, 'src', 'components', 'ConceptQuiz.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const quiz = source(QUIZ_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HINT_ID = 'concept-quiz-hint';
const ERROR_ID = 'concept-quiz-error';
const DESCRIBED_BY = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

const formStart = quiz.indexOf('<form');
assert.ok(formStart > 0, 'the quiz answer form is rendered');
const formTagEnd = quiz.indexOf('>', formStart) + 1;
const formTag = quiz.slice(formStart, formTagEnd);

describe('ConceptQuiz: the answer form is marked invalid while an error is shown', () => {
  it('puts aria-invalid right after aria-describedby on the form', () => {
    assert.ok(formTag.includes(DESCRIBED_BY), 'the form keeps its conditional describedby');
    assert.ok(formTag.includes(INVALID_LINE), 'the form is marked invalid');
    assert.ok(
      formTag.indexOf(DESCRIBED_BY) < formTag.indexOf(INVALID_LINE),
      'aria-invalid sits right after aria-describedby',
    );
    assert.ok(formTag.indexOf(INVALID_LINE) < formTag.indexOf('>'), 'aria-invalid stays before the tag end');
  });

  it('keeps the error paragraph with role="alert" and its stable id', () => {
    assert.ok(
      quiz.includes('<p id="concept-quiz-error" role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph keeps its id and role',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(quiz, /aria-invalid=/g), 1, 'the form is marked invalid');
    assert.equal(count(quiz, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(count(quiz, /aria-describedby=/g), 1, 'one conditional reference on the form');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(quiz), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes(ERROR_ID), false, `${file} gained the quiz error id`);
    }
  });
});
/**
 * Keyboard focus moves when a `/japanese` quiz starts and when its result
 * appears.
 *
 * The Indonesian-language Japanese page (`src/routes/japanese.tsx`, decision
 * D2) starts a quiz from `begin(id)` ("Mulai kuis yang disarankan" or
 * "Latihan kuis"). After `startJapaneseQuiz` resolves, `setQuiz(...)` mounts the
 * quiz panel without moving focus, so the keyboard focus stayed on the trigger
 * button. Likewise, grading a quiz sets `result`, which renders the result
 * `role="status"` line, but focus stayed on the form. This file locks the new
 * `quizHeadingRef`/`quizResultRef` refs, the `requestAnimationFrame(...)`
 * focus moves in `begin` and the quiz `onSubmit`, the exact attributes and
 * classes on the quiz heading and result line, and that handlers, copy, ARIA,
 * Michi integration, counts and data paths stay untouched.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'japanese.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const QUIZ_HEADING_OPEN =
  '<h2 id="quiz-title" ref={quizHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">';
const QUIZ_RESULT_OPEN =
  '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">';

describe('/japanese quiz: starting a quiz moves focus to its heading', () => {
  it('imports useRef and declares both refs after the refreshing state', () => {
    assert.ok(page.includes("import { useEffect, useRef, useState } from 'react';"), 'useRef is imported');
    const refreshingAt = page.indexOf('const [refreshing, setRefreshing] = useState(false);');
    const headingRefAt = page.indexOf('const quizHeadingRef = useRef<HTMLHeadingElement>(null);');
    const resultRefAt = page.indexOf('const quizResultRef = useRef<HTMLParagraphElement>(null);');
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(refreshingAt > 0, 'the refreshing state stays');
    assert.ok(headingRefAt > refreshingAt, 'the quiz heading ref follows the running state');
    assert.ok(resultRefAt > headingRefAt, 'the quiz result ref follows the heading ref');
    assert.ok(resultRefAt < refreshAt, 'both refs sit before refresh');
  });

  it('focuses the quiz heading after the quiz is loaded', () => {
    const beginAt = page.indexOf('function begin(id: string, trigger: HTMLButtonElement) {');
    assert.ok(beginAt > 0, 'begin stays');
    const setQuizAt = page.indexOf(
      'setQuiz(await startJapaneseQuiz({ data: { concept: id } }));',
      beginAt,
    );
    const focusAt = page.indexOf(
      'requestAnimationFrame(() => quizHeadingRef.current?.focus());',
      setQuizAt,
    );
    const finallyAt = page.indexOf('} finally {', setQuizAt);
    assert.ok(setQuizAt > beginAt, 'begin still sets the loaded quiz');
    assert.ok(focusAt > setQuizAt, 'the heading focus runs after setQuiz');
    assert.ok(focusAt < finallyAt, 'the heading focus stays inside the try block');
  });

  it('locks the quiz heading element exactly', () => {
    assert.ok(page.includes(QUIZ_HEADING_OPEN), 'the quiz heading carries the ref, tabIndex and class');
    assert.ok(
      page.includes('<section\n                className="rounded-2xl border border-border bg-card p-5"\n                aria-labelledby="quiz-title"\n              >'),
      'the quiz section still points at quiz-title',
    );
  });
});

describe('/japanese quiz: grading a quiz moves focus to the result', () => {
  it('focuses the result after grading and before refresh', () => {
    const submitAt = page.indexOf(
      'setResult(await submitJapaneseQuiz({ data: { id: quiz.id, answers } }));',
    );
    assert.ok(submitAt > 0, 'the grading call stays');
    const focusAt = page.indexOf(
      'requestAnimationFrame(() => quizResultRef.current?.focus());',
      submitAt,
    );
    const refreshAt = page.indexOf('await refresh();', submitAt);
    assert.ok(focusAt > submitAt, 'the result focus runs after setResult');
    assert.ok(focusAt < refreshAt, 'the result focus runs before refresh');
  });

  it('locks the result paragraph element exactly', () => {
    assert.ok(page.includes(QUIZ_RESULT_OPEN), 'the result keeps role status and gains focus handling');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 3, 'the quiz heading/result and practice heading are focusable');
    assert.equal(count(page, /focus:outline-none/g), 5, 'two existing fields plus quiz/practice headings');
  });
});

describe('/japanese quiz: Indonesian copy, flow and ARIA stay intact', () => {
  it('keeps the Indonesian labels and copy', () => {
    for (const copy of [
      'Mulai kuis yang disarankan',
      'Latihan kuis',
      'Nilai jawaban',
      'Tutup tanpa menilai',
      'Selesai membahas',
      'Hasil: {result.correct}/{result.total}',
      'Menyiapkan kuis…',
      'Menilai jawaban…',
    ]) {
      assert.ok(page.includes(copy), `keeps "${copy}"`);
    }
  });

  it('keeps the quiz flow, handlers and busy wiring', () => {
    assert.ok(page.includes('function begin(id: string, trigger: HTMLButtonElement) {'), 'begin stays');
    assert.ok(page.includes('setTopic(id);'), 'topic still resets on start');
    assert.ok(page.includes('setResult(null);'), 'result still clears on start');
    assert.ok(page.includes('setAnswers({});'), 'answers still clear on start');
    assert.ok(page.includes('setStartingQuiz(true);'), 'starting stays guarded');
    assert.ok(page.includes('setStartingQuiz(false);'), 'starting still clears');
    assert.ok(page.includes('setGradingQuiz(true);'), 'grading stays guarded');
    assert.ok(page.includes('setGradingQuiz(false);'), 'grading still clears');
    assert.equal(count(page, /onClick=\{closeQuiz\}/g), 2, 'both close buttons use closeQuiz');
    assert.ok(
      page.includes('function closeQuiz() {\n    setQuiz(null);\n    setResult(null);\n    requestAnimationFrame(() => quizTriggerRef.current?.focus());\n  }'),
      'closeQuiz resets quiz and result then focuses the trigger',
    );
    assert.ok(page.includes('disabled={busy || Object.keys(answers).length !== quiz.questions.length}'), 'submit guard stays');
    assert.ok(page.includes('aria-busy={gradingQuiz}'), 'submit busy marker stays');
    assert.ok(page.includes('aria-busy={startingQuiz}'), 'suggested start busy marker stays');
    assert.ok(page.includes('aria-busy={startingQuiz && topic === m.id}'), 'module start busy marker stays');
  });

  it('keeps the Michi integration untouched', () => {
    assert.ok(page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"), 'Michi import stays');
    assert.ok(page.includes('<MichiSkillEvidence'), 'Michi panel stays');
  });

  it('matches the locked counts', () => {
    assert.equal(count(page, /useRef/g), 6, 'import plus five declarations');
    assert.equal(count(page, /quizHeadingRef/g), 3, 'declaration, focus move and ref attribute');
    assert.equal(count(page, /quizResultRef/g), 3, 'declaration, focus move and ref attribute');
    assert.equal(count(page, /requestAnimationFrame/g), 5, 'quiz start, result, close and practice open/save focus moves');
    assert.equal(count(page, /<h2/g), 4, 'four headings unchanged');
    assert.equal(count(page, /role="status"/g), 7, 'seven status regions unchanged');
    assert.equal(count(page, /role="alert"/g), 1, 'one alert unchanged');
    assert.equal(count(page, /aria-live/g), 4, 'four live regions unchanged');
    assert.equal(count(page, /id="quiz-title"/g), 1, 'one quiz title id');
    assert.equal(count(page, /aria-labelledby="quiz-title"/g), 1, 'one quiz section label');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('quizHeadingRef'), false, `${file} gained quiz focus state`);
      assert.equal(other.includes('quizResultRef'), false, `${file} gained result focus state`);
    }
  });
});

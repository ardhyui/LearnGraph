/**
 * Keyboard focus moves when a quiz starts and when its result appears
 * (`src/routes/japanese.tsx`, Indonesian UI per D2).
 *
 * `begin(id)` calls `startJapaneseQuiz` and then `setQuiz(...)`, so after
 * pressing **Mulai kuis yang disarankan** or **Latihan kuis** the quiz panel
 * appears while focus stays on the trigger button and a screen reader is not
 * told the panel is new. When the quiz form is graded, `submitJapaneseQuiz`
 * then `setResult(...)` renders the result `<p role="status">` without moving
 * focus to it.
 *
 * This file locks focus moving to the quiz heading after a successful start,
 * focus moving to the result line after grading, the heading/result attributes
 * and exact classes, the untouched Indonesian copy, handlers, closing flows,
 * aria wiring and Michi contract, the file-wide counts, and that no server
 * function, RPC schema or migration was added.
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
const RESULT_OPEN =
  '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">';

/** The `begin` helper, from its declaration to the next top-level statement. */
const beginBlock = () => {
  const start = page.indexOf('function begin(id: string) {');
  const end = page.indexOf('const next =', start);
  assert.ok(start > 0 && end > start, 'the begin handler is present');
  return page.slice(start, end);
};

/** The quiz form's `onSubmit` handler, from `onSubmit` to the closing element. */
const submitBlock = () => {
  const start = page.indexOf('onSubmit={(e) => {');
  const end = page.indexOf('</form>', start);
  assert.ok(start > 0 && end > start, 'the quiz form is present');
  return page.slice(start, end);
};

describe('/japanese quiz: focus follows the quiz panel and its result', () => {
  it('declares useRef and both refs right after refreshing before refresh', () => {
    assert.ok(
      page.includes("import { useEffect, useRef, useState } from 'react';"),
      'useRef joins the React import',
    );
    const refreshingAt = page.indexOf('const [refreshing, setRefreshing] = useState(false);');
    const headingAt = page.indexOf('const quizHeadingRef = useRef<HTMLHeadingElement>(null);');
    const resultAt = page.indexOf('const quizResultRef = useRef<HTMLParagraphElement>(null);');
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(refreshingAt > 0, 'the refreshing state stays');
    assert.ok(headingAt > refreshingAt, 'quizHeadingRef is declared after refreshing');
    assert.ok(resultAt > headingAt, 'quizResultRef is declared after quizHeadingRef');
    assert.ok(refreshAt > resultAt, 'both refs sit before refresh');
    assert.equal(count(page, /useRef/g), 3, 'one import and two declarations');
    assert.equal(count(page, /quizHeadingRef/g), 3, 'declaration, ref and focus call');
    assert.equal(count(page, /quizResultRef/g), 3, 'declaration, ref and focus call');
  });

  it('focuses the quiz heading after the quiz starts', () => {
    const begin = beginBlock();
    const callAt = begin.indexOf(
      'setQuiz(await startJapaneseQuiz({ data: { concept: id } }));',
    );
    const focusAt = begin.indexOf('requestAnimationFrame(() => quizHeadingRef.current?.focus());');
    const finallyAt = begin.indexOf('} finally {');
    assert.ok(callAt > 0, 'the start call stays');
    assert.ok(focusAt > callAt, 'heading focus follows setQuiz');
    assert.ok(focusAt < finallyAt, 'heading focus stays in the success path');
    assert.equal(count(begin, /requestAnimationFrame/g), 1, 'begin focuses once');
  });

  it('makes the quiz heading focusable with its id first and classes preserved', () => {
    assert.ok(page.includes(QUIZ_HEADING_OPEN), 'the heading keeps its id, ref, tabIndex and exact classes');
    const heading = page.slice(page.indexOf(QUIZ_HEADING_OPEN), page.indexOf('>', page.indexOf(QUIZ_HEADING_OPEN)));
    assert.ok(
      heading.indexOf('id="quiz-title"') < heading.indexOf('ref={quizHeadingRef}'),
      'id stays the first attribute',
    );
    assert.ok(
      heading.indexOf('ref={quizHeadingRef}') < heading.indexOf('tabIndex={-1}'),
      'ref comes before tabIndex',
    );
    assert.ok(
      heading.indexOf('tabIndex={-1}') < heading.indexOf('className='),
      'tabIndex comes before the class',
    );
  });

  it('focuses the result line after grading, before refresh', () => {
    const submit = submitBlock();
    const resultAt = submit.indexOf(
      'setResult(await submitJapaneseQuiz({ data: { id: quiz.id, answers } }));',
    );
    const focusAt = submit.indexOf('requestAnimationFrame(() => quizResultRef.current?.focus());');
    const refreshAt = submit.indexOf('await refresh();');
    assert.ok(resultAt > 0, 'the grading call stays');
    assert.ok(focusAt > resultAt, 'result focus follows setResult');
    assert.ok(refreshAt > focusAt, 'result focus precedes await refresh()');
    assert.ok(focusAt < submit.indexOf('} finally {'), 'result focus stays in the success path');
    assert.equal(count(submit, /requestAnimationFrame/g), 1, 'the form focuses once');
  });

  it('makes the result paragraph focusable while keeping its role and classes', () => {
    assert.ok(page.includes(RESULT_OPEN), 'the result keeps its ref, role, tabIndex and exact classes');
    const result = page.slice(page.indexOf(RESULT_OPEN), page.indexOf('>', page.indexOf(RESULT_OPEN)));
    assert.ok(
      result.indexOf('ref={quizResultRef}') < result.indexOf('role="status"'),
      'ref comes before role',
    );
    assert.ok(
      result.indexOf('role="status"') < result.indexOf('tabIndex={-1}'),
      'role comes before tabIndex',
    );
    assert.ok(
      result.indexOf('tabIndex={-1}') < result.indexOf('className='),
      'tabIndex comes before the class',
    );
  });
});

describe('/japanese quiz: surrounding behaviour stays locked', () => {
  it('keeps the quiz start flow, labels and Indonesian copy intact', () => {
    const begin = beginBlock();
    assert.ok(begin.includes('setStartingQuiz(true);'), 'startingQuiz starts');
    assert.ok(begin.includes('setTopic(id);'), 'topic is set');
    assert.ok(begin.includes('setResult(null);'), 'the old result clears');
    assert.ok(begin.includes('setAnswers({});'), 'the old answers clear');
    assert.ok(begin.includes('} finally {\n        setStartingQuiz(false);'), 'startingQuiz clears in finally');
    assert.ok(page.includes('Mulai kuis yang disarankan'), 'the suggested quiz label stays');
    assert.ok(page.includes('Latihan kuis'), 'the module quiz label stays');
    assert.ok(page.includes('Kuis: {data.modules.find((m) => m.id === topic)?.name}'), 'the quiz heading copy stays');
    assert.ok(page.includes('Hasil: {result.correct}/{result.total} · sinyal penguasaan {result.mastery}%'), 'the result copy stays');
  });

  it('keeps the grading flow, close buttons, aria wiring and Michi contract untouched', () => {
    const submit = submitBlock();
    assert.ok(submit.includes('e.preventDefault();'), 'the form still prevents default');
    assert.ok(submit.includes('setGradingQuiz(true);'), 'gradingQuiz starts');
    assert.ok(submit.includes('} finally {\n                          setGradingQuiz(false);'), 'gradingQuiz clears in finally');
    assert.ok(submit.includes('disabled={busy || Object.keys(answers).length !== quiz.questions.length}'), 'the submit guard stays');
    assert.ok(submit.includes('aria-busy={gradingQuiz}'), 'the grading busy marker stays');
    assert.ok(submit.includes("{gradingQuiz ? 'Menilai jawaban…' : ''}"), 'the grading status copy stays');
    assert.ok(submit.includes('Tutup tanpa menilai'), 'the close-without-grading button stays');
    assert.ok(page.includes('Selesai membahas'), 'the finish-review button stays');
    assert.ok(page.includes("onClick={() => setQuiz(null)}"), 'close without grading stays');
    assert.ok(page.includes('setQuiz(null);\n                        setResult(null);'), 'finish review clears quiz and result');
    assert.ok(page.includes('<MichiSkillEvidence />'), 'the Michi evidence panel stays');
    assert.equal(count(page, /aria-live=/g), 4, 'the four live regions stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the error alert stays');
    assert.equal(count(page, /aria-label=/g), 3, 'the two list labels and the level group stay');
    assert.equal(count(page, /aria-busy=/g), 5, 'the existing busy markers stay');
    assert.equal(count(page, /aria-pressed=/g), 1, 'the level toggle keeps its pressed state');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /useRef/g), 3, 'one import and two declarations');
    assert.equal(count(page, /quizHeadingRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(page, /quizResultRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'one focus per success path');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'the heading and result are programmatically focusable');
    assert.equal(count(page, /focus:outline-none/g), 4, 'two practice fields plus heading and result');
    assert.equal(count(page, /<h2/g), 4, 'the four page headings stay');
    assert.equal(count(page, /role="status"/g), 7, 'the seven status lines stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the error alert stays');
    assert.equal(count(page, /aria-live=/g), 4, 'the four live regions stay');
    assert.equal(count(page, /id="quiz-title"/g), 1, 'the quiz heading id stays once');
    assert.equal(count(page, /aria-labelledby="quiz-title"/g), 1, 'the quiz section still points at its heading');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('quizHeadingRef'), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('quizResultRef'), false, `${file} gained focus wiring`);
    }
  });
});

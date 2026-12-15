/**
 * Keyboard focus moves when the Japanese quiz panel opens and when the result
 * appears (`src/routes/japanese.tsx`).
 *
 * `begin(id)` resolves `startJapaneseQuiz` and sets `quiz`, but focus stayed on
 * the trigger button (**Mulai kuis yang disarankan** or **Latihan kuis**) and a
 * screen reader was not told that a new quiz panel appeared. After grading,
 * `submitJapaneseQuiz` sets `result` and renders the result status line, but
 * focus stayed on the grading form that is removed from the DOM, falling back to
 * `<body>`.
 *
 * This file locks focus moving to the quiz heading after a quiz starts and to
 * the result status line after grading, the distinct refs, the heading/result
 * attributes and exact classes, the untouched Indonesian copy, handlers, server
 * calls, busy flags, Michi contract and file-wide counts, and that no server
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

const HEADING_OPEN =
  '<h2 id="quiz-title" ref={quizHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">';
const RESULT_OPEN =
  '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">';

/** The `begin` handler, from its declaration to `const next`. */
const beginBlock = () => {
  const start = page.indexOf('function begin(id: string) {');
  const end = page.indexOf('const next =', start);
  assert.ok(start > 0 && end > start, 'the begin handler is present');
  return page.slice(start, end);
};

/** The quiz form `onSubmit` handler, from its declaration to the questions map. */
const submitBlock = () => {
  const start = page.indexOf('<form\n                    onSubmit={(e) => {');
  const end = page.indexOf('{quiz.questions.map', start);
  assert.ok(start > 0 && end > start, 'the quiz form submit handler is present');
  return page.slice(start, end);
};

describe('/japanese quiz: focus follows the quiz heading and result', () => {
  it('imports useRef and declares both refs right after refreshing', () => {
    assert.ok(
      page.includes("import { useEffect, useRef, useState } from 'react';"),
      'useRef joins the React import',
    );
    const refreshingAt = page.indexOf('const [refreshing, setRefreshing] = useState(false);');
    const headingAt = page.indexOf('const quizHeadingRef = useRef<HTMLHeadingElement>(null);');
    const resultAt = page.indexOf('const quizResultRef = useRef<HTMLParagraphElement>(null);');
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(refreshingAt > 0, 'refreshing state stays');
    assert.ok(headingAt > refreshingAt, 'quizHeadingRef is declared after refreshing');
    assert.ok(resultAt > headingAt, 'quizResultRef is declared after quizHeadingRef');
    assert.ok(refreshAt > resultAt, 'both refs precede refresh()');
    assert.equal(count(page, /useRef/g), 3, 'one import and two declarations');
    assert.equal(count(page, /quizHeadingRef/g), 3, 'declaration, ref and focus call');
    assert.equal(count(page, /quizResultRef/g), 3, 'declaration, ref and focus call');
  });

  it('focuses the quiz heading after the quiz starts', () => {
    const begin = beginBlock();
    const quizAt = begin.indexOf('setQuiz(await startJapaneseQuiz({ data: { concept: id } }));');
    const focusAt = begin.indexOf('requestAnimationFrame(() => quizHeadingRef.current?.focus());');
    assert.ok(quizAt > 0, 'startJapaneseQuiz still sets quiz');
    assert.ok(focusAt > quizAt, 'heading focus follows setQuiz');
    assert.ok(focusAt < begin.indexOf('} finally {'), 'heading focus stays in the success path');
    assert.equal(count(begin, /requestAnimationFrame/g), 1, 'begin focuses once');
  });

  it('makes the quiz heading focusable while keeping id and classes', () => {
    assert.ok(page.includes(HEADING_OPEN), 'the heading keeps id, ref, tabIndex and exact classes');
    const openAt = page.indexOf(HEADING_OPEN);
    assert.ok(openAt > 0, 'the heading opening tag is present');
    assert.ok(
      page.indexOf('id="quiz-title"', openAt) === openAt + 4,
      'id stays the first attribute',
    );
    assert.ok(
      page.indexOf('ref={quizHeadingRef}', openAt) < page.indexOf('tabIndex={-1}', openAt),
      'ref comes before tabIndex',
    );
    assert.ok(
      page.indexOf('tabIndex={-1}', openAt) < page.indexOf('className=', openAt),
      'tabIndex comes before className',
    );
    assert.ok(page.includes('aria-labelledby="quiz-title"'), 'the section still labels the heading');
    assert.ok(page.includes('Kuis: {data.modules.find((m) => m.id === topic)?.name}'), 'heading copy stays');
  });

  it('focuses the result status line after grading succeeds', () => {
    const submit = submitBlock();
    const resultAt = submit.indexOf('setResult(await submitJapaneseQuiz({ data: { id: quiz.id, answers } }));');
    const focusAt = submit.indexOf('requestAnimationFrame(() => quizResultRef.current?.focus());');
    const refreshAt = submit.indexOf('await refresh();');
    assert.ok(resultAt > 0, 'submitJapaneseQuiz still sets result');
    assert.ok(focusAt > resultAt, 'result focus follows setResult');
    assert.ok(focusAt < refreshAt, 'result focus precedes await refresh()');
    assert.ok(focusAt < submit.indexOf('} finally {'), 'result focus stays in the success path');
    assert.equal(count(submit, /requestAnimationFrame/g), 1, 'submit focuses once');
  });

  it('makes the result status line focusable while keeping role and classes', () => {
    assert.ok(page.includes(RESULT_OPEN), 'the result keeps ref, role, tabIndex and exact classes');
    const openAt = page.indexOf(RESULT_OPEN);
    assert.ok(openAt > 0, 'the result opening tag is present');
    assert.ok(
      page.indexOf('ref={quizResultRef}', openAt) < page.indexOf('role="status"', openAt),
      'ref comes before role',
    );
    assert.ok(
      page.indexOf('role="status"', openAt) < page.indexOf('tabIndex={-1}', openAt),
      'role comes before tabIndex',
    );
    assert.ok(
      page.indexOf('tabIndex={-1}', openAt) < page.indexOf('className=', openAt),
      'tabIndex comes before className',
    );
    assert.ok(page.includes('Hasil: {result.correct}/{result.total}'), 'result copy stays');
  });
});

describe('/japanese quiz: surrounding behaviour stays locked', () => {
  it('keeps the quiz start flow and both triggers intact', () => {
    const begin = beginBlock();
    assert.ok(begin.includes('setStartingQuiz(true);'), 'starting flag starts');
    assert.ok(begin.includes('setTopic(id);'), 'topic stays');
    assert.ok(begin.includes('setResult(null);'), 'result resets when starting');
    assert.ok(begin.includes('setAnswers({});'), 'answers reset when starting');
    assert.ok(begin.includes('await startJapaneseQuiz({ data: { concept: id } })'), 'start call stays');
    assert.ok(begin.includes('} finally {\n        setStartingQuiz(false);'), 'starting flag clears');
    assert.ok(page.includes('onClick={() => begin(next.id)}'), 'recommended quiz trigger stays');
    assert.ok(page.includes('onClick={() => begin(m.id)}'), 'module quiz trigger stays');
    assert.ok(page.includes('aria-busy={startingQuiz}'), 'start busy marker stays');
    assert.ok(page.includes('aria-busy={startingQuiz && topic === m.id}'), 'module busy marker stays');
  });

  it('keeps the grading flow, busy flags, cancellation and copy intact', () => {
    const submit = submitBlock();
    assert.ok(submit.includes('e.preventDefault();'), 'form still prevents default');
    assert.ok(submit.includes('setGradingQuiz(true);'), 'grading flag starts');
    assert.ok(submit.includes('} finally {\n                          setGradingQuiz(false);'), 'grading flag clears');
    assert.ok(page.includes('await refresh();'), 'refresh after grading stays');
    assert.ok(page.includes('aria-busy={gradingQuiz}'), 'grading busy marker stays');
    assert.ok(page.includes("{gradingQuiz ? 'Menilai jawaban…' : ''}"), 'grading status copy stays');
    assert.ok(page.includes('Nilai jawaban'), 'grade label stays');
    assert.ok(page.includes('Tutup tanpa menilai'), 'dismiss label stays');
    assert.ok(page.includes('Selesai membahas'), 'finish label stays');
    assert.ok(page.includes('setQuiz(null);\n                        setResult(null);'), 'finish reset stays');
    assert.ok(page.includes('<button type="button" className={outline} onClick={() => setQuiz(null)}>'), 'dismiss reset stays');
    assert.ok(page.includes('required'), 'answer radios stay required');
  });

  it('keeps Indonesian labels, Michi evidence and the rest of the page untouched', () => {
    for (const copy of [
      'Mulai kuis yang disarankan',
      'Latihan kuis',
      'Perbarui progres',
      'Simpan praktik',
      'Peta kemampuan',
      'Catat praktik',
      'Menyiapkan kuis…',
      'Memuat ulang progres…',
      'Menyimpan praktik…',
      'Tiga soal dari enam soal topik ini. Untuk bukti tertunda, ulang setelah ≥24 jam.',
    ]) {
      assert.ok(page.includes(copy), `copy stays: ${copy}`);
    }
    assert.ok(page.includes('<MichiSkillEvidence />'), 'Michi evidence contract stays mounted');
    assert.equal(page.includes('src/components/michi'), false, 'the page does not inline Michi');
    assert.ok(page.includes('<main lang="id" className="mx-auto w-full max-w-5xl space-y-6 p-5 sm:p-9">'), 'main lang stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /useRef/g), 3, 'one import and two declarations');
    assert.equal(count(page, /quizHeadingRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(page, /quizResultRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'one focus per success path');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'heading and result are programmatically focusable');
    assert.equal(count(page, /focus:outline-none/g), 4, 'two fields plus heading and result');
    assert.equal(count(page, /<h2/g), 4, 'the four headings stay');
    assert.equal(count(page, /role="status"/g), 7, 'the existing status lines stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the error alert stays');
    assert.equal(count(page, /aria-live/g), 4, 'the live regions stay');
    assert.equal(count(page, /id="quiz-title"/g), 1, 'the quiz title id is unique');
    assert.equal(count(page, /aria-labelledby="quiz-title"/g), 1, 'the quiz section label stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('quizHeadingRef'), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('quizResultRef'), false, `${file} gained focus wiring`);
    }
  });
});

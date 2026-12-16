/**
 * Closing a `/japanese` quiz returns focus to the button that opened it.
 *
 * The Indonesian-language Japanese page (`src/routes/japanese.tsx`, decision
 * D2) closes the quiz panel from two buttons — **Selesai membahas** in the
 * result block and **Tutup tanpa menilai** in the answer form — with
 * `setQuiz(null)` / `setResult(null)`. Removing the focused button dropped
 * keyboard focus to `<body>` (WCAG 2.4.3). Both triggers stay mounted while the
 * quiz is open (**Mulai kuis yang disarankan** in the session card and
 * **Latihan kuis** in the module list), so `begin` records the clicked trigger
 * and `closeQuiz` returns focus to it.
 *
 * This file locks the new `quizTriggerRef`, the `begin` signature and stored
 * trigger, both trigger handlers, the `closeQuiz` order and focus move, both
 * close-button handlers, the PR #443 heading/result focus moves, the untouched
 * handlers, copy, ARIA, Michi panel, file-wide counts, and that no server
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
const QUIZ_RESULT_OPEN =
  '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">';

/** The opening tag of the button whose visible label is `label`. */
const tagForLabel = (label: string) => {
  const labelIdx = page.indexOf(label);
  assert.ok(labelIdx > 0, `the "${label}" button is rendered`);
  const open = page.lastIndexOf('<button', labelIdx);
  assert.ok(open > 0, `the "${label}" button has an opening tag`);
  return page.slice(open, labelIdx).replace(/\s+/g, ' ');
};

const BEGIN_START = 'function begin(id: string, trigger: HTMLButtonElement) {';
const beginAt = page.indexOf(BEGIN_START);
assert.ok(beginAt > 0, 'begin keeps its trigger argument');
const beginEnd = page.indexOf('function closeQuiz()', beginAt);
assert.ok(beginEnd > beginAt, 'closeQuiz follows begin');
const begin = page.slice(beginAt, beginEnd);

const closeStart = page.indexOf('function closeQuiz() {');
assert.ok(closeStart > beginAt, 'closeQuiz is declared after begin');
const closeEnd = page.indexOf('const next =', closeStart);
assert.ok(closeEnd > closeStart, 'closeQuiz ends before the next statement');
const closeQuiz = page.slice(closeStart, closeEnd);

describe('/japanese quiz: closing the quiz returns focus to its trigger', () => {
  it('declares quizTriggerRef right after quizResultRef and uses it three times', () => {
    const resultRef = page.indexOf('const quizResultRef = useRef<HTMLParagraphElement>(null);');
    const triggerRef = page.indexOf(
      'const quizTriggerRef = useRef<HTMLButtonElement | null>(null);',
    );
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(resultRef > 0, 'the result ref stays');
    assert.ok(triggerRef > resultRef, 'the trigger ref follows the result ref');
    assert.ok(triggerRef < refreshAt, 'the trigger ref sits before refresh');
    assert.equal(count(page, /quizTriggerRef/g), 3, 'declaration, store in begin and focus in closeQuiz');
  });

  it('begin stores the clicked trigger before starting the quiz', () => {
    const storeAt = begin.indexOf('quizTriggerRef.current = trigger;');
    const runAt = begin.indexOf('void run(async () => {');
    assert.ok(storeAt > 0, 'begin stores the trigger');
    assert.ok(runAt > storeAt, 'the trigger is stored before void run');
    assert.ok(
      begin.includes('setQuiz(await startJapaneseQuiz({ data: { concept: id } }));'),
      'the start call stays',
    );
    assert.ok(
      begin.includes('requestAnimationFrame(() => quizHeadingRef.current?.focus());'),
      'the PR #443 heading focus stays',
    );
  });

  it('both triggers pass their currentTarget into begin and keep their wiring', () => {
    const suggested = tagForLabel('Mulai kuis yang disarankan');
    assert.match(suggested, /^<button type="button" /);
    assert.ok(suggested.includes('disabled={busy}'), 'the suggested trigger stays guarded');
    assert.ok(suggested.includes('aria-busy={startingQuiz}'), 'the suggested trigger keeps its busy marker');
    assert.ok(suggested.includes('className={button}'), 'the suggested trigger keeps its class');
    assert.ok(
      suggested.includes('onClick={(e) => begin(next.id, e.currentTarget)}'),
      'the suggested trigger passes its button',
    );

    const moduleButton = tagForLabel('Latihan kuis');
    assert.match(moduleButton, /^<button type="button" /);
    assert.ok(moduleButton.includes('disabled={busy}'), 'the module trigger stays guarded');
    assert.ok(
      moduleButton.includes('aria-busy={startingQuiz && topic === m.id}'),
      'the module trigger keeps its busy marker',
    );
    assert.ok(moduleButton.includes('className={outline}'), 'the module trigger keeps its class');
    assert.ok(
      moduleButton.includes('onClick={(e) => begin(m.id, e.currentTarget)}'),
      'the module trigger passes its button',
    );
  });

  it('closeQuiz resets the quiz and result then focuses the stored trigger', () => {
    const quizReset = closeQuiz.indexOf('setQuiz(null);');
    const resultReset = closeQuiz.indexOf('setResult(null);');
    const focusMove = closeQuiz.indexOf('requestAnimationFrame(() => quizTriggerRef.current?.focus());');
    const closeAt = closeQuiz.indexOf('}');
    assert.ok(quizReset > 0, 'closeQuiz clears the quiz');
    assert.ok(resultReset > quizReset, 'closeQuiz clears the result after the quiz');
    assert.ok(focusMove > resultReset, 'closeQuiz focuses the trigger after both resets');
    assert.ok(focusMove < closeAt, 'focus move stays inside closeQuiz');
  });

  it('both close buttons use onClick={closeQuiz} with their labels and classes intact', () => {
    const finished = tagForLabel('Selesai membahas');
    assert.match(finished, /^<button type="button" /);
    assert.ok(finished.includes('className={button}'), 'Selesai membahas keeps its class');
    assert.ok(finished.includes('onClick={closeQuiz}'), 'Selesai membahas closes through closeQuiz');

    const dismiss = tagForLabel('Tutup tanpa menilai');
    assert.match(dismiss, /^<button type="button" /);
    assert.ok(dismiss.includes('className={outline}'), 'Tutup tanpa menilai keeps its class');
    assert.ok(dismiss.includes('onClick={closeQuiz}'), 'Tutup tanpa menilai closes through closeQuiz');
    assert.equal(dismiss.includes('aria-busy'), false, 'Tutup tanpa menilai gains no aria-busy');
    assert.equal(tagForLabel('Nilai jawaban').includes('onClick='), false, 'the grading submit handler stays untouched');
  });
});

describe('/japanese quiz: surrounding flow, ARIA and Michi stay locked', () => {
  it('keeps the PR #443 heading and result focus targets exactly', () => {
    assert.ok(page.includes(QUIZ_HEADING_OPEN), 'the quiz heading keeps its ref, tabIndex and class');
    assert.ok(page.includes(QUIZ_RESULT_OPEN), 'the result keeps role status and its focus attributes');
    const submitAt = page.indexOf(
      'setResult(await submitJapaneseQuiz({ data: { id: quiz.id, answers } }));',
    );
    assert.ok(submitAt > 0, 'the grading call stays');
    const focusAt = page.indexOf(
      'requestAnimationFrame(() => quizResultRef.current?.focus());',
      submitAt,
    );
    const refreshAt = page.indexOf('await refresh();', submitAt);
    assert.ok(focusAt > submitAt, 'grading still focuses the result');
    assert.ok(focusAt < refreshAt, 'result focus stays before refresh');
  });

  it('keeps the Indonesian copy, busy wiring and 30 second refresh', () => {
    for (const copy of [
      'Mulai kuis yang disarankan',
      'Latihan kuis',
      'Nilai jawaban',
      'Tutup tanpa menilai',
      'Selesai membahas',
      'Menyiapkan kuis…',
      'Menilai jawaban…',
    ]) {
      assert.ok(page.includes(copy), `keeps "${copy}"`);
    }
    assert.ok(page.includes('disabled={busy || Object.keys(answers).length !== quiz.questions.length}'), 'submit guard stays');
    assert.ok(page.includes('aria-busy={gradingQuiz}'), 'grading busy marker stays');
    assert.ok(page.includes('aria-busy={startingQuiz}'), 'suggested start busy marker stays');
    assert.ok(page.includes('aria-busy={startingQuiz && topic === m.id}'), 'module start busy marker stays');
    assert.ok(page.includes('}, 30000);'), 'the 30 second interval stays');
    assert.ok(page.includes('async function run(action: () => Promise<void>) {'), 'run stays');
    assert.ok(page.includes('async function refresh() {'), 'refresh stays');
  });

  it('keeps the Michi panel and adds no labels, roles or data path', () => {
    assert.equal(count(page, /<MichiSkillEvidence \/>/g), 1, 'Michi panel stays once');
    assert.ok(
      page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"),
      'Michi import stays',
    );
    assert.equal(count(page, /aria-label=/g), 3, 'the two list labels and level group only');
    assert.equal(count(page, /role="alert"/g), 1, 'one alert unchanged');
    assert.equal(count(page, /aria-atomic=/g), 0, 'no aria-atomic is added');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('quizTriggerRef'), false, `${file} gained quiz close focus state`);
      assert.equal(other.includes('closeQuiz'), false, `${file} gained quiz close helper`);
    }
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /useRef/g), 6, 'import plus five declarations');
    assert.equal(count(page, /quizTriggerRef/g), 3, 'declaration, store and focus');
    assert.equal(count(page, /closeQuiz/g), 3, 'declaration plus two close buttons');
    assert.equal(count(page, /requestAnimationFrame/g), 5, 'heading, result, close and practice open/save focus');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 3, 'the heading, result and practice heading are programmatically focusable');
    assert.equal(count(page, /focus:outline-none/g), 5, 'two existing fields plus quiz/practice headings');
    assert.equal(count(page, /onClick={closeQuiz}/g), 2, 'both close buttons use closeQuiz');
    assert.equal(count(page, /onClick=\{\(\) => setQuiz\(null\)\}/g), 0, 'no inline quiz close handler stays');
    assert.equal(count(page, /begin\(/g), 3, 'declaration plus two trigger handlers');
    assert.equal(count(page, /<h2/g), 4, 'four headings unchanged');
    assert.equal(count(page, /role="status"/g), 7, 'seven status regions unchanged');
    assert.equal(count(page, /aria-live/g), 4, 'four live regions unchanged');
  });
});

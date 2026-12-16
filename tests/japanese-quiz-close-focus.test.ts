/**
 * Closing a `/japanese` quiz restores keyboard focus to the trigger button.
 *
 * The Indonesian-language Japanese page (`src/routes/japanese.tsx`, decision
 * D2) opens the quiz panel from "Mulai kuis yang disarankan" (`next.id`) or
 * "Latihan kuis" (`m.id`) through `begin`. While the panel is open, both
 * triggers stay mounted. Both close buttons — "Selesai membahas" and "Tutup
 * tanpa menilai" — used to call `setQuiz(null)`/`setResult(null)` directly,
 * unmounting the focused button and dropping focus to `<body>` (WCAG 2.4.3).
 *
 * This file locks the new `quizTriggerRef` (declared after `quizResultRef`),
 * `begin(id, trigger)` storing the trigger before starting, the two trigger
 * handlers passing `e.currentTarget`, the `closeQuiz` helper resetting quiz and
 * result then refocusing the remembered trigger, both close buttons wired to
 * `onClick={closeQuiz}`, the PR #443 heading/result focus moves, untouched
 * handlers, Indonesian copy, ARIA counts, Michi contract, file
 * counts and absence of new data paths/migrations.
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

/** The opening tag of the button whose visible label is `label`. */
const buttonOf = (label: string) => {
  const labelIdx = page.lastIndexOf(label);
  assert.ok(labelIdx > 0, `the "${label}" button is rendered`);
  const open = page.lastIndexOf('<button', labelIdx);
  assert.ok(open > 0, `the "${label}" button has an opening tag`);
  assert.equal(
    page.slice(open, labelIdx).includes('</button>'),
    false,
    `the "${label}" label is inside its button`,
  );
  return page.slice(open, labelIdx);
};

const SUGGESTED = buttonOf('Mulai kuis yang disarankan');
const MODULE = buttonOf('Latihan kuis');
const FINISHED = buttonOf('Selesai membahas');
const DISMISS = buttonOf('Tutup tanpa menilai');

const QUIZ_HEADING_OPEN =
  '<h2 id="quiz-title" ref={quizHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">';
const QUIZ_RESULT_OPEN =
  '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">';
const CLOSE_QUIZ =
  'function closeQuiz() {\n' +
  '    setQuiz(null);\n' +
  '    setResult(null);\n' +
  '    requestAnimationFrame(() => quizTriggerRef.current?.focus());\n' +
  '  }';

describe('/japanese quiz close: the trigger is remembered and focus returns', () => {
  it('declares quizTriggerRef right after quizResultRef and before refresh', () => {
    const resultRefAt = page.indexOf(
      'const quizResultRef = useRef<HTMLParagraphElement>(null);',
    );
    const triggerRefAt = page.indexOf(
      'const quizTriggerRef = useRef<HTMLButtonElement | null>(null);',
    );
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(resultRefAt > 0, 'the result ref stays');
    assert.ok(triggerRefAt > resultRefAt, 'the trigger ref follows the result ref');
    assert.ok(page.indexOf('\n', triggerRefAt) < refreshAt, 'the trigger ref sits before refresh');
  });

  it('begin takes the trigger and stores it before starting', () => {
    const beginAt = page.indexOf('function begin(id: string, trigger: HTMLButtonElement) {');
    assert.ok(beginAt > 0, 'begin accepts the trigger button');
    const storeAt = page.indexOf('quizTriggerRef.current = trigger;', beginAt);
    const runAt = page.indexOf('void run(async () => {', beginAt);
    assert.ok(storeAt > beginAt, 'begin saves the trigger');
    assert.ok(runAt > storeAt, 'the trigger is saved before the request starts');
    assert.ok(
      page.slice(beginAt, runAt).indexOf('quizTriggerRef.current = trigger;') ===
        page.slice(beginAt, runAt).lastIndexOf('quizTriggerRef.current = trigger;'),
      'the trigger is stored once before run',
    );
  });

  it('both quiz triggers pass their own element to begin', () => {
    assert.ok(
      SUGGESTED.includes('onClick={(e) => begin(next.id, e.currentTarget)}'),
      'the suggested quiz remembers its button',
    );
    assert.ok(
      MODULE.includes('onClick={(e) => begin(m.id, e.currentTarget)}'),
      'the module quiz remembers its button',
    );
    for (const [label, tag] of [
      ['Mulai kuis yang disarankan', SUGGESTED],
      ['Latihan kuis', MODULE],
    ] as const) {
      assert.match(tag, /^<button\s+type="button"/, `${label} keeps its type first`);
      assert.ok(tag.includes('disabled={busy}'), `${label} keeps its busy guard`);
      assert.ok(tag.includes('aria-busy={startingQuiz'), `${label} keeps its starting marker`);
      assert.ok(tag.includes('className={'), `${label} keeps its shared class`);
    }
    assert.ok(SUGGESTED.includes('className={button}'), 'the suggested button keeps button class');
    assert.ok(MODULE.includes('className={outline}'), 'the module button keeps outline class');
  });

  it('locks the closeQuiz helper order: clear quiz, clear result, then focus', () => {
    assert.ok(page.includes(CLOSE_QUIZ), 'closeQuiz resets state then restores focus');
    const closeAt = page.indexOf('function closeQuiz() {');
    const beginAt = page.indexOf('function begin(id: string, trigger: HTMLButtonElement) {');
    assert.ok(closeAt > beginAt, 'closeQuiz sits after begin');
    assert.equal(count(page, /onClick=\{closeQuiz\}/g), 2, 'both close buttons use closeQuiz');
  });
});

describe('/japanese quiz close: both close buttons keep their structure', () => {
  it('wires Selesai membahas and Tutup tanpa menilai to closeQuiz', () => {
    assert.ok(FINISHED.includes('onClick={closeQuiz}'), 'Selesai membahas closes through closeQuiz');
    assert.ok(DISMISS.includes('onClick={closeQuiz}'), 'Tutup tanpa menilai closes through closeQuiz');
    assert.equal(
      count(page, /onClick=\{\(\) => setQuiz\(null\)\}/g),
      0,
      'no direct setQuiz(null) handler remains',
    );
  });

  it('keeps labels, types, classes and busy markers untouched', () => {
    assert.ok(FINISHED.includes('type="button"'), 'Selesai membahas stays a plain button');
    assert.ok(FINISHED.includes('className={button}'), 'Selesai membahas keeps button class');
    assert.equal(FINISHED.includes('aria-busy'), false, 'Selesai membahas gains no busy marker');
    assert.ok(DISMISS.includes('type="button"'), 'Tutup tanpa menilai stays a plain button');
    assert.ok(DISMISS.includes('className={outline}'), 'Tutup tanpa menilai keeps outline class');
    assert.equal(DISMISS.includes('aria-busy'), false, 'Tutup tanpa menilai stays without aria-busy');
    assert.equal(count(page, /Selesai membahas/g), 1, 'Selesai membahas appears once');
    assert.equal(count(page, /Tutup tanpa menilai/g), 1, 'Tutup tanpa menilai appears once');
  });
});

describe('/japanese quiz close: PR #443 focus and the rest stay intact', () => {
  it('keeps the heading and result focus moves', () => {
    assert.ok(page.includes(QUIZ_HEADING_OPEN), 'the quiz heading stays focusable');
    assert.ok(page.includes(QUIZ_RESULT_OPEN), 'the quiz result stays focusable');
    const setQuizAt = page.indexOf(
      'setQuiz(await startJapaneseQuiz({ data: { concept: id } }));',
    );
    const headingFocusAt = page.indexOf(
      'requestAnimationFrame(() => quizHeadingRef.current?.focus());',
      setQuizAt,
    );
    assert.ok(headingFocusAt > setQuizAt, 'starting the quiz still focuses the heading');
    const submitAt = page.indexOf(
      'setResult(await submitJapaneseQuiz({ data: { id: quiz.id, answers } }));',
    );
    const resultFocusAt = page.indexOf(
      'requestAnimationFrame(() => quizResultRef.current?.focus());',
      submitAt,
    );
    const refreshAt = page.indexOf('await refresh();', submitAt);
    assert.ok(resultFocusAt > submitAt, 'grading still focuses the result');
    assert.ok(resultFocusAt < refreshAt, 'the result focus still runs before refresh');
  });

  it('keeps the Indonesian copy, quiz flow and Michi contract', () => {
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
    assert.ok(page.includes('setTopic(id);'), 'topic still resets on start');
    assert.ok(page.includes('setAnswers({});'), 'answers still clear on start');
    assert.ok(page.includes('setStartingQuiz(true);'), 'starting stays guarded');
    assert.ok(page.includes('setStartingQuiz(false);'), 'starting still clears');
    assert.ok(page.includes('setGradingQuiz(true);'), 'grading stays guarded');
    assert.ok(page.includes('setGradingQuiz(false);'), 'grading still clears');
    assert.ok(
      page.includes('disabled={busy || Object.keys(answers).length !== quiz.questions.length}'),
      'submit guard stays',
    );
    assert.ok(page.includes('aria-busy={gradingQuiz}'), 'submit busy marker stays');
    assert.ok(page.includes('aria-busy={startingQuiz}'), 'suggested start busy marker stays');
    assert.ok(
      page.includes('aria-busy={startingQuiz && topic === m.id}'),
      'module start busy marker stays',
    );
    assert.ok(
      page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"),
      'Michi import stays',
    );
    assert.ok(page.includes('<MichiSkillEvidence />'), 'Michi panel stays');
  });

  it('matches the locked file counts', () => {
    assert.equal(count(page, /useRef/g), 4, 'import plus three declarations');
    assert.equal(count(page, /quizTriggerRef/g), 3, 'declaration, store in begin and focus in closeQuiz');
    assert.equal(count(page, /closeQuiz/g), 3, 'helper declaration plus two handlers');
    assert.equal(count(page, /requestAnimationFrame/g), 3, 'start, result and close focus moves');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'only heading and result are focus targets');
    assert.equal(count(page, /focus:outline-none/g), 4, 'two fields plus heading and result');
    assert.equal(count(page, /onClick=\{closeQuiz\}/g), 2, 'both close buttons');
    assert.equal(count(page, /onClick=\{\(\) => setQuiz\(null\)\}/g), 0, 'no direct setQuiz handler');
    assert.equal(count(page, /begin\(/g), 3, 'declaration plus two triggers');
    assert.equal(count(page, /<h2/g), 4, 'four headings unchanged');
    assert.equal(count(page, /role="status"/g), 7, 'seven status regions unchanged');
    assert.equal(count(page, /role="alert"/g), 1, 'one alert unchanged');
    assert.equal(count(page, /aria-live/g), 4, 'four live regions unchanged');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('quizTriggerRef'), false, `${file} gained trigger focus state`);
      assert.equal(other.includes('closeQuiz'), false, `${file} gained close handling`);
    }
  });
});

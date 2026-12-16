/**
 * Closing a `/japanese` quiz returns keyboard focus to the button that started
 * it.
 *
 * The Indonesian-language Japanese page (`src/routes/japanese.tsx`, decision
 * D2) opens the quiz panel from one of two trigger buttons ("Mulai kuis yang
 * disarankan" in the session card or "Latihan kuis" in the module list). The
 * close buttons "Selesai membahas" and "Tutup tanpa menilai" removed the quiz
 * panel without restoring focus, so focus fell back to `<body>`. This file
 * locks the remembered trigger ref, both triggers passing themselves to
 * `begin`, the `closeQuiz` helper resetting quiz and result before focusing
 * the trigger, both close buttons using it, and that the surrounding flow,
 * copy, ARIA, PR #443 focus handling, Michi integration and counts stay
 * untouched.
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

/** One `<button ...>` opening tag, brace-aware so `onClick={() => ...}` is not cut. */
function tagAt(text: string, start: number): string {
  let i = start + '<button'.length;
  let depth = 0;
  while (i < text.length) {
    const char = text[i];
    if (char === '{') depth++;
    else if (char === '}') depth--;
    else if (char === '>' && depth === 0 && text[i - 1] !== '=') {
      i++;
      break;
    }
    i++;
  }
  return text.slice(start, i);
}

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
  return tagAt(page, open).replace(/\s+/g, ' ');
};

const SUGGESTED = buttonOf('Mulai kuis yang disarankan');
const MODULE = buttonOf('Latihan kuis');
const DONE = buttonOf('Selesai membahas');
const DISCARD = buttonOf('Tutup tanpa menilai');

describe('/japanese quiz close: remembers the trigger and restores focus', () => {
  it('declares quizTriggerRef right after quizResultRef', () => {
    const resultAt = page.indexOf('const quizResultRef = useRef<HTMLParagraphElement>(null);');
    const triggerAt = page.indexOf(
      'const quizTriggerRef = useRef<HTMLButtonElement | null>(null);',
    );
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(resultAt > 0, 'the result ref stays');
    assert.ok(triggerAt > resultAt, 'the trigger ref follows the result ref');
    assert.ok(triggerAt < refreshAt, 'the trigger ref sits before refresh');
  });

  it('begin takes the trigger and stores it before running', () => {
    const beginAt = page.indexOf('function begin(id: string, trigger: HTMLButtonElement) {');
    assert.ok(beginAt > 0, 'begin accepts the trigger');
    const slice = page.slice(beginAt, page.indexOf('void run(', beginAt));
    assert.ok(
      slice.includes('quizTriggerRef.current = trigger;'),
      'begin stores the trigger before void run(',
    );
  });

  it('both triggers pass their own element to begin and keep their other attributes', () => {
    assert.ok(
      SUGGESTED.includes('onClick={(e) => begin(next.id, e.currentTarget)}'),
      'the suggested trigger passes itself',
    );
    assert.ok(SUGGESTED.includes('disabled={busy}'), 'suggested keeps disabled');
    assert.ok(SUGGESTED.includes('aria-busy={startingQuiz}'), 'suggested keeps aria-busy');
    assert.ok(SUGGESTED.includes('className={button}'), 'suggested keeps its class');
    assert.ok(page.includes('Mulai kuis yang disarankan'), 'suggested label stays');

    assert.ok(
      MODULE.includes('onClick={(e) => begin(m.id, e.currentTarget)}'),
      'the module trigger passes itself',
    );
    assert.ok(MODULE.includes('disabled={busy}'), 'module keeps disabled');
    assert.ok(
      MODULE.includes('aria-busy={startingQuiz && topic === m.id}'),
      'module keeps aria-busy',
    );
    assert.ok(MODULE.includes('className={outline}'), 'module keeps its class');
    assert.ok(page.includes('Latihan kuis'), 'module label stays');
  });

  it('closeQuiz resets quiz and result in order, then focuses the trigger', () => {
    const closeAt = page.indexOf('function closeQuiz() {');
    assert.ok(closeAt > 0, 'closeQuiz exists');
    const closeEnd = page.indexOf('}', closeAt) + 1;
    const body = page.slice(closeAt, closeEnd);
    const quizReset = body.indexOf('setQuiz(null);');
    const resultReset = body.indexOf('setResult(null);');
    const focus = body.indexOf(
      'requestAnimationFrame(() => quizTriggerRef.current?.focus());',
    );
    assert.ok(quizReset > 0, 'closeQuiz clears the quiz');
    assert.ok(resultReset > quizReset, 'closeQuiz clears the result after the quiz');
    assert.ok(focus > resultReset, 'closeQuiz focuses the trigger after resetting');
    assert.equal(count(body, /requestAnimationFrame/g), 1, 'one focus frame');
  });

  it('both close buttons call closeQuiz', () => {
    assert.ok(DONE.includes('onClick={closeQuiz}'), 'Selesai membahas calls closeQuiz');
    assert.ok(DISCARD.includes('onClick={closeQuiz}'), 'Tutup tanpa menilai calls closeQuiz');
    assert.equal(count(page, /onClick=\{closeQuiz\}/g), 2, 'exactly two close handlers');
    assert.equal(count(page, /onClick=\{\(\) => setQuiz\(null\)\}/g), 0, 'no inline quiz close');
  });
});

describe('/japanese quiz close: PR #443 focus handling and flow stay intact', () => {
  it('keeps heading and result focus from PR #443', () => {
    assert.ok(
      page.includes(
        'requestAnimationFrame(() => quizHeadingRef.current?.focus());',
      ),
      'heading focus stays',
    );
    assert.ok(
      page.includes(
        '<h2 id="quiz-title" ref={quizHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">',
      ),
      'quiz heading stays focusable',
    );
    assert.ok(
      page.includes(
        '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">',
      ),
      'quiz result stays focusable',
    );
    assert.ok(
      page.includes('requestAnimationFrame(() => quizResultRef.current?.focus());'),
      'result focus stays',
    );
  });

  it('keeps the flow, server calls, ARIA and Indonesian copy', () => {
    assert.ok(page.includes('japaneseDashboard()'), 'dashboard call stays');
    assert.ok(
      page.includes('setQuiz(await startJapaneseQuiz({ data: { concept: id } }));'),
      'start call stays',
    );
    assert.ok(
      page.includes('setResult(await submitJapaneseQuiz({ data: { id: quiz.id, answers } }));'),
      'submit call stays',
    );
    assert.ok(page.includes('await recordJapanesePractice({ data: { concept: practice, minutes, note } });'), 'practice call stays');
    assert.ok(page.includes('}, 30000);'), '30 second refresh stays');
    assert.ok(page.includes('disabled={busy || Object.keys(answers).length !== quiz.questions.length}'), 'submit guard stays');
    assert.ok(page.includes('aria-busy={gradingQuiz}'), 'grading bus stays');
    for (const copy of [
      'Tutup tanpa menilai',
      'Selesai membahas',
      'Mulai kuis yang disarankan',
      'Latihan kuis',
    ]) {
      assert.ok(page.includes(copy), `keeps "${copy}"`);
    }
    assert.ok(page.includes('required'), 'required radio stays');
    assert.ok(page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"), 'Michi import stays');
    assert.ok(page.includes('<MichiSkillEvidence'), 'Michi panel stays');
  });

  it('matches the file-wide counts and adds no new ARIA or ids', () => {
    assert.equal(count(page, /useRef/g), 4, 'import plus three declarations');
    assert.equal(count(page, /quizTriggerRef/g), 3, 'declaration, store and focus');
    assert.equal(count(page, /closeQuiz/g), 3, 'declaration and two handlers');
    assert.equal(count(page, /requestAnimationFrame/g), 3, 'heading, result and close focus');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'heading and result only');
    assert.equal(count(page, /focus:outline-none/g), 4, 'two fields plus heading and result');
    assert.equal(count(page, /onClick=\{closeQuiz\}/g), 2);
    assert.equal(count(page, /onClick=\{\(\) => setQuiz\(null\)\}/g), 0);
    assert.equal(count(page, /begin\(/g), 3, 'declaration and two triggers');
    assert.equal(count(page, /<h2/g), 4);
    assert.equal(count(page, /role="status"/g), 7);
    assert.equal(count(page, /role="alert"/g), 1);
    assert.equal(count(page, /aria-live/g), 4);
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('quizTriggerRef'), false, `${file} gained quiz focus logic`);
    }
  });
});

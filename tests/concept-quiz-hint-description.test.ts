/**
 * The pass-threshold hint in `ConceptQuiz` is announced with the answer form.
 *
 * `ConceptQuiz` renders the paragraph "Get {…} of {…} right to pass. Your
 * answers are checked on the server." right under the quiz heading and above
 * every question, but the paragraph had no `id` and the `<form>` did not
 * reference it. A screen reader tabbing straight into the form (after "Take
 * the quick quiz" opens the panel) heard the heading "Quick quiz: …" without
 * the rule for passing (WCAG 1.3.1/3.3.2).
 *
 * This file locks the static `id` as the first attribute of the hint paragraph,
 * the matching `aria-describedby` right after `noValidate` on the form, the
 * untouched heading/copy/questions/buttons/handlers and result branch, the
 * file-wide counts, and that no data path was added. A static id is enough
 * because the panel renders one quiz at a time.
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
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="text-xs text-muted-foreground">`;
const FORM_OPEN =
  "<form onSubmit={submit} noValidate aria-describedby={error ? 'concept-quiz-hint concept-quiz-error' : 'concept-quiz-hint'} aria-invalid={error ? true : undefined}>";

/** The whole answer form, from `<form>` to its closing `</form>`. */
const formStart = quiz.indexOf('<form');
assert.ok(formStart > 0, 'the quiz answer form is rendered');
const formEnd = quiz.indexOf('</form>', formStart) + '</form>'.length;
const form = quiz.slice(formStart, formEnd);
const formTagEnd = quiz.indexOf('>', formStart) + 1;
const formTag = quiz.slice(formStart, formTagEnd);

describe('ConceptQuiz: the pass-threshold hint carries a static id', () => {
  it('puts the id first on its paragraph, exactly once', () => {
    assert.equal(quiz.split(HINT_PARAGRAPH).length - 1, 1, 'the hint paragraph matches exactly once');
    assert.equal(count(quiz, new RegExp(HINT_ID, 'g')), 3, 'the id appears on the paragraph and both branches of the form reference');
    assert.equal(quiz.indexOf(` id="${HINT_ID}"`), quiz.indexOf(HINT_PARAGRAPH) + '<p'.length, 'the id is the first attribute');
  });

  it('leaves the hint copy untouched', () => {
    assert.ok(
      quiz.includes(
        "Get {quiz ? Math.ceil(quiz.questions.length * 0.8) : 'most'} of {quiz?.questions.length ?? 3} right to pass. Your answers are checked on the server.",
      ),
      'the visible threshold copy stays',
    );
  });
});

describe('ConceptQuiz: the form is described by the hint', () => {
  it('puts the matching reference right after noValidate', () => {
    assert.equal(quiz.split(FORM_OPEN).length - 1, 1, 'the form opening tag matches exactly once');
    assert.equal(formTag, FORM_OPEN, 'the form tag keeps its attributes and order');
    assert.equal(count(formTag, /aria-describedby=/g), 1, 'the reference appears once on the form');
    assert.ok(formTag.indexOf('noValidate') < formTag.indexOf('aria-describedby'), 'the reference follows noValidate');
  });

  it('does not replace the name or add invalid/role state on the form', () => {
    assert.equal(formTag.includes('aria-labelledby'), false, 'the form keeps its section-based name');
    assert.equal(count(formTag, /aria-invalid=\{error \? true : undefined\}/g), 1, 'the form is marked invalid while the error shows');
    assert.equal(formTag.includes('role='), false, 'no role is added to the form');
  });
});

describe('ConceptQuiz: questions, buttons and flows stay locked', () => {
  it('keeps the heading, questions and options', () => {
    assert.ok(
      form.includes(
        '<h4 id={ids.heading} ref={headingRef} tabIndex={-1} className="font-semibold text-foreground focus:outline-none">',
      ),
      'the quiz heading stays focusable and named',
    );
    assert.ok(form.includes('Quick quiz: {conceptName}'), 'the heading copy stays');
    assert.ok(form.includes('{quiz?.questions.map((q, i) => ('), 'the question loop stays');
    assert.ok(form.includes('<fieldset key={q.id} className="mt-3">'), 'the fieldset stays');
    assert.ok(form.includes('{i + 1}. {q.prompt}'), 'the legend stays');
    assert.ok(form.includes('{q.options.map((option) => ('), 'the option loop stays');
    assert.ok(form.includes('name={`${quiz.sessionId}-${q.id}`}'), 'the radio group stays');
    assert.ok(form.includes('onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: option }))}'), 'the answer handler stays');
  });

  it('keeps the three buttons and their wiring', () => {
    assert.equal(count(form, /<button/g), 2, 'the form holds the submit and cancel buttons');
    assert.ok(form.includes('type="submit"') && form.includes('Check my answers'), 'the submit button stays');
    assert.ok(form.includes('onClick={onCancel}') && form.includes('Not now'), 'the cancel button stays');
    const doneStart = quiz.indexOf('onClick={() => onFinished(result)}');
    assert.ok(doneStart > 0, 'the result Done handler stays');
    const doneLabel = quiz.indexOf('Done', doneStart);
    assert.ok(doneLabel > doneStart && doneLabel < quiz.indexOf('</button>', doneStart), 'the Done label stays inside its button');
  });

  it('keeps the loading/error lines and the result branch', () => {
    assert.ok(
      form.includes('<p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground" role="status">'),
      'the preparing status stays',
    );
    assert.ok(form.includes('Preparing questions…'), 'the preparing copy stays');
    assert.ok(
      form.includes('<p id="concept-quiz-error" role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">'),
      'the error line stays',
    );
    assert.ok(quiz.includes('{result ? ('), 'the result branch stays');
    assert.ok(quiz.includes('data-testid="quiz-result"'), 'the result container stays');
    assert.ok(quiz.includes('ref={resultRef}'), 'the result heading focus target stays');
  });

  it('keeps the quiz submission flow intact', () => {
    assert.ok(quiz.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(quiz.includes("setError('Answer every question first.');"), 'the completeness guard stays');
    assert.ok(
      quiz.includes('await submitConceptQuiz({ data: { sessionId: quiz.sessionId, answers } })'),
      'the grading call stays',
    );
    assert.ok(quiz.includes('requestAnimationFrame(() => resultRef.current?.focus());'), 'the result focus move stays');
    assert.ok(quiz.includes('setBusy(false);'), 'busy still clears');
  });
});

describe('ConceptQuiz: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(quiz, /aria-describedby/g), 1, 'only the new form reference');
    assert.equal(count(quiz, / id="/g), 2, 'the hint and error ids');
    assert.equal(count(quiz, /<form/g), 1, 'one form');
    assert.equal(count(quiz, /id={ids\./g), 2, 'the heading and result ids stay');
    assert.equal(count(quiz, /<button/g), 3, 'the three buttons stay');
    assert.equal(count(quiz, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(quiz, /type="button"/g), 2, 'two plain buttons');
    assert.equal(count(quiz, /aria-busy/g), 1, 'the submit busy marker stays');
    assert.equal(count(quiz, /aria-live/g), 1, 'the busy live region stays');
    assert.equal(count(quiz, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(quiz, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(quiz, /useId/g), 3, 'the two ids plus their import stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.ok(
      quiz.includes('startConceptQuiz({ data: { learnerId, conceptId } })'),
      'the start call stays',
    );
    assert.equal(/graphCall|rpc-schemas|migrat/i.test(quiz), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(HINT_ID), false, `${file} gained the quiz hint id`);
    }
  });
});

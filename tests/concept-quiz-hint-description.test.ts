/**
 * The pass-threshold hint in `ConceptQuiz` is announced with the quiz form.
 *
 * The inline quiz renders a `<form>` whose heading names it ("Quick quiz:
 * {conceptName}") and a paragraph right below the heading that explains the
 * passing rule ("Get 2 of 3 right to pass…"). That paragraph had no `id` and
 * the form did not reference it, so a screen reader entering the form after
 * "Take the quick quiz" only heard the title, never the rule (WCAG 1.3.1/3.3.2).
 *
 * This file locks the static `concept-quiz-hint` id as the first attribute of
 * the paragraph, the matching `aria-describedby` right after `noValidate`, the
 * untouched heading, threshold copy, loading/error/live regions, fieldsets,
 * radio wiring, buttons, result branch and handlers, the file-wide counts, and
 * that no data path was added. A static id is enough because the panel renders
 * one quiz at a time.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const QUIZ_FILE = join(ROOT, 'src', 'components', 'ConceptQuiz.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const quiz = readFileSync(QUIZ_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HINT_ID = 'concept-quiz-hint';
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="text-xs text-muted-foreground">`;
const FORM_OPEN = `<form onSubmit={submit} noValidate aria-describedby="${HINT_ID}">`;

/** The whole answer form, from `<form>` to its closing `</form>`. */
const formStart = quiz.indexOf(FORM_OPEN);
assert.ok(formStart > 0, 'the quiz answer form carries the hint reference');
const form = quiz.slice(formStart, quiz.indexOf('</form>', formStart) + '</form>'.length);

describe('ConceptQuiz: the pass-threshold hint carries a static id', () => {
  it('puts the id first on the hint paragraph, exactly once', () => {
    assert.equal(quiz.split(HINT_PARAGRAPH).length - 1, 1, 'the described paragraph matches exactly once');
    assert.equal(count(quiz, /concept-quiz-hint/g), 2, 'the id appears on the paragraph and the form');
  });

  it('leaves the threshold copy untouched', () => {
    assert.ok(
      quiz.includes(
        "Get {quiz ? Math.ceil(quiz.questions.length * 0.8) : 'most'} of {quiz?.questions.length ?? 3} right to pass. Your answers are checked on the server.",
      ),
      'the threshold paragraph copy stays',
    );
  });
});

describe('ConceptQuiz: the quiz form is described by its hint', () => {
  it('carries one matching aria-describedby right after noValidate', () => {
    assert.equal(quiz.split(FORM_OPEN).length - 1, 1, 'the form tag matches exactly once');
    const tag = quiz.slice(formStart, quiz.indexOf('>', formStart) + 1);
    assert.equal(count(tag, /aria-describedby=/g), 1, 'the form carries the reference once');
    const noValidateAt = tag.indexOf('noValidate');
    const describedAt = tag.indexOf(`aria-describedby="${HINT_ID}"`);
    assert.ok(noValidateAt !== -1, 'noValidate stays');
    assert.ok(describedAt > noValidateAt, 'the reference follows noValidate');
    assert.equal(
      tag.slice(noValidateAt + 'noValidate'.length, describedAt).trim(),
      '',
      'nothing sits between noValidate and the reference',
    );
    assert.ok(tag.endsWith(`aria-describedby="${HINT_ID}">`), 'the reference is the last attribute');
  });

  it('adds no labelling, invalid or role attribute to the form', () => {
    assert.equal(count(form, /aria-labelledby=/g), 0, 'the heading already names the form');
    assert.equal(count(form, /aria-invalid=/g), 0, 'no invalid state is introduced');
    assert.equal(count(form, /role=/g), 3, 'only the existing loading, busy and alert lines carry roles');
    assert.equal(count(form, /aria-describedby=/g), 1, 'only the hint reference is added');
  });
});

describe('ConceptQuiz: heading, status lines and error stay locked', () => {
  it('keeps the heading and the loading status', () => {
    assert.ok(
      quiz.includes(
        '<h4 id={ids.heading} ref={headingRef} tabIndex={-1} className="font-semibold text-foreground focus:outline-none">',
      ),
      'the heading keeps its id, ref and tab stop',
    );
    assert.ok(quiz.includes('Quick quiz: {conceptName}'), 'the heading copy stays');
    assert.ok(
      form.includes('<p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground" role="status">'),
      'the loading line keeps its role and classes',
    );
    assert.ok(form.includes('Preparing questions…'), 'the loading copy stays');
  });

  it('keeps the alert line and the sr-only busy line', () => {
    assert.equal(count(form, /role="alert"/g), 1, 'one alert line for errors');
    assert.ok(
      form.includes('<p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">'),
      'the error line keeps its role and classes',
    );
    assert.ok(form.includes('<p role="status" aria-live="polite" className="sr-only">'), 'the busy line stays');
    assert.ok(form.includes("{busy ? 'Checking your answers…' : ''}"), 'the busy copy stays');
  });
});

describe('ConceptQuiz: the question fields and buttons stay locked', () => {
  it('keeps the fieldset, legend and radio wiring', () => {
    assert.ok(form.includes('{quiz?.questions.map((q, i) => ('), 'the questions still render');
    assert.ok(form.includes('<fieldset key={q.id} className="mt-3">'), 'the per-question fieldset stays');
    assert.ok(form.includes('{i + 1}. {q.prompt}'), 'the numbered prompt stays');
    assert.ok(form.includes('{q.options.map((option) => ('), 'the options still render');
    assert.ok(form.includes('name={`${quiz.sessionId}-${q.id}`}'), 'the radio group name stays');
    assert.ok(form.includes('checked={answers[q.id] === option}'), 'the checked state stays');
    assert.ok(
      form.includes('onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: option }))}'),
      'the answer handler stays',
    );
    assert.equal(count(form, /<fieldset/g), 1, 'the fieldset template stays once');
    assert.equal(count(form, /<input/g), 1, 'the radio template stays once');
  });

  it('keeps both buttons wired with their labels and classes', () => {
    assert.ok(form.includes('type="submit"'), 'Check my answers stays a submit');
    assert.ok(form.includes('disabled={busy}'), 'the submit keeps its busy guard');
    assert.ok(form.includes('aria-busy={busy}'), 'the submit keeps its busy marker');
    assert.ok(form.includes('Check my answers'), 'the submit label stays');
    assert.ok(
      form.includes(
        'className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"',
      ),
      'the submit classes stay',
    );

    assert.ok(form.includes('type="button"'), 'Not now stays a plain button');
    assert.ok(form.includes('onClick={onCancel}'), 'the cancel handler stays');
    assert.ok(form.includes('Not now'), 'the cancel label stays');
    assert.ok(
      form.includes(
        'className="inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"',
      ),
      'the cancel classes stay',
    );
  });

  it('keeps the submit and start handlers', () => {
    assert.ok(quiz.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(quiz.includes("setError('Answer every question first.');"), 'the completeness guard stays');
    assert.ok(
      quiz.includes('await submitConceptQuiz({ data: { sessionId: quiz.sessionId, answers } })'),
      'the grading call stays',
    );
    assert.ok(quiz.includes('requestAnimationFrame(() => resultRef.current?.focus());'), 'the result focus move stays');
    assert.ok(quiz.includes('startConceptQuiz({ data: { learnerId, conceptId } })'), 'the start call stays');
    assert.ok(quiz.includes('setBusy(false);'), 'busy still clears');
  });
});

describe('ConceptQuiz: the result branch stays untouched', () => {
  it('keeps the result heading, feedback list and Done button', () => {
    assert.ok(quiz.includes('{result ? ('), 'the result branch stays');
    assert.ok(quiz.includes('data-testid="quiz-result"'), 'the result test id stays');
    assert.ok(quiz.includes('id={ids.result}'), 'the result heading id stays');
    assert.ok(quiz.includes("{result.correct} of {result.total} correct — {result.passed ? 'passed' : 'not passed yet'}"), 'the result summary stays');
    assert.ok(quiz.includes('{result.feedback.map((f) => ('), 'the feedback list stays');
    assert.ok(quiz.includes('onClick={() => onFinished(result)}'), 'the Done handler stays');
    assert.ok(quiz.includes('Done'), 'the Done label stays');
    assert.equal(count(quiz, /<button/g), 3, 'the result button and the two form buttons stay');
  });
});

describe('ConceptQuiz: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(quiz, /aria-describedby/g), 1, 'only the new hint reference');
    assert.equal(count(quiz, / id="/g), 1, 'only the new hint id');
    assert.equal(count(quiz, /<form/g), 1, 'the one form stays');
    assert.equal(count(quiz, /id={ids\./g), 2, 'the heading and result expression ids stay');
    assert.equal(count(quiz, /useId/g), 3, 'no new useId call');
    assert.equal(count(quiz, /<button/g), 3, 'the buttons stay');
    assert.equal(count(quiz, /type="submit"/g), 1, 'one submit button stays');
    assert.equal(count(quiz, /type="button"/g), 2, 'two plain buttons stay');
    assert.equal(count(quiz, /aria-busy/g), 1, 'the busy marker stays');
    assert.equal(count(quiz, /aria-live/g), 1, 'the live region stays');
    assert.equal(count(quiz, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(quiz, /aria-pressed/g), 0, 'no toggle state is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/graphCall|rpc-schemas|migrat/i.test(quiz), false, 'the quiz adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes(HINT_ID),
        false,
        `${file} gained the concept quiz hint id`,
      );
    }
  });
});

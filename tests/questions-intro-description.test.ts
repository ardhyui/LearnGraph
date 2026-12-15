/**
 * The Quiz Questions instructions are tied to the question form (Admin → Quiz
 * Questions).
 *
 * The page renders one permanent paragraph under the heading that explains how
 * the quiz works: learners pass a {QUIZ_LENGTH}-question quiz (80% correct) to
 * master and review a concept, so a concept needs at least {QUIZ_LENGTH + 1}
 * questions. A screen reader entering the form only heard the "New question" /
 * "Edit question" heading, then field after field, without those rules,
 * because the form did not reference the paragraph (WCAG 1.3.1/3.3.2). The
 * form renders one at a time, so a static id is enough.
 *
 * This file locks the paragraph id as its first attribute, the form's
 * `aria-describedby` right after `aria-labelledby`, the untouched copy,
 * heading, concept picker, AI draft panel, fields and labels, buttons, status
 * lines, empty state and question list, the file counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'questions.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const INTRO_OPEN = '<p id="quiz-questions-intro" className="text-muted-foreground">';
const FORM_OPEN =
  '<form onSubmit={submit} aria-labelledby={ids.form} aria-describedby="quiz-questions-intro" className="glass-card mb-6 space-y-4 p-4 sm:p-6" noValidate>';

describe('Quiz Questions: the instructions describe the question form', () => {
  it('gives the instruction paragraph a stable id as its first attribute', () => {
    assert.equal(count(page, /id="quiz-questions-intro"/g), 1, 'the intro id appears exactly once');
    assert.ok(page.includes(INTRO_OPEN), 'the id is the first attribute and the class is unchanged');
    assert.ok(
      page.indexOf(INTRO_OPEN) < page.indexOf(FORM_OPEN),
      'the paragraph is rendered before the form it describes',
    );
  });

  it('keeps the full instruction copy and template values', () => {
    const flat = page.replace(/\s+/g, ' ');
    assert.ok(
      flat.includes(
        'A concept with questions is quiz-checked: learners pass a {QUIZ_LENGTH}-question quiz (80% correct) to master and review it, instead of marking it as known. Add at least {QUIZ_LENGTH + 1} so a retake can ask something new.',
      ),
      'the quiz-rule copy stays',
    );
  });

  it('points the form at the instructions right after aria-labelledby', () => {
    assert.equal(count(page, /<form\b/g), 1, 'the page renders a single form');
    assert.equal(count(page, /aria-describedby=/g), 1, 'only the form references a description');
    assert.ok(page.includes(FORM_OPEN), 'the form keeps its submit handler, heading label, class and noValidate');
    assert.ok(
      page.indexOf('aria-labelledby={ids.form}') <
        page.indexOf('aria-describedby="quiz-questions-intro"'),
      'aria-describedby follows aria-labelledby',
    );
    assert.ok(
      page.indexOf('aria-describedby="quiz-questions-intro"') < page.indexOf('>', page.indexOf(FORM_OPEN)),
      'aria-describedby sits before the form tag closes',
    );
  });

  it('keeps the heading and concept picker untouched', () => {
    assert.equal(count(page, /<h1[^>]*>Quiz Questions<\/h1>/g), 1, 'the heading stays');
    assert.ok(page.includes('<ListChecks className="h-6 w-6 text-indigo-500" aria-hidden="true" />'), 'the header icon stays');
    assert.ok(page.includes('htmlFor={ids.concept}'), 'the concept select keeps its label');
    assert.ok(page.includes('Quiz-checked'), 'the quiz-checked status copy stays');
  });

  it('keeps the AI draft panel untouched', () => {
    assert.ok(page.includes('<AiQuestionDrafts'), 'the AI draft panel stays');
    assert.ok(page.includes('onSaved={() => {'), 'the panel keeps its save callback');
    assert.ok(page.includes('onEdit={(d, trigger) => {'), 'the panel keeps its edit callback');
  });

  it('keeps the fields, labels and option controls untouched', () => {
    assert.ok(page.includes("'Edit question' : 'New question'"), 'the form heading copy stays');
    assert.ok(page.includes('htmlFor={ids.prompt}'), 'the question field keeps its label');
    assert.ok(page.includes('htmlFor={ids.explanation}'), 'the explanation field keeps its label');
    assert.ok(page.includes('Options — pick the correct one'), 'the options legend stays');
    assert.ok(page.includes('Explanation <span className="font-normal text-muted-foreground">(shown after answering)</span>'), 'the explanation hint stays');
    assert.ok(page.includes('aria-label={`Option ${i + 1} is correct`}'), 'the correct-option control keeps its label');
    assert.ok(page.includes('aria-label={`Remove option ${i + 1}`}'), 'the remove-option button keeps its label');
    assert.ok(page.includes('Add an option'), 'the add-option trigger stays');
  });

  it('keeps the buttons, status lines, empty state and question list', () => {
    assert.ok(page.includes('Add question'), 'the add trigger stays');
    assert.ok(page.includes('Save question'), 'the submit label stays');
    assert.ok(page.includes('Cancel'), 'the cancel label stays');
    assert.ok(page.includes('aria-label={`Edit question ${n + 1}`}'), 'the edit button keeps its label');
    assert.ok(page.includes('aria-label={`Delete question ${n + 1}`}'), 'the delete button keeps its label');
    assert.ok(page.includes("'Saving the question…'"), 'the saving status text stays');
    assert.ok(page.includes("'Deleting the question…'"), 'the deleting status text stays');
    assert.ok(page.includes('Loading questions…'), 'the loading status text stays');
    assert.ok(
      page.includes('No questions yet. Learners mark this concept as known themselves until it has some.'),
      'the empty state copy stays',
    );
    assert.ok(
      page.includes('aria-label={`Questions for ${concept.name}`}'),
      'the question list keeps its name',
    );
  });

  it('keeps the file counts at the agreed values', () => {
    assert.equal(count(page, /aria-describedby=/g), 1);
    assert.equal(count(page, / id="/g), 1);
    assert.equal(count(page, / id=/g), 5);
    assert.equal(count(page, /aria-labelledby=/g), 1);
    assert.equal(count(page, /<form\b/g), 1);
    assert.equal(count(page, /<input\b/g), 3);
    assert.equal(count(page, /<textarea\b/g), 2);
    assert.equal(count(page, /<select\b/g), 1);
    assert.equal(count(page, /<label\b/g), 4);
    assert.equal(count(page, /<button\b/g), 7);
    assert.equal(count(page, /type="submit"/g), 1);
    assert.equal(count(page, /type="button"/g), 6);
    assert.equal(count(page, /aria-busy=/g), 2);
    assert.equal(count(page, /aria-live=/g), 3);
    assert.equal(count(page, /disabled=/g), 5);
    assert.equal(count(page, /aria-pressed=/g), 0);
  });

  it('adds no server call, RPC schema or migration', () => {
    assert.equal(count(page, /createServerFn/g), 0, 'the page renders, it does not define a server function');
    assert.equal(count(page, /graphCall/g), 0, 'no RPC call is added');
    assert.equal(source(SCHEMAS_FILE).includes('quiz-questions-intro'), false, 'the RPC schemas stay untouched');
    assert.equal(source(MIGRATIONS_FILE).includes('quiz-questions-intro'), false, 'no migration is added');
  });
});

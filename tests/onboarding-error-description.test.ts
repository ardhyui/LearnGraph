/**
 * The onboarding name error is tied to the name input (`Onboarding`).
 *
 * `src/components/Onboarding.tsx` renders a visible `role="alert"` paragraph
 * below the three onboarding questions. Before this change it had no `id`, so
 * when `submit` rejected with "Please enter your name." a screen-reader user
 * who returned to the name field heard only the label and the name hint, not
 * the error sitting under the form (WCAG 3.3.1/3.3.3). The paragraph now
 * carries `id="onboarding-error"`, and the name input references it
 * conditionally through `aria-describedby` — the hint is always announced,
 * the error follows only while that specific validation error is present.
 * Server errors and the empty-workspace error stay unassociated, as before.
 *
 * This file locks the error id as the paragraph's first attribute, the exact
 * conditional `aria-describedby` expression right after `aria-invalid`, the
 * untouched name hint paragraph, the labels, fieldsets, subject choices,
 * buttons and their busy wiring, the file-wide counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'Onboarding.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ERROR_OPEN = '<p id="onboarding-error" role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">';
const DESCRIBED_BY =
  "aria-describedby={error === 'Please enter your name.' ? `${ids.nameHint} onboarding-error` : ids.nameHint}";

const INPUT_CLASS =
  'mt-2 w-full max-w-sm rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const NAME_TAG =
  `<input\n            id={ids.name}\n            type="text"\n            value={name}\n            onChange={(e) => setName(e.target.value)}\n            autoComplete="given-name"\n            maxLength={200}\n            required\n            aria-invalid={error === 'Please enter your name.' || undefined}\n            ${DESCRIBED_BY}\n            className="${INPUT_CLASS}"`;

/** The error paragraph, from its opening `<p>` to its closing `</p>`. */
const errorStart = page.indexOf(ERROR_OPEN);
assert.ok(errorStart > 0, 'the onboarding error line is rendered');
const errorEnd = page.indexOf('</p>', errorStart) + '</p>'.length;
const error = page.slice(errorStart, errorEnd);

describe('Onboarding: the name error describes the name input while present', () => {
  it('gives the error paragraph the static id as its first attribute', () => {
    assert.match(error, /^<p id="onboarding-error" role="alert" className="[^"]*">/, 'the id comes first');
    assert.equal(count(error, / id="/g), 1, 'the paragraph has exactly one static id');
    assert.equal(count(page, /onboarding-error/g), 2, 'one id and one input reference');
    assert.ok(error.includes('{error}'), 'the paragraph still renders the error text');
  });

  it('keeps the name hint paragraph from the previous cycle untouched', () => {
    assert.ok(
      page.includes('<p id={ids.nameHint} className="mt-1 text-xs text-muted-foreground">'),
      'the hint still carries ids.nameHint as its first attribute',
    );
    assert.ok(page.includes('Shown on your plan. Only you can see it.'), 'the hint copy stays');
  });

  it('ties the name input to the hint and the error right after aria-invalid', () => {
    assert.ok(page.includes(NAME_TAG), 'the name input keeps its id, describedby and attributes');
    assert.equal(count(NAME_TAG, /aria-describedby=\{error === 'Please enter your name\.' \?/g), 1, 'the input describes itself conditionally');
    assert.ok(NAME_TAG.includes(DESCRIBED_BY), 'the input keeps the exact expression');
    assert.ok(
      NAME_TAG.indexOf('aria-invalid=') < NAME_TAG.indexOf('aria-describedby='),
      'aria-describedby stays after aria-invalid',
    );
    assert.ok(
      NAME_TAG.indexOf('aria-describedby=') < NAME_TAG.indexOf('className='),
      'aria-describedby stays before the classes',
    );
    assert.equal(
      count(page, /aria-describedby=\{error === 'Please enter your name\.' \? `\$\{ids\.nameHint\} onboarding-error` : ids\.nameHint\}/g),
      1,
      'only the name input uses the conditional expression',
    );
    assert.equal(
      count(DESCRIBED_BY, /undefined/),
      0,
      'the expression never emits an undefined id',
    );
  });

  it('keeps the name label, attributes and handler untouched', () => {
    assert.ok(page.includes('htmlFor={ids.name}'), 'the name label stays bound');
    assert.ok(NAME_TAG.includes('type="text"'), 'the text type stays');
    assert.ok(NAME_TAG.includes('value={name}'), 'the name value stays');
    assert.ok(NAME_TAG.includes('onChange={(e) => setName(e.target.value)}'), 'the name handler stays');
    assert.ok(NAME_TAG.includes('autoComplete="given-name"'), 'the autocomplete stays');
    assert.ok(NAME_TAG.includes('maxLength={200}'), 'the name length stays');
    assert.ok(NAME_TAG.includes('required'), 'the required marker stays');
    assert.ok(
      NAME_TAG.includes("aria-invalid={error === 'Please enter your name.' || undefined}"),
      'the invalid marker stays',
    );
  });
});

describe('Onboarding: fieldsets, buttons, busy status and handlers stay locked', () => {
  it('keeps both fieldsets, legends and subject choices', () => {
    assert.ok(page.includes('<fieldset aria-describedby={ids.subjectsHint}>'), 'the subjects fieldset keeps its hint');
    assert.ok(
      page.includes('<legend className="text-sm font-medium text-foreground">2. What do you want to learn?</legend>'),
      'the subjects legend stays',
    );
    assert.ok(
      page.includes('<legend className="text-sm font-medium text-foreground">3. Where are you starting?</legend>'),
      'the starting-point legend stays',
    );
    assert.ok(page.includes('<p id={ids.subjectsHint} className="mt-1 text-xs text-muted-foreground">'), 'the subjects hint stays');
    assert.ok(page.includes('<SubjectChoices domains={domains} chosen={chosen} onToggle={toggle} />'), 'the subject choices stay');
    assert.ok(page.includes('name="start"'), 'the radio group stays');
  });

  it('keeps the three buttons and their busy wiring', () => {
    assert.equal(count(page, /<button/g), 3, 'submit, skip and empty-workspace stay');
    assert.equal(count(page, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(page, /type="button"/g), 2, 'skip and empty-workspace stay plain buttons');
    assert.equal(count(page, /aria-busy=\{submitting\}/g), 1, 'only the submit reports busy');
    assert.equal(count(page, /disabled=\{saving \|\| !isReady\}/g), 1, 'the submit stays guarded by saving and readiness');
    assert.equal(count(page, /disabled=\{saving\}/g), 2, 'skip and empty-workspace stay guarded by saving');
    assert.ok(page.includes('Start learning'), 'the submit label stays');
    assert.ok(page.includes('Explore the example learners first'), 'the skip label stays');
    assert.ok(page.includes('Start with an empty workspace'), 'the empty-workspace label stays');
    assert.equal(count(page, /aria-live=/g), 1, 'one live region stays');
    assert.equal(count(page, /role="status"/g), 2, 'the loading line and the pending status stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the single error alert stays');
  });

  it('keeps the submit, startEmpty and validation flow', () => {
    assert.ok(page.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(page.includes('const startEmpty = async () => {'), 'startEmpty stays');
    assert.ok(page.includes("setError('Please enter your name.');"), 'the name validation stays');
    assert.ok(page.includes('await db.setLearnerProfile('), 'the profile creation stays');
    assert.ok(page.includes('await onCreated(learnerId, clean, basicsToQuiz);'), 'onCreated stays');
    assert.ok(page.includes('await removeExampleData();'), 'the example removal stays');
    assert.ok(page.includes('await onExamplesRemoved?.();'), 'the empty-workspace callback stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-describedby=/g), 2, 'the name input and the subjects fieldset');
    assert.equal(count(page, /onboarding-error/g), 2, 'one id and one input reference');
    assert.equal(count(page, /ids\.nameHint/g), 3, 'the hint id plus both branches of the reference');
    assert.equal(count(page, / id="/g), 1, 'only the error id is static');
    assert.equal(count(page, / id=/g), 5, 'heading, hint, name, subjects and the error id');
    assert.equal(count(page, /id=\{ids\./g), 4, 'heading, hint, name and subjects');
    assert.equal(count(page, /useId/g), 5, 'the import plus four ids stay');
    assert.equal(count(page, /<form/g), 1, 'the single onboarding form stays');
    assert.equal(count(page, /<input/g), 2, 'the name and the radio stay');
    assert.equal(count(page, /<label/g), 2, 'the name label and the radio label stay');
    assert.equal(count(page, /disabled=/g), 3, 'submit, skip and empty-workspace stay guarded');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });
});

describe('Onboarding: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('onboarding-error'), false, `${file} gained the error association`);
      assert.equal(other.includes('Please enter your name.'), false, `${file} gained the validation copy`);
    }
  });
});

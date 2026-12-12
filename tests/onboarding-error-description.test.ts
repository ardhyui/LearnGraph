/**
 * The onboarding name error is tied to the name input (`Onboarding`).
 *
 * `src/components/Onboarding.tsx` renders a visible `role="alert"` paragraph
 * below the three setup questions. Before this change it had no `id`, so when
 * `submit` rejected with "Please enter your name." a screen-reader user who
 * returned to the name field heard the label and the hint but not the error
 * sitting under the form (WCAG 3.3.1/3.3.3). The paragraph now carries
 * `id="onboarding-error"`, and the name input references it conditionally
 * through `aria-describedby` — the hint is always announced, the error follows
 * while that specific validation error is present. Server and
 * "Start with an empty workspace" errors stay unassociated on purpose.
 *
 * This file locks the error id as the paragraph's first attribute, the exact
 * conditional `aria-describedby` expression on the name input right after
 * `aria-invalid`, the untouched hint paragraph and `aria-invalid` guard, the
 * labels/type/value/handler/autocomplete/maxLength/required/classes, both
 * fieldsets and legends, `SubjectChoices`, the three buttons and their busy
 * status, the `submit`/`startEmpty` flows, the file-wide counts, and that no
 * server function, RPC schema or migration was added.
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

const ERROR_OPEN =
  '<p id="onboarding-error" role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">';
const DESCRIBED_BY =
  "aria-describedby={error === 'Please enter your name.' ? `${ids.nameHint} onboarding-error` : ids.nameHint}";
const INVALID = "aria-invalid={error === 'Please enter your name.' || undefined}";
const INPUT_CLASS =
  'mt-2 w-full max-w-sm rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const NAME_TAG =
  `<input\n            id={ids.name}\n            type="text"\n            value={name}\n            onChange={(e) => setName(e.target.value)}\n            autoComplete="given-name"\n            maxLength={200}\n            required\n            ${INVALID}\n            ${DESCRIBED_BY}\n            className="${INPUT_CLASS}"`;

/** The error paragraph, from its opening `<p>` to its closing `</p>`. */
const errorStart = page.indexOf(ERROR_OPEN);
assert.ok(errorStart > 0, 'the onboarding error line is rendered');
const errorEnd = page.indexOf('</p>', errorStart) + '</p>'.length;
const error = page.slice(errorStart, errorEnd);

/** The `submit` handler, from its declaration to the returned markup. */
const submitBlock = () => {
  const start = page.indexOf('const submit = async');
  const end = page.indexOf('  return (', start);
  assert.ok(start > 0 && end > start, 'the submit handler is present');
  return page.slice(start, end);
};

/** The `startEmpty` handler, from its declaration to `const domains`. */
const startEmptyBlock = () => {
  const start = page.indexOf('const startEmpty = async');
  const end = page.indexOf('const domains', start);
  assert.ok(start > 0 && end > start, 'the startEmpty handler is present');
  return page.slice(start, end);
};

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
    assert.equal(count(page, /ids\.nameHint/g), 3, 'the hint id plus both conditional branches');
  });

  it('ties the name input to the hint and the error after aria-invalid', () => {
    assert.ok(page.includes(NAME_TAG), 'the name input keeps its id, describedby and attributes');
    assert.equal(count(NAME_TAG, /aria-describedby=\{error === 'Please enter your name\.' \?/g), 1, 'the input describes itself conditionally');
    assert.ok(NAME_TAG.includes(DESCRIBED_BY), 'the input keeps the exact expression');
    assert.ok(NAME_TAG.indexOf(INVALID) < NAME_TAG.indexOf('aria-describedby='), 'aria-describedby comes after aria-invalid');
    assert.ok(NAME_TAG.indexOf('aria-describedby=') < NAME_TAG.indexOf('className='), 'aria-describedby comes before className');
    assert.equal(
      count(page, /aria-describedby=\{error === 'Please enter your name\.' \? `\$\{ids\.nameHint\} onboarding-error` : ids\.nameHint\}/g),
      1,
      'the name input uses the conditional expression exactly once',
    );
    assert.equal(count(page, /undefined/g), 1, 'only the aria-invalid guard emits undefined');
  });

  it('keeps the name label, type, value, handler, autocomplete and required', () => {
    assert.ok(page.includes('htmlFor={ids.name}'), 'the name label stays bound');
    assert.ok(page.includes('1. What should we call you?'), 'the label copy stays');
    assert.ok(NAME_TAG.includes('type="text"'), 'the text type stays');
    assert.ok(NAME_TAG.includes('value={name}'), 'the value stays');
    assert.ok(NAME_TAG.includes('onChange={(e) => setName(e.target.value)}'), 'the handler stays');
    assert.ok(NAME_TAG.includes('autoComplete="given-name"'), 'the autocomplete stays');
    assert.ok(NAME_TAG.includes('maxLength={200}'), 'the max length stays');
    assert.ok(NAME_TAG.includes('required'), 'the required flag stays');
  });

  it('keeps the subject fieldset, radio fieldset and SubjectChoices', () => {
    assert.ok(page.includes('<fieldset aria-describedby={ids.subjectsHint}>'), 'the subjects fieldset stays described');
    assert.ok(page.includes('<p id={ids.subjectsHint} className="mt-1 text-xs text-muted-foreground">'), 'the subjects hint keeps its id');
    assert.ok(page.includes('2. What do you want to learn?'), 'the subjects legend stays');
    assert.ok(page.includes('<legend className="text-sm font-medium text-foreground">3. Where are you starting?</legend>'), 'the start legend stays');
    assert.ok(page.includes('<SubjectChoices domains={domains} chosen={chosen} onToggle={toggle} />'), 'the subject choices stay');
    assert.ok(page.includes('name="start"'), 'the radio group stays');
  });
});

describe('Onboarding: buttons, busy status and handlers stay locked', () => {
  it('keeps the three buttons and their busy wiring', () => {
    assert.equal(count(page, /<button/g), 3, 'submit, skip and empty-workspace buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(page, /type="button"/g), 2, 'skip and empty-workspace stay plain buttons');
    assert.equal(count(page, /aria-busy=\{submitting\}/g), 1, 'only the submit reports busy');
    assert.ok(page.includes('Start learning'), 'the submit label stays');
    assert.ok(page.includes('Explore the example learners first'), 'the skip label stays');
    assert.ok(page.includes('Start with an empty workspace'), 'the empty-workspace label stays');
  });

  it('keeps the busy line and adds no ARIA error API', () => {
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy line stays a sr-only polite status',
    );
    assert.equal(count(page, /aria-live=/g), 1, 'one live region stays');
    assert.equal(count(page, /role="alert"/g), 1, 'one alert line stays');
    assert.equal(count(page, /aria-errormessage/g), 0, 'no aria-errormessage was added');
    assert.equal(count(page, /aria-labelledby=/g), 1, 'only the existing section label stays');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('keeps the submit and startEmpty flows', () => {
    const submit = submitBlock();
    assert.ok(submit.includes("setError('Please enter your name.');"), 'the name validation stays');
    assert.ok(submit.includes('await db.setLearnerProfile('), 'profile creation stays');
    assert.ok(submit.includes('await onCreated(learnerId, clean, basicsToQuiz);'), 'onCreated stays');
    const startEmpty = startEmptyBlock();
    assert.ok(startEmpty.includes('window.confirm('), 'the confirmation stays');
    assert.ok(startEmpty.includes('await removeExampleData();'), 'the removal stays');
    assert.ok(startEmpty.includes('setError(`Could not remove the examples:'), 'the examples error stays unassociated');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-describedby=/g), 2, 'the name input and the subjects fieldset');
    assert.equal(count(page, / id="/g), 1, 'only the error id is static');
    assert.equal(count(page, / id=/g), 5, 'heading, name, hint, subjects hint and the error id');
    assert.equal(count(page, /id=\{ids\./g), 4, 'heading, name, hint and subjects hint');
    assert.equal(count(page, /useId/g), 5, 'the import plus four ids stay');
    assert.equal(count(page, /<form/g), 1, 'the single setup form stays');
    assert.equal(count(page, /<input/g), 2, 'the name field and the radio input stay');
    assert.equal(count(page, /<label/g), 2, 'the name label and the radio wrapper stay');
    assert.equal(count(page, /disabled=/g), 3, 'submit, skip and empty-workspace stay guarded');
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

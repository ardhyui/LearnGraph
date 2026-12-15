/**
 * Quiz answer options show keyboard focus (`/japanese`).
 *
 * Every quiz question renders a `<fieldset>` with one `<label>` card per
 * option wrapping a radio input. The label only styled the card (`cursor-
 * pointer rounded-xl border border-border p-3`), so a keyboard user tabbing to
 * an option saw just the browser's thin default ring, easy to lose among the
 * option cards. `src/styles.css` has no global `:focus-visible` rule, and the
 * page's buttons/links already focus through the `button`/`outline` constants
 * (PR #226) — those are out of scope here.
 *
 * This file locks the option label ending in `focus-within:ring-2
 * focus-within:ring-primary` with its old classes in order and untouched, the
 * radio and its attributes (`type`/`name`/`value`/`checked`/`onChange`/
 * `required`/`className="mr-2"`) plus the option text inside each label, the
 * fieldset/legend and the quiz branches, the two focus constants and their
 * `focus-visible` count, the file counts, and that no server function, RPC
 * schema or migration was added.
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

/** The quiz form, from its `<form>` to its closing `</form>`. */
const quizStart = page.indexOf('Kuis: {data.modules.find');
assert.ok(quizStart > 0, 'the quiz section is rendered');
const formOpen = page.indexOf('<form', quizStart);
const formEnd = page.indexOf('</form>', formOpen) + '</form>'.length;
const form = page.slice(formOpen, formEnd);
assert.ok(form.includes('Nilai jawaban'), 'the quiz form holds the submit button');

/** The opening tag of the option label wrapping the radio input. */
const labelOpen = form.indexOf('<label');
assert.ok(labelOpen > 0, 'the option label is rendered');
const labelClose = form.indexOf('>', labelOpen) + 1;
const optionLabel = form.slice(labelOpen, labelClose);
assert.ok(optionLabel.includes('cursor-pointer'), 'the option label carries its base classes');

const BASE_CLASSES = 'cursor-pointer rounded-xl border border-border p-3';
const FOCUS_PAIR = 'focus-within:ring-2 focus-within:ring-primary';
const OPTION_CLASSES = `${BASE_CLASSES} ${FOCUS_PAIR}`;

describe('/japanese quiz options: each option card shows focus', () => {
  it('appends the focus-within pair to the untouched base classes', () => {
    assert.ok(optionLabel.includes(`className="${OPTION_CLASSES}"`), 'the option card classes keep their order and add focus');
    assert.ok(OPTION_CLASSES.startsWith(`${BASE_CLASSES} `), 'the old classes stay first');
    assert.ok(OPTION_CLASSES.endsWith(FOCUS_PAIR), 'the focus pair sits at the end');
    assert.equal(optionLabel.includes(`className="${BASE_CLASSES}"`), false, 'the unfocused literal is gone');
  });

  it('keeps the focus-within pair on exactly one option card and adds no other', () => {
    assert.equal(count(form, /className="cursor-pointer[^"]*"/g), 1, 'one option card class string');
    assert.equal(count(page, /focus-within:ring-2 focus-within:ring-primary/g), 1, 'one focus-within pair in the file');
    assert.equal(count(page, /focus-within:ring-2/g), 1, 'no other focus-within ring was added');
  });
});

describe('/japanese quiz options: the radio and its label stay intact', () => {
  it('keeps the radio attributes in order inside the label', () => {
    const radioOpen = form.indexOf('<input', labelOpen);
    assert.ok(radioOpen > labelOpen, 'the radio follows the label opening tag');
    const radioClose = form.indexOf('/>', radioOpen) + '/>'.length;
    const radio = form.slice(radioOpen, radioClose);
    assert.ok(radio.includes('type="radio"'), 'the input stays a radio');
    assert.ok(radio.includes('name={q.id}'), 'the radio keeps its group name');
    assert.ok(radio.includes('value={o}'), 'the radio keeps its option value');
    assert.ok(radio.includes('checked={answers[q.id] === o}'), 'the radio keeps its checked binding');
    assert.ok(radio.includes('onChange={() => setAnswers((a) => ({ ...a, [q.id]: o }))}'), 'the radio keeps its handler');
    assert.ok(radio.includes('required'), 'the radio stays required');
    assert.ok(radio.includes('className="mr-2"'), 'the radio classes stay');
    assert.ok(
      radio.indexOf('type="radio"') <
        radio.indexOf('name={q.id}') &&
        radio.indexOf('name={q.id}') < radio.indexOf('value={o}') &&
        radio.indexOf('value={o}') < radio.indexOf('checked=') &&
        radio.indexOf('checked=') < radio.indexOf('onChange=') &&
        radio.indexOf('onChange=') < radio.indexOf('required') &&
        radio.indexOf('required') < radio.indexOf('className="mr-2"'),
      'the radio attribute order is unchanged',
    );
  });

  it('keeps the option text and the fieldset/legend unchanged', () => {
    assert.equal(
      form.split('\n').filter((line) => line.trim() === '{o}').length,
      1,
      'the option text renders once',
    );
    assert.ok(form.includes('<fieldset key={q.id} className="my-5">'), 'answers stay fieldsets');
    assert.ok(form.includes('<legend className="mb-2 font-medium">'), 'the legend stays');
    assert.ok(form.includes('{i + 1}. <span lang="ja">{q.prompt}</span>'), 'the numbered prompt stays');
    assert.ok(form.includes('{q.options.map((o) => ('), 'options still map over the question');
  });

  it('adds no type, aria attribute or tab stop to the label', () => {
    assert.equal(optionLabel.includes('type='), false, 'the label gains no type');
    assert.equal(/aria-/.test(optionLabel), false, 'the label gains no aria attribute');
    assert.equal(optionLabel.includes('tabIndex'), false, 'the label gains no tabIndex');
  });
});

describe('/japanese quiz options: the quiz branches and focused controls stay', () => {
  it('keeps the result, form and grading copy', () => {
    assert.ok(page.includes('<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">'), 'the result line stays');
    assert.ok(page.includes('Hasil: {result.correct}/{result.total}'), 'the result copy stays');
    assert.ok(form.includes('aria-busy={gradingQuiz}'), 'the grading status stays');
    assert.ok(page.includes('Kuis: {data.modules.find((m) => m.id === topic)?.name}'), 'the quiz heading stays');
  });

  it('keeps the two focus constants and their focus-visible count', () => {
    assert.ok(
      page.includes(
        "const button =\n  'rounded-xl bg-primary px-4 py-2.5 text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary';",
      ),
      'the button constant stays',
    );
    assert.ok(
      page.includes(
        "const outline =\n  'rounded-xl border border-border px-4 py-2.5 hover:bg-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary';",
      ),
      'the outline constant stays',
    );
    assert.equal(count(page, /focus-visible:outline-2/g), 3, 'the same three focus-visible pairs as before');
    assert.equal(
      count(page, /focus-visible/g),
      10,
      'six on the three constants plus two per practice field',
    );
  });
});

describe('/japanese quiz options: file counts and no new data path', () => {
  it('matches the expected file counts', () => {
    assert.equal(count(page, /<label/g), 3, 'three labels in the file');
    assert.equal(count(page, /<input/g), 2, 'two inputs in the file');
    assert.equal(count(page, /type="radio"/g), 1, 'one radio input');
    assert.equal(count(page, /<fieldset/g), 1, 'one fieldset');
    assert.equal(count(page, /<legend/g), 1, 'one legend');
    assert.equal(count(page, /cursor-pointer/g), 1, 'only the option card uses the cursor class');
    assert.equal(count(page, /className=\{outline\}/g), 7, 'the outline constant is unchanged');
    assert.equal(count(page, /aria-busy/g), 5, 'no aria-busy was added');
    assert.equal(count(page, /aria-live/g), 4, 'no live region was added');
    assert.equal(count(page, /disabled=/g), 5, 'no disabled guard was added');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'no new data path in the page');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained the focus pair`);
      assert.equal(other.includes('cursor-pointer rounded-xl'), false, `${file} gained the option classes`);
    }
  });
});

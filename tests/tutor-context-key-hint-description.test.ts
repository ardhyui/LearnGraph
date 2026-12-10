/**
 * The "Ask an AI tutor" API key hint is announced with its input
 * (`src/components/TutorContext.tsx`, used on `/learn/$conceptId`).
 *
 * The chat panel renders the paragraph "The question above and the brief go to
 * Anthropic … tick the box to keep it in this browser." directly below the
 * **Or ask Claude here, with your own API key** heading, but the **Anthropic
 * API key** input did not reference it, so a screen reader tabbing into the
 * field heard only the label without the cost/storage explanation
 * (WCAG 1.3.1/3.3.2). The panel is rendered once per page, so a static id is
 * enough — no new `useId` entry.
 *
 * This file locks `id="tutor-api-key-hint"` as the paragraph's first attribute
 * and `aria-describedby="tutor-api-key-hint"` right after `id={ids.key}` and
 * before `type="password"`, keeps the paragraph copy/classes and the input's
 * remaining attributes/classes, leaves the PR #379 question-hint wiring alone,
 * checks the rest of the panel, the file-wide counts, and that no data path was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'TutorContext.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const tutor = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const KEY_HINT_ID = 'id="tutor-api-key-hint"';
const KEY_HINT_PARAGRAPH = `<p ${KEY_HINT_ID} className="mt-1 text-xs text-muted-foreground">`;
const KEY_HINT_COPY =
  'The question above and the brief go to Anthropic, billed to your key. LearnGraph uses the key for this request';
const KEY_HINT_COPY_2 = 'only and does not store it; tick the box to keep it in this browser.';

const QUESTION_HINT_ID = 'id={ids.hint}';
const QUESTION_HINT_PARAGRAPH = `<p ${QUESTION_HINT_ID} className="mt-1 text-sm text-muted-foreground">`;

/** The API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = tutor.indexOf('<input\n              id={ids.key}');
assert.ok(keyStart > 0, 'the API key input is rendered');
const keyEnd = tutor.indexOf('/>', keyStart) + '/>'.length;
const keyInput = tutor.slice(keyStart, keyEnd);

describe('TutorContext: the API key input is described by the chat paragraph', () => {
  it('gives the paragraph a static id as its first attribute, once', () => {
    assert.equal(countLiteral(tutor, KEY_HINT_PARAGRAPH), 1, 'the key hint paragraph matches exactly once');
    assert.equal(countLiteral(tutor, KEY_HINT_ID), 1, 'the key hint id is declared once');
    assert.equal(count(tutor, / id="/g), 1, 'the static id is the only literal id attribute');
  });

  it('puts aria-describedby="tutor-api-key-hint" right after id={ids.key}, before type', () => {
    assert.equal(countLiteral(tutor, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(
      countLiteral(tutor, 'aria-describedby="tutor-api-key-hint"'),
      1,
      'one reference to the key hint',
    );
    assert.equal(countLiteral(tutor, '<input'), 4, 'the four inputs stay');

    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes('aria-describedby="tutor-api-key-hint"'), 'the input points at the hint paragraph');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf('aria-describedby="tutor-api-key-hint"'),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf('aria-describedby="tutor-api-key-hint"') < keyInput.indexOf('type="password"'),
      'the reference stays before the password type',
    );
  });

  it('keeps the input attributes and classes untouched', () => {
    assert.ok(keyInput.includes('type="password"'), 'the password type stays');
    assert.ok(keyInput.includes('autoComplete="off"'), 'the autocomplete guard stays');
    assert.ok(keyInput.includes('value={apiKey}'), 'the controlled value stays');
    assert.ok(keyInput.includes('onChange={(e) => setApiKey(e.target.value)}'), 'the change handler stays');
    assert.ok(keyInput.includes('placeholder="sk-ant-…"'), 'the placeholder stays');
    assert.ok(
      keyInput.includes(
        'className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the input classes stay',
    );
  });

  it('adds no label, invalid state, role or extra wiring to the input', () => {
    assert.equal(keyInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(keyInput.includes('aria-invalid'), false, 'no invalid state is introduced');
    assert.equal(keyInput.includes('role='), false, 'no role is added');
    assert.equal(keyInput.includes('aria-live'), false, 'no live region is added');
  });
});

describe('TutorContext: the key hint paragraph stays as the description target', () => {
  it('keeps the visible copy untouched', () => {
    assert.ok(tutor.includes(KEY_HINT_COPY), 'the billing sentence stays');
    assert.ok(tutor.includes(KEY_HINT_COPY_2), 'the storage/browser sentence stays');
    const hintStart = tutor.indexOf(KEY_HINT_PARAGRAPH);
    const hintEnd = tutor.indexOf('</p>', hintStart);
    const paragraph = tutor.slice(hintStart, hintEnd);
    assert.equal(count(paragraph, /The question above and the brief/g), 1, 'the copy appears once');
    assert.equal(paragraph.includes('className="mt-1 text-xs text-muted-foreground"'), true, 'the paragraph classes stay');
  });

  it('stays between the chat heading and the key label', () => {
    const heading = tutor.indexOf('id={ids.chat}');
    const paragraph = tutor.indexOf(KEY_HINT_PARAGRAPH);
    const keyLabel = tutor.indexOf('<label htmlFor={ids.key}');
    assert.ok(heading > 0 && paragraph > heading, 'the paragraph follows the chat heading');
    assert.ok(keyLabel > paragraph, 'the key label follows the paragraph');
  });
});

describe('TutorContext: the PR #379 question hint wiring is untouched', () => {
  it('keeps the hint id and its reference on the question input', () => {
    assert.equal(countLiteral(tutor, QUESTION_HINT_PARAGRAPH), 1, 'the question hint paragraph is unchanged');
    assert.equal(countLiteral(tutor, 'aria-describedby={ids.hint}'), 1, 'the question input still points at its hint');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the hint id is declared once and referenced once');
  });

  it('keeps the label, form and other fields wired as before', () => {
    assert.ok(
      tutor.includes(
        '<label htmlFor={ids.query} className="block text-sm font-medium text-foreground">\n            Your question <span className="font-normal text-muted-foreground">(optional)</span>',
      ),
      'the question label and its htmlFor stay',
    );
    assert.ok(
      tutor.includes('<form onSubmit={prepare} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the form and its submit handler stay',
    );
    assert.ok(tutor.includes('<label htmlFor={ids.text}'), 'the brief label stays');
    assert.ok(tutor.includes('<label htmlFor={ids.key}'), 'the API key label stays');
    assert.ok(tutor.includes('id={ids.chat}'), 'the chat heading id stays');
  });
});

describe('TutorContext: the rest of the panel stays locked', () => {
  it('keeps the prepare and copy buttons and the brief textarea', () => {
    assert.ok(tutor.includes('type="submit"') && tutor.includes('Prepare the context'), 'the submit button stays');
    assert.ok(tutor.includes('onClick={() => void copy()}'), 'the copy handler stays');
    assert.ok(tutor.includes('Copy context for AI tutor'), 'the copy label stays');
    assert.ok(tutor.includes('ref={textRef}') && tutor.includes('readOnly'), 'the read-only brief stays');
  });

  it('keeps the chat panel, rating group and live regions', () => {
    assert.ok(tutor.includes('data-testid="tutor-chat"'), 'the chat panel stays');
    assert.ok(tutor.includes('onClick={() => void ask()}'), 'Ask Claude stays wired');
    assert.ok(tutor.includes('onClick={() => void rate(a.kind)}'), 'the per-answer rating stays');
    assert.ok(tutor.includes("onClick={() => void rate('same')}"), 'the about-the-same rating stays');
    assert.ok(tutor.includes('Which answer helped more?'), 'the rating group label stays');
    assert.ok(tutor.includes('type="checkbox"'), 'the two checkboxes stay');
    assert.ok(tutor.includes('role="alert"'), 'the error alerts stay');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(tutor, /aria-describedby/g), 2, 'the question hint and the API key hint references');
    assert.equal(count(tutor, / id="/g), 1, 'one static id on the key hint paragraph');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the hint id and its one reference');
    assert.equal(count(tutor, /ids\.key/g), 2, 'the key id and its one reference');
    assert.equal(count(tutor, /useId/g), 7, 'the import plus six ids');
    assert.equal(count(tutor, /<input/g), 4, 'three text inputs plus the checkboxes stay');
    assert.equal(countLiteral(tutor, 'id={ids.key}'), 1, 'one key input');
    assert.equal(count(tutor, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(tutor, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(tutor, /type="button"/g), 4, 'four plain buttons');
    assert.equal(count(tutor, /aria-busy/g), 2, 'the two busy markers stay');
    assert.equal(count(tutor, /aria-live/g), 4, 'the four live regions stay');
    assert.equal(count(tutor, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(tutor, /aria-pressed/g), 0, 'no toggle state is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tutor), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('tutor-api-key-hint'), false, `${file} gained the tutor key hint id`);
    }
  });
});

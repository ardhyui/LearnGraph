/**
 * The "Ask an AI tutor" chat panel explains cost and storage above its API key
 * input (`src/components/TutorContext.tsx`, used on `/learn/$conceptId`).
 *
 * The panel renders the paragraph "The question above and the brief go to
 * Anthropic, billed to your key. … tick the box to keep it in this browser."
 * right under the heading, but the **Anthropic API key** input did not
 * reference it, so a screen reader tabbing into the key field heard only the
 * label without the billing/storage explanation (WCAG 1.3.1/3.3.2). The panel
 * is rendered once, so a static id is enough and `useId` is not extended.
 *
 * This file locks `id="tutor-api-key-hint"` as the first attribute of that
 * paragraph and `aria-describedby="tutor-api-key-hint"` right after
 * `id={ids.key}` and before `type="password"`, the untouched copy/label/key
 * attributes, the question input's existing `aria-describedby={ids.hint}`, the
 * rest of the panel, the file-wide counts, and that no data path was added.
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

const KEY_HINT_ID = 'tutor-api-key-hint';
const KEY_HINT_PARAGRAPH = `<p id="${KEY_HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const KEY_HINT_DESCRIPTION = `aria-describedby="${KEY_HINT_ID}"`;

/** The API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = tutor.indexOf('<input\n              id={ids.key}');
assert.ok(keyStart > 0, 'the API key input is rendered');
const keyEnd = tutor.indexOf('/>', keyStart) + '/>'.length;
const keyInput = tutor.slice(keyStart, keyEnd);

/** The question input's opening tag, from `<input` to its closing `>`. */
const queryStart = tutor.indexOf('<input\n            id={ids.query}');
assert.ok(queryStart > 0, 'the question input is rendered');
const queryEnd = tutor.indexOf('/>', queryStart) + '/>'.length;
const queryInput = tutor.slice(queryStart, queryEnd);

describe('TutorContext: the API key input is described by the chat paragraph', () => {
  it('puts aria-describedby="tutor-api-key-hint" right after id={ids.key}, before type', () => {
    assert.equal(countLiteral(tutor, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(countLiteral(tutor, KEY_HINT_DESCRIPTION), 1, 'one reference to the key hint');
    assert.equal(countLiteral(tutor, '<input'), 4, 'the four inputs stay');

    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes(KEY_HINT_DESCRIPTION), 'the input points at the key hint paragraph');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(KEY_HINT_DESCRIPTION),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(KEY_HINT_DESCRIPTION) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
    );
  });

  it('keeps the key input attributes and classes untouched', () => {
    assert.ok(keyInput.includes('type="password"'), 'the password type stays');
    assert.ok(keyInput.includes('autoComplete="off"'), 'autocomplete stays off');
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

  it('adds no label, invalid state, role or extra wiring to the key input', () => {
    assert.equal(keyInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(keyInput.includes('aria-invalid'), false, 'no invalid state is introduced');
    assert.equal(keyInput.includes('role='), false, 'no role is added');
  });
});

describe('TutorContext: the chat paragraph stays as the description target', () => {
  it('keeps its static id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(tutor, KEY_HINT_PARAGRAPH), 1, 'the key hint paragraph matches exactly once');
    assert.equal(countLiteral(tutor, `id="${KEY_HINT_ID}"`), 1, 'the key hint id is declared once');
    assert.equal(count(tutor, /tutor-api-key-hint/g), 2, 'the id is declared once and referenced once');
    assert.equal(count(tutor, /useId/g), 7, 'the static id does not add useId calls');
  });

  it('keeps the visible billing and storage copy untouched', () => {
    assert.ok(
      tutor.includes('The question above and the brief go to Anthropic, billed to your key.'),
      'the billing sentence stays',
    );
    assert.ok(
      tutor.includes('LearnGraph uses the key for this request\n          only and does not store it; tick the box to keep it in this browser.'),
      'the storage and remember sentence stays',
    );
    const hintStart = tutor.indexOf(KEY_HINT_PARAGRAPH);
    const hintEnd = tutor.indexOf('</p>', hintStart);
    assert.equal(count(tutor.slice(hintStart, hintEnd), /Anthropic/g), 1, 'the copy appears once');
  });

  it('keeps the label, chat heading and question hint wired as before', () => {
    assert.ok(tutor.includes('<label htmlFor={ids.key} className="block text-xs font-medium text-foreground">'), 'the key label and its htmlFor stay');
    assert.ok(tutor.includes('id={ids.chat}'), 'the chat heading id stays');
    assert.ok(queryInput.includes('aria-describedby={ids.hint}'), 'the question input keeps its own hint');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the question hint id and its one reference stay');
  });
});

describe('TutorContext: the rest of the panel stays locked', () => {
  it('keeps the prepare/copy/ask buttons and the brief textarea', () => {
    assert.ok(tutor.includes('type="submit"') && tutor.includes('Prepare the context'), 'the submit button stays');
    assert.ok(tutor.includes('onClick={() => void copy()}'), 'the copy handler stays');
    assert.ok(tutor.includes('Copy context for AI tutor'), 'the copy label stays');
    assert.ok(tutor.includes('onClick={() => void ask()}'), 'Ask Claude stays wired');
    assert.ok(tutor.includes('ref={textRef}') && tutor.includes('readOnly'), 'the read-only brief stays');
  });

  it('keeps the rating group, checkboxes and live regions', () => {
    assert.ok(tutor.includes('onClick={() => void rate(a.kind)}'), 'the per-answer rating stays');
    assert.ok(tutor.includes("onClick={() => void rate('same')}"), 'the about-the-same rating stays');
    assert.ok(tutor.includes('Which answer helped more?'), 'the rating group label stays');
    assert.ok(tutor.includes('type="checkbox"'), 'the two checkboxes stay');
    assert.ok(tutor.includes('role="alert"'), 'the error alerts stay');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(tutor, /aria-describedby/g), 2, 'the question hint and the API key hint references');
    assert.equal(countLiteral(tutor, ' id="'), 1, 'the new static id is the only literal element id');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the hint id and its one reference');
    assert.equal(count(tutor, /ids\.key/g), 2, 'the key id and its label target');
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
      assert.equal(source(file).includes(KEY_HINT_ID), false, `${file} gained the tutor key hint reference`);
    }
  });
});

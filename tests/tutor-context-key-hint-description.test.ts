/**
 * The chat-panel explanation is announced with the API key input
 * (`src/components/TutorContext.tsx`, used on `/learn/$conceptId`).
 *
 * The chat panel renders "The question above and the brief go to Anthropic,
 * billed to your key. LearnGraph uses the key for this request only and does
 * not store it; tick the box to keep it in this browser." under its heading,
 * but the **Anthropic API key** input did not reference it. A screen reader
 * tabbing to the key field heard only the label **Anthropic API key**, without
 * the cost/storage explanation (WCAG 1.3.1/3.3.2). The panel renders once, so
 * a static id is enough — no new `useId` entry.
 *
 * This file locks `id="tutor-api-key-hint"` as the paragraph's first attribute,
 * `aria-describedby="tutor-api-key-hint"` right after `id={ids.key}` and before
 * `type="password"`, the untouched copy/classes and the rest of the panel, the
 * existing question-input reference from PR #379, the file-wide counts, and
 * that no data path was added.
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

/** The key input's opening tag, from `<input` to its closing `>`. */
const keyStart = tutor.indexOf('<input\n              id={ids.key}');
assert.ok(keyStart > 0, 'the API key input is rendered');
const keyEnd = tutor.indexOf('/>', keyStart) + '/>'.length;
const keyInput = tutor.slice(keyStart, keyEnd);

/** The explanation paragraph, from its opening tag to its closing `</p>`. */
const hintStart = tutor.indexOf(KEY_HINT_PARAGRAPH);
assert.ok(hintStart > 0, 'the explanation paragraph is rendered');
const hintEnd = tutor.indexOf('</p>', hintStart) + '</p>'.length;
const hintParagraph = tutor.slice(hintStart, hintEnd);

describe('TutorContext: the key input is described by the chat-panel explanation', () => {
  it('puts aria-describedby right after id={ids.key}, before type="password"', () => {
    assert.equal(countLiteral(tutor, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(countLiteral(tutor, `aria-describedby="${KEY_HINT_ID}"`), 1, 'one reference to the key hint');
    assert.equal(countLiteral(tutor, '<input'), 4, 'the four inputs stay');

    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes(`aria-describedby="${KEY_HINT_ID}"`), 'the input points at the explanation');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(`aria-describedby="${KEY_HINT_ID}"`),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(`aria-describedby="${KEY_HINT_ID}"`) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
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
  });
});

describe('TutorContext: the explanation paragraph stays as the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(tutor, KEY_HINT_PARAGRAPH), 1, 'the paragraph matches exactly once');
    assert.equal(countLiteral(tutor, `id="${KEY_HINT_ID}"`), 1, 'the static id is declared once, on the paragraph');
    assert.equal(count(tutor, /id="tutor-api-key-hint"/g), 1, 'the id appears once');
    assert.ok(hintParagraph.startsWith(`<p id="${KEY_HINT_ID}" className=`), 'the id comes before the class');
  });

  it('keeps the visible copy untouched', () => {
    assert.ok(
      hintParagraph.includes(
        'The question above and the brief go to Anthropic, billed to your key. LearnGraph uses the key for this request',
      ),
      'the cost sentence stays',
    );
    assert.ok(
      hintParagraph.includes('only and does not store it; tick the box to keep it in this browser.'),
      'the storage sentence stays',
    );
    assert.equal(count(hintParagraph, /Anthropic/g), 1, 'the copy appears once');
  });

  it('keeps the question-input reference from PR #379 and the labels wired', () => {
    assert.ok(tutor.includes('aria-describedby={ids.hint}'), 'the question input still points at its hint');
    assert.equal(count(tutor, /aria-describedby/g), 2, 'the question hint and the key hint');
    assert.ok(tutor.includes('<label htmlFor={ids.key}'), 'the API key label stays');
    assert.ok(tutor.includes('id={ids.key}'), 'the key input id stays');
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

  it('keeps the checkboxes, rating group and live regions', () => {
    assert.ok(tutor.includes('onClick={() => void ask()}'), 'Ask Claude stays wired');
    assert.ok(tutor.includes('Remember the key in this browser'), 'the remember checkbox stays');
    assert.ok(tutor.includes('Compare with an answer that doesn’t know me'), 'the compare checkbox stays');
    assert.ok(tutor.includes('onClick={() => void rate(a.kind)}'), 'the per-answer rating stays');
    assert.ok(tutor.includes("onClick={() => void rate('same')}"), 'the about-the-same rating stays');
    assert.ok(tutor.includes('Which answer helped more?'), 'the rating group label stays');
    assert.ok(tutor.includes('role="alert"'), 'the error alerts stay');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(tutor, /aria-describedby/g), 2, 'the question hint reference and the new key reference');
    assert.equal(countLiteral(tutor, ' id="'), 1, 'one new static id on the explanation');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the hint id and its one reference');
    assert.equal(count(tutor, /ids\.key/g), 2, 'the label target and the input id');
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
      assert.equal(source(file).includes(KEY_HINT_ID), false, `${file} gained the key hint reference`);
    }
  });
});

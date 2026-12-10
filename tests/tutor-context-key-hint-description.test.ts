/**
 * The "Ask an AI tutor" chat panel explains what happens to the learner's
 * Anthropic key (`src/components/TutorContext.tsx`, used on `/learn/$conceptId`).
 *
 * The panel renders the paragraph "The question above and the brief go to
 * Anthropic, billed to your key. …" under the chat heading, but the
 * **Anthropic API key** input did not reference it, so a screen reader tabbing
 * straight into the field heard only the label **Anthropic API key** without
 * the billing/storage explanation (WCAG 1.3.1/3.3.2). The panel is rendered
 * once, so a single static id is enough; the existing `useId` ids stay
 * untouched.
 *
 * This file locks `id="tutor-api-key-hint"` as the paragraph's first attribute,
 * `aria-describedby="tutor-api-key-hint"` right after `id={ids.key}` and before
 * `type="password"`, the untouched copy/label/attributes/classes, the PR #379
 * question hint wiring, the rest of the panel, the file-wide counts, and that
 * no data path was added.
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
const KEY_HINT_COPY =
  'The question above and the brief go to Anthropic, billed to your key. LearnGraph uses the key for this request';

/** The API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = tutor.indexOf('<input\n              id={ids.key}');
assert.ok(keyStart > 0, 'the API key input is rendered');
const keyEnd = tutor.indexOf('/>', keyStart) + '/>'.length;
const keyInput = tutor.slice(keyStart, keyEnd);

describe('TutorContext: the API key input is described by the chat panel hint', () => {
  it('puts aria-describedby="tutor-api-key-hint" right after id={ids.key}, before type', () => {
    assert.equal(countLiteral(tutor, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(countLiteral(tutor, `aria-describedby="${KEY_HINT_ID}"`), 1, 'one reference to the key hint');
    assert.equal(countLiteral(tutor, '<input'), 4, 'the four inputs stay');

    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes(`aria-describedby="${KEY_HINT_ID}"`), 'the input points at the hint paragraph');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(`aria-describedby="${KEY_HINT_ID}"`),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(`aria-describedby="${KEY_HINT_ID}"`) < keyInput.indexOf('type="password"'),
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
  });
});

describe('TutorContext: the API key hint paragraph stays as the description target', () => {
  it('keeps its static id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(tutor, KEY_HINT_PARAGRAPH), 1, 'the key hint paragraph matches exactly once');
    assert.equal(countLiteral(tutor, ` id="${KEY_HINT_ID}"`), 1, 'the static id is declared once, on the paragraph');
    assert.equal(count(tutor, /tutor-api-key-hint/g), 2, 'the id is declared once and referenced once');
  });

  it('keeps the visible copy untouched', () => {
    assert.ok(tutor.includes(KEY_HINT_COPY), 'the billing sentence stays');
    assert.ok(
      tutor.includes('only and does not store it; tick the box to keep it in this browser.'),
      'the storage sentence stays',
    );
    const hintStart = tutor.indexOf(KEY_HINT_PARAGRAPH);
    const hintEnd = tutor.indexOf('</p>', hintStart);
    assert.equal(count(tutor.slice(hintStart, hintEnd), /The question above and the brief/g), 1, 'the copy appears once');
  });

  it('leaves the PR #379 question hint wiring as before', () => {
    assert.ok(tutor.includes('id={ids.hint}'), 'the question hint id stays');
    assert.ok(tutor.includes('aria-describedby={ids.hint}'), 'the question input still points at its hint');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the question hint id is declared once and referenced once');
  });

  it('keeps the label, chat heading and other inputs wired as before', () => {
    assert.ok(
      tutor.includes(
        '<label htmlFor={ids.key} className="block text-xs font-medium text-foreground">\n              Anthropic API key',
      ),
      'the key label and its htmlFor stay',
    );
    assert.ok(tutor.includes('<label htmlFor={ids.query}'), 'the question label stays');
    assert.ok(tutor.includes('<label htmlFor={ids.text}'), 'the brief label stays');
    assert.ok(tutor.includes('id={ids.chat}'), 'the chat heading id stays');
    assert.equal(count(tutor, /ids\.key/g), 2, 'the key id is declared once and referenced once');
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
    assert.equal(count(tutor, /aria-describedby/g), 2, 'the question hint plus the new key hint');
    assert.equal(count(tutor, /ids\.hint/g), 2, 'the question hint id and its one reference');
    assert.equal(count(tutor, /useId/g), 7, 'the import plus six ids');
    assert.equal(count(tutor, /<input/g), 4, 'three text inputs plus the checkboxes stay');
    assert.equal(countLiteral(tutor, 'id={ids.query}'), 1, 'one question input');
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
      assert.equal(source(file).includes(KEY_HINT_ID), false, `${file} gained the tutor key hint id`);
    }
  });
});

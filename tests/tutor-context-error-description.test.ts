/**
 * The "Ask an AI tutor" error messages are announced with the inputs that
 * triggered them (`src/components/TutorContext.tsx`, used on
 * `/learn/$conceptId`).
 *
 * The panel renders two `role="alert"` paragraphs: one when **Prepare the
 * context** fails (~161, `{error}`) and one when **Ask Claude** fails (~243,
 * `{chatError}`). They were only announced while appearing and had no id, so a
 * screen reader that returned to the question input or the API key input heard
 * the visible error nowhere (WCAG 3.3.1/3.3.3). Each input now appends the id of
 * its own error to the described-by list when that error exists, keeping the
 * always-on hint first.
 *
 * This file locks the ids as the first attribute of both paragraphs, the exact
 * conditional expressions right after `id={ids.query}` / `id={ids.key}`, the
 * untouched hint paragraphs, labels, form, buttons, textarea, checkboxes,
 * answer/rating panel, live regions and copy, the file-wide counts, and that no
 * data path was added.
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

const PREPARE_ERROR_ID = 'tutor-prepare-error';
const CHAT_ERROR_ID = 'tutor-chat-error';
const PREPARE_ERROR_PARAGRAPH = `<p id="${PREPARE_ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const CHAT_ERROR_PARAGRAPH = `<p id="${CHAT_ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const QUERY_DESCRIPTION = 'aria-describedby={error ? `${ids.hint} tutor-prepare-error` : ids.hint}';
const KEY_DESCRIPTION = `aria-describedby={chatError ? 'tutor-api-key-hint tutor-chat-error' : 'tutor-api-key-hint'}`;

/** An input's opening tag, from `<input` to its closing `>`. */
const openingInput = (anchor: string) => {
  const anchorAt = tutor.indexOf(anchor);
  assert.ok(anchorAt > 0, `the input with ${anchor} is rendered`);
  const start = tutor.lastIndexOf('<input', anchorAt);
  assert.ok(start > 0, `the input with ${anchor} starts with <input`);
  return tutor.slice(start, tutor.indexOf('/>', anchorAt) + '/>'.length);
};
const queryInput = openingInput('id={ids.query}');
const keyInput = openingInput('id={ids.key}');

describe('TutorContext: each error paragraph is a description target', () => {
  it('puts the prepare error id as the first attribute, once', () => {
    assert.equal(countLiteral(tutor, PREPARE_ERROR_PARAGRAPH), 1, 'the prepare error paragraph matches exactly once');
    assert.equal(countLiteral(tutor, `id="${PREPARE_ERROR_ID}"`), 1, 'the prepare error id is declared once');
    assert.equal(PREPARE_ERROR_PARAGRAPH.includes(CHAT_ERROR_ID), false, 'the chat error id stays off this paragraph');
  });

  it('puts the chat error id as the first attribute, once', () => {
    assert.equal(countLiteral(tutor, CHAT_ERROR_PARAGRAPH), 1, 'the chat error paragraph matches exactly once');
    assert.equal(countLiteral(tutor, `id="${CHAT_ERROR_ID}"`), 1, 'the chat error id is declared once');
    assert.equal(CHAT_ERROR_PARAGRAPH.includes(PREPARE_ERROR_ID), false, 'the prepare error id stays off this paragraph');
  });

  it('keeps the alert role, classes and message bindings', () => {
    assert.equal(count(tutor, /role="alert"/g), 2, 'both alerts stay');
    const prepareStart = tutor.indexOf(PREPARE_ERROR_PARAGRAPH);
    const prepareEnd = tutor.indexOf('</p>', prepareStart);
    assert.equal(count(tutor.slice(prepareStart, prepareEnd), /\{error\}/g), 1, 'the prepare message binding stays');

    const chatStart = tutor.indexOf(CHAT_ERROR_PARAGRAPH);
    const chatEnd = tutor.indexOf('</p>', chatStart);
    assert.equal(count(tutor.slice(chatStart, chatEnd), /\{chatError\}/g), 1, 'the chat message binding stays');
  });
});

describe('TutorContext: each input points at its own error', () => {
  it('appends the prepare error to the question input description between the hint and value', () => {
    assert.equal(countLiteral(tutor, 'id={ids.query}'), 1, 'the question input id stays once');
    assert.equal(countLiteral(tutor, QUERY_DESCRIPTION), 1, 'one conditional reference to the prepare error');
    assert.ok(queryInput.includes('id={ids.query}'), 'the input keeps its id');
    assert.ok(queryInput.includes(QUERY_DESCRIPTION), 'the input points at the hint and its own error');
    assert.ok(
      queryInput.indexOf('id={ids.query}') < queryInput.indexOf(QUERY_DESCRIPTION),
      'the reference follows the id',
    );
    assert.ok(
      queryInput.indexOf(QUERY_DESCRIPTION) < queryInput.indexOf('value={query}'),
      'the reference stays before the value binding',
    );
    assert.equal(QUERY_DESCRIPTION.includes('undefined'), false, 'the describedby expression never renders "undefined"');
  });

  it('appends the chat error to the key input description between the hint and type', () => {
    assert.equal(countLiteral(tutor, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(countLiteral(tutor, KEY_DESCRIPTION), 1, 'one conditional reference to the chat error');
    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes(KEY_DESCRIPTION), 'the input points at the hint and its own error');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(KEY_DESCRIPTION),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(KEY_DESCRIPTION) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
    );
    assert.equal(KEY_DESCRIPTION.includes('undefined'), false, 'the describedby expression never renders "undefined"');
  });

  it('marks both inputs invalid and adds no extra label or live region', () => {
    assert.equal(count(tutor, /aria-invalid=/g), 2, 'both inputs are marked invalid');
    for (const input of [queryInput, keyInput]) {
      assert.equal(input.includes('aria-labelledby'), false, 'the label already names the input');
      assert.equal(input.includes('aria-live'), false, 'the alerts keep their own announcement');
    }
  });
});

describe('TutorContext: the hint paragraphs stay as the first description', () => {
  it('keeps both hint ids and copy untouched', () => {
    assert.ok(tutor.includes('<p id={ids.hint} className="mt-1 text-sm text-muted-foreground">'), 'the panel hint stays');
    assert.ok(
      tutor.includes(
        '<p id="tutor-api-key-hint" className="mt-1 text-xs text-muted-foreground">',
      ),
      'the key hint stays',
    );
    assert.ok(
      tutor.includes(
        'LearnGraph prepares a short brief about what you know and where you struggle, for the AI tutor you already use.',
      ),
      'the panel hint copy stays',
    );
    assert.ok(
      tutor.includes('The question above and the brief go to Anthropic, billed to your key.'),
      'the key hint copy stays',
    );
  });
});

describe('TutorContext: the rest of the panel stays locked', () => {
  it('keeps headings, labels, form and the two action buttons', () => {
    assert.ok(tutor.includes('id={ids.heading}'), 'the panel heading id stays');
    assert.ok(tutor.includes('id={ids.chat}'), 'the chat heading id stays');
    assert.ok(tutor.includes('aria-labelledby={ids.heading}'), 'the section stays labelled by its heading');
    assert.ok(
      tutor.includes('<form onSubmit={prepare} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the form and its submit handler stay',
    );
    assert.ok(tutor.includes('<label htmlFor={ids.query}'), 'the question label stays');
    assert.ok(tutor.includes('<label htmlFor={ids.key}'), 'the key label stays');
    assert.ok(tutor.includes('type="submit"') && tutor.includes('Prepare the context'), 'the submit button stays');
    assert.ok(tutor.includes('onClick={() => void ask()}'), 'Ask Claude stays wired');
    assert.ok(tutor.includes('disabled={busy}') && tutor.includes('disabled={asking}'), 'both busy guards stay');
    assert.ok(tutor.includes('aria-busy={busy}') && tutor.includes('aria-busy={asking}'), 'both busy markers stay');
  });

  it('keeps the brief textarea, copy button, checkboxes and answer panel', () => {
    assert.ok(tutor.includes('ref={textRef}') && tutor.includes('readOnly'), 'the read-only brief stays');
    assert.ok(tutor.includes('onClick={() => void copy()}'), 'the copy handler stays');
    assert.ok(tutor.includes('Copy context for AI tutor'), 'the copy label stays');
    assert.ok(tutor.includes('type="checkbox"'), 'the two checkboxes stay');
    assert.ok(tutor.includes('data-testid="tutor-chat"'), 'the chat panel stays');
    assert.ok(tutor.includes('data-testid="tutor-answer"'), 'the answer blocks stay');
    assert.ok(tutor.includes('onClick={() => void rate(a.kind)}'), 'the per-answer rating stays');
    assert.ok(tutor.includes("onClick={() => void rate('same')}"), 'the about-the-same rating stays');
    assert.ok(tutor.includes('Which answer helped more?'), 'the rating group label stays');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(tutor, /aria-describedby/g), 2, 'one description per input');
    assert.equal(countLiteral(tutor, PREPARE_ERROR_ID), 2, 'one id plus one reference');
    assert.equal(countLiteral(tutor, CHAT_ERROR_ID), 2, 'one id plus one reference');
    assert.equal(count(tutor, /ids\.hint/g), 3, 'the hint id and both branches');
    assert.equal(countLiteral(tutor, 'tutor-api-key-hint'), 3, 'the key hint id and both branches');
    assert.equal(count(tutor, / id="/g), 3, 'the two error ids plus the key hint id');
    assert.equal(count(tutor, / id=/g), 9, 'three static ids plus six useId bindings');
    assert.equal(count(tutor, /id=\{ids\./g), 6, 'the six useId bindings stay');
    assert.equal(count(tutor, /useId/g), 7, 'the import plus six ids');
    assert.equal(count(tutor, /<input/g), 4, 'three text inputs plus the checkboxes stay');
    assert.equal(count(tutor, /<textarea/g), 1, 'the brief textarea stays');
    assert.equal(count(tutor, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(tutor, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(tutor, /type="button"/g), 4, 'four plain buttons');
    assert.equal(count(tutor, /aria-busy/g), 2, 'the two busy markers stay');
    assert.equal(count(tutor, /aria-live/g), 4, 'the four live regions stay');
    assert.equal(count(tutor, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(tutor, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(tutor, /role="alert"/g), 2, 'the two alerts stay');
    assert.equal(count(tutor, /role="status"/g), 4, 'the four status regions stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tutor), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(PREPARE_ERROR_ID), false, `${file} gained the prepare error id`);
      assert.equal(source(file).includes(CHAT_ERROR_ID), false, `${file} gained the chat error id`);
    }
  });
});

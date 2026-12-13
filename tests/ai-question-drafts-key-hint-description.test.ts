/**
 * The "Draft questions with Claude" explanation is announced with the Anthropic
 * API key input (`src/components/AiQuestionDrafts.tsx`, used on
 * `/admin/questions`).
 *
 * The panel renders the paragraph "Uses your own Anthropic API key. Nothing is
 * added to the bank until you approve it." under its heading, but the
 * **Anthropic API key** input did not reference it, so a screen reader tabbing
 * into the key field heard only the label **Anthropic API key** without the
 * own-key/approval explanation (WCAG 1.3.1/3.3.2). The panel renders once, so a
 * static id is enough; no extra `useId`/`ids` entry is added.
 *
 * This file locks the paragraph id as its first attribute and the input's
 * always-present hint branch of `aria-describedby` right after `id={ids.key}`
 * and before `type="password"` (the error id now appends conditionally; see
 * `ai-question-drafts-error-description.test.ts`), the untouched
 * copy/label/handler/classes, the rest of the panel, the file-wide counts, and
 * that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'AiQuestionDrafts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const drafts = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const HINT_ID = 'ai-drafts-key-hint';
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const HINT_COPY = 'Uses your own Anthropic API key.';
const DESCRIBED_BY = `aria-describedby={error ? '${HINT_ID} ai-drafts-error' : '${HINT_ID}'}`;

/** The Anthropic API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = drafts.indexOf('<input\n            id={ids.key}');
assert.ok(keyStart > 0, 'the Anthropic API key input is rendered');
const keyEnd = drafts.indexOf('/>', keyStart) + '/>'.length;
const keyInput = drafts.slice(keyStart, keyEnd);

describe('AiQuestionDrafts: the API key input is described by the panel explanation', () => {
  it('puts the conditional aria-describedby right after id={ids.key}, before type', () => {
    assert.equal(countLiteral(drafts, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(countLiteral(drafts, DESCRIBED_BY), 1, 'one reference to the panel hint');
    assert.equal(countLiteral(drafts, HINT_ID), 3, 'one hint id and two conditional branches');
    assert.equal(countLiteral(drafts, '<input'), 1, 'the single key input stays');

    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes(DESCRIBED_BY), 'the input points at the panel explanation');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(DESCRIBED_BY),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(DESCRIBED_BY) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
    );
  });

  it('keeps the input attributes and classes untouched', () => {
    assert.ok(keyInput.includes('type="password"'), 'the password type stays');
    assert.ok(keyInput.includes('autoComplete="off"'), 'the autocomplete setting stays');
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

describe('AiQuestionDrafts: the explanation paragraph stays as the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(drafts, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(drafts, `id="${HINT_ID}"`), 1, 'the hint id is declared once');
    assert.equal(count(drafts, / id="/g), 2, 'the hint and error paragraphs carry static ids');
  });

  it('keeps the visible copy untouched', () => {
    assert.ok(drafts.includes(HINT_COPY), 'the own-key sentence stays');
    assert.ok(
      drafts.includes('Nothing is added to the bank until you approve it.'),
      'the approval sentence stays',
    );
    const hintStart = drafts.indexOf(HINT_PARAGRAPH);
    const hintEnd = drafts.indexOf('</p>', hintStart);
    assert.equal(count(drafts.slice(hintStart, hintEnd), /Anthropic API key/g), 1, 'the copy appears once');
  });

  it('keeps the heading, label and Kind select wired as before', () => {
    assert.ok(
      drafts.includes(
        '<Sparkles className="h-4 w-4 text-primary" aria-hidden="true" /> Draft questions with Claude',
      ),
      'the heading and its icon stay',
    );
    assert.ok(
      drafts.includes(
        '<label htmlFor={ids.key} className="block text-xs font-medium text-foreground">\n            Anthropic API key',
      ),
      'the key label and its htmlFor stay',
    );
    assert.ok(
      drafts.includes(
        '<label htmlFor={ids.kind} className="block text-xs font-medium text-foreground">\n            Kind',
      ),
      'the Kind label and its htmlFor stay',
    );
    assert.ok(drafts.includes('Object.entries(QUESTION_DRAFT_KINDS).map'), 'the Kind options stay');
  });
});

describe('AiQuestionDrafts: the rest of the panel stays locked', () => {
  it('keeps the draft trigger and the per-draft decision buttons', () => {
    assert.ok(drafts.includes('onClick={() => void draft()}'), 'the draft handler stays');
    assert.ok(drafts.includes('Draft 4 questions'), 'the draft label stays');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'approved')}"), 'Approve stays wired');
    assert.ok(drafts.includes('onClick={() => edit(d)}'), 'Edit first stays wired');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'discarded')}"), 'Discard stays wired');
  });

  it('keeps the section, live regions and error alert', () => {
    assert.ok(drafts.includes('data-testid="ai-question-drafts"'), 'the test id stays');
    assert.ok(
      drafts.includes('aria-label="Draft questions with Claude"'),
      'the section keeps its accessible name',
    );
    assert.ok(
      drafts.includes('<p role="status" aria-live="polite" className="sr-only">\n        {busy ? \'Drafting questions…\' : \'\'}'),
      'the drafting status line stays',
    );
    assert.ok(
      drafts.includes('<p role="status" aria-live="polite" className="sr-only">\n        {deciding ? \'Saving your decision…\' : \'\'}'),
      'the deciding status line stays',
    );
    assert.ok(drafts.includes('role="alert"'), 'the error alert stays');
    assert.ok(drafts.includes('aria-live="polite"'), 'the drafts container stays live');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(drafts, /aria-describedby/g), 1, 'only the new conditional hint reference');
    assert.equal(count(drafts, / id="/g), 2, 'the hint and error static ids');
    assert.equal(count(drafts, /ids\.key/g), 2, 'the key id and its label target');
    assert.equal(count(drafts, /ids\.kind/g), 2, 'the kind id and its label target');
    assert.equal(countLiteral(drafts, 'id={ids.key}'), 1, 'one key input');
    assert.equal(count(drafts, /<input/g), 1, 'the key input stays');
    assert.equal(count(drafts, /<select/g), 1, 'the Kind select stays');
    assert.equal(count(drafts, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(drafts, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(drafts, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(drafts, /aria-busy/g), 3, 'the trigger, Approve and Discard report busy');
    assert.equal(count(drafts, /aria-live/g), 3, 'the drafts container and both statuses are live');
    assert.equal(count(drafts, /disabled=/g), 3, 'the trigger, Approve and Discard stay guarded');
    assert.equal(count(drafts, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(drafts),
      false,
      'the component adds no other data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(HINT_ID), false, `${file} gained the AI drafts hint reference`);
    }
  });
});

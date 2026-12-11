/**
 * The "Draft questions with Claude" explanation is announced with the
 * Anthropic API key input (`src/components/AiQuestionDrafts.tsx`, used on
 * `/admin/questions`).
 *
 * The panel renders the paragraph "Uses your own Anthropic API key. Nothing is
 * added to the bank until you approve it." under its heading, but the key
 * input did not reference it, so a screen reader tabbing into the field heard
 * only the label **Anthropic API key** without the private-key/approval
 * explanation (WCAG 1.3.1/3.3.2). The panel renders once, so a static id is
 * enough; no extra `useId`/`ids` entry is added.
 *
 * This file locks the paragraph id as its first attribute and the input's
 * `aria-describedby="ai-drafts-key-hint"` right after `id={ids.key}` and before
 * `type="password"`, the untouched copy/label/handler/classes, the rest of the
 * panel, the file-wide counts, and that no data path was added.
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
const page = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const HINT_ID = 'ai-drafts-key-hint';
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const HINT_COPY = 'Uses your own Anthropic API key. Nothing is added to the bank until you approve it.';

/** The Anthropic API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = page.indexOf('<input\n            id={ids.key}');
assert.ok(keyStart > 0, 'the Anthropic API key input is rendered');
const keyEnd = page.indexOf('/>', keyStart) + '/>'.length;
const keyInput = page.slice(keyStart, keyEnd);

describe('AiQuestionDrafts: the API key input is described by the panel explanation', () => {
  it('puts aria-describedby="ai-drafts-key-hint" right after id={ids.key}, before type', () => {
    assert.equal(countLiteral(page, 'id={ids.key}'), 1, 'the key input id stays once');
    assert.equal(countLiteral(page, `aria-describedby="${HINT_ID}"`), 1, 'one reference to the panel hint');
    assert.equal(countLiteral(page, '<input'), 1, 'the single key input stays');

    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(keyInput.includes(`aria-describedby="${HINT_ID}"`), 'the input points at the panel explanation');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(`aria-describedby="${HINT_ID}"`),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(`aria-describedby="${HINT_ID}"`) < keyInput.indexOf('type="password"'),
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

describe('AiQuestionDrafts: the explanation paragraph stays as the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(page, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(page, `id="${HINT_ID}"`), 1, 'the hint id is declared once');
    assert.equal(count(page, / id="/g), 1, 'the static id is the only space-prefixed id attribute');
  });

  it('keeps the visible copy untouched', () => {
    assert.ok(page.includes(HINT_COPY), 'the key/approval sentence stays');
  });

  it('keeps the label wired as before', () => {
    assert.ok(
      page.includes(
        '<label htmlFor={ids.key} className="block text-xs font-medium text-foreground">\n            Anthropic API key',
      ),
      'the Anthropic API key label and its htmlFor stay',
    );
  });
});

describe('AiQuestionDrafts: the rest of the panel stays locked', () => {
  it('keeps the trigger, the Kind select and the per-draft decision buttons', () => {
    assert.ok(page.includes('Draft 4 questions'), 'the trigger label stays');
    assert.ok(page.includes('className="btn btn-primary flex items-center justify-center gap-2 disabled:opacity-60"'), 'the trigger classes stay');
    assert.ok(page.includes("onClick={() => void draft()}"), 'the draft handler stays');
    assert.ok(
      page.includes('<label htmlFor={ids.kind} className="block text-xs font-medium text-foreground">\n            Kind'),
      'the Kind label and its htmlFor stay',
    );
    assert.ok(page.includes("onChange={(e) => setKind(e.target.value as QuestionDraftKind)}"), 'the Kind handler stays');
    assert.ok(page.includes("onClick={() => void decide(d, 'approved')}"), 'the approve handler stays');
    assert.ok(page.includes('onClick={() => edit(d)}'), 'the edit handler stays');
    assert.ok(page.includes("onClick={() => void decide(d, 'discarded')}"), 'the discard handler stays');
  });

  it('keeps the section name, test id, live regions and alert', () => {
    assert.ok(page.includes('aria-label="Draft questions with Claude"'), 'the section keeps its name');
    assert.ok(page.includes('data-testid="ai-question-drafts"'), 'the test id stays');
    assert.ok(page.includes("{busy ? 'Drafting questions…' : ''}"), 'the drafting status stays');
    assert.ok(page.includes("{deciding ? 'Saving your decision…' : ''}"), 'the deciding status stays');
    assert.ok(page.includes('<div className="mt-3 space-y-2" aria-live="polite">'), 'the drafts container stays live');
    assert.ok(page.includes('role="alert"'), 'the error alert stays');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(page, /aria-describedby/g), 1, 'only the new hint reference');
    assert.equal(count(page, / id="/g), 1, 'the new static hint id');
    assert.equal(count(page, /ids\.key/g), 2, 'the key id and its label target');
    assert.equal(count(page, /id=\{ids\.key\}/g), 1, 'one API key input');
    assert.equal(count(page, /<input/g), 1, 'the single key input stays');
    assert.equal(count(page, /<select/g), 1, 'the Kind select stays');
    assert.equal(count(page, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(page, /type="submit"/g), 0, 'the panel has no submit button');
    assert.equal(count(page, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(page, /aria-busy/g), 3, 'the trigger, Approve and Discard report busy');
    assert.equal(count(page, /aria-live/g), 3, 'the drafts container and both statuses are live');
    assert.equal(count(page, /disabled=/g), 3, 'the trigger, Approve and Discard stay guarded');
    assert.equal(count(page, /aria-pressed/g), 0, 'no toggle state is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(HINT_ID), false, `${file} gained the drafts hint reference`);
    }
  });
});

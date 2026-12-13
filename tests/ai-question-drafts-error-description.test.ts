/**
 * The failure message of the "Draft questions with Claude" panel is announced
 * together with the Anthropic API key input
 * (`src/components/AiQuestionDrafts.tsx`, used on `/admin/questions`).
 *
 * When drafting fails (empty/invalid key or a server error), the visible
 * paragraph with `role="alert"` is announced once, but a screen reader returning
 * to the key field only hears the static hint `ai-drafts-key-hint`; the error is
 * not associated with the input (WCAG 3.3.1/3.3.3). The error paragraph gets a
 * static id and the input's `aria-describedby` lists it after the hint only
 * while an error is shown, so the hint is always announced and the error
 * follows when present.
 *
 * This file locks the error id as the paragraph's first attribute, the exact
 * conditional `aria-describedby` right after `id={ids.key}` and before
 * `type="password"`, the untouched hint/labels/handlers/buttons/live regions,
 * the file-wide counts, and that no data path was added.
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
const ERROR_ID = 'ai-drafts-error';
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const DESCRIBED_BY = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Anthropic API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = drafts.indexOf('<input\n            id={ids.key}');
assert.ok(keyStart > 0, 'the Anthropic API key input is rendered');
const keyEnd = drafts.indexOf('/>', keyStart) + '/>'.length;
const keyInput = drafts.slice(keyStart, keyEnd);

/** The error paragraph, from its opening `<p` to its closing `</p>`. */
const errorStart = drafts.indexOf(ERROR_PARAGRAPH);
assert.ok(errorStart > 0, 'the error paragraph is rendered');
const errorEnd = drafts.indexOf('</p>', errorStart) + '</p>'.length;
const errorParagraph = drafts.slice(errorStart, errorEnd);

describe('AiQuestionDrafts: the error paragraph gains a stable description id', () => {
  it('declares id="ai-drafts-error" as its first attribute, exactly once', () => {
    assert.equal(countLiteral(drafts, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(drafts, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.ok(
      errorParagraph.startsWith(`<p id="${ERROR_ID}" role="alert"`),
      'the id is the first attribute, before the alert role',
    );
  });

  it('keeps the alert role, classes and visible message', () => {
    assert.ok(errorParagraph.includes('role="alert"'), 'the error is still announced as an alert');
    assert.ok(
      errorParagraph.includes('className="mt-2 text-sm text-red-600 dark:text-red-400"'),
      'the error classes stay',
    );
    assert.ok(errorParagraph.includes('{error}'), 'the error text keeps rendering');
    assert.equal(countLiteral(errorParagraph, 'role="alert"'), 1, 'only one role on the paragraph');
  });

  it('adds no extra roles, live regions or attributes to the paragraph', () => {
    assert.equal(errorParagraph.includes('aria-live'), false, 'the alert role already announces it');
    assert.equal(errorParagraph.includes('aria-atomic'), false, 'no atomic region is introduced');
    assert.equal(errorParagraph.includes('aria-describedby'), false, 'the paragraph describes no input');
  });
});

describe('AiQuestionDrafts: the key input follows the hint and the error', () => {
  it('uses exactly the conditional aria-describedby, once', () => {
    assert.equal(countLiteral(drafts, DESCRIBED_BY), 1, 'one conditional description reference');
    assert.equal(count(drafts, /aria-describedby/g), 1, 'no second description reference');
    assert.ok(keyInput.includes(DESCRIBED_BY), 'the key input points at the hint and error');
  });

  it('keeps the reference right after id={ids.key} and before type', () => {
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(DESCRIBED_BY),
      'the reference follows the input id',
    );
    assert.ok(
      keyInput.indexOf(DESCRIBED_BY) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
    );
  });

  it('lists the hint in both branches and the error only when present', () => {
    const hintBranch = `'${HINT_ID} ${ERROR_ID}'`;
    assert.ok(keyInput.includes(hintBranch), 'the error branch keeps the hint first');
    assert.ok(
      keyInput.includes(`: '${HINT_ID}'}`),
      'the fallback branch announces the hint alone',
    );
    assert.equal(
      keyInput.includes(': undefined') || keyInput.includes(': null'),
      false,
      'the fallback never resolves to an empty description',
    );
  });

  it('adds no invalid state, error message or extra label to the input', () => {
    assert.equal(keyInput.includes('aria-errormessage'), false, 'no aria-errormessage is introduced');
    assert.equal(keyInput.includes('aria-invalid'), false, 'no invalid state is claimed');
    assert.equal(keyInput.includes('aria-labelledby'), false, 'the visible label still names the input');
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
});

describe('AiQuestionDrafts: the hint paragraph stays untouched', () => {
  it('keeps its id as the first attribute and its copy', () => {
    assert.equal(countLiteral(drafts, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(drafts, `id="${HINT_ID}"`), 1, 'the hint id is declared once');
    assert.ok(drafts.includes('Uses your own Anthropic API key.'), 'the own-key sentence stays');
    assert.ok(
      drafts.includes('Nothing is added to the bank until you approve it.'),
      'the approval sentence stays',
    );
  });
});

describe('AiQuestionDrafts: the rest of the panel stays locked', () => {
  it('keeps the heading, both labels and the Kind select', () => {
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

  it('keeps the draft trigger, decision buttons and their guards', () => {
    assert.ok(drafts.includes('onClick={() => void draft()}'), 'the draft handler stays');
    assert.ok(drafts.includes('Draft 4 questions'), 'the draft label stays');
    assert.ok(drafts.includes('disabled={busy}'), 'the trigger stays guarded');
    assert.ok(drafts.includes('aria-busy={busy}'), 'the trigger still reports busy');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'approved')}"), 'Approve stays wired');
    assert.ok(drafts.includes('onClick={() => edit(d)}'), 'Edit first stays wired');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'discarded')}"), 'Discard stays wired');
    assert.ok(drafts.includes('disabled={deciding !== null}'), 'Approve/Discard stay guarded');
  });

  it('keeps the section identity, drafts list and both status lines', () => {
    assert.ok(drafts.includes('data-testid="ai-question-drafts"'), 'the test id stays');
    assert.ok(
      drafts.includes('aria-label="Draft questions with Claude"'),
      'the section keeps its accessible name',
    );
    assert.ok(
      drafts.includes('<div className="mt-3 space-y-2" aria-live="polite">'),
      'the drafts container stays live',
    );
    assert.ok(drafts.includes('No drafts left to review.'), 'the empty state stays');
    assert.ok(
      drafts.includes('<p role="status" aria-live="polite" className="sr-only">\n        {busy ? \'Drafting questions…\' : \'\'}'),
      'the drafting status line stays',
    );
    assert.ok(
      drafts.includes('<p role="status" aria-live="polite" className="sr-only">\n        {deciding ? \'Saving your decision…\' : \'\'}'),
      'the deciding status line stays',
    );
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(drafts, /aria-describedby/g), 1, 'only the conditional hint/error reference');
    assert.equal(countLiteral(drafts, HINT_ID), 3, 'the hint id plus its two conditional branches');
    assert.equal(countLiteral(drafts, ERROR_ID), 2, 'the error id plus its one reference');
    assert.equal(count(drafts, / id="/g), 2, 'the hint and error paragraph ids');
    assert.equal(count(drafts, / id=/g), 4, 'two static ids plus the key and kind input ids');
    assert.equal(count(drafts, /ids\./g), 4, 'two key references plus two kind references');
    assert.equal(count(drafts, /useId/g), 3, 'the component keeps its generated ids');
    assert.equal(count(drafts, /<input/g), 1, 'the key input stays');
    assert.equal(count(drafts, /<select/g), 1, 'the Kind select stays');
    assert.equal(count(drafts, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(drafts, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(drafts, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(drafts, /aria-busy/g), 3, 'the trigger, Approve and Discard report busy');
    assert.equal(count(drafts, /aria-live/g), 3, 'the drafts container and both statuses are live');
    assert.equal(count(drafts, /disabled=/g), 3, 'the trigger, Approve and Discard stay guarded');
    assert.equal(count(drafts, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(drafts, /role="alert"/g), 1, 'the single error alert stays');
    assert.equal(count(drafts, /role="status"/g), 2, 'the drafting and deciding statuses stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(drafts),
      false,
      'the component adds no other data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(ERROR_ID), false, `${file} gained the AI drafts error id`);
    }
  });
});

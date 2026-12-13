/**
 * The "Draft questions with Claude" error line is announced with the
 * **Anthropic API key** input (`src/components/AiQuestionDrafts.tsx`, used on
 * `/admin/questions`).
 *
 * When drafting fails (empty or malformed key, server error), the panel shows a
 * `role="alert"` paragraph under the form. A screen reader user who returns to
 * the key field only heard the panel hint, not the visible error
 * (WCAG 3.3.1/3.3.3). The error paragraph now carries a static
 * `id="ai-drafts-error"` as its first attribute, and the input's
 * `aria-describedby` conditionally appends that id after the always-present
 * `ai-drafts-key-hint`.
 *
 * This file locks the id, the conditional description and its attribute order,
 * the untouched hint/heading/labels/Kind select/Draft trigger/decision buttons/
 * drafts list/statuses/handlers, the file-wide counts, and that no data path was
 * added.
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
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const DESCRIBED_BY = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Anthropic API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = drafts.indexOf('<input\n            id={ids.key}');
assert.ok(keyStart > 0, 'the Anthropic API key input is rendered');
const keyEnd = drafts.indexOf('/>', keyStart) + '/>'.length;
const keyInput = drafts.slice(keyStart, keyEnd);

describe('AiQuestionDrafts: the error line is described by the API key input', () => {
  it('puts id="ai-drafts-error" as the error paragraph first attribute, exactly once', () => {
    assert.equal(countLiteral(drafts, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(drafts, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.ok(drafts.includes('role="alert"'), 'the paragraph keeps its alert role');
    assert.equal(count(drafts, /role="alert"/g), 1, 'there is still one alert line');
  });

  it('appends the error id to aria-describedby only when an error exists', () => {
    assert.equal(countLiteral(drafts, DESCRIBED_BY), 1, 'one conditional description on the key input');
    assert.equal(countLiteral(keyInput, 'aria-describedby'), 1, 'the input has exactly one description');
    assert.ok(
      keyInput.includes(`'${HINT_ID} ${ERROR_ID}'`),
      'the error branch keeps the hint first and appends the error id',
    );
    assert.ok(keyInput.includes(`: '${HINT_ID}'}`), 'the default branch keeps only the hint');
    assert.equal(keyInput.includes('undefined'), false, 'no undefined branch is rendered');
    assert.equal(count(drafts, /aria-errormessage/g), 0, 'no aria-errormessage is introduced');
    assert.equal(count(drafts, /aria-invalid/g), 0, 'no aria-invalid is introduced');
  });

  it('keeps the description between the id and the input type', () => {
    assert.ok(keyInput.includes('id={ids.key}'), 'the input keeps its id');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(DESCRIBED_BY),
      'the reference follows the id',
    );
    assert.ok(
      keyInput.indexOf(DESCRIBED_BY) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
    );
  });

  it('keeps the static ids unique and the error id only on the alert', () => {
    assert.equal(count(drafts, / id="/g), 2, 'the hint paragraph plus the error paragraph');
    assert.equal(count(drafts, /ai-drafts-key-hint/g), 3, 'one hint id and the two conditional branches');
    assert.equal(count(drafts, /ai-drafts-error/g), 2, 'one error id and one conditional reference');
  });
});

describe('AiQuestionDrafts: the hint, heading and fields stay untouched', () => {
  it('keeps the hint paragraph, its copy and id', () => {
    assert.ok(
      drafts.includes(`<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`),
      'the hint paragraph keeps its id as the first attribute',
    );
    assert.ok(drafts.includes('Uses your own Anthropic API key.'), 'the own-key sentence stays');
    assert.ok(
      drafts.includes('Nothing is added to the bank until you approve it.'),
      'the approval sentence stays',
    );
  });

  it('keeps the heading, both labels, the key input and the Kind select', () => {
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

  it('keeps the hint reference and label on the input, without extra wiring', () => {
    assert.equal(keyInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(keyInput.includes('role='), false, 'no role is added');
  });
});

describe('AiQuestionDrafts: the rest of the panel and the flows stay locked', () => {
  it('keeps the draft trigger and the per-draft decision buttons', () => {
    assert.ok(drafts.includes('onClick={() => void draft()}'), 'the draft handler stays');
    assert.ok(drafts.includes('Draft 4 questions'), 'the draft label stays');
    assert.ok(drafts.includes('disabled={busy}') && drafts.includes('aria-busy={busy}'), 'the draft trigger keeps its busy guard');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'approved')}"), 'Approve stays wired');
    assert.ok(drafts.includes('onClick={() => edit(d)}'), 'Edit first stays wired');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'discarded')}"), 'Discard stays wired');
    assert.ok(drafts.includes('disabled={deciding !== null}'), 'Approve/Discard keep their guard');
    assert.ok(drafts.includes('aria-busy={deciding === d}'), 'Approve/Discard keep their busy marker');
  });

  it('keeps the section, drafts live list and both status lines', () => {
    assert.ok(drafts.includes('data-testid="ai-question-drafts"'), 'the test id stays');
    assert.ok(
      drafts.includes('aria-label="Draft questions with Claude"'),
      'the section keeps its accessible name',
    );
    assert.ok(
      drafts.includes('<div className="mt-3 space-y-2" aria-live="polite">'),
      'the drafts container stays live',
    );
    assert.ok(
      drafts.includes('<p role="status" aria-live="polite" className="sr-only">\n        {busy ? \'Drafting questions…\' : \'\'}'),
      'the drafting status line stays',
    );
    assert.ok(
      drafts.includes('<p role="status" aria-live="polite" className="sr-only">\n        {deciding ? \'Saving your decision…\' : \'\'}'),
      'the deciding status line stays',
    );
  });

  it('keeps the handlers and error messages untouched', () => {
    assert.ok(drafts.includes("setError('Enter an Anthropic API key (it starts with sk-ant-).')"), 'the key validation stays');
    assert.ok(drafts.includes("setError(err instanceof Error ? err.message : 'Could not draft questions.')"), 'the draft error stays');
    assert.ok(drafts.includes("setError(err instanceof Error ? err.message : 'Could not save the decision.')"), 'the decision error stays');
    assert.ok(drafts.includes('setError(null);'), 'errors are still cleared by the flows');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(drafts, /aria-describedby/g), 1, 'only the key input reference');
    assert.equal(count(drafts, /id=\{ids\./g), 2, 'the key and kind keep their generated ids');
    assert.equal(count(drafts, /useId/g), 3, 'the two ids plus the import stay');
    assert.equal(count(drafts, / id="/g), 2, 'the hint and error paragraph ids');
    assert.equal(count(drafts, / id=/g), 4, 'the two static ids plus two generated ids');
    assert.equal(count(drafts, /<input/g), 1, 'the single key input stays');
    assert.equal(count(drafts, /<select/g), 1, 'the Kind select stays');
    assert.equal(count(drafts, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(drafts, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(drafts, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(drafts, /aria-busy/g), 3, 'the trigger, Approve and Discard report busy');
    assert.equal(count(drafts, /aria-live/g), 3, 'the drafts container and both statuses are live');
    assert.equal(count(drafts, /disabled=/g), 3, 'the trigger, Approve and Discard stay guarded');
    assert.equal(count(drafts, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(drafts, /role="alert"/g), 1, 'one alert line');
    assert.equal(count(drafts, /role="status"/g), 2, 'the drafting and deciding statuses stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(drafts), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(ERROR_ID), false, `${file} gained the ai drafts error reference`);
    }
  });
});

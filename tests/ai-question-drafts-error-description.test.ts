/**
 * The "Draft questions with Claude" error is announced with the Anthropic API
 * key input (`src/components/AiQuestionDrafts.tsx`, used on
 * `/admin/questions`).
 *
 * When drafting fails (empty/invalid key or a server error), the panel renders
 * a visible `role="alert"` paragraph below the controls. The alert is announced
 * once, but a screen reader returning to the **Anthropic API key** input did not
 * hear that message because the input only referenced the hint paragraph
 * (WCAG 3.3.1/3.3.3). The error paragraph now carries a static id and the input
 * appends it to `aria-describedby` only while an error is present.
 *
 * This file locks the error id as its first attribute, the conditional
 * `aria-describedby` in its original position, the untouched hint paragraph and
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
const drafts = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const HINT_ID = 'ai-drafts-key-hint';
const ERROR_ID = 'ai-drafts-error';
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const KEY_DESCRIPTION = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Anthropic API key input's opening tag, from `<input` to its closing `>`. */
const keyStart = drafts.indexOf('<input\n            id={ids.key}');
assert.ok(keyStart > 0, 'the Anthropic API key input is rendered');
const keyEnd = drafts.indexOf('/>', keyStart) + '/>'.length;
const keyInput = drafts.slice(keyStart, keyEnd);

describe('AiQuestionDrafts: the API key input is described by the error too', () => {
  it('appends the error id conditionally, after the hint, before type', () => {
    assert.equal(countLiteral(drafts, KEY_DESCRIPTION), 1, 'one conditional description reference');
    assert.ok(keyInput.includes(KEY_DESCRIPTION), 'the input references the hint and the error');
    assert.ok(
      keyInput.indexOf('id={ids.key}') < keyInput.indexOf(KEY_DESCRIPTION),
      'the reference follows the input id',
    );
    assert.ok(
      keyInput.indexOf(KEY_DESCRIPTION) < keyInput.indexOf('type="password"'),
      'the reference stays before the input type',
    );
    assert.equal(KEY_DESCRIPTION.includes('undefined'), false, 'the describedby expression never renders "undefined"');
    assert.equal(keyInput.includes('aria-errormessage'), false, 'no aria-errormessage is added');
    assert.equal(count(keyInput, /aria-invalid=/g), 1, 'one invalid marker is added');
    assert.ok(keyInput.includes('aria-invalid={error ? true : undefined}'), 'the invalid marker matches the locked line');
    assert.equal(keyInput.includes('aria-labelledby'), false, 'the label still names the input');
  });

  it('keeps the key input attributes and classes untouched', () => {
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

describe('AiQuestionDrafts: the error paragraph becomes the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(drafts, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(drafts, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.equal(count(drafts, / id="/g), 2, 'the hint and error ids are the only static ids');
  });

  it('keeps the role, classes and rendered message untouched', () => {
    assert.equal(count(drafts, /role="alert"/g), 1, 'the single error alert stays');
    const errorStart = drafts.indexOf(ERROR_PARAGRAPH);
    const errorEnd = drafts.indexOf('</p>', errorStart);
    assert.ok(errorStart > 0 && errorEnd > errorStart, 'the error paragraph stays well formed');
    assert.ok(drafts.slice(errorStart, errorEnd).includes('{error}'), 'the error text still renders');
    assert.ok(drafts.includes('dark:text-red-400'), 'the error color stays');
  });

  it('keeps the hint paragraph as before', () => {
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
  it('keeps the heading, labels, Kind select and handlers', () => {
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
    assert.ok(drafts.includes('onClick={() => void draft()}'), 'the draft handler stays');
    assert.ok(drafts.includes('Draft 4 questions'), 'the draft label stays');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'approved')}"), 'Approve stays wired');
    assert.ok(drafts.includes('onClick={(e) => edit(d, e.currentTarget)}'), 'Edit first stays wired');
    assert.ok(drafts.includes("onClick={() => void decide(d, 'discarded')}"), 'Discard stays wired');
  });

  it('keeps the section, drafts list and live statuses', () => {
    assert.ok(drafts.includes('data-testid="ai-question-drafts"'), 'the test id stays');
    assert.ok(
      drafts.includes('aria-label="Draft questions with Claude"'),
      'the section keeps its accessible name',
    );
    assert.ok(
      drafts.includes('<div ref={draftsRegionRef} tabIndex={-1} className="mt-3 space-y-2 focus:outline-none" aria-live="polite">'),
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
    assert.equal(count(drafts, /aria-describedby/g), 1, 'only the key input references a description');
    assert.equal(countLiteral(drafts, HINT_ID), 3, 'one hint id plus the two conditional branches');
    assert.equal(countLiteral(drafts, ERROR_ID), 2, 'one error id plus one reference');
    assert.equal(count(drafts, / id="/g), 2, 'the static hint and error ids');
    assert.equal(count(drafts, / id=/g), 4, 'two static ids plus the two field ids');
    assert.equal(count(drafts, /id=\{ids\./g), 2, 'the key and kind field ids');
    assert.equal(count(drafts, /useId/g), 3, 'the import plus two field ids');
    assert.equal(count(drafts, /<input/g), 1, 'the key input stays');
    assert.equal(count(drafts, /<select/g), 1, 'the Kind select stays');
    assert.equal(count(drafts, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(drafts, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(drafts, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(drafts, /aria-busy/g), 3, 'the trigger, Approve and Discard report busy');
    assert.equal(count(drafts, /aria-live/g), 3, 'the drafts container and both statuses are live');
    assert.equal(count(drafts, /disabled=/g), 3, 'the trigger, Approve and Discard stay guarded');
    assert.equal(count(drafts, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(drafts, /role="status"/g), 2, 'the drafting and deciding statuses');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(drafts),
      false,
      'the component adds no other data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes(ERROR_ID), false, `${file} gained the AI drafts error reference`);
    }
  });
});

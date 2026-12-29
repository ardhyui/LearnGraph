/**
 * The "Ask an AI tutor" hint is announced with the question input
 * (`src/components/TutorContext.tsx`, used on `/learn/$conceptId`).
 *
 * The panel renders the paragraph "LearnGraph prepares a short brief … nothing
 * is sent from here." under its heading, but the **Your question** input did
 * not reference it, so a screen reader tabbing straight into the input (after
 * **Take the quick quiz** / lesson content) heard only the label **Your question
 * (optional)** without explaining what the panel does or that nothing is sent
 * (WCAG 1.3.1/3.3.2). The paragraph already had `id={ids.hint}` from `useId`,
 * so no new id is needed.
 *
 * This file locks the conditional `aria-describedby` (hint, plus the prepare
 * error when it exists) right after `id={ids.query}` and before
 * `value={query}` on that input, the untouched hint copy, label,
 * limits/handler/placeholder/classes, the rest of the form and copy button, the
 * chat panel (key, checkboxes, rating buttons, status/alert), the file-wide
 * counts, and that no data path was added.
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

const HINT_ID = 'id={ids.hint}';
const HINT_PARAGRAPH = `<p ${HINT_ID} className="mt-1 text-sm text-muted-foreground">`;
const HINT_COPY =
  'LearnGraph prepares a short brief about what you know and where you struggle, for the AI tutor you already use.';

/** The question input's opening tag, from `<input` to its closing `>`. */
const queryStart = tutor.indexOf('<input\n            id={ids.query}');
assert.ok(queryStart > 0, 'the question input is rendered');
const queryEnd = tutor.indexOf('/>', queryStart) + '/>'.length;
const queryInput = tutor.slice(queryStart, queryEnd);
const QUERY_DESCRIPTION =
  'aria-describedby={error ? `${ids.hint} tutor-prepare-error` : ids.hint}';

describe('TutorContext: the question input is described by the panel hint', () => {
  it('puts the conditional hint reference right after id={ids.query}, before value', () => {
    assert.equal(countLiteral(tutor, 'id={ids.query}'), 1, 'the question input id stays once');
    assert.equal(countLiteral(tutor, QUERY_DESCRIPTION), 1, 'one conditional reference to the hint');
    assert.equal(countLiteral(tutor, '<input'), 4, 'the four inputs stay');

    assert.ok(queryInput.includes('id={ids.query}'), 'the input keeps its id');
    assert.ok(queryInput.includes(QUERY_DESCRIPTION), 'the input points at the hint paragraph');
    assert.ok(
      queryInput.indexOf('id={ids.query}') < queryInput.indexOf(QUERY_DESCRIPTION),
      'the reference follows the id',
    );
    assert.ok(
      queryInput.indexOf(QUERY_DESCRIPTION) < queryInput.indexOf('value={query}'),
      'the reference stays before the value binding',
    );
  });

  it('keeps the input attributes and classes untouched', () => {
    assert.ok(queryInput.includes('value={query}'), 'the controlled value stays');
    assert.ok(queryInput.includes('maxLength={1000}'), 'the length limit stays');
    assert.ok(queryInput.includes('onChange={(e) => setQuery(e.target.value)}'), 'the change handler stays');
    assert.ok(
      queryInput.includes('placeholder="e.g. I\'m stuck moving terms to the other side"'),
      'the placeholder stays',
    );
    assert.ok(
      queryInput.includes(
        'className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the input classes stay',
    );
  });

  it('marks the input invalid and adds no label, role or extra wiring', () => {
    assert.ok(queryInput.includes('aria-invalid={error ? true : undefined}'), 'the question input is marked invalid');
    assert.equal(queryInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(queryInput.includes('role='), false, 'no role is added');
  });
});

describe('TutorContext: the hint paragraph stays as the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(tutor, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(tutor, HINT_ID), 1, 'the hint id is declared once, on the paragraph');
    assert.equal(count(tutor, /ids\.hint/g), 3, 'the hint id is declared once and referenced in both branches');
  });

  it('keeps the visible copy untouched', () => {
    assert.ok(tutor.includes(HINT_COPY), 'the first hint sentence stays');
    assert.ok(
      tutor.includes('You see every word before copying it; nothing is sent from here.'),
      'the privacy sentence stays',
    );
    const hintStart = tutor.indexOf(HINT_PARAGRAPH);
    const hintEnd = tutor.indexOf('</p>', hintStart);
    assert.equal(count(tutor.slice(hintStart, hintEnd), /LearnGraph prepares/g), 1, 'the copy appears once');
  });

  it('keeps the label, form and other inputs wired as before', () => {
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
    assert.equal(count(tutor, /aria-describedby/g), 2, 'the question hint plus the key hint reference');
    assert.equal(count(tutor, /ids\.hint/g), 3, 'the hint id and both conditional references');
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
      assert.equal(source(file).includes('ids.hint'), false, `${file} gained the tutor hint reference`);
    }
  });
});

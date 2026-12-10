/**
 * Psychometric score inputs are named by their visible domain label
 * (`/data-entry`).
 *
 * The **Psychometric Scores (Optional) — 39 Domains** section of the learner
 * form rendered one row per domain: a truncated visible name plus a score
 * input. The `<label>` had no `htmlFor` and the input had no `id`, so a screen
 * reader announced every score as an anonymous "spin button" and clicking a
 * domain name did not focus its field (WCAG 1.3.1/4.1.2).
 *
 * This file locks the single templated pair: `htmlFor={`data-entry-
 * psychometric-${domain.id}`}` and `id={`data-entry-psychometric-
 * ${domain.id}`}` render from the same `domains.map` row, so all 39 domains
 * get a unique, matching name without 39 literals or a `useId` call in a loop.
 * It also keeps the number input's value/onChange/limits/classes, the domain
 * name, title and description, the category accordion, the page-wide counts,
 * and confirms no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ID_EXPR = '`data-entry-psychometric-${domain.id}`';
const DESC_EXPR = '`data-entry-psychometric-desc-${domain.id}`';

/** The templated row, from its `{domains.map((domain) => (` to its closing `))}`. */
const ROW_OPEN = '{domains.map((domain) => (';
const rowStart = page.indexOf(ROW_OPEN);
assert.ok(rowStart > 0, 'the per-domain row is rendered from one map');
const rowEnd = page.indexOf('))}', rowStart) + '))}'.length;
const row = page.slice(rowStart, rowEnd);
assert.ok(row.includes('{domain.name}'), 'the row holds the domain label');

/** The first element starting with `prefix`, up to and including `close`. */
const openTag = (prefix: string, close: string) => {
  const start = row.indexOf(prefix);
  assert.ok(start >= 0, `${prefix} is rendered`);
  const end = row.indexOf(close, start);
  assert.ok(end > start, `${prefix} has a closing token`);
  return row.slice(start, end + close.length);
};

// The input's `onChange` contains `=>`, so its tag ends at `/>`, not at `>`.
const LABEL = openTag('<label', '</label>');
const INPUT = openTag('<input', '/>');

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('data-entry psychometric scores: each input is named by its domain label', () => {
  it('puts the templated htmlFor first on the label', () => {
    assert.ok(
      flat(LABEL).startsWith(`<label htmlFor={${ID_EXPR}} className="block text-xs font-medium text-foreground truncate" title={domain.desc}>`),
      'the label starts with the templated htmlFor and keeps its classes/title',
    );
    assert.equal(count(row, /htmlFor=/g), 1, 'one associated label per row');
  });

  it('puts the same templated id first on the number input', () => {
    assert.ok(
      flat(INPUT).startsWith(`<input id={${ID_EXPR}} aria-describedby={${DESC_EXPR}} type="number"`),
      'the input starts with the matching id, then its description, before type',
    );
    assert.equal(count(row, /id=/g), 2, 'the input id plus the description id');
  });

  it('uses the same domain engine for both attributes', () => {
    assert.ok(LABEL.includes('htmlFor={`data-entry-psychometric-${domain.id}`}'), 'label points at the domain id');
    assert.ok(INPUT.includes('id={`data-entry-psychometric-${domain.id}`}'), 'input carries the domain id');
    assert.ok(count(row, /domain\.id/g) >= 2, 'both attributes still derive from domain.id');
  });

  it('renders one template for all domains, not 39 literals', () => {
    assert.equal(count(page, /domains\.map\(\(domain\) => \(/g), 1, 'one row template');
    assert.equal(count(page, /<label htmlFor=\{`data-entry-psychometric-/g), 1, 'one templated label');
    assert.equal(count(page, /id=\{`data-entry-psychometric-\$\{domain\.id\}`/g), 1, 'one templated input id');
    assert.equal(count(page, /data-entry-psychometric-(?!panel-|desc-)[a-z]/g), 0, 'no hard-coded domain ids');
  });
});

describe('data-entry psychometric scores: the field behaviour stays', () => {
  it('keeps the number limits, value and clearing/updating handler', () => {
    assert.ok(INPUT.includes('type="number"'), 'still a number input');
    assert.ok(INPUT.includes('min="0"'), 'minimum stays');
    assert.ok(INPUT.includes('max="100"'), 'maximum stays');
    assert.ok(INPUT.includes("value={psychometricScores[domain.id]?.score ?? ''}"), 'value stays');
    assert.ok(row.includes('const val = e.target.value;'), 'the handler reads the typed value');
    assert.ok(row.includes("if (val === '') {"), 'an empty value still clears the score');
    assert.ok(row.includes('delete newScores[domain.id];'), 'clearing deletes the domain score');
    assert.ok(row.includes('updatePsychometricScore(domain.id, parseInt(val) || 0);'), 'other values still update');
  });

  it('keeps the input classes and placeholder', () => {
    assert.ok(INPUT.includes('className="w-16 form-input text-xs text-center py-1 px-2"'), 'classes untouched');
    assert.ok(INPUT.includes('placeholder="0-100"'), 'placeholder untouched');
  });

  it('keeps the visible domain name, title and description', () => {
    assert.ok(row.includes('{domain.name}'), 'the visible name stays');
    assert.ok(LABEL.includes('title={domain.desc}'), 'the hover title stays');
    assert.ok(
      row.includes(
        '<p id={`data-entry-psychometric-desc-${domain.id}`} className="text-[10px] text-muted-foreground truncate">{domain.desc}</p>',
      ),
      'the description stays, now with the id the input points at',
    );
  });

  it('adds no replaced name or extra control roles', () => {
    assert.equal(count(row, /aria-label=/g), 0, 'no aria-label on the row');
    assert.equal(count(row, /aria-labelledby=/g), 0, 'no aria-labelledby on the row');
    assert.equal(count(row, /role=/g), 0, 'no explicit role on the row');
    assert.equal(count(INPUT, /name=/g), 0, 'no form name added');
    assert.equal(count(INPUT, /tabIndex=/g), 0, 'no tabIndex added');
    assert.equal(count(page, /useId/g), 0, 'the page still uses static ids, not useId');
  });
});

describe('data-entry psychometric scores: the accordion around the row stays', () => {
  it('keeps the category header button wired to expanded state', () => {
    assert.ok(page.includes('onClick={() => toggleCategory(category)}'), 'the header still toggles its category');
    assert.ok(page.includes('aria-expanded={expandedCategories.includes(category)}'), 'the header still announces expansion');
    assert.ok(
      page.includes('focus-visible:outline-2 focus-visible:outline-primary'),
      'the header keeps its focus style',
    );
  });

  it('keeps the animated panel and score count', () => {
    assert.ok(page.includes('<AnimatePresence>'), 'the collapse animation stays');
    assert.ok(page.includes('{expandedCategories.includes(category) && ('), 'the panel still follows the expanded set');
    assert.ok(page.includes('{domains.filter(d => psychometricScores[d.id]).length}/{domains.length}'), 'the per-category count stays');
    assert.ok(page.includes('{Object.keys(psychometricScores).length} score(s) set'), 'the total count stays');
  });
});

describe('data-entry psychometric scores: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /htmlFor=/g), 27, '26 static pairs plus the templated pair');
    assert.equal(count(page, /htmlFor="data-entry-/g), 26, 'static pairs unchanged');
    assert.equal(count(page, /htmlFor=\{`/g), 1, 'one templated htmlFor');
    assert.equal(count(page, /\bid=/g), 38, 'the accordion panel id, the score ids, their descriptions, the mastery scale hints and the prerequisite hint paragraphs');
    assert.equal(count(page, /id="data-entry-/g), 34, 'static ids plus the two prerequisite hint paragraphs');
    assert.equal(count(page, /id=\{`/g), 4, 'the tab panel, the accordion panel, the row and its description');
    assert.equal(count(page, /<input/g), 13, 'no input added');
    assert.equal(count(page, /<label/g), 28, 'no label added');
    assert.equal(count(page, /type="number"/g), 1, 'still one number input');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('data-entry-psychometric-'), false, `${file} gained the score ids`);
    }
  });
});

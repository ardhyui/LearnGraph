/**
 * Each psychometric score input of Data Entry describes itself with the visible
 * domain description (`/data-entry`).
 *
 * The **Psychometric Scores (Optional) — 39 Domains** rows already paired a
 * `<label htmlFor>` with the score `<input id>`, but the small visible
 * `{domain.desc}` line underneath the name had no `id`, so a screen reader
 * skipped it: the input was named but its description was not announced
 * (WCAG 1.3.1/3.3.2). This cycle gives that paragraph a templated `id` from the
 * same `domain.id` and points the input at it with `aria-describedby`, so all
 * 39 rows link name, description and field without 39 literals or a `useId`
 * call inside the loop.
 *
 * This file locks the description id as the first attribute of its paragraph,
 * the matching `aria-describedby` right after the input `id` and before `type`,
 * the untouched label/title/name/description text and field behaviour, the
 * file-wide counts, and that no data path was added.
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

const DESC_EXPR = '`data-entry-psychometric-desc-${domain.id}`';
const DESC_ID = `id={${DESC_EXPR}}`;
const DESCRIBED_BY = `aria-describedby={${DESC_EXPR}}`;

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
const DESCRIPTION = openTag('<p', '</p>');

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('data-entry psychometric scores: the input points at its description', () => {
  it('puts the templated id first on the description paragraph', () => {
    assert.equal(page.split(DESC_ID).length - 1, 1, 'the description id appears exactly once');
    assert.ok(
      flat(DESCRIPTION).startsWith(
        `<p id={${DESC_EXPR}} className="text-[10px] text-muted-foreground truncate">`,
      ),
      'the description starts with its id and keeps its classes',
    );
    assert.ok(DESCRIPTION.includes('{domain.desc}'), 'the description text stays');
  });

  it('puts the matching aria-describedby right after the id and before type', () => {
    assert.equal(page.split(DESCRIBED_BY).length - 1, 1, 'the aria-describedby appears exactly once');
    assert.equal(count(INPUT, /aria-describedby/g), 1, 'the input carries the attribute once');
    const idAt = INPUT.indexOf('id={`data-entry-psychometric-${domain.id}`}');
    const describedAt = INPUT.indexOf(DESCRIBED_BY);
    const typeAt = INPUT.indexOf('type="number"');
    assert.ok(idAt >= 0, 'the input keeps its id');
    assert.ok(describedAt > idAt, 'aria-describedby follows the id');
    assert.ok(typeAt > describedAt, 'aria-describedby sits before type');
    assert.ok(
      flat(INPUT).startsWith(
        `<input id={\`data-entry-psychometric-\${domain.id}\`} aria-describedby={${DESC_EXPR}} type="number"`,
      ),
      'the input opens with id, description, then type',
    );
  });

  it('derives both ends of the pair from the same domain id', () => {
    assert.ok(DESC_ID.includes('psychometric-desc-${domain.id}'), 'the paragraph uses the description template');
    assert.ok(DESCRIBED_BY.includes('psychometric-desc-${domain.id}'), 'the input points at the description template');
    assert.equal(count(row, /domain\.id/g) >= 4, true, 'name, title, description and input derive from domain.id');
  });

  it('renders one template for all domains, not 39 literals', () => {
    assert.equal(count(page, /domains\.map\(\(domain\) => \(/g), 1, 'one row template');
    assert.equal(count(page, /data-entry-psychometric-desc-\$\{domain\.id\}/g), 2, 'one description template used twice');
    assert.equal(count(page, /data-entry-psychometric-desc-(?!\$\{domain\.id\})/g), 0, 'no hard-coded description ids');
  });
});

describe('data-entry psychometric scores: the row keeps its name and behaviour', () => {
  it('keeps the label, htmlFor and hover title', () => {
    assert.ok(
      flat(LABEL).startsWith(
        '<label htmlFor={`data-entry-psychometric-${domain.id}`} className="block text-xs font-medium text-foreground truncate" title={domain.desc}>',
      ),
      'the label pairing and title stay',
    );
    assert.ok(LABEL.includes('title={domain.desc}'), 'the hover title stays');
    assert.ok(LABEL.includes('{domain.name}'), 'the visible name stays');
  });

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

  it('adds no extra control roles or labelling on the row', () => {
    assert.equal(count(row, /aria-label=/g), 0, 'no aria-label on the row');
    assert.equal(count(row, /aria-labelledby=/g), 0, 'no aria-labelledby on the row');
    assert.equal(count(row, /role=/g), 0, 'no explicit role on the row');
    assert.equal(count(INPUT, /name=/g), 0, 'no form name added');
    assert.equal(count(INPUT, /tabIndex=/g), 0, 'no tabIndex added');
    assert.equal(count(page, /useId/g), 0, 'the page still uses static ids, not useId');
  });
});

describe('data-entry psychometric scores: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 4, 'the templated description, the mastery scale hints and the two prerequisite hints');
    assert.equal(count(page, /data-entry-psychometric-desc-\$\{domain\.id\}/g), 2, 'the paragraph and the input use the template');
    assert.equal(count(page, /id=\{`/g), 4, 'the tab panel, the accordion panel, the row and its description');
    assert.equal(count(page, /\bid=/g), 38, 'one extra description id plus the mastery scale hints and the prerequisite hint paragraphs');
    assert.equal(count(page, /htmlFor=/g), 27, 'label pairings unchanged');
    assert.equal(count(page, /<input/g), 13, 'no input added');
    assert.equal(count(page, /<label/g), 28, 'no label added');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('data-entry-psychometric-desc-'), false, `${file} gained the score descriptions`);
    }
  });
});

/**
 * Each domain score slider of `/admin/psychometrics` describes itself with the
 * two visible metadata paragraphs (`src/routes/admin/psychometrics.tsx`).
 *
 * The **Domain Scores by Category** panel already named every `type="range"`
 * slider from `getDomainName(domain)`, but the visible description
 * (`{metadata.description}`) and educational relevance
 * (`{metadata.educationalRelevance}`) paragraphs had no `id` and were not
 * referenced, so a screen reader skipped both (WCAG 1.3.1/3.3.2). This cycle
 * gives those paragraphs templated ids derived from `domain` and points the
 * slider at both with one conditional `aria-describedby`, so all domains are
 * linked without per-domain literals or a `useId` call inside the loop. The
 * attribute is only emitted while `metadata` exists, because both paragraphs
 * are only rendered then (never pointing at missing elements).
 *
 * This file locks the description id as the first attribute of its paragraph,
 * the relevance id as the first attribute of its paragraph, the matching
 * conditional `aria-describedby` right after `aria-label` and before
 * `className`, the untouched name/score/interpretation/accordion and slider
 * behaviour, the file-wide counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const DESC_EXPR = '`psychometrics-score-desc-${domain}`';
const RELEVANCE_EXPR = '`psychometrics-score-relevance-${domain}`';
const DESC_ID = `id={${DESC_EXPR}}`;
const RELEVANCE_ID = `id={${RELEVANCE_EXPR}}`;
const DESCRIBED_BY = `aria-describedby={metadata ? \`psychometrics-score-desc-\${domain} psychometrics-score-relevance-\${domain}\` : undefined}`;

/** The metadata row, from its `{domains.map(domain => {` past `const metadata`. */
const metadataAt = page.indexOf('const metadata = psychometricData.psychometricScores[domain]?.metadata;');
assert.ok(metadataAt > 0, 'the metadata row is rendered');
const rowStart = page.lastIndexOf('{domains.map(domain => {', metadataAt);
assert.ok(rowStart > 0, 'the metadata row starts from one map');
const rowEnd = page.indexOf('})}', rowStart) + '})}'.length;
const row = page.slice(rowStart, rowEnd);
assert.ok(row.includes('{metadata.description}'), 'the row holds the description');
assert.ok(row.includes('{metadata.educationalRelevance}'), 'the row holds the educational relevance');

/** The element beginning with `prefix` and ending at the first `close`. */
const openTag = (prefix: string, close: string, from = 0) => {
  const start = row.indexOf(prefix, from);
  assert.ok(start >= from && start >= 0, `${prefix} is rendered`);
  const end = row.indexOf(close, start);
  assert.ok(end > start, `${prefix} has a closing token`);
  return { text: row.slice(start, end + close.length), start, end };
};

const DESCRIPTION = openTag('<p', '</p>');
const RELEVANCE = openTag('<p', '</p>', DESCRIPTION.end);
// The slider's `onChange` contains `=>`, so its tag ends at `/>`, not at `>`.
const SLIDER = openTag('<input', '/>');

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('admin psychometrics scores: both metadata paragraphs carry a templated id', () => {
  it('puts the description id first on its paragraph', () => {
    assert.equal(page.split(DESC_ID).length - 1, 1, 'the description id appears exactly once');
    assert.ok(
      flat(DESCRIPTION.text).startsWith(
        `<p id={${DESC_EXPR}} className="text-sm text-muted-foreground mt-1">`,
      ),
      'the description starts with its id and keeps its classes',
    );
    assert.ok(DESCRIPTION.text.includes('{metadata.description}'), 'the description text stays');
  });

  it('puts the relevance id first on its paragraph', () => {
    assert.equal(page.split(RELEVANCE_ID).length - 1, 1, 'the relevance id appears exactly once');
    assert.ok(
      flat(RELEVANCE.text).startsWith(
        `<p id={${RELEVANCE_EXPR}} className="text-xs text-pink-600 dark:text-pink-400 mt-2">`,
      ),
      'the relevance starts with its id and keeps its classes',
    );
    assert.ok(RELEVANCE.text.includes('{metadata.educationalRelevance}'), 'the relevance text stays');
  });

  it('derives both ids from the same domain key', () => {
    assert.ok(DESC_ID.includes('score-desc-${domain}'), 'the description uses the domain key');
    assert.ok(RELEVANCE_ID.includes('score-relevance-${domain}'), 'the relevance uses the domain key');
    assert.equal(count(row, /\bdomain\b/g) >= 6, true, 'the row keys ids and behaviour off domain');
  });

  it('renders one template per paragraph, not a literal per domain', () => {
    assert.equal(count(page, /psychometrics-score-desc-\$\{domain\}/g), 2, 'the description template is used by the paragraph and the slider');
    assert.equal(count(page, /psychometrics-score-relevance-\$\{domain\}/g), 2, 'the relevance template is used by the paragraph and the slider');
    assert.equal(count(page, /psychometrics-score-desc-(?!\$\{domain\})/g), 0, 'no hard-coded description ids');
    assert.equal(count(page, /psychometrics-score-relevance-(?!\$\{domain\})/g), 0, 'no hard-coded relevance ids');
  });
});

describe('admin psychometrics scores: the slider describes itself with both paragraphs', () => {
  it('carries one conditional aria-describedby pointing at both templates', () => {
    assert.equal(page.split(DESCRIBED_BY).length - 1, 1, 'the exact conditional attribute appears once');
    assert.equal(count(SLIDER.text, /aria-describedby/g), 1, 'the slider carries the attribute once');
    assert.ok(SLIDER.text.includes(DESCRIBED_BY), 'the slider points at both metadata paragraphs');
  });

  it('places the description right after aria-label and before className', () => {
    const labelAt = SLIDER.text.indexOf('aria-label=');
    const describedAt = SLIDER.text.indexOf('aria-describedby=');
    const classAt = SLIDER.text.indexOf('className=');
    assert.ok(labelAt >= 0, 'the slider keeps its name');
    assert.ok(describedAt > labelAt, 'aria-describedby follows aria-label');
    assert.ok(classAt > describedAt, 'aria-describedby sits before className');
  });

  it('keeps the conditional guard so it never points at absent paragraphs', () => {
    assert.ok(DESCRIBED_BY.includes('metadata ?'), 'the attribute depends on metadata');
    assert.ok(DESCRIBED_BY.endsWith(': undefined}'), 'the attribute is omitted without metadata');
    assert.ok(row.includes('{metadata && ('), 'both paragraphs render only with metadata');
  });
});

describe('admin psychometrics scores: the row keeps its name, score and behaviour', () => {
  it('keeps the slider name and its range behaviour', () => {
    assert.ok(SLIDER.text.includes('type="range"'), 'still a range slider');
    assert.ok(SLIDER.text.includes('min="0"'), 'minimum stays');
    assert.ok(SLIDER.text.includes('max="100"'), 'maximum stays');
    assert.ok(SLIDER.text.includes('value={currentScore}'), 'value binding stays');
    assert.ok(
      SLIDER.text.includes('onChange={(e) => handleScoreChange(domain, parseInt(e.target.value))}'),
      'the integer score handler stays',
    );
    assert.ok(
      SLIDER.text.includes(
        'className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-pink-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the slider styling stays',
    );
  });

  it('keeps the visible domain name, score and both interpretation spans', () => {
    assert.ok(
      row.includes('<span className="font-medium text-foreground">{getDomainName(domain)}</span>'),
      'the visible domain name stays',
    );
    assert.ok(
      row.includes("{editedScores[domain] !== undefined ? editedScores[domain] : '—'}"),
      'the score readout stays',
    );
    assert.ok(
      row.includes('<span className="truncate">{metadata.scoreInterpretation.low}</span>'),
      'the low interpretation stays',
    );
    assert.ok(
      row.includes('<span className="truncate">{metadata.scoreInterpretation.high}</span>'),
      'the high interpretation stays',
    );
  });

  it('keeps the category accordion and its aria-controls', () => {
    assert.ok(
      page.includes('aria-controls={expandedCategories.has(category) ? `psychometrics-category-${index}` : undefined}'),
      'the accordion control stays',
    );
    assert.ok(
      page.includes('<div id={`psychometrics-category-${index}`} className="p-6 space-y-6">'),
      'the accordion panel id stays',
    );
    assert.ok(page.includes('{metadata.educationalRelevance}'), 'the educational relevance stays');
  });

  it('adds no extra roles, names or tab stops beyond the described pair', () => {
    assert.equal(count(SLIDER.text, /aria-labelledby=/g), 0, 'no aria-labelledby is added');
    assert.equal(count(SLIDER.text, /role=/g), 0, 'no role is added');
    assert.equal(count(SLIDER.text, /name=/g), 0, 'no form name is added');
    assert.equal(count(SLIDER.text, /tabIndex=/g), 0, 'no tab order change is added');
    assert.equal(count(row, /aria-label=/g), 1, 'only the slider is named');
    assert.equal(count(row, /aria-describedby=/g), 1, 'only the slider is described');
  });
});

describe('admin psychometrics scores: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 1, 'one templated aria-describedby');
    assert.equal(count(page, /psychometrics-score-desc-\$\{domain\}/g), 2, 'the paragraph and the slider use the description template');
    assert.equal(count(page, /psychometrics-score-relevance-\$\{domain\}/g), 2, 'the paragraph and the slider use the relevance template');
    assert.equal(count(page, /id=\{`/g), 3, 'the accordion panel and the two metadata paragraphs');
    assert.equal(count(page, /\bid=/g), 4, 'the learner select, the panel and the two metadata paragraphs');
    assert.equal(count(page, /<input/g), 1, 'no input is added');
    assert.equal(count(page, /htmlFor=/g), 1, 'the learner select label is unchanged');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /aria-label=/g), 4, 'two banner closes plus the slider and progressbar names');
    assert.equal(count(page, /focus-visible/g), 13, 'the focus styles of the five buttons and the slider');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('psychometrics-score-desc-'), false, `${file} gained the score descriptions`);
      assert.equal(other.includes('psychometrics-score-relevance-'), false, `${file} gained the score relevance`);
    }
  });
});

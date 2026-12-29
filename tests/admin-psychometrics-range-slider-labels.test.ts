/**
 * The domain score slider on `/admin/psychometrics` has an accessible name
 * (`src/routes/admin/psychometrics.tsx`).
 *
 * The **Save Scores** section renders one `<input type="range">` per domain
 * inside `domains.map`. Until the 2026-12-05 cycle it relied on a sibling
 * `<span className="font-medium text-foreground">{getDomainName(domain)}</span>`
 * that is not wired to it (no `<label htmlFor>`, `id` or `aria-label`), so a
 * screen reader announced only "slider" with no domain name (WCAG 4.1.2).
 * The slider now carries exactly one dynamic name:
 *
 *     aria-label={`${getDomainName(domain)} score`}
 *
 * placed between `onChange` and `className`, the house position for input
 * labels (the pattern of PR #297 on `/profile`). This file locks the single
 * range input with its exact expression, the untouched
 * `type`/`min`/`max`/`value`/`onChange`/`className` core, the metadata copy
 * around it, the fact that no `id`, `htmlFor`, `aria-labelledby`, `role`,
 * `name` or `tabIndex` was added, the file-wide counts, and that no data path
 * was added. The two banner-close button names are locked separately by
 * `tests/admin-psychometrics-banner-close-aria.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** Every self-closing `<input … />` tag in the page. */
const inputTags: string[] = [];
{
  let cursor = page.indexOf('<input');
  while (cursor !== -1) {
    const end = page.indexOf('/>', cursor);
    assert.notEqual(end, -1, 'every <input> tag is self-closing');
    inputTags.push(page.slice(cursor, end + 2));
    cursor = page.indexOf('<input', end);
  }
}

const sliders = inputTags.filter((tag) => tag.includes('type="range"'));
assert.equal(sliders.length, 1, 'the page renders exactly one range slider');
const slider = sliders[0];

const NAME = 'aria-label={`${getDomainName(domain)} score`}';

describe('/admin/psychometrics: the domain score slider has an accessible name', () => {
  it('renders exactly one input and it is the score slider', () => {
    assert.equal(inputTags.length, 1, 'the page renders exactly one input');
    assert.equal(sliders.length, 1, 'the input is the range slider');
    assert.equal(count(page, /type="range"/g), 1, 'the file keeps exactly one range slider');
  });

  it('carries exactly one dynamic aria-label naming the domain', () => {
    assert.equal(count(slider, /aria-label=/g), 1, 'the slider carries exactly one aria-label');
    assert.ok(slider.includes(NAME), 'the slider is named from getDomainName(domain)');
    assert.equal(page.split(NAME).length - 1, 1, 'the label expression appears exactly once');
  });

  it('places the label between onChange and className', () => {
    assert.ok(
      slider.indexOf('aria-label=') > slider.indexOf('onChange='),
      'the label comes after the handler',
    );
    assert.ok(
      slider.indexOf('aria-label=') < slider.indexOf('className='),
      'the label comes before the class string',
    );
  });
});

describe('/admin/psychometrics: the slider behaviour stays locked', () => {
  it('keeps the type, range, value, handler and classes', () => {
    assert.ok(slider.includes('type="range"'), 'the type stays');
    assert.ok(slider.includes('min="0"'), 'the 0–100 minimum stays');
    assert.ok(slider.includes('max="100"'), 'the 0–100 maximum stays');
    assert.ok(slider.includes('value={currentScore}'), 'the value binding stays');
    assert.ok(
      slider.includes('onChange={(e) => handleScoreChange(domain, parseInt(e.target.value))}'),
      'the integer score handler stays',
    );
    assert.ok(
      slider.includes(
        'className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-pink-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the slider styling stays',
    );
  });

  it('adds no other naming or wiring attribute to the slider', () => {
    assert.equal(slider.includes('htmlFor='), false, 'no htmlFor is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes(' id='), false, 'no id is added');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
  });

  it('keeps the visible domain name and metadata around the slider', () => {
    assert.ok(
      page.includes('<span className="font-medium text-foreground">{getDomainName(domain)}</span>'),
      'the visible domain name stays',
    );
    assert.ok(
      page.includes(
        '{metadata && (\n                                        <p id={`psychometrics-score-desc-${domain}`} className="text-sm text-muted-foreground mt-1">{metadata.description}</p>',
      ),
      'the description paragraph stays',
    );
    assert.ok(
      page.includes('<span className="truncate">{metadata.scoreInterpretation.low}</span>'),
      'the low interpretation stays',
    );
    assert.ok(
      page.includes('<span className="truncate">{metadata.scoreInterpretation.high}</span>'),
      'the high interpretation stays',
    );
    assert.ok(page.includes('{metadata.educationalRelevance}'), 'the educational relevance stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-label=/g), 4, 'two banner closes plus the slider and progressbar names');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /<input/g), 1, 'the single input stays');
    assert.equal(count(page, /htmlFor/g), 1, 'only the learner select label points at its field');
    assert.equal(count(page, / id=/g), 4, 'the learner select, the score panel and the two metadata paragraphs each carry an id');
    assert.equal(count(page, /type="button"/g), 5, 'five plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('getDomainName'),
        false,
        `${file} gained slider naming`,
      );
    }
  });
});

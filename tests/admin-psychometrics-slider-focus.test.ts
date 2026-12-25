/**
 * The domain score slider on `/admin/psychometrics` shows keyboard focus
 * (`src/routes/admin/psychometrics.tsx`).
 *
 * The **Save Scores** panel renders one `<input type="range">` per domain with
 * `appearance-none`, and `src/styles.css` has no global `input[type=range]`
 * rule, so a keyboard user tabbing from a category header to the slider saw no
 * focus indicator on the track. The slider now ends its exact class string with
 * `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
 * (old classes kept and not reordered). This file locks that class, the
 * untouched `type`/`min`/`max`/`value`/`onChange`/`aria-label`/
 * `aria-describedby` wiring from PR #302/#353, the absence of any other
 * attribute, the file-wide counts, and that no server function, RPC schema or
 * migration was added.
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

const BASE_CLASS = 'flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-pink-500';
const FOCUS_TRIO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

describe('/admin/psychometrics: the score slider shows keyboard focus', () => {
  it('ends its exact class string with the focus trio exactly once', () => {
    assert.ok(
      slider.includes(`className="${BASE_CLASS} ${FOCUS_TRIO}"`),
      'the slider keeps its old classes and appends the focus trio',
    );
    assert.equal(count(slider, /focus-visible/g), 3, 'the slider carries the three focus utilities');
    assert.equal(count(page, new RegExp(FOCUS_TRIO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, 'the trio appears once in the file');
  });

  it('keeps the old classes in their original order', () => {
    assert.ok(slider.includes(`className="${BASE_CLASS} `), 'the base classes stay as a prefix');
    assert.equal(
      slider.indexOf(`className="${BASE_CLASS} `) < slider.indexOf(FOCUS_TRIO),
      true,
      'the focus trio is appended at the end',
    );
  });
});

describe('/admin/psychometrics: the slider behaviour stays locked', () => {
  it('keeps the range, value and handler', () => {
    assert.ok(slider.includes('type="range"'), 'still a range slider');
    assert.ok(slider.includes('min="0"'), 'minimum stays');
    assert.ok(slider.includes('max="100"'), 'maximum stays');
    assert.ok(slider.includes('value={currentScore}'), 'value binding stays');
    assert.ok(
      slider.includes('onChange={(e) => handleScoreChange(domain, parseInt(e.target.value))}'),
      'the integer score handler stays',
    );
  });

  it('keeps the existing accessible name and description', () => {
    assert.ok(
      slider.includes('aria-label={`${getDomainName(domain)} score`}'),
      'the domain name stays',
    );
    assert.ok(
      slider.includes(
        'aria-describedby={metadata ? `psychometrics-score-desc-${domain} psychometrics-score-relevance-${domain}` : undefined}',
      ),
      'the metadata reference stays',
    );
  });

  it('adds no other naming, role or tab-stop attribute', () => {
    assert.equal(slider.includes('htmlFor='), false, 'no htmlFor is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes(' id='), false, 'no id is added');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
    assert.equal(slider.includes('aria-invalid='), false, 'no validity state is added');
  });

  it('keeps the surrounding metadata copy and readout', () => {
    assert.ok(
      page.includes('<span className="font-medium text-foreground">{getDomainName(domain)}</span>'),
      'the visible domain name stays',
    );
    assert.ok(
      page.includes("{editedScores[domain] !== undefined ? editedScores[domain] : '—'}"),
      'the score readout stays',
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
    assert.equal(count(page, /focus-visible/g), 13, 'the five buttons keep their pairs plus the slider trio');
    assert.equal(count(page, /<input/g), 1, 'the single input stays');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /aria-label=/g), 4, 'two banner closes plus the slider and progressbar names');
    assert.equal(count(page, /aria-describedby/g), 1, 'the slider keeps its single description reference');
    assert.equal(count(page, /type="button"/g), 5, 'five plain buttons stay');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_TRIO), false, `${file} gained slider focus styles`);
    }
  });
});

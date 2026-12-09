/**
 * The score and confidence sliders of `/profile` describe themselves with the
 * visible scale ends (`src/routes/profile.tsx`).
 *
 * Each domain row already named its two editable `type="range"` sliders from
 * `aria-label` (2026-12-05 cycle), but the two hint rows that spell out the
 * scale — **Low (0) / Average (50) / High (100)** under the score slider and
 * **Low (0) / Medium (50) / High (100)** under the confidence slider — had no
 * `id` and were not referenced, so a screen reader skipped them (WCAG
 * 1.3.1/3.3.2). This cycle gives each row a `domain.id`-based `id` and points
 * the matching slider at it with `aria-describedby`.
 *
 * This file locks both ids as the first attribute of their hint rows, both
 * matching references right after `aria-label` and before `className`, the
 * untouched scale ends/headings/copy, the sliders'
 * `type`/`min`/`max`/`value`/`onChange`/`aria-label`/`className` core, the
 * subscale slider staying undescribed, the fact that no slider gains an `id` or
 * other naming attribute, the file-wide counts, and that no data path was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** Every self-closing `<input … />` tag, in source order: score, confidence, subscale. */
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
const [scoreSlider, confidenceSlider, subscaleSlider] = inputTags;

const ROW_CLASS = 'flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1';

const SCORE_ID = 'id={`profile-domain-score-hints-${domain.id}`}';
const CONFIDENCE_ID = 'id={`profile-domain-confidence-hints-${domain.id}`}';
const SCORE_DESCRIBED = 'aria-describedby={`profile-domain-score-hints-${domain.id}`}';
const CONFIDENCE_DESCRIBED = 'aria-describedby={`profile-domain-confidence-hints-${domain.id}`}';

/** The hint row whose opening tag carries `idAttribute`, through its closing `</div>`. */
const hintRow = (idAttribute: string) => {
  const start = page.indexOf(`<div ${idAttribute}`);
  assert.notEqual(start, -1, 'the hint row carries its id');
  const end = page.indexOf('</div>', start);
  assert.notEqual(end, -1, 'the hint row closes');
  return page.slice(start, end + '</div>'.length);
};

const scoreHints = hintRow(SCORE_ID);
const confidenceHints = hintRow(CONFIDENCE_ID);

describe('/profile: both scale-hint rows carry a domain-based id', () => {
  it('puts each id first on its row and only once', () => {
    assert.equal(page.split(SCORE_ID).length - 1, 1, 'the score hint id appears exactly once');
    assert.equal(page.split(CONFIDENCE_ID).length - 1, 1, 'the confidence hint id appears exactly once');
    assert.ok(
      scoreHints.startsWith(`<div ${SCORE_ID} className="${ROW_CLASS}">`),
      'the score hint row starts with its id and keeps its classes',
    );
    assert.ok(
      confidenceHints.startsWith(`<div ${CONFIDENCE_ID} className="${ROW_CLASS}">`),
      'the confidence hint row starts with its id and keeps its classes',
    );
  });

  it('keeps both visible scales inside their described rows', () => {
    assert.ok(scoreHints.includes('<span>Low (0)</span>'), 'the score low end stays');
    assert.ok(scoreHints.includes('<span>Average (50)</span>'), 'the score middle stays');
    assert.ok(scoreHints.includes('<span>High (100)</span>'), 'the score high end stays');
    assert.ok(confidenceHints.includes('<span>Low (0)</span>'), 'the confidence low end stays');
    assert.ok(confidenceHints.includes('<span>Medium (50)</span>'), 'the confidence middle stays');
    assert.ok(confidenceHints.includes('<span>High (100)</span>'), 'the confidence high end stays');
  });

  it('uses generated ids from domain.id, not useId', () => {
    assert.equal(scoreHints.includes('useId'), false, 'no useId is introduced for the score row');
    assert.equal(confidenceHints.includes('useId'), false, 'no useId is introduced for the confidence row');
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the score id and its reference only');
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the confidence id and its reference only');
  });
});

describe('/profile: each slider describes itself with its scale ends', () => {
  it('carries exactly one aria-describedby matching its hint row', () => {
    assert.equal(count(scoreSlider, /aria-describedby=/g), 1, 'the score slider carries one reference');
    assert.equal(count(confidenceSlider, /aria-describedby=/g), 1, 'the confidence slider carries one reference');
    assert.ok(scoreSlider.includes(SCORE_DESCRIBED), 'the score slider points at the score hint row');
    assert.ok(confidenceSlider.includes(CONFIDENCE_DESCRIBED), 'the confidence slider points at the confidence hint row');
    assert.equal(page.split(SCORE_DESCRIBED).length - 1, 1, 'the score reference appears exactly once');
    assert.equal(page.split(CONFIDENCE_DESCRIBED).length - 1, 1, 'the confidence reference appears exactly once');
  });

  it('places each description right after aria-label and before className', () => {
    for (const [name, tag] of [
      ['score', scoreSlider],
      ['confidence', confidenceSlider],
    ] as const) {
      const labelAt = tag.indexOf('aria-label=');
      const describedAt = tag.indexOf('aria-describedby=');
      const classAt = tag.indexOf('className=');
      assert.ok(labelAt >= 0, `${name}: the slider keeps its name`);
      assert.ok(describedAt > labelAt, `${name}: aria-describedby follows aria-label`);
      assert.ok(classAt > describedAt, `${name}: aria-describedby sits before className`);
    }
  });
});

describe('/profile: the slider behaviour stays locked', () => {
  it('keeps the name and range behaviour of the score slider', () => {
    assert.ok(scoreSlider.includes('type="range"'), 'the type stays');
    assert.ok(scoreSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(scoreSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(scoreSlider.includes('value={score?.score || 50}'), 'the defaulting value stays');
    assert.ok(
      scoreSlider.includes('onChange={(e) => handleScoreChange(domain.id, parseInt(e.target.value))}'),
      'the score handler stays',
    );
    assert.ok(scoreSlider.includes('aria-label={`${domain.name} score`}'), 'the score name stays');
    assert.ok(
      scoreSlider.includes('className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the blue slider styling stays',
    );
  });

  it('keeps the name and range behaviour of the confidence slider', () => {
    assert.ok(confidenceSlider.includes('type="range"'), 'the type stays');
    assert.ok(confidenceSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(confidenceSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(
      confidenceSlider.includes('value={Math.round((score?.confidence ?? 0.5) * 100)}'),
      'the 0–1 confidence mapped to 0–100 stays',
    );
    assert.ok(
      confidenceSlider.includes(
        'onChange={(e) => handleConfidenceChange(domain.id, parseInt(e.target.value) / 100)}',
      ),
      'the confidence handler stays',
    );
    assert.ok(
      confidenceSlider.includes('aria-label={`Confidence in ${domain.name}`}'),
      'the confidence name stays',
    );
    assert.ok(
      confidenceSlider.includes('className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the amber slider styling stays',
    );
  });

  it('leaves the subscale slider without a described-by reference', () => {
    assert.equal(count(subscaleSlider, /aria-describedby=/g), 0, 'the subscale slider stays undescribed');
    assert.ok(
      subscaleSlider.includes('aria-label={`${subscale.label} in ${domain.name}`}'),
      'the subscale name stays',
    );
  });

  it('adds no other naming or wiring attribute to the sliders', () => {
    for (const tag of inputTags) {
      assert.equal(tag.includes('htmlFor='), false, 'no htmlFor is added');
      assert.equal(tag.includes('aria-labelledby='), false, 'no aria-labelledby is added');
      assert.equal(tag.includes(' id='), false, 'the sliders themselves get no id');
      assert.equal(tag.includes('role='), false, 'no role is added');
      assert.equal(tag.includes('name='), false, 'no name is added');
      assert.equal(tag.includes('tabIndex'), false, 'no tab order change is added');
    }
  });

  it('keeps the visible headings, copy and structure around the sliders', () => {
    assert.ok(page.includes('Your score'), 'the score heading stays');
    assert.ok(page.includes('Where you are on this (0–100)'), 'the score hint stays');
    assert.ok(page.includes('How sure you are'), 'the confidence heading stays');
    assert.ok(page.includes('How sure are you about this score? (0–100)'), 'the confidence hint stays');
    assert.ok(page.includes('Parts'), 'the subscale heading stays');
    assert.ok(page.includes('Breakdown by dimension'), 'the subscale hint stays');
    assert.ok(page.includes('{subscale.description && ('), 'the subscale description stays');
    assert.ok(page.includes('isEditable ? ('), 'the editable branch stays');
    assert.ok(page.includes('DOMAIN_SUBSCALES[domain.id] && ('), 'the subscale gate stays');
    assert.ok(page.includes('{DOMAIN_SUBSCALES[domain.id].map((subscale) => {'), 'the subscale loop stays');
  });
});

describe('/profile: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 2, 'the two new slider descriptions');
    assert.equal(count(page, /\bid=\{/g), 7, 'five old id templates plus the two hint rows');
    assert.equal(count(page, /\bid=/g), 7, 'five old ids plus the two hint rows');
    assert.equal(count(page, /aria-label=/g), 7, 'four old labels plus the three slider names');
    assert.equal(count(page, /<input/g), 3, 'the three range sliders stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three range sliders stay');
    assert.equal(count(page, /htmlFor/g), 1, 'the one old label keeps its htmlFor');
    assert.equal(count(page, /useId/g), 3, 'no useId is added');
    assert.equal(count(page, /focus-visible/g), 51, 'the focus styles are unchanged');
    assert.equal(count(page, /aria-busy/g), 6, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 3, 'the live regions stay');
    assert.equal(count(page, /disabled=/g), 9, 'all guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('profile-domain-score-hints'),
        false,
        `${file} gained the slider hint id`,
      );
    }
  });
});

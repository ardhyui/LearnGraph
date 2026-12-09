/**
 * The score and confidence sliders on `/profile` describe themselves with the
 * visible scale ends.
 *
 * `src/routes/profile.tsx` renders three `type="range"` sliders that already
 * carry an `aria-label`, but the two rows of scale hints under the score and
 * confidence sliders (`Low (0)`/`Average (50)`/`High (100)` and
 * `Low (0)`/`Medium (50)`/`High (100)`) had no `id` and were not referenced, so
 * a screen reader skipped them (WCAG 1.3.1/3.3.2). This cycle gives each
 * wrapping `<div>` an `id` built from `domain.id` and points the matching
 * slider at it with `aria-describedby`, following the `/data-entry` mastery
 * slider pattern (PR #355). The subscale sliders and their descriptions are a
 * separate candidate and stay untouched.
 *
 * This file locks the ids as the first attribute of each hint row, the matching
 * `aria-describedby` right after each slider `aria-label` and before
 * `className`, the untouched slider behaviour, the subscale slider staying
 * without a reference, the sliders gaining no `id`/`aria-labelledby`/`role`/
 * `name`/`tabIndex`, the file-wide counts, and that no data path was added.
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

const SCORE_HINTS_ID = 'id={`profile-domain-score-hints-${domain.id}`}';
const SCORE_DESCRIBED_BY = 'aria-describedby={`profile-domain-score-hints-${domain.id}`}';
const CONFIDENCE_HINTS_ID = 'id={`profile-domain-confidence-hints-${domain.id}`}';
const CONFIDENCE_DESCRIBED_BY = 'aria-describedby={`profile-domain-confidence-hints-${domain.id}`}';

/** Every self-closing `<input … />` tag in the page (three range sliders). */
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

/** A hint row, from its `<div` through the closing after its scale spans. */
const hintRow = (id: string) => {
  const start = page.indexOf(`<div ${id}`);
  assert.notEqual(start, -1, `the hint row carrying ${id} exists`);
  const end = page.indexOf('</div>', start);
  assert.notEqual(end, -1, 'the hint row closes');
  return page.slice(start, end + '</div>'.length);
};

const scoreHints = hintRow(SCORE_HINTS_ID);
const confidenceHints = hintRow(CONFIDENCE_HINTS_ID);

describe('/profile: the score and confidence scale hints carry ids built from the domain', () => {
  it('puts the id first on each hint row and only once', () => {
    assert.equal(page.split(SCORE_HINTS_ID).length - 1, 1, 'the score hint id appears once');
    assert.equal(page.split(CONFIDENCE_HINTS_ID).length - 1, 1, 'the confidence hint id appears once');
    assert.ok(
      scoreHints.startsWith(
        `<div id={\`profile-domain-score-hints-\${domain.id}\`} className="flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1">`,
      ),
      'the score hint row starts with its id and keeps its classes',
    );
    assert.ok(
      confidenceHints.startsWith(
        `<div id={\`profile-domain-confidence-hints-\${domain.id}\`} className="flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1">`,
      ),
      'the confidence hint row starts with its id and keeps its classes',
    );
  });

  it('keeps both visible scale ends inside each described row', () => {
    assert.ok(scoreHints.includes('<span>Low (0)</span>'), 'the score low end stays');
    assert.ok(scoreHints.includes('<span>Average (50)</span>'), 'the score middle end stays');
    assert.ok(scoreHints.includes('<span>High (100)</span>'), 'the score high end stays');
    assert.ok(confidenceHints.includes('<span>Low (0)</span>'), 'the confidence low end stays');
    assert.ok(confidenceHints.includes('<span>Medium (50)</span>'), 'the confidence middle end stays');
    assert.ok(confidenceHints.includes('<span>High (100)</span>'), 'the confidence high end stays');
  });

  it('builds the ids from domain.id instead of a generated id', () => {
    assert.ok(SCORE_HINTS_ID.includes('domain.id'), 'the score hint id follows the domain');
    assert.ok(CONFIDENCE_HINTS_ID.includes('domain.id'), 'the confidence hint id follows the domain');
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the score hint id and its reference only');
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the confidence hint id and its reference only');
  });
});

describe('/profile: each slider describes itself with its scale ends', () => {
  it('carries exactly one aria-describedby matching its hint row', () => {
    assert.equal(count(scoreSlider, /aria-describedby=/g), 1, 'the score slider carries one reference');
    assert.ok(scoreSlider.includes(SCORE_DESCRIBED_BY), 'the score slider points at its hint row');
    assert.equal(count(confidenceSlider, /aria-describedby=/g), 1, 'the confidence slider carries one reference');
    assert.ok(confidenceSlider.includes(CONFIDENCE_DESCRIBED_BY), 'the confidence slider points at its hint row');
    assert.equal(count(page, /aria-describedby=/g), 2, 'only the two new slider references');
  });

  it('places the description right after aria-label and before className', () => {
    const scoreLabelAt = scoreSlider.indexOf('aria-label=');
    const scoreDescribedAt = scoreSlider.indexOf('aria-describedby=');
    const scoreClassAt = scoreSlider.indexOf('className=');
    assert.ok(scoreLabelAt >= 0, 'the score slider keeps its aria-label');
    assert.ok(scoreDescribedAt > scoreLabelAt, 'the score description follows aria-label');
    assert.ok(scoreClassAt > scoreDescribedAt, 'the score description sits before className');

    const confLabelAt = confidenceSlider.indexOf('aria-label=');
    const confDescribedAt = confidenceSlider.indexOf('aria-describedby=');
    const confClassAt = confidenceSlider.indexOf('className=');
    assert.ok(confLabelAt >= 0, 'the confidence slider keeps its aria-label');
    assert.ok(confDescribedAt > confLabelAt, 'the confidence description follows aria-label');
    assert.ok(confClassAt > confDescribedAt, 'the confidence description sits before className');
  });

  it('leaves the subscale slider without a reference', () => {
    assert.equal(subscaleSlider.includes('aria-describedby='), false, 'the subscale slider gains no reference');
    assert.ok(subscaleSlider.includes('aria-label={`${subscale.label} in ${domain.name}`}'), 'the subscale name stays');
  });
});

describe('/profile: the slider behaviour stays locked', () => {
  it('keeps the score slider core and visible name', () => {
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
    assert.ok(scoreSlider.includes('background: `linear-gradient(to right, #3b82f6'), 'the blue fill stays');
  });

  it('keeps the confidence slider core and visible name', () => {
    assert.ok(confidenceSlider.includes('type="range"'), 'the type stays');
    assert.ok(confidenceSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(confidenceSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(
      confidenceSlider.includes('value={Math.round((score?.confidence ?? 0.5) * 100)}'),
      'the 0–1 confidence mapped to 0–100 stays',
    );
    assert.ok(
      confidenceSlider.includes('onChange={(e) => handleConfidenceChange(domain.id, parseInt(e.target.value) / 100)}'),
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
    assert.ok(confidenceSlider.includes('background: `linear-gradient(to right, #f59e0b'), 'the amber fill stays');
  });

  it('keeps the subscale slider core and visible name', () => {
    assert.ok(subscaleSlider.includes('type="range"'), 'the type stays');
    assert.ok(subscaleSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(subscaleSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(subscaleSlider.includes('value={subscaleValue}'), 'the subscale value stays');
    assert.ok(subscaleSlider.includes('const newValue = parseInt(e.target.value);'), 'the handler still parses the raw value');
    assert.ok(subscaleSlider.includes('[subscale.id]: newValue'), 'the handler still writes the subscale entry');
    assert.ok(
      subscaleSlider.includes('className="w-full h-2 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the purple slider styling stays',
    );
    assert.ok(subscaleSlider.includes('background: `linear-gradient(to right, #a855f7'), 'the purple fill stays');
  });

  it('adds no id or other naming attribute to any slider', () => {
    for (const tag of inputTags) {
      assert.equal(tag.includes(' htmlFor='), false, 'no htmlFor is added');
      assert.equal(tag.includes(' id='), false, 'no id is added to a slider');
      assert.equal(tag.includes('aria-labelledby='), false, 'no aria-labelledby is added');
      assert.equal(tag.includes('role='), false, 'no role is added');
      assert.equal(tag.includes('name='), false, 'no name is added');
      assert.equal(tag.includes('tabIndex'), false, 'no tab order change is added');
    }
  });

  it('keeps the visible copy and structure around the sliders', () => {
    assert.ok(page.includes('Your score'), 'the score heading stays');
    assert.ok(page.includes('Where you are on this (0–100)'), 'the score hint stays');
    assert.ok(page.includes('How sure you are'), 'the confidence heading stays');
    assert.ok(page.includes('How sure are you about this score? (0–100)'), 'the confidence hint stays');
    assert.ok(page.includes('Parts'), 'the subscale heading stays');
    assert.ok(page.includes('Breakdown by dimension'), 'the subscale hint stays');
    assert.ok(page.includes('{subscale.description && ('), 'the subscale description stays');
    assert.ok(page.includes('DOMAIN_SUBSCALES[domain.id] && ('), 'the subscale gate stays');
    assert.ok(page.includes('{DOMAIN_SUBSCALES[domain.id].map((subscale) => {'), 'the subscale loop stays');
    assert.ok(page.includes('isEditable ? ('), 'the editable branch stays');
  });
});

describe('/profile: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 2, 'the two slider descriptions');
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the hint id and the slider reference');
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the hint id and the slider reference');
    assert.equal(count(page, /id=\{/g), 9, 'the templated ids including the two hint rows');
    assert.equal(count(page, /id="/g), 7, 'the static ids stay');
    assert.equal(count(page, /aria-label=/g), 7, 'the four old labels plus the three slider names');
    assert.equal(count(page, /<input/g), 3, 'the three inputs stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three range sliders stay');
    assert.equal(count(page, /htmlFor/g), 1, 'the label pairing stays');
    assert.equal(count(page, /useId/g), 3, 'the generated ids stay');
    assert.equal(count(page, /focus-visible/g), 51, 'the focus styles are unchanged');
    assert.equal(count(page, /aria-busy/g), 6, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 3, 'the status regions stay');
    assert.equal(count(page, /disabled=/g), 9, 'the disabled guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = readFileSync(file, 'utf8');
      assert.equal(other.includes('profile-domain-score-hints'), false, `${file} gained the score hint id`);
      assert.equal(other.includes('profile-domain-confidence-hints'), false, `${file} gained the confidence hint id`);
    }
  });
});

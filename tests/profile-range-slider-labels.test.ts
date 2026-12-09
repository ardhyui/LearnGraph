/**
 * The three editable range sliders on `/profile` have accessible names.
 *
 * `src/routes/profile.tsx` renders exactly three `<input type="range">`
 * elements: the domain score slider (blue, only for domains without
 * subscales), the "How sure you are" confidence slider (amber), and the
 * per-subscale sliders inside the "Parts" block (purple). Until the
 * 2026-12-05 cycle they relied on the visible `<span>` text around them, so
 * screen readers announced only "slider 50" with no domain or aspect name.
 * Each input now carries exactly one `aria-label`:
 *
 * - score:      `` aria-label={`${domain.name} score`} ``
 * - confidence: `` aria-label={`Confidence in ${domain.name}`} ``
 * - subscale:   `` aria-label={`${subscale.label} in ${domain.name}`} ``
 *
 * The labels sit between `onChange` and `className`, the house position for
 * input labels. This file locks the three tags with their expressions, the
 * untouched `type`/`min`/`max`/`value`/`onChange`/`className` core, the fact
 * that no `htmlFor`, `aria-labelledby`, `id`, `role` or `name` was added to
 * them, the visible text that stays, the file-wide aria counts, and that no
 * data path was added.
 *
 * The 2026-12-09 cycle (PR after #355) added the allowed exception: the score
 * and confidence sliders may also carry one `aria-describedby` pointing at
 * their visible scale hints, placed after `aria-label` and before `className`.
 * The subscale slider keeps no description, and no slider gains an `id`.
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

/**
 * Every self-closing `<input … />` tag in the page. All three inputs on
 * `/profile` are the range sliders under test, so this doubles as the guard
 * that no fourth input appeared.
 */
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

describe('/profile sliders: the three range inputs have accessible names', () => {
  it('renders exactly three inputs and they are all range sliders', () => {
    assert.equal(inputTags.length, 3, 'the page renders exactly three inputs');
    for (const tag of inputTags) {
      assert.ok(tag.includes('type="range"'), 'the input is a range slider');
    }
    assert.equal(count(page, /type="range"/g), 3, 'the file keeps exactly three range sliders');
  });

  it('names the score slider after the domain', () => {
    assert.equal(
      count(scoreSlider, /aria-label=/g),
      1,
      'the score slider carries exactly one aria-label',
    );
    assert.ok(
      scoreSlider.includes('aria-label={`${domain.name} score`}'),
      'the score slider is named "<domain> score"',
    );
    assert.equal(
      page.split('aria-label={`${domain.name} score`}').length - 1,
      1,
      'the score label expression appears exactly once in the page',
    );
  });

  it('names the confidence slider after the domain', () => {
    assert.equal(
      count(confidenceSlider, /aria-label=/g),
      1,
      'the confidence slider carries exactly one aria-label',
    );
    assert.ok(
      confidenceSlider.includes('aria-label={`Confidence in ${domain.name}`}'),
      'the confidence slider is named "Confidence in <domain>"',
    );
    assert.equal(
      page.split('aria-label={`Confidence in ${domain.name}`}').length - 1,
      1,
      'the confidence label expression appears exactly once in the page',
    );
  });

  it('names each subscale slider after its aspect and domain', () => {
    assert.equal(
      count(subscaleSlider, /aria-label=/g),
      1,
      'the subscale slider carries exactly one aria-label',
    );
    assert.ok(
      subscaleSlider.includes('aria-label={`${subscale.label} in ${domain.name}`}'),
      'the subscale slider is named "<subscale> in <domain>"',
    );
    assert.equal(
      page.split('aria-label={`${subscale.label} in ${domain.name}`}').length - 1,
      1,
      'the subscale label expression appears exactly once in the page',
    );
  });

  it('places each label between onChange and className', () => {
    for (const tag of inputTags) {
      assert.ok(
        tag.indexOf('aria-label=') > tag.indexOf('onChange='),
        'the label comes after the handler',
      );
      assert.ok(
        tag.indexOf('aria-label=') < tag.indexOf('className='),
        'the label comes before the class string',
      );
    }
  });

  it('places any description after the label and before the class string', () => {
    for (const tag of [scoreSlider, confidenceSlider]) {
      const describedAt = tag.indexOf('aria-describedby=');
      assert.ok(describedAt > tag.indexOf('aria-label='), 'the description follows the label');
      assert.ok(describedAt < tag.indexOf('className='), 'the description precedes the class string');
    }
    assert.equal(subscaleSlider.includes('aria-describedby='), false, 'the subscale slider gains no description');
  });
});

describe('/profile sliders: the slider behaviour stays locked', () => {
  it('keeps the type, range and value of the score slider', () => {
    assert.ok(scoreSlider.includes('type="range"'), 'the type stays');
    assert.ok(scoreSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(scoreSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(scoreSlider.includes('value={score?.score || 50}'), 'the defaulting value stays');
    assert.ok(
      scoreSlider.includes('onChange={(e) => handleScoreChange(domain.id, parseInt(e.target.value))}'),
      'the score handler stays',
    );
    assert.ok(
      scoreSlider.includes('className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the blue slider styling stays',
    );
  });

  it('keeps the type, range and value of the confidence slider', () => {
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
      confidenceSlider.includes('className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the amber slider styling stays',
    );
  });

  it('keeps the type, range and value of the subscale slider', () => {
    assert.ok(subscaleSlider.includes('type="range"'), 'the type stays');
    assert.ok(subscaleSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(subscaleSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(subscaleSlider.includes('value={subscaleValue}'), 'the subscale value stays');
    assert.ok(
      subscaleSlider.includes('const newValue = parseInt(e.target.value);'),
      'the handler still parses the raw value',
    );
    assert.ok(
      subscaleSlider.includes('[subscale.id]: newValue'),
      'the handler still writes the subscale entry',
    );
    assert.ok(
      subscaleSlider.includes('const updatedSubscales = {'),
      'the handler still builds the updated subscales object',
    );
    assert.ok(
      subscaleSlider.includes('className="w-full h-2 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the purple slider styling stays',
    );
  });

  it('adds no other naming or wiring attribute to the sliders', () => {
    for (const tag of inputTags) {
      assert.equal(tag.includes('htmlFor='), false, 'no htmlFor is added');
      assert.equal(tag.includes('aria-labelledby='), false, 'no aria-labelledby is added');
      assert.equal(tag.includes(' id='), false, 'no id is added');
      assert.equal(tag.includes('role='), false, 'no role is added');
      assert.equal(tag.includes('name='), false, 'no name is added');
      assert.equal(tag.includes('tabIndex'), false, 'no tab order change is added');
    }
    assert.equal(count(scoreSlider, /aria-describedby=/g), 1, 'only the score slider description is allowed');
    assert.equal(count(confidenceSlider, /aria-describedby=/g), 1, 'only the confidence slider description is allowed');
    assert.equal(count(subscaleSlider, /aria-describedby=/g), 0, 'the subscale slider stays without a description');
    assert.equal(count(page, /aria-labelledby=/g), 3, 'the three old labelledby usages stay');
    assert.equal(count(page, /aria-label=/g), 7, 'four old labels plus the three slider names');
  });

  it('keeps the visible text and structure around the sliders', () => {
    assert.ok(page.includes('Your score'), 'the score heading stays');
    assert.ok(page.includes('Where you are on this (0–100)'), 'the score hint stays');
    assert.ok(page.includes('How sure you are'), 'the confidence heading stays');
    assert.ok(page.includes('How sure are you about this score? (0–100)'), 'the confidence hint stays');
    assert.ok(page.includes('Parts'), 'the subscale heading stays');
    assert.ok(page.includes('Breakdown by dimension'), 'the subscale hint stays');
    assert.ok(page.includes('<span className="text-xs font-medium text-foreground">{subscale.label}</span>'), 'the visible subscale label stays');
    assert.ok(page.includes('{subscale.description && ('), 'the subscale description stays');
    assert.ok(page.includes('Low (0)'), 'the scale labels stay');
    assert.ok(page.includes('Average (50)'), 'the scale labels stay');
    assert.ok(page.includes('High (100)'), 'the scale labels stay');
    assert.ok(page.includes('isEditable ? ('), 'the editable branch stays');
    assert.ok(page.includes('DOMAIN_SUBSCALES[domain.id] && ('), 'the subscale gate stays');
    assert.ok(page.includes('{DOMAIN_SUBSCALES[domain.id].map((subscale) => {'), 'the subscale loop stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(readFileSync(file, 'utf8').includes('aria-label'), false, `${file} gained slider labels`);
    }
  });
});

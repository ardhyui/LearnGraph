/**
 * The score and confidence sliders on `/profile` describe themselves with the
 * visible scale ends.
 *
 * `src/routes/profile.tsx` already named its three range sliders with
 * `aria-label` (2026-12-05 cycle), but the two rows of visible scale hints
 * under the domain score slider (`Low (0)`/`Average (50)`/`High (100)`) and the
 * confidence slider (`Low (0)`/`Medium (50)`/`High (100)`) had no `id` and were
 * not referenced, so a screen reader skipped them (WCAG 1.3.1/3.3.2). This
 * cycle gives each hint row a templated `id` built from `domain.id` (the page
 * renders one pair per domain) and points the matching slider at it with
 * `aria-describedby`, leaving the subscale sliders alone because their
 * `subscale.description` is a separate candidate.
 *
 * This file locks the ids as the first attribute of each hint row, the
 * matching `aria-describedby` right after `aria-label` and before `className`,
 * the untouched headings/scale ends and slider behaviour, the fact that no
 * slider gains an `id`/`aria-labelledby`/`role`/`name`/`tabIndex`, the file-wide
 * counts, and that no data path was added.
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
const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Every self-closing `<input … />` tag in the page, in render order. */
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

const SCORE_HINTS = 'profile-domain-score-hints';
const CONFIDENCE_HINTS = 'profile-domain-confidence-hints';

/** The hint row, from `<div` through its three scale spans and closing tag. */
const hintRow = (id: string) => {
  const start = page.indexOf(`<div id={\`${id}-\${domain.id}\`}`);
  assert.notEqual(start, -1, `the hint row ${id} carries its id`);
  const end = page.indexOf('</div>', start);
  assert.notEqual(end, -1, `the hint row ${id} closes`);
  return page.slice(start, end + '</div>'.length);
};

describe('/profile: the domain score scale hints carry a templated id', () => {
  it('puts the id first on the score hint row and only once', () => {
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the score hint id is used twice');
    const row = hintRow(SCORE_HINTS);
    assert.ok(
      row.startsWith(
        '<div id={`profile-domain-score-hints-${domain.id}`} className="flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1">',
      ),
      'the score hint row starts with its id and keeps its classes',
    );
    assert.ok(row.includes('<span>Low (0)</span>'), 'the low end stays');
    assert.ok(row.includes('<span>Average (50)</span>'), 'the average middle stays');
    assert.ok(row.includes('<span>High (100)</span>'), 'the high end stays');
  });

  it('puts the id first on the confidence hint row and only once', () => {
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the confidence hint id is used twice');
    const row = hintRow(CONFIDENCE_HINTS);
    assert.ok(
      row.startsWith(
        '<div id={`profile-domain-confidence-hints-${domain.id}`} className="flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1">',
      ),
      'the confidence hint row starts with its id and keeps its classes',
    );
    assert.ok(row.includes('<span>Low (0)</span>'), 'the low end stays');
    assert.ok(row.includes('<span>Medium (50)</span>'), 'the medium middle stays');
    assert.ok(row.includes('<span>High (100)</span>'), 'the high end stays');
  });
});

describe('/profile: the score and confidence sliders describe themselves with the scale ends', () => {
  it('points the score slider at the score hint row', () => {
    assert.equal(count(scoreSlider, /aria-describedby=/g), 1, 'the score slider carries one reference');
    assert.ok(
      scoreSlider.includes('aria-describedby={`profile-domain-score-hints-${domain.id}`}'),
      'the score slider points at the score hint row',
    );
    const labelAt = scoreSlider.indexOf('aria-label=');
    const describedAt = scoreSlider.indexOf('aria-describedby=');
    const classAt = scoreSlider.indexOf('className=');
    assert.ok(describedAt > labelAt, 'the description follows aria-label');
    assert.ok(classAt > describedAt, 'the description sits before className');
  });

  it('points the confidence slider at the confidence hint row', () => {
    assert.equal(count(confidenceSlider, /aria-describedby=/g), 1, 'the confidence slider carries one reference');
    assert.ok(
      confidenceSlider.includes('aria-describedby={`profile-domain-confidence-hints-${domain.id}`}'),
      'the confidence slider points at the confidence hint row',
    );
    const labelAt = confidenceSlider.indexOf('aria-label=');
    const describedAt = confidenceSlider.indexOf('aria-describedby=');
    const classAt = confidenceSlider.indexOf('className=');
    assert.ok(describedAt > labelAt, 'the description follows aria-label');
    assert.ok(classAt > describedAt, 'the description sits before className');
  });

  it('points the subscale slider at its description only when one is rendered', () => {
    assert.equal(count(subscaleSlider, /aria-describedby=/g), 1, 'the subscale slider carries one reference');
    assert.ok(
      subscaleSlider.includes(
        'aria-describedby={subscale.description ? `profile-subscale-desc-${domain.id}-${subscale.id}` : undefined}',
      ),
      'the subscale slider points at its description conditionally',
    );
    const labelAt = subscaleSlider.indexOf('aria-label=');
    const describedAt = subscaleSlider.indexOf('aria-describedby=');
    const classAt = subscaleSlider.indexOf('className=');
    assert.ok(describedAt > labelAt, 'the description follows aria-label');
    assert.ok(classAt > describedAt, 'the description sits before className');
  });
});

describe('/profile: the slider behaviour and headings stay locked', () => {
  it('keeps the score slider behaviour', () => {
    assert.ok(scoreSlider.includes('type="range"'), 'the type stays');
    assert.ok(scoreSlider.includes('min="0"'), 'the 0 minimum stays');
    assert.ok(scoreSlider.includes('max="100"'), 'the 100 maximum stays');
    assert.ok(scoreSlider.includes('value={score?.score || 50}'), 'the defaulting value stays');
    assert.ok(
      scoreSlider.includes('onChange={(e) => handleScoreChange(domain.id, parseInt(e.target.value))}'),
      'the score handler stays',
    );
    assert.ok(scoreSlider.includes('aria-label={`${domain.name} score`}'), 'the accessible name stays');
    assert.ok(
      scoreSlider.includes('className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the blue slider styling stays',
    );
  });

  it('keeps the confidence slider behaviour', () => {
    assert.ok(confidenceSlider.includes('type="range"'), 'the type stays');
    assert.ok(confidenceSlider.includes('min="0"'), 'the 0 minimum stays');
    assert.ok(confidenceSlider.includes('max="100"'), 'the 100 maximum stays');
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
    assert.ok(confidenceSlider.includes('aria-label={`Confidence in ${domain.name}`}'), 'the accessible name stays');
    assert.ok(
      confidenceSlider.includes('className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the amber slider styling stays',
    );
  });

  it('keeps the visible headings and hints around the sliders', () => {
    assert.ok(page.includes('Your score'), 'the score heading stays');
    assert.ok(page.includes('Where you are on this (0–100)'), 'the score hint stays');
    assert.ok(page.includes('How sure you are'), 'the confidence heading stays');
    assert.ok(page.includes('How sure are you about this score? (0–100)'), 'the confidence hint stays');
    assert.ok(page.includes('isEditable ? ('), 'the editable branch stays');
    assert.ok(page.includes('DOMAIN_SUBSCALES[domain.id] && ('), 'the subscale gate stays');
  });

  it('adds no other naming or wiring attribute to the sliders', () => {
    for (const [name, tag] of [
      ['score', scoreSlider],
      ['confidence', confidenceSlider],
      ['subscale', subscaleSlider],
    ]) {
      assert.equal(tag.includes(' id='), false, `${name} slider gains no id`);
      assert.equal(tag.includes('aria-labelledby='), false, `${name} slider gains no aria-labelledby`);
      assert.equal(tag.includes('role='), false, `${name} slider gains no role`);
      assert.equal(tag.includes('name='), false, `${name} slider gains no name`);
      assert.equal(tag.includes('tabIndex'), false, `${name} slider gains no tab order change`);
    }
  });

  it('keeps the subscale description and its id', () => {
    assert.ok(flat(subscaleSlider).includes('aria-label={`${subscale.label} in ${domain.name}`}'), 'the subscale label stays');
    assert.ok(page.includes('{subscale.description && ('), 'the subscale description stays');
    assert.ok(
      page.includes(
        '<p id={`profile-subscale-desc-${domain.id}-${subscale.id}`} className="text-[10px] text-muted-foreground -mt-0.5">{subscale.description}</p>',
      ),
      'the description paragraph carries its templated id',
    );
  });
});

describe('/profile: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 3, 'two hint references plus the subscale description');
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the score hint id and the slider reference');
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the confidence hint id and the slider reference');
    assert.equal(count(page, /id=\{`/g), 8, 'the five templated ids, the two hint rows and the subscale description');
    assert.equal(count(page, / id=/g), 8, 'the eight element ids stay expressions');
    assert.equal(count(page, / id="/g), 0, 'no static element id is introduced');
    assert.equal(count(page, /aria-label=/g), 11, 'the accessible names stay, including the four progressbar names');
    assert.equal(count(page, /<input/g), 3, 'the three inputs stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three range sliders stay');
    assert.equal(count(page, /htmlFor/g), 1, 'the learner label pairing stays');
    assert.equal(count(page, /useId/g), 3, 'the three useId calls stay');
    assert.equal(count(page, /focus-visible/g), 60, 'the focus styles grow with the three slider pairs');
    assert.equal(count(page, /aria-busy/g), 6, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 3, 'the status regions stay');
    assert.equal(count(page, /disabled=/g), 9, 'all nine guards stay');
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

/**
 * Subscale descriptions on `/profile` are announced with their slider.
 *
 * `src/routes/profile.tsx` renders the **Parts** block with one range slider
 * per subscale, named by `aria-label={`${subscale.label} in ${domain.name}`}`
 * (2026-12-05 cycle). Each subscale can also show a short description
 * paragraph above its slider, but that paragraph had no `id` and was not
 * referenced, so a screen reader skipped the explanation after the slider's
 * name (WCAG 1.3.1/3.3.2). This cycle gives the paragraph a templated `id`
 * built from `domain.id` and `subscale.id` and points the matching slider at
 * it with `aria-describedby` only when the description is actually rendered,
 * so no dangling reference is produced.
 *
 * This file locks the paragraph id as the first attribute, the conditional
 * `aria-describedby` right after `aria-label` and before `className`, the
 * untouched subscale labels/conditions/slider behaviour, the score and
 * confidence sliders keeping their own scale-end references and gaining no
 * id, the file-wide counts, and that no data path was added.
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

/** The paragraph that renders the subscale description. */
const start = page.indexOf('<p id={`profile-subscale-desc-');
assert.notEqual(start, -1, 'the subscale description paragraph carries its id');
const end = page.indexOf('</p>', start);
assert.notEqual(end, -1, 'the subscale description paragraph closes');
const description = page.slice(start, end + '</p>'.length);

describe('/profile: the subscale description paragraph carries a templated id', () => {
  it('puts the id first, once, and keeps the description copy', () => {
    assert.ok(
      description.startsWith(
        '<p id={`profile-subscale-desc-${domain.id}-${subscale.id}`} className="text-[10px] text-muted-foreground -mt-0.5">{subscale.description}</p>',
      ),
      'the paragraph starts with its id and keeps its classes and text',
    );
    assert.equal(count(description, /profile-subscale-desc-/g), 1, 'the paragraph id is rendered once');
  });

  it('keeps both subscale.description conditions around it', () => {
    assert.ok(page.includes('{subscale.description && ('), 'the paragraph stays gated by a description');
    assert.ok(page.includes('{subscale.description}'), 'the description text stays');
  });
});

describe('/profile: the subscale slider describes itself with the paragraph', () => {
  it('points at the description only when one is rendered', () => {
    assert.equal(count(subscaleSlider, /aria-describedby=/g), 1, 'the slider carries one reference');
    assert.ok(
      subscaleSlider.includes(
        'aria-describedby={subscale.description ? `profile-subscale-desc-${domain.id}-${subscale.id}` : undefined}',
      ),
      'the reference is conditional on the same description',
    );
  });

  it('places the reference after the name and before the class', () => {
    const labelAt = subscaleSlider.indexOf('aria-label=');
    const describedAt = subscaleSlider.indexOf('aria-describedby=');
    const classAt = subscaleSlider.indexOf('className=');
    assert.ok(describedAt > labelAt, 'the description follows aria-label');
    assert.ok(classAt > describedAt, 'the description sits before className');
  });

  it('keeps the subscale slider behaviour and label', () => {
    assert.ok(subscaleSlider.includes('type="range"'), 'the type stays');
    assert.ok(subscaleSlider.includes('min="0"'), 'the 0 minimum stays');
    assert.ok(subscaleSlider.includes('max="100"'), 'the 100 maximum stays');
    assert.ok(subscaleSlider.includes('value={subscaleValue}'), 'the value stays');
    assert.ok(subscaleSlider.includes('onChange={(e) => {'), 'the change handler stays');
    assert.ok(
      flat(subscaleSlider).includes('aria-label={`${subscale.label} in ${domain.name}`}'),
      'the accessible name stays',
    );
    assert.ok(
      subscaleSlider.includes('className="w-full h-2 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the purple slider styling stays',
    );
    assert.ok(
      subscaleSlider.includes('style={{'),
      'the computed background stays',
    );
  });
});

describe('/profile: the score and confidence sliders stay on their own references', () => {
  it('keeps the score slider reference and adds no id', () => {
    assert.ok(
      scoreSlider.includes('aria-describedby={`profile-domain-score-hints-${domain.id}`}'),
      'the score slider keeps its scale-end reference',
    );
    assert.equal(scoreSlider.includes(' id='), false, 'the score slider gains no id');
  });

  it('keeps the confidence slider reference and adds no id', () => {
    assert.ok(
      confidenceSlider.includes('aria-describedby={`profile-domain-confidence-hints-${domain.id}`}'),
      'the confidence slider keeps its scale-end reference',
    );
    assert.equal(confidenceSlider.includes(' id='), false, 'the confidence slider gains no id');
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
});

describe('/profile: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 3, 'the two hint references plus the subscale description');
    assert.equal(count(page, /profile-subscale-desc-/g), 2, 'the paragraph id and the slider reference');
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the score hint id and the slider reference');
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the confidence hint id and the slider reference');
    assert.equal(count(page, /id=\{`/g), 8, 'the five templated ids, the two hint rows and the subscale description');
    assert.equal(count(page, / id=/g), 8, 'the eight element ids stay expressions');
    assert.equal(count(page, / id="/g), 0, 'no static element id is introduced');
    assert.equal(count(page, /aria-label=/g), 7, 'the accessible names stay');
    assert.equal(count(page, /<input/g), 3, 'the three inputs stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three range sliders stay');
    assert.equal(count(page, /htmlFor/g), 1, 'the learner label pairing stays');
    assert.equal(count(page, /useId/g), 3, 'the three useId calls stay');
    assert.equal(count(page, /focus-visible/g), 51, 'the focus styles are unchanged');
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
        readFileSync(file, 'utf8').includes('profile-subscale-desc'),
        false,
        `${file} gained the subscale description id`,
      );
    }
  });
});

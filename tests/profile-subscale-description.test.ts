/**
 * The per-subscale description on `/profile` is announced with the slider it
 * explains.
 *
 * `src/routes/profile.tsx` renders, for every psychometric subscale, a visible
 * description paragraph above the purple range slider. After PR #358 the score
 * and confidence sliders describe themselves with their visible scale ends,
 * but the subscale slider still had no link to the paragraph that explains it,
 * so a screen reader skipped the description (WCAG 1.3.1/3.3.2).
 *
 * This file locks the description `id` as the first attribute of the paragraph,
 * the matching conditional `aria-describedby` right after `aria-label` and
 * before `className` on the subscale slider, the untouched slider behaviour,
 * the fact that the score and confidence sliders keep their own references and
 * that no slider gains a new `id`, the file-wide counts, and that no data path
 * was added.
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

const DESC_ID = 'profile-subscale-desc-${domain.id}-${subscale.id}';
const DESC_PARAGRAPH = `<p id={\`${DESC_ID}\`} className="text-[10px] text-muted-foreground -mt-0.5">{subscale.description}</p>`;
const DESCRIBED_BY = `aria-describedby={subscale.description ? \`${DESC_ID}\` : undefined}`;

describe('/profile: the subscale description carries a templated id', () => {
  it('puts the id first on the description paragraph and only once', () => {
    assert.equal(count(page, /profile-subscale-desc/g), 2, 'the description id is used twice: paragraph and slider');
    assert.equal(page.split(DESC_PARAGRAPH).length - 1, 1, 'the description paragraph matches exactly once');
    assert.ok(page.includes('{subscale.description && ('), 'the paragraph stays gated on a real description');
  });

  it('builds the id from the same domain and subscale as the other wiring', () => {
    assert.ok(DESC_PARAGRAPH.includes('${domain.id}'), 'the id includes the domain');
    assert.ok(DESC_PARAGRAPH.includes('${subscale.id}'), 'the id includes the subscale');
  });
});

describe('/profile: the subscale slider is described by its paragraph', () => {
  it('carries exactly one conditional aria-describedby', () => {
    assert.equal(count(subscaleSlider, /aria-describedby=/g), 1, 'the slider carries the attribute once');
    assert.equal(page.split(DESCRIBED_BY).length - 1, 1, 'the conditional reference matches exactly once');
  });

  it('places the reference right after aria-label and before className', () => {
    const labelAt = subscaleSlider.indexOf('aria-label=');
    const describedAt = subscaleSlider.indexOf('aria-describedby=');
    const classAt = subscaleSlider.indexOf('className=');
    assert.ok(labelAt !== -1, 'the slider keeps its accessible name');
    assert.ok(describedAt > labelAt, 'the description follows aria-label');
    assert.ok(classAt > describedAt, 'the description sits before className');
  });
});

describe('/profile: the subscale slider behaviour stays locked', () => {
  it('keeps the type, range, value and handler', () => {
    assert.ok(subscaleSlider.includes('type="range"'), 'the type stays');
    assert.ok(subscaleSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(subscaleSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(subscaleSlider.includes('value={subscaleValue}'), 'the value stays');
    assert.ok(subscaleSlider.includes('const newValue = parseInt(e.target.value);'), 'the handler still parses the raw value');
    assert.ok(subscaleSlider.includes('[subscale.id]: newValue'), 'the handler still writes the subscale entry');
    assert.ok(subscaleSlider.includes('const updatedSubscales = {'), 'the handler still rebuilds the subscale object');
  });

  it('keeps the accessible name, classes and style', () => {
    assert.ok(subscaleSlider.includes('aria-label={`${subscale.label} in ${domain.name}`}'), 'the accessible name stays');
    assert.ok(
      subscaleSlider.includes('className="w-full h-2 rounded-full cursor-pointer appearance-none bg-secondary'),
      'the purple slider styling stays',
    );
    assert.ok(subscaleSlider.includes('style={{'), 'the gradient style stays');
  });

  it('keeps the visible label and the description gate', () => {
    assert.ok(
      page.includes('<span className="text-xs font-medium text-foreground">{subscale.label}</span>'),
      'the visible subscale label stays',
    );
    assert.ok(page.includes('{DOMAIN_SUBSCALES[domain.id].map((subscale) => {'), 'the subscale loop stays');
    assert.ok(page.includes('{subscale.description && ('), 'the description gate stays');
  });
});

describe('/profile: the score and confidence sliders keep their own references', () => {
  it('leaves the scale-end hint references in place', () => {
    assert.ok(
      scoreSlider.includes('aria-describedby={`profile-domain-score-hints-${domain.id}`}'),
      'the score slider still points at its scale ends',
    );
    assert.ok(
      confidenceSlider.includes('aria-describedby={`profile-domain-confidence-hints-${domain.id}`}'),
      'the confidence slider still points at its scale ends',
    );
  });

  it('adds no id, aria-labelledby, role, name or tab order to any slider', () => {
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
    assert.equal(count(page, /aria-describedby/g), 3, 'two hint references plus the subscale description');
    assert.equal(count(page, /profile-subscale-desc/g), 2, 'the description paragraph id and the slider reference');
    assert.equal(count(page, /profile-domain-score-hints/g), 2, 'the score hint id and the slider reference');
    assert.equal(count(page, /profile-domain-confidence-hints/g), 2, 'the confidence hint id and the slider reference');
    assert.equal(count(page, /id=\{`/g), 8, 'the templated ids stay expressions');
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
        readFileSync(file, 'utf8').includes('profile-subscale-desc'),
        false,
        `${file} gained the subscale description id`,
      );
    }
  });
});

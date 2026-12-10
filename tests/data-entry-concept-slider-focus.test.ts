/**
 * The three concept-form range sliders on `/data-entry` show keyboard focus
 * (`src/routes/data-entry.tsx`).
 *
 * The Create Concept form renders exactly three `<input type="range">`
 * elements: **Difficulty**, **Cognitive Load** and **Abstractness**. They were
 * named through sibling `<label htmlFor>` elements but had no `:focus-visible`
 * style, and `src/styles.css` has no global `input[type=range]` rule, so a
 * keyboard user tabbing from a label to a slider saw no focus indicator. Each
 * slider now ends its exact class string with
 * `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
 * (old classes kept and not reordered). This file locks that class, the
 * untouched `id`/`type`/`min`/`max`/`step`/`value`/`onChange`/label wiring, the
 * absence of any other attribute, the **Mastery Level** slider's own `cn(...)`
 * focus line, the file-wide counts, and that no server function, RPC schema or
 * migration was added.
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
assert.equal(sliders.length, 4, 'the page renders four range sliders');

const sliderWithId = (id: string) => {
  const tag = sliders.find((slider) => slider.includes(`id="${id}"`));
  assert.ok(tag, `the "${id}" slider is rendered`);
  return tag;
};

const difficultySlider = sliderWithId('data-entry-concept-difficulty');
const cognitiveLoadSlider = sliderWithId('data-entry-concept-cognitive-load');
const abstractnessSlider = sliderWithId('data-entry-concept-abstractness');
const masterySlider = sliderWithId('data-entry-state-mastery');

const BASE_CLASS = 'w-full accent-purple-500';
const FOCUS_TRIO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const EXACT_CLASS = `className="${BASE_CLASS} ${FOCUS_TRIO}"`;

const CONCEPT_SLIDERS = [
  ['Difficulty', difficultySlider],
  ['Cognitive Load', cognitiveLoadSlider],
  ['Abstractness', abstractnessSlider],
] as const;

describe('/data-entry concept form: the three sliders show keyboard focus', () => {
  it('ends each exact class string with the focus trio', () => {
    for (const [name, slider] of CONCEPT_SLIDERS) {
      assert.ok(
        slider.includes(EXACT_CLASS),
        `the ${name} slider keeps its old classes and appends the focus trio`,
      );
      assert.equal(
        count(slider, /focus-visible/g),
        3,
        `the ${name} slider carries the three focus utilities`,
      );
    }
  });

  it('keeps the old classes in their original order', () => {
    for (const [, slider] of CONCEPT_SLIDERS) {
      assert.ok(slider.includes(`className="${BASE_CLASS} `), 'the base classes stay as a prefix');
      assert.ok(
        slider.indexOf(`className="${BASE_CLASS} `) < slider.indexOf(FOCUS_TRIO),
        'the focus trio is appended at the end',
      );
    }
  });

  it('applies the focus trio to exactly the three concept sliders and mastery', () => {
    const trio = new RegExp(FOCUS_TRIO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    assert.equal(count(page, trio), 4, 'the trio appears once per concept slider and once on mastery');
    assert.equal(count(masterySlider, trio), 1, 'the mastery slider carries the trio exactly once');
  });

  it('gives the Mastery Level slider its own cn(...) focus line', () => {
    assert.ok(
      masterySlider.includes(
        "'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',",
      ),
      'Mastery Level ends its cn(...) with the focus line',
    );
    assert.equal(count(masterySlider, /focus-visible/g), 3, 'the slider carries the three focus utilities');
    assert.ok(masterySlider.includes('aria-describedby="data-entry-state-mastery-hints"'), 'its description stays');
    assert.ok(masterySlider.includes('className={cn('), 'its cn(...) class stays');
    assert.ok(masterySlider.includes("'w-full',"), 'its base class stays');
  });
});

describe('/data-entry concept form: the slider behaviour stays locked', () => {
  it('keeps the Difficulty range, value and handler', () => {
    assert.ok(difficultySlider.includes('type="range"'), 'the type stays');
    assert.ok(difficultySlider.includes('min="1"'), 'the 1–10 minimum stays');
    assert.ok(difficultySlider.includes('max="10"'), 'the 1–10 maximum stays');
    assert.ok(difficultySlider.includes('value={conceptForm.difficulty}'), 'the value stays');
    assert.ok(
      difficultySlider.includes(
        'setConceptForm({ ...conceptForm, difficulty: parseInt(e.target.value) })',
      ),
      'the integer handler stays',
    );
    assert.equal(difficultySlider.includes('step='), false, 'Difficulty keeps its default step');
  });

  it('keeps the Cognitive Load range, value and handler', () => {
    assert.ok(cognitiveLoadSlider.includes('type="range"'), 'the type stays');
    assert.ok(cognitiveLoadSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(cognitiveLoadSlider.includes('max="1"'), 'the maximum stays');
    assert.ok(cognitiveLoadSlider.includes('step="0.1"'), 'the 0.1 step stays');
    assert.ok(
      cognitiveLoadSlider.includes('value={conceptForm.cognitiveLoad}'),
      'the value stays',
    );
    assert.ok(
      cognitiveLoadSlider.includes(
        'setConceptForm({ ...conceptForm, cognitiveLoad: parseFloat(e.target.value) })',
      ),
      'the float handler stays',
    );
  });

  it('keeps the Abstractness range, value and handler', () => {
    assert.ok(abstractnessSlider.includes('type="range"'), 'the type stays');
    assert.ok(abstractnessSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(abstractnessSlider.includes('max="1"'), 'the maximum stays');
    assert.ok(abstractnessSlider.includes('step="0.1"'), 'the 0.1 step stays');
    assert.ok(
      abstractnessSlider.includes('value={conceptForm.abstractness}'),
      'the value stays',
    );
    assert.ok(
      abstractnessSlider.includes(
        'setConceptForm({ ...conceptForm, abstractness: parseFloat(e.target.value) })',
      ),
      'the float handler stays',
    );
  });

  it('keeps the sibling labels bound to each slider', () => {
    assert.ok(
      page.includes('<label htmlFor="data-entry-concept-difficulty" className="form-label">'),
      'the Difficulty label stays bound',
    );
    assert.ok(
      page.includes('<label htmlFor="data-entry-concept-cognitive-load" className="form-label">'),
      'the Cognitive Load label stays bound',
    );
    assert.ok(
      page.includes('<label htmlFor="data-entry-concept-abstractness" className="form-label">'),
      'the Abstractness label stays bound',
    );
  });

  it('keeps the visible labels and values', () => {
    assert.ok(page.includes('Difficulty (1-10):'), 'the Difficulty text stays');
    assert.ok(
      page.includes('{conceptForm.difficulty}</span>'),
      'the visible Difficulty value stays',
    );
    assert.ok(page.includes('Cognitive Load:'), 'the Cognitive Load text stays');
    assert.ok(
      page.includes('{conceptForm.cognitiveLoad.toFixed(1)}'),
      'the visible load value stays',
    );
    assert.ok(page.includes('Abstractness:'), 'the Abstractness text stays');
    assert.ok(
      page.includes('{conceptForm.abstractness.toFixed(1)}'),
      'the visible abstractness value stays',
    );
  });

  it('adds no other naming, role or tab-stop attribute', () => {
    for (const [name, tag] of CONCEPT_SLIDERS) {
      assert.equal(tag.includes('htmlFor='), false, `${name}: no htmlFor is added`);
      assert.equal(tag.includes('aria-label='), false, `${name}: no aria-label is added`);
      assert.equal(tag.includes('aria-labelledby='), false, `${name}: no aria-labelledby is added`);
      assert.equal(tag.includes('aria-describedby='), false, `${name}: no description reference is added`);
      assert.equal(tag.includes('role='), false, `${name}: no role is added`);
      assert.equal(tag.includes('name='), false, `${name}: no name is added`);
      assert.equal(tag.includes('tabIndex'), false, `${name}: no tab order change is added`);
    }
  });
});

describe('/data-entry concept form: counts and no new data path', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 44, 'the buttons, motion buttons, graph link, three slider trios and mastery focus line stay');
    assert.equal(count(page, /<input/g), 13, 'the thirteen inputs stay');
    assert.equal(count(page, /type="range"/g), 4, 'the four sliders stay');
    assert.equal(count(page, /htmlFor/g), 27, 'the label bindings stay');
    assert.equal(count(page, /aria-label=/g), 5, 'the existing names stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_TRIO), false, `${file} gained slider focus styles`);
    }
  });
});

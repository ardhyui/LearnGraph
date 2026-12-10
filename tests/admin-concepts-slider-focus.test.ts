/**
 * The three concept-form range sliders on `/admin/concepts` show keyboard focus
 * (`src/routes/admin/concepts.tsx`).
 *
 * The Create/Update Concept form renders exactly three `<input type="range">`
 * elements in the `grid grid-cols-3` block: **Difficulty**, **Cognitive Load**
 * and **Abstractness**. They carried `aria-label`s from PR #298 but no
 * `:focus-visible` style, and `src/styles.css` has no global
 * `input[type=range]` rule, so a keyboard user tabbing from a label to a slider
 * saw no focus indicator. Each slider now ends its exact class string with
 * `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
 * (old classes kept and not reordered). This file locks that class, the
 * untouched `type`/`min`/`max`/`value`/`onChange`/`aria-label` wiring, the
 * absence of any other attribute, the file-wide counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'concepts.tsx');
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
assert.equal(sliders.length, 3, 'the page renders exactly three range sliders');
const [difficultySlider, cognitiveLoadSlider, abstractnessSlider] = sliders;

const BASE_CLASS = 'w-full accent-emerald-500';
const FOCUS_TRIO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const EXACT_CLASS = `className="${BASE_CLASS} ${FOCUS_TRIO}"`;

describe('/admin/concepts: the three form sliders show keyboard focus', () => {
  it('ends each exact class string with the focus trio', () => {
    for (const [name, slider] of [
      ['Difficulty', difficultySlider],
      ['Cognitive Load', cognitiveLoadSlider],
      ['Abstractness', abstractnessSlider],
    ] as const) {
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
    for (const slider of sliders) {
      assert.ok(slider.includes(`className="${BASE_CLASS} `), 'the base classes stay as a prefix');
      assert.ok(
        slider.indexOf(`className="${BASE_CLASS} `) < slider.indexOf(FOCUS_TRIO),
        'the focus trio is appended at the end',
      );
    }
  });

  it('applies the focus trio to exactly the three sliders', () => {
    assert.equal(
      count(page, new RegExp(FOCUS_TRIO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')),
      3,
      'the trio appears once per slider and nowhere else',
    );
  });
});

describe('/admin/concepts: the slider behaviour stays locked', () => {
  it('keeps the Difficulty range, value and handler', () => {
    assert.ok(difficultySlider.includes('type="range"'), 'the type stays');
    assert.ok(difficultySlider.includes('min="1"'), 'the 1–10 minimum stays');
    assert.ok(difficultySlider.includes('max="10"'), 'the 1–10 maximum stays');
    assert.ok(difficultySlider.includes('value={formData.difficulty}'), 'the value stays');
    assert.ok(
      difficultySlider.includes(
        'setFormData({ ...formData, difficulty: parseInt(e.target.value) })',
      ),
      'the integer handler stays',
    );
  });

  it('keeps the Cognitive Load range, value and handler', () => {
    assert.ok(cognitiveLoadSlider.includes('type="range"'), 'the type stays');
    assert.ok(cognitiveLoadSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(cognitiveLoadSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(
      cognitiveLoadSlider.includes('value={formData.cognitiveLoad * 100}'),
      'the 0–1 load mapped to 0–100 stays',
    );
    assert.ok(
      cognitiveLoadSlider.includes(
        'setFormData({ ...formData, cognitiveLoad: parseInt(e.target.value) / 100 })',
      ),
      'the divide-by-100 handler stays',
    );
  });

  it('keeps the Abstractness range, value and handler', () => {
    assert.ok(abstractnessSlider.includes('type="range"'), 'the type stays');
    assert.ok(abstractnessSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(abstractnessSlider.includes('max="100"'), 'the maximum stays');
    assert.ok(
      abstractnessSlider.includes('value={formData.abstractness * 100}'),
      'the 0–1 abstractness mapped to 0–100 stays',
    );
    assert.ok(
      abstractnessSlider.includes(
        'setFormData({ ...formData, abstractness: parseInt(e.target.value) / 100 })',
      ),
      'the divide-by-100 handler stays',
    );
  });

  it('keeps the existing accessible names', () => {
    assert.ok(
      difficultySlider.includes('aria-label="Difficulty (1-10)"'),
      'the Difficulty name stays',
    );
    assert.ok(
      cognitiveLoadSlider.includes('aria-label="Cognitive load"'),
      'the Cognitive Load name stays',
    );
    assert.ok(
      abstractnessSlider.includes('aria-label="Abstractness"'),
      'the Abstractness name stays',
    );
  });

  it('adds no other naming, role or tab-stop attribute', () => {
    for (const tag of sliders) {
      assert.equal(tag.includes('htmlFor='), false, 'no htmlFor is added');
      assert.equal(tag.includes('aria-labelledby='), false, 'no aria-labelledby is added');
      assert.equal(tag.includes(' id='), false, 'no id is added');
      assert.equal(tag.includes('role='), false, 'no role is added');
      assert.equal(tag.includes('name='), false, 'no name is added');
      assert.equal(tag.includes('tabIndex'), false, 'no tab order change is added');
      assert.equal(tag.includes('aria-describedby='), false, 'no description reference is added');
    }
  });

  it('keeps the visible labels and the form structure around the sliders', () => {
    assert.ok(page.includes("Difficulty (1-10):{' '}"), 'the visible Difficulty label stays');
    assert.ok(page.includes('Cognitive Load:{\' \'}'), 'the visible Cognitive Load label stays');
    assert.ok(page.includes('{formData.cognitiveLoad.toFixed(2)}'), 'the visible load value stays');
    assert.ok(page.includes('Abstractness:{\' \'}'), 'the visible Abstractness label stays');
    assert.ok(
      page.includes('{formData.abstractness.toFixed(2)}'),
      'the visible abstractness value stays',
    );
    assert.ok(page.includes('<div className="grid grid-cols-3 gap-4">'), 'the slider grid stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 25, 'the eight buttons keep their pairs plus the three slider trios');
    assert.equal(count(page, /<input/g), 7, 'the seven inputs stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three sliders stay');
    assert.equal(count(page, /aria-label=/g), 7, 'the four icon-only buttons plus the three slider names stay');
    assert.equal(count(page, /<button/g), 8, 'the eight buttons stay');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button stays');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'the id, save and delete guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_TRIO), false, `${file} gained slider focus styles`);
    }
  });
});

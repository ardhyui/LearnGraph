/**
 * The three concept-form range sliders on `/data-entry` show keyboard focus
 * (`src/routes/data-entry.tsx`).
 *
 * The Create Concept form renders exactly three `<input type="range">`
 * elements: **Difficulty**, **Cognitive Load** and **Abstractness**. Each was
 * named by a sibling `<label htmlFor>` but ended at `w-full accent-purple-500`
 * with no `:focus-visible` style, and `src/styles.css` has no global
 * `input[type=range]` rule, so a keyboard user tabbing from a label to a slider
 * saw no focus indicator. Each slider now ends its exact class string with
 * `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
 * (old classes kept and not reordered). This file locks that class, the
 * untouched `id`/`type`/`min`/`max`/`step`/`value`/`onChange` wiring and labels,
 * the absence of any other attribute, that the **Mastery Level** slider and the
 * `/admin/states` slider were not touched, the file-wide counts, and that no
 * server function, RPC schema or migration was added.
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
const conceptSliders = sliders.filter((tag) => tag.includes('id="data-entry-concept-'));
assert.equal(sliders.length, 4, 'the page renders four range sliders');
assert.equal(conceptSliders.length, 3, 'three of them belong to the concept form');
const [difficultySlider, cognitiveLoadSlider, abstractnessSlider] = conceptSliders;

const BASE_CLASS = 'w-full accent-purple-500';
const FOCUS_TRIO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const EXACT_CLASS = `className="${BASE_CLASS} ${FOCUS_TRIO}"`;

describe('/data-entry: the three concept sliders show keyboard focus', () => {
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
    for (const slider of conceptSliders) {
      assert.ok(slider.includes(`className="${BASE_CLASS} `), 'the base classes stay as a prefix');
      assert.ok(
        slider.indexOf(`className="${BASE_CLASS} `) < slider.indexOf(FOCUS_TRIO),
        'the focus trio is appended at the end',
      );
    }
  });

  it('applies the focus trio to exactly the three concept sliders', () => {
    assert.equal(
      count(page, new RegExp(FOCUS_TRIO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')),
      3,
      'the trio appears once per concept slider and nowhere else',
    );
  });
});

describe('/data-entry: the concept slider behaviour stays locked', () => {
  it('keeps the Difficulty id, range, value and handler', () => {
    assert.ok(difficultySlider.includes('id="data-entry-concept-difficulty"'), 'the id stays');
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
  });

  it('keeps the Cognitive Load id, range, value and handler', () => {
    assert.ok(
      cognitiveLoadSlider.includes('id="data-entry-concept-cognitive-load"'),
      'the id stays',
    );
    assert.ok(cognitiveLoadSlider.includes('type="range"'), 'the type stays');
    assert.ok(cognitiveLoadSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(cognitiveLoadSlider.includes('max="1"'), 'the 0–1 maximum stays');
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

  it('keeps the Abstractness id, range, value and handler', () => {
    assert.ok(
      abstractnessSlider.includes('id="data-entry-concept-abstractness"'),
      'the id stays',
    );
    assert.ok(abstractnessSlider.includes('type="range"'), 'the type stays');
    assert.ok(abstractnessSlider.includes('min="0"'), 'the minimum stays');
    assert.ok(abstractnessSlider.includes('max="1"'), 'the 0–1 maximum stays');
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

  it('keeps the sibling labels that name each slider', () => {
    assert.ok(
      page.includes('<label htmlFor="data-entry-concept-difficulty" className="form-label">'),
      'the Difficulty label stays',
    );
    assert.ok(
      page.includes('<label htmlFor="data-entry-concept-cognitive-load" className="form-label">'),
      'the Cognitive Load label stays',
    );
    assert.ok(
      page.includes('<label htmlFor="data-entry-concept-abstractness" className="form-label">'),
      'the Abstractness label stays',
    );
    assert.ok(page.includes('Difficulty (1-10):'), 'the visible Difficulty text stays');
    assert.ok(page.includes('Cognitive Load:'), 'the visible Cognitive Load text stays');
    assert.ok(page.includes('Abstractness:'), 'the visible Abstractness text stays');
    assert.ok(
      page.includes('{conceptForm.cognitiveLoad.toFixed(1)}'),
      'the visible load value stays',
    );
    assert.ok(
      page.includes('{conceptForm.abstractness.toFixed(1)}'),
      'the visible abstractness value stays',
    );
  });

  it('adds no other attribute to the concept sliders', () => {
    for (const tag of conceptSliders) {
      assert.equal(tag.includes('aria-label='), false, 'no aria-label is added');
      assert.equal(tag.includes('aria-labelledby='), false, 'no aria-labelledby is added');
      assert.equal(tag.includes('aria-describedby='), false, 'no description reference is added');
      assert.equal(tag.includes('role='), false, 'no role is added');
      assert.equal(tag.includes('name='), false, 'no name is added');
      assert.equal(tag.includes('tabIndex'), false, 'no tab order change is added');
    }
  });

  it('leaves the Mastery Level slider untouched', () => {
    const mastery = sliders.find((tag) => tag.includes('id="data-entry-state-mastery"'));
    assert.ok(mastery, 'the Mastery Level slider still exists');
    assert.equal(mastery.includes(FOCUS_TRIO), false, 'the state slider gains no focus trio');
    assert.ok(mastery.includes('className={cn('), 'the state slider keeps its cn() class');
    assert.ok(
      mastery.includes('aria-describedby="data-entry-state-mastery-hints"'),
      'the state slider keeps its description reference',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(
      count(page, /focus-visible/g),
      41,
      'the 32 existing classes plus the three slider trios',
    );
    assert.equal(count(page, /<input/g), 13, 'the thirteen inputs stay');
    assert.equal(count(page, /type="range"/g), 4, 'the four sliders stay');
    assert.equal(count(page, /htmlFor/g), 27, 'the labels stay');
    assert.equal(count(page, /aria-label=/g), 5, 'the existing names stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_TRIO), false, `${file} gained slider focus styles`);
    }
  });
});

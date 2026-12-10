/**
 * The Mastery Level slider of the knowledge-state form on `/data-entry` shows
 * keyboard focus (`src/routes/data-entry.tsx`).
 *
 * The **Create Knowledge State** form renders exactly one `<input
 * type="range">` for **Mastery Level**. It was already named through
 * `<label htmlFor="data-entry-state-mastery">` and described from
 * `aria-describedby="data-entry-state-mastery-hints"`, but its class used only
 * `cn('w-full', …accent…)`, and `src/styles.css` has no global
 * `input[type=range]` rule, so a keyboard user tabbing from the label to the
 * slider saw no focus indicator. The slider's `cn(...)` now ends with the
 * `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
 * line (colour branches kept and not reordered). This file locks the focus
 * line as the last `cn(...)` argument, the untouched
 * `id`/`aria-describedby`/`type`/`min`/`max`/`value`/`onChange` wiring, the
 * three colour branches, the absence of any other attribute, the visible
 * label/percentage/status word/scale ends, the three concept sliders, the
 * file-wide counts, and that no server function, RPC schema or migration was
 * added.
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

const FOCUS_LINE = "'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',";
const FOCUS_TRIO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

const sliderStart = page.indexOf('id="data-entry-state-mastery"');
assert.notEqual(sliderStart, -1, 'the knowledge-state slider carries its id');
const inputStart = page.lastIndexOf('<input', sliderStart);
assert.notEqual(inputStart, -1, 'the slider is an input');
const sliderEnd = page.indexOf('/>', sliderStart);
assert.notEqual(sliderEnd, -1, 'the input is self-closing');
const slider = page.slice(inputStart, sliderEnd + 2);
assert.ok(slider.includes('type="range"'), 'the input is the mastery slider');

describe('/data-entry knowledge state: the mastery slider shows keyboard focus', () => {
  it('adds the focus line exactly once as the last cn(...) argument', () => {
    assert.equal(count(slider, /focus-visible/g), 3, 'the slider carries the three focus utilities');
    assert.ok(slider.includes(FOCUS_LINE), 'the focus trio is its own class string with a trailing comma');

    const cnStart = slider.indexOf('className={cn(');
    const cnEnd = slider.indexOf(')}', cnStart);
    assert.notEqual(cnStart, -1, 'the class stays in a cn(...) call');
    assert.notEqual(cnEnd, -1, 'the cn(...) call closes');
    const args = slider.slice(cnStart + 'className={cn('.length, cnEnd);
    const trimmed = args.trimEnd();
    assert.ok(trimmed.endsWith(FOCUS_LINE), 'the focus line is the final argument after the conditionals');
    assert.ok(
      trimmed.indexOf('accent-emerald-500') < trimmed.indexOf(FOCUS_LINE),
      'the focus line comes after the mastered colour branch',
    );
  });

  it('keeps the base class and the three colour branches in order', () => {
    assert.ok(slider.includes("'w-full',"), 'the shared width class stays');
    assert.ok(slider.includes("stateForm.mastery >= 80 ? 'accent-emerald-500' :"), 'the mastered colour branch stays');
    assert.ok(
      slider.includes("stateForm.mastery >= 40 ? 'accent-amber-500' : 'accent-red-500',"),
      'the partial/gap branches stay and the last one is comma-terminated',
    );
  });

  it('keeps the slider wiring and semantics untouched', () => {
    assert.ok(slider.includes('id="data-entry-state-mastery"'), 'the id stays');
    assert.ok(
      slider.includes('aria-describedby="data-entry-state-mastery-hints"'),
      'the description reference stays',
    );
    assert.ok(slider.includes('type="range"'), 'the type stays');
    assert.ok(slider.includes('min="0"'), 'the 0 minimum stays');
    assert.ok(slider.includes('max="100"'), 'the 100 maximum stays');
    assert.ok(slider.includes('value={stateForm.mastery}'), 'the value binding stays');
    assert.ok(
      slider.includes('onChange={(e) => setStateForm({ ...stateForm, mastery: parseInt(e.target.value) })}'),
      'the integer mastery handler stays',
    );
  });

  it('adds no other naming, wiring, role or tab-order attribute', () => {
    assert.equal(slider.includes('aria-label='), false, 'no aria-label is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
    assert.equal(slider.includes('aria-valuetext='), false, 'no value text is added');
  });
});

describe('/data-entry knowledge state: visible label and scale stay locked', () => {
  it('keeps the visible label, percentage, status word and scale ends', () => {
    assert.ok(page.includes('Mastery Level: <span className={cn('), 'the visible mastery label stays');
    assert.ok(page.includes('{stateForm.mastery}%'), 'the percentage stays');
    assert.ok(page.includes("stateForm.mastery >= 80 ? 'Mastered' :"), 'the mastered word stays');
    assert.ok(page.includes("stateForm.mastery >= 40 ? 'Partial' : 'Gap'"), 'the partial/gap words stay');
    assert.ok(page.includes('htmlFor="data-entry-state-mastery"'), 'the label stays wired to the slider');
    assert.ok(page.includes('<div id="data-entry-state-mastery-hints"'), 'the hint row keeps its id');
    assert.ok(page.includes('<span>0 (No knowledge)</span>'), 'the low scale end stays');
    assert.ok(page.includes('<span>100 (Full mastery)</span>'), 'the high scale end stays');
  });

  it('leaves the three concept-form sliders on their literal focus trio', () => {
    for (const id of [
      'data-entry-concept-difficulty',
      'data-entry-concept-cognitive-load',
      'data-entry-concept-abstractness',
    ]) {
      const at = page.indexOf(`id="${id}"`);
      assert.notEqual(at, -1, `${id} stays`);
      const close = page.indexOf('/>', at);
      const tag = page.slice(at, close);
      assert.ok(tag.includes('className="w-full accent-purple-500 '), `${id} keeps its literal class prefix`);
      assert.ok(tag.includes(FOCUS_TRIO), `${id} keeps its focus trio`);
    }
  });
});

describe('/data-entry knowledge state: file-wide counts and no new data path', () => {
  it('matches the expected attribute counts', () => {
    assert.equal(count(page, /focus-visible/g), 44, 'the 41 old plus the three focus utilities');
    assert.equal(count(page, /<input/g), 13, 'the thirteen inputs stay');
    assert.equal(count(page, /type="range"/g), 4, 'the four range sliders stay');
    assert.equal(count(page, /htmlFor/g), 27, 'the label pairings stay');
    assert.equal(count(page, /aria-label=/g), 5, 'the five accessible names stay');
    assert.equal(count(page, /aria-describedby/g), 4, 'the psychometric description, the scale hints and the two prerequisite hints');
    assert.equal(count(page, /className={cn\(/g), 9, 'the cn(...) class calls stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('data-entry-state-mastery-hints'),
        false,
        `${file} gained the slider hint id`,
      );
    }
  });
});

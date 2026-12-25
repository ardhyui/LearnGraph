/**
 * The mastery slider of `/admin/states` shows keyboard focus
 * (`src/routes/admin/states.tsx`).
 *
 * The **Track Knowledge State** form renders exactly one
 * `<input type="range">` for **Mastery Level**. It was already named from
 * `aria-label="Mastery level"` and described from
 * `aria-describedby="mastery-range-hints"`, but it carried no `:focus-visible`
 * style, and `src/styles.css` has no global `input[type=range]` rule, so a
 * keyboard user tabbing from the label to the slider saw no focus indicator.
 * The slider now ends its exact class string with
 * `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
 * (old classes kept and not reordered). This file locks that class, the
 * untouched `type`/`min`/`max`/`value`/`onChange`/`aria-label`/
 * `aria-describedby` wiring, the absence of any other attribute, the visible
 * label/badge/scale ends, the file-wide counts, and that no server function,
 * RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'states.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The single range input, from `<input` to its closing `/>`. */
const sliderStart = page.indexOf('<input');
assert.notEqual(sliderStart, -1, 'the page renders an input');
const sliderEnd = page.indexOf('/>', sliderStart);
assert.notEqual(sliderEnd, -1, 'the input is self-closing');
const slider = page.slice(sliderStart, sliderEnd + 2);
assert.ok(slider.includes('type="range"'), 'the input is the mastery slider');

const BASE_CLASS = 'w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-amber-500';
const FOCUS_TRIO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const EXACT_CLASS = `className="${BASE_CLASS} ${FOCUS_TRIO}"`;

describe('/admin/states: the mastery slider shows keyboard focus', () => {
  it('ends its exact class string with the focus trio exactly once', () => {
    assert.ok(slider.includes(EXACT_CLASS), 'the slider keeps its old classes and appends the focus trio');
    assert.ok(EXACT_CLASS.endsWith(`${FOCUS_TRIO}"`), 'the focus trio is the end of the class');
    assert.equal(count(slider, /focus-visible/g), 3, 'the slider carries the three focus utilities');
  });

  it('keeps the old classes in their original order', () => {
    assert.ok(slider.includes(`className="${BASE_CLASS} `), 'the base classes stay as a prefix');
    assert.ok(
      slider.indexOf(`className="${BASE_CLASS} `) < slider.indexOf(FOCUS_TRIO),
      'the focus trio is appended at the end',
    );
  });

  it('applies the focus trio to exactly the single slider', () => {
    assert.equal(
      count(page, new RegExp(FOCUS_TRIO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')),
      1,
      'the trio appears once and nowhere else',
    );
  });
});

describe('/admin/states: the slider behaviour stays locked', () => {
  it('keeps the range, value and handler', () => {
    assert.ok(slider.includes('type="range"'), 'the type stays');
    assert.ok(slider.includes('min="0"'), 'the 0 minimum stays');
    assert.ok(slider.includes('max="100"'), 'the 100 maximum stays');
    assert.ok(slider.includes('value={formData.mastery}'), 'the value binding stays');
    assert.ok(
      slider.includes(
        'onChange={(e) => setFormData({ ...formData, mastery: parseInt(e.target.value) })}',
      ),
      'the integer mastery handler stays',
    );
  });

  it('keeps the existing accessible name and description', () => {
    assert.ok(slider.includes('aria-label="Mastery level"'), 'the name stays');
    assert.ok(
      slider.includes('aria-describedby="mastery-range-hints"'),
      'the description reference stays',
    );
  });

  it('adds no other naming, role or tab-stop attribute', () => {
    assert.equal(slider.includes('htmlFor='), false, 'no htmlFor is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes(' id='), false, 'the slider itself gets no id');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
    assert.equal(slider.includes('aria-valuetext='), false, 'no value text is added');
  });
});

describe('/admin/states: the visible label and hints stay locked', () => {
  it('keeps the mastery label, badge and percentage', () => {
    assert.ok(
      page.includes('Mastery Level: {formData.mastery}%'),
      'the visible mastery percentage stays',
    );
    assert.ok(
      page.includes('getMasteryBadgeStyle(formData.mastery)'),
      'the mastery badge style stays',
    );
    assert.ok(page.includes('getMasteryLabel(formData.mastery)'), 'the mastery label stays');
  });

  it('keeps the scale hint row and both ends', () => {
    assert.ok(page.includes('<div id="mastery-range-hints"'), 'the hint row keeps its id');
    assert.ok(page.includes('<span>0% (No Knowledge)</span>'), 'the low end stays');
    assert.ok(page.includes('<span>100% (Mastered)</span>'), 'the high end stays');
  });
});

describe('/admin/states: file-wide counts and no new data path', () => {
  it('matches the expected attribute counts', () => {
    assert.equal(count(page, /focus-visible/g), 17, 'seven focus pairs plus the slider trio');
    assert.equal(count(page, /<input/g), 1, 'the single input stays');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /htmlFor/g), 5, 'the five select labels carry htmlFor');
    assert.equal(count(page, /aria-label=/g), 5, 'three icon-only buttons plus the slider and progressbar names');
    assert.equal(count(page, /aria-describedby/g), 1, 'one scale-hint reference');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons stay');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'both status lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'all four guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes(FOCUS_TRIO),
        false,
        `${file} gained slider focus styles`,
      );
    }
  });
});

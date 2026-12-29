/**
 * The mastery slider on `/admin/states` has an accessible name
 * (`src/routes/admin/states.tsx`).
 *
 * The **Track Knowledge State** form renders one `<input type="range">` for
 * mastery. Until the 2026-12-05 cycle it relied on a sibling
 * `<label className="form-label">` that is not wired to it (no `htmlFor`,
 * input without `id` or `aria-label`), so a screen reader announced only
 * "slider" with no field name (WCAG 4.1.2). The slider now carries exactly
 * one static name:
 *
 *     aria-label="Mastery level"
 *
 * placed between `onChange` and `className`, the house position for input
 * labels (the pattern of PR #297/#298/#299). The percentage is already
 * announced by the slider itself, so the visible `Mastery Level: {n}%` text
 * stays out of the name. This file locks the single range input with its
 * exact label, the untouched `type`/`min`/`max`/`value`/`onChange`/`className`
 * core, the visible label/badge/metadata around it, the fact that the slider
 * itself gains no `id`, `htmlFor`, `aria-labelledby`, `role`, `name` or
 * `tabIndex` (the five selects now carry the generated ids), the file-wide
 * counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'states.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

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
assert.equal(sliders.length, 1, 'the page renders exactly one range slider');
const slider = sliders[0];

const NAME = 'aria-label="Mastery level"';

describe('/admin/states: the mastery slider has an accessible name', () => {
  it('renders exactly one input and it is the mastery slider', () => {
    assert.equal(inputTags.length, 1, 'the page renders exactly one input');
    assert.equal(sliders.length, 1, 'the input is the range slider');
    assert.equal(count(page, /type="range"/g), 1, 'the file keeps exactly one range slider');
  });

  it('carries exactly one static aria-label naming the field', () => {
    assert.equal(count(slider, /aria-label=/g), 1, 'the slider carries exactly one aria-label');
    assert.ok(slider.includes(NAME), 'the slider is named "Mastery level"');
    assert.equal(page.split(NAME).length - 1, 1, 'the label appears exactly once');
  });

  it('places the label between onChange and className', () => {
    assert.ok(
      slider.indexOf('aria-label=') > slider.indexOf('onChange='),
      'the label comes after the handler',
    );
    assert.ok(
      slider.indexOf('aria-label=') < slider.indexOf('className='),
      'the label comes before the class string',
    );
  });
});

describe('/admin/states: the slider behaviour stays locked', () => {
  it('keeps the type, range, value, handler and classes', () => {
    assert.ok(slider.includes('type="range"'), 'the type stays');
    assert.ok(slider.includes('min="0"'), 'the 0–100 minimum stays');
    assert.ok(slider.includes('max="100"'), 'the 0–100 maximum stays');
    assert.ok(slider.includes('value={formData.mastery}'), 'the value binding stays');
    assert.ok(
      slider.includes(
        'onChange={(e) => setFormData({ ...formData, mastery: parseInt(e.target.value) })}',
      ),
      'the integer mastery handler stays',
    );
    assert.ok(
      slider.includes(
        'className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the slider styling stays',
    );
  });

  it('adds no other naming or wiring attribute to the slider', () => {
    assert.equal(slider.includes('htmlFor='), false, 'no htmlFor is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes(' id='), false, 'no id is added');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
    assert.equal(
      slider.includes('aria-describedby="mastery-range-hints"'),
      true,
      'the range hints are described by the scale ends',
    );
  });

  it('keeps the visible label, badge and range metadata around the slider', () => {
    assert.ok(
      page.includes('Mastery Level: {formData.mastery}%'),
      'the visible mastery percentage stays',
    );
    assert.ok(
      page.includes('getMasteryBadgeStyle(formData.mastery)'),
      'the mastery badge style stays',
    );
    assert.ok(page.includes('getMasteryLabel(formData.mastery)'), 'the mastery label stays');
    assert.ok(
      page.includes('<span>0% (No Knowledge)</span>'),
      'the low end of the range stays',
    );
    assert.ok(page.includes('<span>100% (Mastered)</span>'), 'the high end of the range stays');
    assert.ok(
      page.includes('<label htmlFor={ids.bloomLevel} className="form-label">Bloom Level</label>'),
      'Bloom Level stays wired to its select',
    );
    assert.ok(page.includes('Select concept...'), 'the concept select stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-label=/g), 5, 'three icon-only buttons plus the slider and progressbar names');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /<input/g), 1, 'the single input stays');
    assert.equal(count(page, /htmlFor/g), 5, 'the five select labels carry htmlFor');
    assert.equal(count(page, /\bid=/g), 6, 'the five selects and the range hints carry an id');
    assert.equal(count(page, /useId/g), 6, 'one import plus five useId calls');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'the single submit button stays');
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
        readFileSync(file, 'utf8').includes('Mastery level'),
        false,
        `${file} gained slider naming`,
      );
    }
  });
});

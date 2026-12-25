/**
 * The mastery slider of `/admin/states` describes itself with the visible scale
 * ends (`src/routes/admin/states.tsx`).
 *
 * The **Track Knowledge State** form already named its single `type="range"`
 * slider from `aria-label="Mastery level"` (2026-12-05 cycle), but the two
 * visible scale hints — `<span>0% (No Knowledge)</span>` and
 * `<span>100% (Mastered)</span>` — had no `id` and were not referenced, so a
 * screen reader skipped them (WCAG 1.3.1/3.3.2). This cycle gives their
 * wrapping `<div>` the static `id="mastery-range-hints"` and points the slider
 * at it with `aria-describedby`, without a `useId` call because the page
 * renders exactly one slider.
 *
 * This file locks the id as the first attribute of the hint row and the
 * matching `aria-describedby` right after `aria-label` and before `className`,
 * the untouched label/badge/scale ends, the slider's `type`/`min`/`max`/
 * `value`/`onChange`/`className` core, the fact that the slider gains no other
 * naming attribute, the file-wide counts, and that no data path was added.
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

/** The single range input, from `<input` to its closing `/>`. */
const sliderStart = page.indexOf('<input');
assert.notEqual(sliderStart, -1, 'the page renders an input');
const sliderEnd = page.indexOf('/>', sliderStart);
assert.notEqual(sliderEnd, -1, 'the input is self-closing');
const slider = page.slice(sliderStart, sliderEnd + 2);
assert.ok(slider.includes('type="range"'), 'the input is the mastery slider');

const HINTS_ID = 'id="mastery-range-hints"';
const DESCRIBED_BY = 'aria-describedby="mastery-range-hints"';

/** The hint row, from `<div` through its two scale spans and closing tag. */
const hintsStart = page.indexOf('<div id="mastery-range-hints"');
assert.notEqual(hintsStart, -1, 'the hint row carries its id');
const hintsEnd = page.indexOf('</div>', hintsStart);
assert.notEqual(hintsEnd, -1, 'the hint row closes');
const hints = page.slice(hintsStart, hintsEnd + '</div>'.length);

describe('/admin/states: the mastery scale hints carry a static id', () => {
  it('puts the id first on the hint row and only once', () => {
    assert.equal(page.split(HINTS_ID).length - 1, 1, 'the hint id appears exactly once');
    assert.ok(
      hints.startsWith('<div id="mastery-range-hints" className="flex justify-between text-xs text-muted-foreground mt-1">'),
      'the hint row starts with its id and keeps its classes',
    );
  });

  it('keeps both visible scale ends inside the described row', () => {
    assert.ok(hints.includes('<span>0% (No Knowledge)</span>'), 'the low end stays');
    assert.ok(hints.includes('<span>100% (Mastered)</span>'), 'the high end stays');
  });

  it('uses a static id, not a generated one', () => {
    assert.equal(hints.includes('useId'), false, 'no useId is introduced for the hint row');
    assert.equal(page.split('mastery-range-hints').length - 1, 2, 'the id and the reference only');
  });
});

describe('/admin/states: the slider describes itself with the scale ends', () => {
  it('carries exactly one aria-describedby matching the hint row', () => {
    assert.equal(count(slider, /aria-describedby=/g), 1, 'the slider carries one reference');
    assert.ok(slider.includes(DESCRIBED_BY), 'the slider points at the hint row');
    assert.equal(page.split(DESCRIBED_BY).length - 1, 1, 'the reference appears exactly once');
  });

  it('places the description right after aria-label and before className', () => {
    const labelAt = slider.indexOf('aria-label=');
    const describedAt = slider.indexOf('aria-describedby=');
    const classAt = slider.indexOf('className=');
    assert.ok(labelAt >= 0, 'the slider keeps its name');
    assert.ok(describedAt > labelAt, 'aria-describedby follows aria-label');
    assert.ok(classAt > describedAt, 'aria-describedby sits before className');
  });
});

describe('/admin/states: the slider behaviour stays locked', () => {
  it('keeps the name and the range behaviour', () => {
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
    assert.ok(
      slider.includes(
        'className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the slider styling stays',
    );
    assert.ok(slider.includes('aria-label="Mastery level"'), 'the name stays');
  });

  it('adds no other naming or wiring attribute to the slider', () => {
    assert.equal(slider.includes('htmlFor='), false, 'no htmlFor is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes(' id='), false, 'the slider itself gets no id');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
  });

  it('keeps the visible label, badge and neighboring fields', () => {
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
      page.includes('<label htmlFor={ids.bloomLevel} className="form-label">Bloom Level</label>'),
      'Bloom Level stays wired to its select',
    );
    assert.ok(page.includes('Select concept...'), 'the concept select stays');
  });
});

describe('/admin/states: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 1, 'one scale-hint reference');
    assert.equal(count(page, /mastery-range-hints/g), 2, 'the hint id and the slider reference');
    assert.equal(count(page, /id="/g), 1, 'the single static id sits on the hint row');
    assert.equal(count(page, /\bid=/g), 6, 'the five selects and the hint row');
    assert.equal(count(page, /aria-label=/g), 5, 'three icon-only buttons plus the slider and progressbar names');
    assert.equal(count(page, /<input/g), 1, 'the single input stays');
    assert.equal(count(page, /htmlFor/g), 5, 'the five select labels carry htmlFor');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons stay');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'both status lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'all four guards stay');
    assert.equal(count(page, /focus-visible/g), 17, 'the seven button pairs plus the slider trio');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('mastery-range-hints'),
        false,
        `${file} gained the slider hint id`,
      );
    }
  });
});

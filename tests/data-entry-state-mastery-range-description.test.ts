/**
 * The mastery slider of the Data Entry knowledge-state form describes itself
 * with the visible scale ends (`/data-entry`).
 *
 * The **Create Knowledge State** form already named its `type="range"` slider
 * through `<label htmlFor="data-entry-state-mastery">` (percentage plus the
 * Mastered/Partial/Gap word), but the two visible scale hints under the slider
 * — `<span>0 (No knowledge)</span>` and `<span>100 (Full mastery)</span>` — had
 * no `id` and were not referenced, so a screen reader skipped them (WCAG
 * 1.3.1/3.3.2). This cycle gives their wrapping `<div>` the static
 * `id="data-entry-state-mastery-hints"` and points the slider at it with
 * `aria-describedby`, without a `useId` call because the page renders exactly
 * one knowledge-state slider.
 *
 * This file locks the id as the first attribute of the hint row and the
 * matching `aria-describedby` right after the slider `id` and before `type`,
 * the untouched label/percentage/status word, both scale ends, the slider's
 * `type`/`min`/`max`/`value`/`onChange`/`className` core, the fact that the
 * slider gains no other naming attribute, the three concept-form sliders and
 * the psychometric score description, the file-wide counts, and that no data
 * path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

const HINTS_ID = 'id="data-entry-state-mastery-hints"';
const DESCRIBED_BY = 'aria-describedby="data-entry-state-mastery-hints"';
const SLIDER_ID = 'id="data-entry-state-mastery"';

/** The single mastery slider of the knowledge-state form. */
const sliderStart = page.indexOf(SLIDER_ID);
assert.notEqual(sliderStart, -1, 'the knowledge-state slider carries its id');
const inputStart = page.lastIndexOf('<input', sliderStart);
assert.notEqual(inputStart, -1, 'the slider is an input');
const sliderEnd = page.indexOf('/>', sliderStart);
assert.notEqual(sliderEnd, -1, 'the input is self-closing');
const slider = page.slice(inputStart, sliderEnd + 2);
assert.ok(slider.includes('type="range"'), 'the input is the mastery slider');

/** The hint row, from `<div` through its two scale spans and closing tag. */
const hintsStart = page.indexOf(`<div ${HINTS_ID}`);
assert.notEqual(hintsStart, -1, 'the hint row carries its id');
const hintsEnd = page.indexOf('</div>', hintsStart);
assert.notEqual(hintsEnd, -1, 'the hint row closes');
const hints = page.slice(hintsStart, hintsEnd + '</div>'.length);

describe('/data-entry: the knowledge-state mastery scale hints carry a static id', () => {
  it('puts the id first on the hint row and only once', () => {
    assert.equal(page.split(HINTS_ID).length - 1, 1, 'the hint id appears exactly once');
    assert.ok(
      hints.startsWith('<div id="data-entry-state-mastery-hints" className="flex justify-between text-xs text-muted-foreground mt-1">'),
      'the hint row starts with its id and keeps its classes',
    );
  });

  it('keeps both visible scale ends inside the described row', () => {
    assert.ok(hints.includes('<span>0 (No knowledge)</span>'), 'the low end stays');
    assert.ok(hints.includes('<span>100 (Full mastery)</span>'), 'the high end stays');
  });

  it('uses a static id, not a generated one', () => {
    assert.equal(hints.includes('useId'), false, 'no useId is introduced for the hint row');
    assert.equal(page.split('data-entry-state-mastery-hints').length - 1, 2, 'the id and the reference only');
  });
});

describe('/data-entry: the knowledge-state slider describes itself with the scale ends', () => {
  it('carries exactly one aria-describedby matching the hint row', () => {
    assert.equal(count(slider, /aria-describedby=/g), 1, 'the slider carries one reference');
    assert.ok(slider.includes(DESCRIBED_BY), 'the slider points at the hint row');
    assert.equal(page.split(DESCRIBED_BY).length - 1, 1, 'the reference appears exactly once');
  });

  it('places the description right after the id and before type', () => {
    const idAt = slider.indexOf(SLIDER_ID);
    const describedAt = slider.indexOf('aria-describedby=');
    const typeAt = slider.indexOf('type="range"');
    assert.ok(idAt >= 0, 'the slider keeps its id');
    assert.ok(describedAt > idAt, 'aria-describedby follows the id');
    assert.ok(typeAt > describedAt, 'aria-describedby sits before type');
    assert.ok(
      flat(slider).startsWith(
        `<input id="data-entry-state-mastery" aria-describedby="data-entry-state-mastery-hints" type="range"`,
      ),
      'the slider opens with id, description, then type',
    );
  });
});

describe('/data-entry: the knowledge-state slider behaviour stays locked', () => {
  it('keeps the range behaviour and the conditional colour classes', () => {
    assert.ok(slider.includes('type="range"'), 'the type stays');
    assert.ok(slider.includes('min="0"'), 'the 0 minimum stays');
    assert.ok(slider.includes('max="100"'), 'the 100 maximum stays');
    assert.ok(slider.includes('value={stateForm.mastery}'), 'the value binding stays');
    assert.ok(
      slider.includes('onChange={(e) => setStateForm({ ...stateForm, mastery: parseInt(e.target.value) })}'),
      'the integer mastery handler stays',
    );
    assert.ok(slider.includes("'w-full',"), 'the shared width class stays');
    assert.ok(slider.includes("stateForm.mastery >= 80 ? 'accent-emerald-500' :"), 'the mastered colour branch stays');
    assert.ok(slider.includes("stateForm.mastery >= 40 ? 'accent-amber-500' : 'accent-red-500'"), 'the partial/gap branches stay');
  });

  it('adds no other naming or wiring attribute to the slider', () => {
    assert.equal(slider.includes('aria-label='), false, 'no aria-label is added');
    assert.equal(slider.includes('aria-labelledby='), false, 'no aria-labelledby is added');
    assert.equal(slider.includes('role='), false, 'no role is added');
    assert.equal(slider.includes('name='), false, 'no name is added');
    assert.equal(slider.includes('tabIndex'), false, 'no tab order change is added');
  });

  it('keeps the visible label, percentage, status word and neighbouring fields', () => {
    assert.ok(
      page.includes('Mastery Level: <span className={cn('),
      'the visible mastery label stays',
    );
    assert.ok(page.includes('{stateForm.mastery}%'), 'the percentage stays');
    assert.ok(
      page.includes("stateForm.mastery >= 80 ? 'Mastered' :"),
      'the mastered word stays',
    );
    assert.ok(
      page.includes("stateForm.mastery >= 40 ? 'Partial' : 'Gap'"),
      'the partial/gap words stay',
    );
    assert.ok(page.includes('htmlFor="data-entry-state-mastery"'), 'the label stays wired to the slider');
    assert.ok(page.includes('htmlFor="data-entry-state-bloom"'), 'Bloom Level stays wired to its select');
  });
});

describe('/data-entry: the surrounding sliders stay unchanged', () => {
  it('keeps the three concept-form sliders untied to the new hints', () => {
    for (const id of [
      'data-entry-concept-difficulty',
      'data-entry-concept-cognitive-load',
      'data-entry-concept-abstractness',
    ]) {
      const at = page.indexOf(`id="${id}"`);
      assert.notEqual(at, -1, `${id} stays`);
      const close = page.indexOf('/>', at);
      assert.ok(page.slice(at, close).includes('type="range"'), `${id} stays a range slider`);
      assert.equal(page.slice(at, close).includes('aria-describedby='), false, `${id} gains no reference`);
    }
    assert.equal(count(page, /type="range"/g), 4, 'the four range sliders stay');
  });

  it('keeps the psychometric score description untouched', () => {
    assert.ok(
      page.includes('aria-describedby={`data-entry-psychometric-desc-${domain.id}`}'),
      'the psychometric score description stays',
    );
    assert.equal(
      page.split('aria-describedby={`data-entry-psychometric-desc-${domain.id}`}').length - 1,
      1,
      'the psychometric description reference appears once',
    );
  });
});

describe('/data-entry: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 4, 'the psychometric description, the scale hints and the two prerequisite hints');
    assert.equal(count(page, /data-entry-state-mastery-hints/g), 2, 'the hint id and the slider reference');
    assert.equal(count(page, /id="/g), 34, 'the static ids plus the two prerequisite hint paragraphs');
    assert.equal(count(page, /\bid=/g), 38, 'the templated ids plus the new hint id and the two prerequisite hint paragraphs');
    assert.equal(count(page, /aria-label=/g), 5, 'the five accessible names stay');
    assert.equal(count(page, /<input/g), 13, 'the inputs stay');
    assert.equal(count(page, /htmlFor/g), 27, 'the label pairings stay');
    assert.equal(count(page, /type="range"/g), 4, 'the four range sliders stay');
    assert.equal(count(page, /type="button"/g), 11, 'the eleven plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submit buttons stay');
    assert.equal(count(page, /aria-busy/g), 4, 'the four busy markers stay');
    assert.equal(count(page, /aria-live/g), 5, 'the five status regions stay');
    assert.equal(count(page, /disabled=/g), 4, 'all four guards stay');
    assert.equal(count(page, /focus-visible/g), 44, 'the slider gained its focus trio');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('data-entry-state-mastery-hints'),
        false,
        `${file} gained the slider hint id`,
      );
    }
  });
});

/**
 * Keyboard focus is visible on the three range sliders of `/profile`.
 *
 * `src/routes/profile.tsx` renders three `<input type="range">` sliders — the
 * blue domain score, the amber confidence, and the purple per-subscale — with
 * `appearance-none` and a long literal class list. None had a `:focus-visible`
 * style, and `src/styles.css` has no global rule for `input[type=range]`, so a
 * keyboard user tabbing to a slider saw only the browser's thin default ring
 * (or nothing). This file locks the exact flattened class of each slider now
 * ending with the focus trio, the kept base/thumb/gradient classes and `style`,
 * the untouched names, descriptions, handlers and values, the read-only branch
 * and the subscale description, the file-wide counts, and that no data path was
 * added.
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

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/** The class string of an input tag, flattened for comparison. */
const classOf = (tag: string) => {
  const opening = tag.indexOf('className="');
  assert.notEqual(opening, -1, 'the slider has a class');
  const start = opening + 'className="'.length;
  const end = tag.indexOf('"', start);
  assert.notEqual(end, -1, 'the slider class closes');
  return flat(tag.slice(start, end));
};

const SLIDERS: Array<{ name: string; tag: string; thumb: string; base: string }> = [
  { name: 'domain score', tag: scoreSlider, thumb: 'bg-blue-500', base: 'w-full h-3' },
  { name: 'confidence', tag: confidenceSlider, thumb: 'bg-amber-500', base: 'w-full h-3' },
  { name: 'subscale', tag: subscaleSlider, thumb: 'bg-purple-500', base: 'w-full h-2' },
];

describe('/profile: the three range sliders show keyboard focus', () => {
  it('each class ends with the focus trio exactly once', () => {
    for (const { name, tag } of SLIDERS) {
      const classes = classOf(tag);
      assert.ok(classes.endsWith(FOCUS), `${name} slider ends with the focus trio`);
      assert.equal(count(classes, /focus-visible/g), 3, `${name} slider has exactly three focus classes`);
      assert.equal(count(tag, /focus-visible/g), 3, `${name} slider has no other focus class`);
    }
    assert.equal(
      SLIDERS.map(({ tag }) => classOf(tag)).filter((c) => c.endsWith(FOCUS)).length,
      3,
      'all three sliders end with the focus trio',
    );
  });

  it('keeps the base, thumb and gradient classes in place', () => {
    for (const { name, tag, thumb, base } of SLIDERS) {
      const classes = classOf(tag);
      assert.ok(classes.startsWith(`${base} rounded-full cursor-pointer appearance-none bg-secondary`), `${name} keeps its base classes`);
      assert.ok(classes.includes(`[&::-webkit-slider-thumb]:${thumb}`), `${name} keeps its webkit thumb colour`);
      assert.ok(classes.includes(`[&::-moz-range-thumb]:${thumb}`), `${name} keeps its mozilla thumb colour`);
      assert.ok(classes.includes('[&::-moz-range-thumb]:cursor-grab'), `${name} keeps its grab cursor`);
      assert.ok(classes.includes(`[&::-moz-range-thumb]:cursor-grab ${FOCUS}`), `${name} appends focus after the old last class`);
    }
    assert.ok(scoreSlider.includes('linear-gradient(to right, #3b82f6'), 'the score gradient stays');
    assert.ok(confidenceSlider.includes('linear-gradient(to right, #f59e0b'), 'the confidence gradient stays');
    assert.ok(subscaleSlider.includes('linear-gradient(to right, #a855f7'), 'the subscale gradient stays');
  });

  it('keeps the names, descriptions, values and handlers untouched', () => {
    assert.ok(scoreSlider.includes('aria-label={`${domain.name} score`}'), 'the score name stays');
    assert.ok(scoreSlider.includes('aria-describedby={`profile-domain-score-hints-${domain.id}`}'), 'the score description stays');
    assert.ok(scoreSlider.includes('value={score?.score || 50}'), 'the score value stays');
    assert.ok(scoreSlider.includes('onChange={(e) => handleScoreChange(domain.id, parseInt(e.target.value))}'), 'the score handler stays');

    assert.ok(confidenceSlider.includes('aria-label={`Confidence in ${domain.name}`}'), 'the confidence name stays');
    assert.ok(confidenceSlider.includes('aria-describedby={`profile-domain-confidence-hints-${domain.id}`}'), 'the confidence description stays');
    assert.ok(confidenceSlider.includes('value={Math.round((score?.confidence ?? 0.5) * 100)}'), 'the confidence value stays');
    assert.ok(confidenceSlider.includes('handleConfidenceChange(domain.id, parseInt(e.target.value) / 100)'), 'the confidence handler stays');

    assert.ok(subscaleSlider.includes('aria-label={`${subscale.label} in ${domain.name}`}'), 'the subscale name stays');
    assert.ok(subscaleSlider.includes('aria-describedby={subscale.description ?'), 'the subscale description stays conditional');
    assert.ok(subscaleSlider.includes('value={subscaleValue}'), 'the subscale value stays');
    assert.ok(subscaleSlider.includes('setEditedScores((prev) =>'), 'the subscale handler stays');

    for (const { name, tag } of SLIDERS) {
      assert.ok(tag.includes('type="range"'), `${name} stays a range input`);
      assert.ok(tag.includes('min="0"'), `${name} keeps its minimum`);
      assert.ok(tag.includes('max="100"'), `${name} keeps its maximum`);
      assert.equal(tag.includes(' id='), false, `${name} gains no id`);
      assert.equal(tag.includes('htmlFor'), false, `${name} gains no label pairing`);
      assert.equal(tag.includes('tabIndex'), false, `${name} gains no tab order change`);
      assert.equal(tag.includes('role='), false, `${name} gains no role`);
      assert.equal(tag.includes('name='), false, `${name} gains no form name`);
    }
  });
});

describe('/profile: the read-only branch and description stay locked', () => {
  it('keeps the read-only score bar beside the editable slider', () => {
    assert.ok(page.includes('<div className="h-3 bg-secondary rounded-full overflow-hidden">'), 'the read-only bar stays');
    assert.ok(page.includes('animate={{ width: `${score?.score || 0}%` }}'), 'the read-only bar still animates to the score');
    assert.ok(page.includes('className={cn(\'h-full\', getScoreColor(score?.score))}'), 'the read-only bar keeps its colour helper');
  });

  it('keeps the subscale description paragraph it is linked to', () => {
    assert.ok(
      page.includes(
        '<p id={`profile-subscale-desc-${domain.id}-${subscale.id}`} className="text-[10px] text-muted-foreground -mt-0.5">{subscale.description}</p>',
      ),
      'the description paragraph carries its templated id',
    );
  });
});

describe('/profile: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /focus-visible/g), 60, 'the focus styles grow from 51 to 60');
    assert.equal(count(page, /<input/g), 3, 'the three inputs stay');
    assert.equal(count(page, /type="range"/g), 3, 'the three range sliders stay');
    assert.equal(count(page, /aria-describedby/g), 3, 'the three descriptions stay');
    assert.equal(count(page, /aria-label=/g), 7, 'the accessible names stay');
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
      assert.equal(readFileSync(file, 'utf8').includes(FOCUS), false, `${file} gained slider focus styles`);
    }
  });
});

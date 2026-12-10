/**
 * The Strength cards show keyboard focus (`/admin/prerequisites`).
 *
 * The prerequisite form maps `STRENGTH_OPTIONS` into `<label>` cards wrapping
 * a `className="sr-only"` radio input. The label styled the card but had no
 * `focus-within`, so a keyboard user tabbing into the group saw no focus
 * indicator at all — the radio itself is visually hidden and
 * `src/styles.css` has no global `:focus-visible` rule. This file locks the
 * label's `cn(...)` ending in `focus-within:ring-2 focus-within:ring-primary`
 * as its last argument, with the base class, the selected/idle colours, the
 * radio attributes, the visible text and the fieldset/legend untouched, and no
 * new attribute, state or data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

const BASE_CLASSES = 'flex items-center gap-2 px-4 py-2 rounded-xl border cursor-pointer transition-all';
const IDLE_CLASSES = 'bg-transparent border-border hover:bg-muted/50';
const FOCUS_PAIR = 'focus-within:ring-2 focus-within:ring-primary';
const FOCUS_LINE = `'${FOCUS_PAIR}',`;

/** The Strength group, from `<fieldset>` to its closing tag. */
const groupStart = page.indexOf('<fieldset>');
assert.ok(groupStart > 0, 'the Strength group is a fieldset');
const groupEnd = page.indexOf('</fieldset>', groupStart) + '</fieldset>'.length;
const group = page.slice(groupStart, groupEnd);
assert.ok(group.includes('Strength'), 'the group holds its title');

/** The label template wrapping the hidden radio, from `<label` to its `>`. */
const labelStart = group.indexOf('<label');
assert.ok(labelStart > 0, 'the strength option label is rendered');
const labelClose = group.indexOf('>', group.indexOf('className={cn(', labelStart)) + 1;
const labelTag = group.slice(labelStart, labelClose);
assert.ok(labelTag.includes('className={cn('), 'the label classes go through cn()');

describe('/admin/prerequisites Strength cards: each card shows focus', () => {
  it('appends the focus-within pair as the last cn() argument', () => {
    assert.ok(labelTag.includes(FOCUS_LINE), 'the focus pair is a string argument of cn()');
    assert.ok(labelTag.includes(`'${BASE_CLASSES}',`), 'the base classes stay first and untouched');
    assert.ok(labelTag.includes("? option.color"), 'the selected colour branch stays');
    assert.ok(labelTag.includes(`: '${IDLE_CLASSES}',`), 'the idle colour branch keeps its classes and gains a closing comma');
    assert.ok(
      labelTag.indexOf(`'${BASE_CLASSES}',`) <
        labelTag.indexOf('? option.color') &&
        labelTag.indexOf('? option.color') < labelTag.indexOf(IDLE_CLASSES) &&
        labelTag.indexOf(IDLE_CLASSES) < labelTag.indexOf(FOCUS_LINE),
      'the focus pair comes after the conditional colour',
    );
    assert.equal(
      flat(labelTag.slice(labelTag.indexOf(FOCUS_LINE) + FOCUS_LINE.length)),
      ')} >',
      'the focus pair is the final cn() argument',
    );
    assert.equal(labelTag.includes(`'${FOCUS_PAIR}'`), true, 'the pair is one string, not split');
  });

  it('adds the focus pair exactly once and nowhere else on the page', () => {
    assert.equal(count(page, /focus-within:ring-2 focus-within:ring-primary/g), 1, 'one focus-within pair in the file');
    assert.equal(count(page, /focus-within:ring-2/g), 1, 'the pair is not duplicated');
    assert.equal(count(page, /focus-within/g), 2, 'two focus-within occurrences (one pair)');
  });

  it('adds no attribute to the label itself', () => {
    assert.equal(labelTag.includes('tabIndex'), false, 'the label gains no tabIndex');
    assert.equal(labelTag.includes('aria-'), false, 'the label gains no aria attribute');
    assert.equal(labelTag.includes('role='), false, 'the label gains no role');
    assert.equal(labelTag.includes('htmlFor='), false, 'the radio stays implicitly wrapped');
  });
});

describe('/admin/prerequisites Strength cards: the radio and text stay intact', () => {
  const radioStart = group.indexOf('<input', labelStart);
  const radioEnd = group.indexOf('/>', radioStart) + '/>'.length;
  const radio = group.slice(radioStart, radioEnd);

  it('keeps every radio attribute in order', () => {
    assert.ok(radio.includes('type="radio"'), 'the input stays a radio');
    assert.ok(radio.includes('name="strength"'), 'the radio keeps its group name');
    assert.ok(radio.includes('value={option.value}'), 'the radio keeps its option value');
    assert.ok(radio.includes('checked={formData.strength === option.value}'), 'the radio keeps its checked binding');
    assert.ok(
      radio.includes("strength: e.target.value as 'required' | 'recommended' | 'helpful',"),
      'the radio keeps its handler',
    );
    assert.ok(radio.includes('className="sr-only"'), 'the radio stays visually hidden');
    assert.ok(
      radio.indexOf('type="radio"') <
        radio.indexOf('name="strength"') &&
        radio.indexOf('name="strength"') < radio.indexOf('value={option.value}') &&
        radio.indexOf('value={option.value}') < radio.indexOf('checked=') &&
        radio.indexOf('checked=') < radio.indexOf('onChange=') &&
        radio.indexOf('onChange=') < radio.indexOf('className="sr-only"'),
      'the radio attribute order is unchanged',
    );
  });

  it('keeps the visible option text and the group wrapper', () => {
    assert.ok(group.includes('<span className="text-sm font-medium">{option.label}</span>'), 'the visible label text stays');
    assert.ok(group.includes('<div className="flex gap-4">'), 'the flex row stays');
    assert.ok(group.includes('<legend className="form-label">'), 'the legend stays');
    assert.equal(count(group, /STRENGTH_OPTIONS\.map\(\(option\) => \(/g), 1, 'the strength options still map once');
    assert.equal(count(group, /<label\s+key=\{option\.value\}/g), 1, 'one wrapping label template');
    assert.equal(count(group, /<div\b/g), 1, 'the fieldset adds no extra div');
  });

  it('keeps the rest of the prerequisite form untouched', () => {
    const formStart = page.indexOf('<form onSubmit={handleSubmit}');
    assert.ok(formStart > 0, 'the prerequisite form is rendered');
    const form = page.slice(formStart, page.indexOf('</form>', formStart));
    assert.ok(form.includes('<label htmlFor={ids.from} className="form-label">'), 'the From label stays paired');
    assert.ok(form.includes('<label htmlFor={ids.to} className="form-label">'), 'the To label stays paired');
    assert.ok(form.includes('<label htmlFor={ids.reason} className="form-label">Reason (optional)</label>'), 'the Reason label stays paired');
    assert.ok(form.includes('Create'), 'the submit label stays');
    assert.ok(form.includes('aria-busy={saving}'), 'the busy wiring stays');
  });
});

describe('/admin/prerequisites Strength cards: file counts and no new data path', () => {
  it('matches the expected file counts', () => {
    assert.equal(count(page, /focus-within/g), 2, 'one focus-within pair');
    assert.equal(count(page, /focus-visible/g), 14, 'the seven focus-visible pairs on the buttons stay');
    assert.equal(count(page, /<label/g), 4, 'no label added');
    assert.equal(count(page, /<input/g), 2, 'no input added');
    assert.equal(count(page, /type="radio"/g), 1, 'still one radio template');
    assert.equal(count(page, /className="sr-only"/g), 4, 'no sr-only element added');
    assert.equal(count(page, /className=\{cn\(/g), 2, 'no cn() call added');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'no new data path in the page');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained the focus pair`);
      assert.equal(other.includes('STRENGTH_OPTIONS'), false, `${file} gained the strength options`);
    }
  });
});

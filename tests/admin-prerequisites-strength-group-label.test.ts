/**
 * The Strength radios are named as one group (`/admin/prerequisites`).
 *
 * The **New Prerequisite** form rendered the three `name="strength"` radios
 * inside a plain `<div>` whose only title was a sibling
 * `<label className="form-label">Strength <span>*</span></label>`. That label
 * named no control, so a screen reader announced each radio without the group
 * name (WCAG 1.3.1/4.1.2). This file locks the visible title turning into a
 * `<legend>` inside a `<fieldset>` wrapping the same `div.flex gap-4` and the
 * same radio template — no extra class, attribute or element, no replaced name
 * through `aria-label`, and no new data path. It mirrors the `/data-entry` fix
 * from PR #310.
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

/** The Strength group, from `<fieldset>` to its closing tag. */
const GROUP_OPEN = '<fieldset>';
const groupStart = page.indexOf(GROUP_OPEN);
assert.ok(groupStart > 0, 'the Strength group is a fieldset');
const groupEnd = page.indexOf('</fieldset>', groupStart) + '</fieldset>'.length;
const group = page.slice(groupStart, groupEnd);
assert.ok(group.includes('Strength'), 'the group holds its title');

describe('/admin/prerequisites Strength group: one fieldset names the radios', () => {
  it('renders exactly one fieldset and one matching legend', () => {
    assert.equal(count(page, /<fieldset/g), 1, 'one fieldset on the page');
    assert.equal(count(page, /<\/fieldset>/g), 1, 'the fieldset is closed once');
    assert.equal(count(page, /<legend/g), 1, 'one legend on the page');
    assert.equal(count(page, /<\/legend>/g), 1, 'the legend is closed once');
    assert.equal(count(page, /<fieldset>\s*<legend className="form-label">/g), 1, 'the legend is the first child');
  });

  it('puts the legend before the radio row, with no added class or attribute', () => {
    const legendAt = group.indexOf('<legend className="form-label">');
    const rowAt = group.indexOf('<div className="flex gap-4">');
    assert.ok(legendAt > 0, 'the legend keeps its exact class and text');
    assert.equal(
      flat(group.slice(legendAt, group.indexOf('</legend>', legendAt) + '</legend>'.length)),
      '<legend className="form-label"> Strength <span className="text-destructive">*</span> </legend>',
      'the legend keeps the Strength copy and asterisk',
    );
    assert.ok(rowAt > legendAt, 'the radio row follows the legend');
    assert.equal(flat(group.slice(0, legendAt)), '<fieldset>', 'nothing sits between the fieldset and the legend');
    assert.equal(count(group, /<legend[^>]*>/g), 1, 'the legend carries no extra attribute');
  });

  it('keeps the row container and the radio label template', () => {
    assert.ok(group.includes('<div className="flex gap-4">'), 'the flex row stays');
    assert.equal(count(group, /<div\b/g), 1, 'the fieldset adds no extra div');
    assert.equal(count(group, /STRENGTH_OPTIONS\.map\(\(option\) => \(/g), 1, 'the strength options still map');
    assert.equal(count(group, /<label\s+key=\{option\.value\}/g), 1, 'one wrapping label template');
    assert.equal(
      count(group, /focus-within:ring-2 focus-within:ring-primary/g),
      1,
      'the label template shows keyboard focus',
    );
  });

  it('keeps every radio attribute, class and conditional colour', () => {
    assert.equal(count(group, /type="radio"/g), 1, 'still a radio group in one template');
    assert.equal(count(group, /name="strength"/g), 1, 'the name stays strength');
    assert.ok(group.includes('value={option.value}'), 'the value stays');
    assert.ok(group.includes('checked={formData.strength === option.value}'), 'the checked state stays');
    assert.ok(
      group.includes('strength: e.target.value as \'required\' | \'recommended\' | \'helpful\','),
      'the handler stays',
    );
    assert.ok(group.includes('className="sr-only"'), 'the radio input stays visually hidden');
    assert.ok(group.includes('option.color'), 'the selected colour stays');
    assert.ok(group.includes("'bg-transparent border-border hover:bg-muted/50'"), 'the idle colour stays');
    assert.ok(group.includes('<span className="text-sm font-medium">{option.label}</span>'), 'the visible radio text stays');
  });

  it('adds no replaced name, role or pairing of its own', () => {
    assert.equal(count(group, /aria-label=/g), 0, 'no aria-label on the group');
    assert.equal(count(group, /aria-labelledby=/g), 0, 'no aria-labelledby on the group');
    assert.equal(count(group, /role=/g), 0, 'no explicit role on the group');
    assert.equal(count(group, /tabIndex=/g), 0, 'no tabIndex on the group');
    assert.equal(count(group, /\bid=/g), 0, 'no id on the group');
    assert.equal(count(group, /htmlFor=/g), 0, 'the radios stay implicitly wrapped');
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

describe('/admin/prerequisites Strength group: page-wide counts stay locked', () => {
  it('keeps the expected element counts', () => {
    assert.equal(count(page, /<label/g), 4, 'the Strength title is no longer a label');
    assert.equal(count(page, /<legend/g), 1, 'exactly one legend');
    assert.equal(count(page, /<fieldset/g), 1, 'exactly one fieldset');
    assert.equal(count(page, /<input/g), 2, 'no input added');
    assert.equal(count(page, /type="radio"/g), 1, 'still one radio template');
    assert.equal(count(page, /name="strength"/g), 1, 'still one strength group');
    assert.equal(count(page, /htmlFor=/g), 3, 'the three field labels stay paired');
    assert.equal(count(page, /\bid=/g), 3, 'no id added');
    assert.equal(count(page, /focus-visible/g), 14, 'no focus style added');
    assert.equal(count(page, /<button/g), 7, 'no button added');
    assert.equal(count(page, /type="button"/g), 6, 'no button type added');
    assert.equal(count(page, /aria-label=/g), 3, 'no aria-label added');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('<fieldset>'), false, `${file} gained the group wrapper`);
      assert.equal(other.includes('form-label'), false, `${file} gained the group title`);
      assert.equal(other.includes('name="strength"'), false, `${file} gained the radio group`);
    }
  });
});

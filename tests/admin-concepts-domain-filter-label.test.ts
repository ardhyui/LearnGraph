/**
 * The domain filter select of admin → Concepts carries a visible label
 * (`src/routes/admin/concepts.tsx`).
 *
 * The toolbar select filtered the concept list by domain without any
 * accessible name: its only marker was the decorative `Filter` icon, so a
 * screen reader announced a bare "combobox" with no clue about what it
 * filters. This shard closes the icon audit of the page by giving the
 * select a real `<label htmlFor>` — the pattern of the learner pickers on
 * `/progress` (`useId` + `<label htmlFor>` + `<select id>`) — and hiding the
 * `Filter` icon, which is now pure decoration next to the text label.
 *
 * This file locks exactly those additions: the label with its exact class
 * and **Domain** text sits between the Filter icon and the select, the
 * select gains `id={filterSelectId}` as its first attribute before
 * `value={filterDomain}` while keeping its handler, class and options, the
 * `useId` import and its call right after the `filterDomain` state (the six
 * form field ids of the later label cycle share the same import),
 * the Filter icon hidden exactly once with the attribute last and the
 * un-hidden version gone, the thirteen icons hidden by PR #275/#276
 * unchanged, the icon inventory (14 usages, 14 hidden, 0 visible), the
 * file-wide counts and that no data path was added. Keyboard focus is
 * locked separately by `tests/admin-concepts-button-focus.test.ts`, the
 * button names by `tests/admin-concepts-icon-button-aria.test.ts`, and the
 * decorative icon hiding by `tests/admin-concepts-icon-aria-hidden.test.ts`.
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

/** The whole `<select>...</select>` element of the domain filter. */
const selectAt = page.indexOf('id={filterSelectId}');
const selectOpen = page.lastIndexOf('<select', selectAt);
const selectClose = page.indexOf('</select>', selectAt);
const FILTER_SELECT = page.slice(selectOpen, selectClose + '</select>'.length);

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|BookOpen|Edit|Filter|Loader2|Plus|Save|Trash2|X)\b[^>]*\/>/g;

describe('/admin/concepts: the domain filter select is labelled', () => {
  it('renders the label once with its exact class and the Domain text', () => {
    assert.equal(
      count(
        page,
        /<label htmlFor=\{filterSelectId\} className="text-sm font-medium text-foreground">\s*Domain\s*<\/label>/g,
      ),
      1,
      'the label carries its exact class and the Domain text',
    );
    assert.equal(
      count(page, /<label htmlFor=/g),
      7,
      'the filter label plus the six form field labels point at a field',
    );
  });

  it('places the label between the Filter icon and the select', () => {
    const iconAt = page.indexOf('<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />');
    const labelAt = page.indexOf('<label htmlFor={filterSelectId}');
    assert.ok(iconAt >= 0, 'the hidden Filter icon is rendered');
    assert.ok(labelAt > iconAt, 'the label follows the Filter icon');
    assert.ok(selectAt > labelAt, 'the label sits before the select');
  });

  it('keeps the select wiring: id first, then value, handler, class and options', () => {
    assert.ok(selectOpen >= 0 && selectClose > selectOpen, 'the filter select is rendered');
    assert.ok(FILTER_SELECT.startsWith('<select'), 'the slice starts at the select');
    const idAt = FILTER_SELECT.indexOf('id={filterSelectId}');
    const valueAt = FILTER_SELECT.indexOf('value={filterDomain}');
    const handlerAt = FILTER_SELECT.indexOf('onChange={(e) => setFilterDomain(e.target.value)}');
    const classAt = FILTER_SELECT.indexOf('className="form-input py-2 min-w-[180px]"');
    assert.ok(idAt > 0, 'the select carries the generated id');
    assert.ok(idAt < valueAt, 'the id comes before the value');
    assert.ok(valueAt < handlerAt, 'the value comes before the handler');
    assert.ok(handlerAt < classAt, 'the handler comes before the class');
    assert.ok(FILTER_SELECT.includes('<option value="">All Domains</option>'), 'the default option stays');
    assert.ok(FILTER_SELECT.includes('{DOMAINS.map((d) => ('), 'the domain options stay');
    assert.ok(page.includes('const filteredConcepts = useMemo(() => {'), 'the filter logic stays');
  });

  it('declares the id with a single useId call after the filterDomain state', () => {
    assert.ok(
      page.includes("import { useState, useMemo, useId, useRef } from 'react';"),
      'useId is imported from react',
    );
    assert.equal(page.split('useId()').length - 1, 7, 'the filter id and six field ids call useId');
    assert.equal(
      page.split('const filterSelectId = useId();').length - 1,
      1,
      'the call declares filterSelectId',
    );
    const stateAt = page.indexOf("const [filterDomain, setFilterDomain] = useState('');");
    const callAt = page.indexOf('const filterSelectId = useId();');
    assert.ok(stateAt >= 0 && callAt > stateAt, 'the call follows the filterDomain state');
    assert.equal(
      page.split('id={filterSelectId}').length - 1,
      1,
      'the generated id is used once, on the select',
    );
  });
});

describe('/admin/concepts: the Filter icon is now hidden', () => {
  it('hides the Filter icon exactly once, with the attribute last', () => {
    assert.equal(
      page.split('<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />').length - 1,
      1,
      'the hidden Filter icon appears exactly once',
    );
    assert.equal(
      page.split('<Filter className="w-4 h-4 text-muted-foreground" />').length - 1,
      0,
      'the un-hidden Filter icon is gone',
    );
    const icon = '<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />';
    assert.ok(
      icon.endsWith('aria-hidden="true" />'),
      'the attribute is the last one before the self-closing bracket',
    );
  });

  it('keeps the thirteen icons hidden by the earlier shards', () => {
    const hiddenBefore = [
      '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
      '<BookOpen className="w-6 h-6 text-emerald-500" aria-hidden="true" />',
      '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
      '<Plus className="w-4 h-4" aria-hidden="true" />',
      '<Save className="w-4 h-4" aria-hidden="true" />',
      '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
      '<BookOpen className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
      '<Plus className="w-4 h-4 mr-2" aria-hidden="true" />',
      '<BookOpen className="w-6 h-6 text-white" aria-hidden="true" />',
      '<X className="w-4 h-4" aria-hidden="true" />',
      '<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
      '<Edit className="w-4 h-4" aria-hidden="true" />',
      '<Trash2 className="w-4 h-4" aria-hidden="true" />',
    ];
    for (const icon of hiddenBefore) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 14, 'fourteen lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 14, 'every icon is now hidden');
    assert.equal(unhidden.length, 0, 'the icon audit of the page is closed');
    assert.ok(
      hidden.includes('<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />'),
      'the Filter icon counts as hidden',
    );
  });
});

describe('/admin/concepts: the page around the label stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 14, 'the fourteen icons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 14, 'fourteen lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 7, 'the four icon-only buttons plus the three slider names stay; the label is not an aria-label');
    assert.equal(count(page, /htmlFor=/g), 7, 'the filter label plus six form field labels');
    assert.equal(count(page, /focus-visible/g), 25, 'the focus pairs of the eight buttons plus the three slider trios stay');
    assert.equal(count(page, /<button/g), 8, 'the eight buttons stay');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /role=/g), 3, 'the two status roles and the error alert stay');
    assert.equal(count(page, /className="sr-only"/g), 2, 'the two sr-only lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'the id, save and delete guards stay');
    assert.equal(count(page, /title="Edit"/g), 1, 'Edit keeps its title');
    assert.equal(count(page, /title="Delete"/g), 1, 'Delete keeps its title');
  });

  it('adds no live region, role or tabIndex beyond the existing ones', () => {
    assert.equal(count(page, /aria-live/g), 2, 'no new live region');
    assert.equal(count(page, /role=/g), 3, 'no new role beyond the error alert');
    assert.equal(count(page, /tabIndex/g), 2, 'the page heading and the form heading are focusable');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-concepts-domain-filter'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('filterSelectId'), false, `${file} gained the select id`);
    }
  });
});

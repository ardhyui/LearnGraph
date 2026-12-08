/**
 * The psychometric category accordion of admin → Psychometrics points its
 * header at the panel it controls.
 *
 * `src/routes/admin/psychometrics.tsx` renders a collapsible header per
 * domain category in the **Domain Scores by Category** cards. Its header
 * already announced `aria-expanded`, but the score panel it reveals had no
 * `id`, so assistive technology could not associate the two. This cycle adds
 * a conditional `aria-controls={expandedCategories.has(category) ?
 * `psychometrics-category-${index}` : undefined}` right after `aria-expanded`
 * and a matching `id={`psychometrics-category-${index}`}` on the panel
 * wrapper. The id is built from the map index because category names contain
 * spaces ("Big Five") and would not make valid ids.
 *
 * This file locks exactly those two additions: the header's
 * conditional `aria-controls` exactly once between `aria-expanded` and
 * `className`, the panel's matching `id` exactly once as its first attribute
 * inside the expanded (`expandedCategories.has(category)`) branch, the two
 * template literals exactly twice in the file, the handler/chevrons/labels/
 * score dots/`motion.div`/`AnimatePresence` structure, the file-wide
 * attribute counts, and confirms that no data path was added. The state
 * announcement is locked by `tests/admin-psychometrics-accordion-a11y.test.ts`;
 * keyboard focus by `tests/admin-psychometrics-button-focus.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return page.slice(open, close + '</button>'.length);
};

const CATEGORY = buttonAt('onClick={() => toggleCategory(category)}');
const EXPANDED_ATTR = 'aria-expanded={expandedCategories.has(category)}';
const CONTROLS_ATTR =
  'aria-controls={expandedCategories.has(category) ? `psychometrics-category-${index}` : undefined}';
const PANEL_ID = 'id={`psychometrics-category-${index}`}';

describe('/admin/psychometrics: the category header points at its panel', () => {
  it('the header carries the conditional aria-controls exactly once', () => {
    assert.equal(CATEGORY.split(CONTROLS_ATTR).length - 1, 1, 'aria-controls appears exactly once');
    assert.equal(count(CATEGORY, /aria-controls/g), 1, 'the header declares aria-controls once');
  });

  it('places aria-controls right after aria-expanded and before the class', () => {
    const handlerAt = CATEGORY.indexOf('onClick={() => toggleCategory(category)}');
    const expandedAt = CATEGORY.indexOf(EXPANDED_ATTR);
    const controlsAt = CATEGORY.indexOf(CONTROLS_ATTR);
    const classAt = CATEGORY.indexOf(
      'className="w-full px-6 py-4 flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
    );
    assert.ok(expandedAt > handlerAt, 'aria-expanded still follows the handler');
    assert.ok(controlsAt > expandedAt, 'aria-controls sits after aria-expanded');
    assert.ok(classAt > controlsAt, 'aria-controls sits before the class');
    assert.match(CATEGORY, /^<button\s+type="button"/, 'the header still starts with its type');
  });

  it('the panel wrapper carries the matching id exactly once as its first attribute', () => {
    assert.equal(page.split(PANEL_ID).length - 1, 1, 'the panel id appears exactly once');
    assert.ok(
      page.includes(`<div ${PANEL_ID} className="p-6 space-y-6">`),
      'the id is the first attribute of the score panel wrapper',
    );
  });

  it('the id template is shared by the button and the panel exactly twice', () => {
    assert.equal(
      count(page, /psychometrics-category-\$\{index\}/g),
      2,
      'one template on the header, one on the panel',
    );
  });

  it('keeps aria-controls off the closed header (it is conditional)', () => {
    assert.ok(
      CONTROLS_ATTR.includes('expandedCategories.has(category) ?'),
      'aria-controls is only set while the category is expanded',
    );
    assert.ok(CONTROLS_ATTR.includes(': undefined}'), 'the closed branch leaves it undefined');
  });
});

describe('/admin/psychometrics: the accordion around the panel stays locked', () => {
  it('keeps the handler, both chevrons and the label', () => {
    assert.ok(CATEGORY.includes('onClick={() => toggleCategory(category)}'), 'the toggle handler stays');
    assert.ok(
      CATEGORY.includes('<ChevronDown className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'ChevronDown stays hidden',
    );
    assert.ok(
      CATEGORY.includes('<ChevronRight className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'ChevronRight stays hidden',
    );
    assert.ok(
      CATEGORY.includes('<span className="font-semibold text-foreground">{category}</span>'),
      'the category label stays',
    );
    assert.ok(
      CATEGORY.includes('<span className="text-sm text-muted-foreground">({domains.length} domains)</span>'),
      'the domain count stays',
    );
  });

  it('keeps the AnimatePresence panel and its expanded conditional', () => {
    const close = page.indexOf('</button>', page.indexOf(EXPANDED_ATTR));
    assert.ok(close > 0, 'the header closes after aria-expanded');
    const panel = page.slice(close, close + 600);
    assert.ok(panel.includes('<AnimatePresence>'), 'the AnimatePresence wrapper follows the header');
    assert.ok(
      panel.includes('{expandedCategories.has(category) && ('),
      'the panel is still rendered only for the expanded category',
    );
    assert.ok(panel.includes(PANEL_ID), 'the matching id lives inside the expanded branch');
  });

  it('keeps the category map with its index and the toggle helper', () => {
    assert.ok(
      page.includes('{Object.entries(DOMAIN_CATEGORIES).map(([category, domains], index) => ('),
      'the category map still yields the index',
    );
    assert.ok(page.includes('function toggleCategory(category: string) {'), 'the toggle helper stays');
  });
});

describe('/admin/psychometrics: the file around the accordion stays locked', () => {
  it('adds no new button, type or data attribute', () => {
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /aria-controls/g), 1, 'only the accordion header controls a panel');
    assert.equal(count(page, /aria-hidden/g), 15, 'the fifteen icons stay hidden');
    assert.equal(count(page, /<button/g), 5, 'no button is added');
    assert.equal(count(page, /type="button"/g), 5, 'no plain-button type is added');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'no live region is added');
    assert.equal(count(page, /focus-visible/g), 10, 'the focus pairs of the five buttons stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('psychometrics-category-'),
        false,
        `${file} gained page attributes`,
      );
    }
  });
});

/**
 * The psychometric category accordion of admin → Psychometrics points its
 * expanded header at the panel it controls.
 *
 * `src/routes/admin/psychometrics.tsx` renders a collapsible header per
 * domain category in the **Domain Scores by Category** cards. The header
 * already announced its expanded/collapsed state through
 * `aria-expanded={expandedCategories.has(category)}`, but it did not name the
 * panel it expands. This cycle adds
 * `aria-controls={expandedCategories.has(category) ? \`psychometrics-category-${index}\` : undefined}`
 * right after `aria-expanded`, and gives the score panel wrapper
 * `<div className="p-6 space-y-6">` the matching
 * `id={\`psychometrics-category-${index}\`}` as its first attribute. The id is
 * built from the map index rather than the category name, because category
 * names such as "Big Five" contain spaces.
 *
 * This file locks the conditional pairing: `aria-controls` is only present
 * while the panel is rendered, both sides use the same
 * `psychometrics-category-${index}` template, and the surrounding header,
 * chevrons, label, domain count, score dots and `motion.div`/`AnimatePresence`
 * structure stay untouched. The expanded/collapsed semantics and icon hiding
 * remain locked by `tests/admin-psychometrics-accordion-a11y.test.ts`.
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
const CONTROLS_ATTR =
  'aria-controls={expandedCategories.has(category) ? `psychometrics-category-${index}` : undefined}';
const PANEL_ID = 'id={`psychometrics-category-${index}`}';

describe('/admin/psychometrics: the category header names its panel', () => {
  it('carries the conditional aria-controls exactly once, right after aria-expanded and before the class', () => {
    assert.equal(CATEGORY.split(CONTROLS_ATTR).length - 1, 1, 'aria-controls appears exactly once');
    const expandedAt = CATEGORY.indexOf('aria-expanded={expandedCategories.has(category)}');
    const controlsAt = CATEGORY.indexOf(CONTROLS_ATTR);
    const classAt = CATEGORY.indexOf(
      'className="w-full px-6 py-4 flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
    );
    assert.ok(expandedAt >= 0, 'the header keeps aria-expanded');
    assert.ok(controlsAt > expandedAt, 'aria-controls sits right after aria-expanded');
    assert.ok(classAt > controlsAt, 'aria-controls sits before the class');
  });

  it('controls the panel only while it is rendered', () => {
    assert.ok(
      CONTROLS_ATTR.startsWith('aria-controls={expandedCategories.has(category) ?'),
      'aria-controls is conditional on the expanded state',
    );
    assert.ok(CONTROLS_ATTR.includes('`psychometrics-category-${index}`'), 'the id is built from the map index');
    assert.ok(CONTROLS_ATTR.endsWith(': undefined}'), 'the attribute is undefined while collapsed');
    assert.equal(
      CATEGORY.includes('aria-controls={`psychometrics-category-${index}`}'),
      false,
      'no unconditional aria-controls is added',
    );
  });
});

describe('/admin/psychometrics: the panel carries the matching id', () => {
  it('gives the score panel wrapper the same id template exactly once', () => {
    assert.equal(page.split(PANEL_ID).length - 1, 1, 'the panel id appears exactly once');
    assert.equal(
      page.split('`psychometrics-category-${index}`').length - 1,
      2,
      'the header and the panel share the same id template',
    );
  });

  it('keeps the id as the first attribute of the panel wrapper', () => {
    const panelAt = page.indexOf(PANEL_ID);
    assert.ok(panelAt >= 0, 'the panel wrapper exists');
    const open = page.lastIndexOf('<div', panelAt);
    assert.ok(open >= 0, 'the panel wrapper has an opening tag');
    assert.equal(
      page.slice(open, panelAt),
      '<div ',
      'the id is the first attribute after the tag name',
    );
    const afterId = page.slice(panelAt, panelAt + PANEL_ID.length + 80);
    assert.ok(
      afterId.includes('className="p-6 space-y-6"'),
      'the score panel keeps its classes right after the id',
    );
  });

  it('places the panel id inside the expanded conditional and the AnimatePresence wrapper', () => {
    const headerClose = page.indexOf('</button>', page.indexOf('aria-expanded={expandedCategories.has(category)}'));
    assert.ok(headerClose > 0, 'the header closes before the panel');
    const conditionalAt = page.indexOf('{expandedCategories.has(category) && (', headerClose);
    const panelAt = page.indexOf(PANEL_ID);
    assert.ok(conditionalAt > headerClose, 'the panel conditional follows the header');
    assert.ok(panelAt > conditionalAt, 'the panel id sits inside the expanded conditional');
    assert.ok(
      page.slice(headerClose, panelAt).includes('<AnimatePresence>'),
      'the AnimatePresence wrapper stays between the header and the panel',
    );
  });
});

describe('/admin/psychometrics: the accordion stays locked', () => {
  it('keeps the handler, the chevrons, the label, the domain count and the score dots', () => {
    assert.ok(CATEGORY.startsWith('<button'), 'the header stays a button');
    assert.equal(CATEGORY.split('onClick={() => toggleCategory(category)}').length - 1, 1, 'the handler appears once');
    assert.ok(
      CATEGORY.includes('{expandedCategories.has(category) ? ('),
      'the open chevron branch stays',
    );
    assert.ok(
      CATEGORY.includes('<ChevronDown className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'the open chevron stays hidden',
    );
    assert.ok(
      CATEGORY.includes('<ChevronRight className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'the closed chevron stays hidden',
    );
    assert.ok(
      CATEGORY.includes('<span className="font-semibold text-foreground">{category}</span>'),
      'the category label stays',
    );
    assert.ok(
      CATEGORY.includes('<span className="text-sm text-muted-foreground">({domains.length} domains)</span>'),
      'the domain count stays',
    );
    assert.ok(
      CATEGORY.includes("className={cn('w-2 h-2 rounded-full', getScoreColor(score))}"),
      'the score dot keeps its colour helper',
    );
    assert.ok(
      CATEGORY.includes('title={`${getDomainName(domain)}: ${score}`'),
      'the score dot keeps its title tooltip',
    );
    assert.ok(
      CATEGORY.includes('<div key={domain} className="w-2 h-2 rounded-full bg-muted" />'),
      'the unscored dot fallback stays',
    );
  });

  it('keeps the category map and the motion card', () => {
    assert.ok(
      page.includes('{Object.entries(DOMAIN_CATEGORIES).map(([category, domains], index) => ('),
      'the category map with its index stays',
    );
    assert.ok(page.includes('className="glass-card overflow-hidden"'), 'the glass card stays');
    assert.ok(page.includes('<AnimatePresence>'), 'the AnimatePresence wrapper stays');
    assert.ok(page.includes('initial={{ height: 0, opacity: 0 }}'), 'the panel motion stays');
  });
});

describe('/admin/psychometrics: the page around the accordion stays locked', () => {
  it('adds no other attribute, button or type', () => {
    assert.equal(count(page, /aria-controls/g), 1, 'only the category header controls a panel');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /<button/g), 5, 'no button is added');
    assert.equal(count(page, /type="button"/g), 5, 'no plain-button type is added');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'no live region is added');
    assert.equal(count(page, /aria-hidden/g), 15, 'the decorative icons stay hidden');
    assert.equal(count(page, /focus-visible/g), 13, 'the focus pairs of the five buttons and the slider stay');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('psychometrics-category'),
        false,
        `${file} gained the panel id`,
      );
    }
  });
});

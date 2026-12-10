/**
 * The psychometric category accordion of the Data Entry page links each header
 * to the panel it controls.
 *
 * `src/routes/data-entry.tsx` already announced `aria-expanded` per category,
 * but the header never said which region it expanded and the animated panel
 * had no `id` to point at. Screen-reader users got the state without the
 * target. This cycle adds `aria-controls` on the header (only while the panel
 * is expanded, because the panel is only rendered then) and a matching `id` on
 * the `motion.div` panel, both derived from the map index so category names
 * with spaces never leak into an id.
 *
 * This file locks the conditional `aria-controls` exactly once between
 * `aria-expanded` and `className`, the panel `id` template as the first
 * attribute of the expanded branch inside `AnimatePresence`, their matching
 * `index` source, the untouched handler/chevrons/labels/score count, the old
 * tablist `aria-controls` pair, the file-wide counts and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const BUTTON_ANCHOR = 'onClick={() => toggleCategory(category)}';
const EXPANDED_ATTR = 'aria-expanded={expandedCategories.includes(category)}';
const PANEL_ID = 'id={`data-entry-psychometric-panel-${index}`}';
const CONTROLS_ATTR =
  'aria-controls={expandedCategories.includes(category) ? `data-entry-psychometric-panel-${index}` : undefined}';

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

const HEADER = buttonAt(BUTTON_ANCHOR);

/** The accordion body: from the category map entry through its panel close. */
const MAP_ANCHOR = '{Object.entries(PSYCHOMETRIC_CATEGORIES).map(([category, domains], index) => (';
const mapStart = page.indexOf(MAP_ANCHOR);
assert.ok(mapStart > 0, 'the category map is rendered with its index');
const headerClose = page.indexOf('</button>', page.indexOf(BUTTON_ANCHOR)) + '</button>'.length;
const PANEL_START_ANCHOR = '{expandedCategories.includes(category) && (';
const panelBranchStart = page.indexOf(PANEL_START_ANCHOR, headerClose);
assert.ok(panelBranchStart > headerClose, 'the expanded panel branch follows the header');
const panelBranchEnd = page.indexOf('</AnimatePresence>', panelBranchStart);
assert.ok(panelBranchEnd > panelBranchStart, 'the panel branch is closed by AnimatePresence');
const PANEL_BRANCH = page.slice(panelBranchStart, panelBranchEnd);

describe('/data-entry psychometric accordion: the header controls its panel', () => {
  it('carries the conditional aria-controls exactly once', () => {
    assert.equal(page.split(CONTROLS_ATTR).length - 1, 1, 'the conditional aria-controls appears exactly once');
    assert.equal(count(HEADER, /aria-controls/g), 1, 'the header carries the attribute once');
  });

  it('sits right after aria-expanded and before the class', () => {
    const expandedAt = HEADER.indexOf(EXPANDED_ATTR);
    const controlsAt = HEADER.indexOf(CONTROLS_ATTR);
    const classAt = HEADER.indexOf('className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-accent transition-colors focus-visible:outline-2 focus-visible:outline-primary"');
    assert.ok(expandedAt > HEADER.indexOf(BUTTON_ANCHOR), 'aria-expanded follows the handler');
    assert.ok(controlsAt > expandedAt, 'aria-controls sits after aria-expanded');
    assert.ok(classAt > controlsAt, 'aria-controls sits before the class');
    assert.match(HEADER, /^<button\s+type="button"/, 'the header still starts with its type');
  });

  it('controls the panel only while it is expanded', () => {
    assert.ok(CONTROLS_ATTR.includes('expandedCategories.includes(category) ?'), 'the attribute is conditional on expansion');
    assert.ok(CONTROLS_ATTR.includes(': undefined}'), 'the attribute is absent while collapsed');
  });
});

describe('/data-entry psychometric accordion: the panel carries the matching id', () => {
  it('puts the id template as the first attribute of the panel', () => {
    assert.equal(page.split(PANEL_ID).length - 1, 1, 'the panel id appears exactly once');
    assert.match(
      PANEL_BRANCH,
      /<motion\.div\s+id=\{`data-entry-psychometric-panel-\$\{index\}`\}\s+initial=/,
      'the panel opens with its id before the animation props',
    );
  });

  it('stays inside the expanded branch and after AnimatePresence', () => {
    assert.ok(PANEL_BRANCH.startsWith(PANEL_START_ANCHOR), 'the branch still guards on the expanded category');
    const animateAt = page.lastIndexOf('<AnimatePresence>', panelBranchStart);
    assert.ok(animateAt > headerClose, 'the accordion AnimatePresence wraps the panel');
    assert.ok(panelBranchStart > animateAt, 'the expanded branch sits inside AnimatePresence');
    assert.ok(PANEL_BRANCH.indexOf(PANEL_ID) > PANEL_BRANCH.indexOf(PANEL_START_ANCHOR), 'the id lives inside the branch');
  });

  it('derives both ends of the pair from the same index', () => {
    assert.ok(MAP_ANCHOR.includes(', index) => ('), 'the map exposes the index');
    assert.ok(CONTROLS_ATTR.includes('psychometric-panel-${index}'), 'the header uses the index');
    assert.ok(PANEL_ID.includes('psychometric-panel-${index}'), 'the panel uses the index');
  });
});

describe('/data-entry psychometric accordion: the accordion around the pair stays locked', () => {
  it('keeps the handler, chevrons, label and score count', () => {
    assert.equal(HEADER.split(BUTTON_ANCHOR).length - 1, 1, 'the handler stays once');
    assert.ok(HEADER.includes('<ChevronDown className="w-4 h-4" aria-hidden="true" />'), 'the open chevron stays');
    assert.ok(HEADER.includes('<ChevronRight className="w-4 h-4" aria-hidden="true" />'), 'the closed chevron stays');
    assert.ok(HEADER.includes('<span className="text-sm font-medium text-foreground">{category}</span>'), 'the label stays');
    assert.ok(
      HEADER.includes('{domains.filter(d => psychometricScores[d.id]).length}/{domains.length}'),
      'the score count stays',
    );
  });

  it('keeps the panel classes and animation props', () => {
    assert.ok(
      PANEL_BRANCH.includes('className="px-3 pb-3 space-y-2 border-t border-border"'),
      'the panel keeps its classes',
    );
    assert.ok(PANEL_BRANCH.includes('initial={{ height: 0, opacity: 0 }}'), 'the initial animation stays');
    assert.ok(PANEL_BRANCH.includes("animate={{ height: 'auto', opacity: 1 }}"), 'the open animation stays');
    assert.ok(PANEL_BRANCH.includes('exit={{ height: 0, opacity: 0 }}'), 'the exit animation stays');
  });

  it('leaves the tablist aria-controls pair untouched', () => {
    assert.ok(
      page.includes('aria-controls={isActive ? `data-entry-panel-${tab.id}` : undefined}'),
      'the tablist keeps its own conditional pair',
    );
    assert.equal(count(page, /data-entry-panel-/g), 6, 'the five tab panels and their header pair stay');
  });
});

describe('/data-entry psychometric accordion: file-wide counts and no new data path', () => {
  it('keeps the counts the spec expects', () => {
    assert.equal(count(page, /aria-controls/g), 2, 'the tablist pair plus the accordion header');
    assert.equal(count(page, /data-entry-psychometric-panel-\$\{index\}/g), 2, 'the header and the panel use the template');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /<button/g), 10, 'the ten plain buttons stay');
    assert.equal(count(page, /type="button"/g), 11, 'the plain-button types stay');
    assert.equal(count(page, /<motion\.button/g), 5, 'no motion button is added');
    assert.equal(count(page, /aria-hidden/g), 32, 'the icon hiding stays unchanged');
    assert.equal(count(page, /focus-visible/g), 44, 'the focus pairs plus the mastery focus line stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('data-entry-psychometric-panel'),
        false,
        `${file} gained the panel wiring`,
      );
    }
  });
});

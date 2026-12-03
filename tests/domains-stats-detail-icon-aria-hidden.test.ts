/**
 * The last two decorative icons of `/domains` are hidden from screen readers.
 *
 * `src/routes/domains.tsx` renders eleven lucide icon usages. The icon audit
 * of PR #247 only searched for literal named icons, so two patterns escaped
 * it: the dynamic `<Icon ... />` rendered 4× through `statCards.map` (its
 * component comes from the card config, not from a literal tag name) and the
 * `Layers` next to the "Category:" label of the details panel. Both are
 * decorative — `{card.value}` and `{card.label}` carry the whole meaning of a
 * stat card, and the "Category:" text carries the meaning of the panel row —
 * so without `aria-hidden` a screen reader announced their names ("brain",
 * "layers", "link-2", "zap") on top of that text.
 *
 * This cycle adds `aria-hidden="true"` as the last attribute of both tags,
 * which closes the icon audit of this file: all eleven usages are now
 * decorative and hidden. This file locks both tags (each hidden exactly once
 * with the attribute last, the version without the attribute gone), the
 * `statCards` config and the value/label lines the card icon decorates, the
 * "Category:" row the `Layers` icon decorates, the nine icons that were
 * already hidden, the icon inventory, the file-wide counts, and confirms
 * that no data path was added. The three toolbar buttons are locked by
 * `tests/domains-toolbar-button-focus.test.ts` and
 * `tests/domains-toolbar.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'domains.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The stat card icon rendered 4× via `statCards.map`, now hidden. */
const STAT_CARD_ICON = `<Icon className="w-5 h-5" style={{ color: card.gradient.includes('blue') ? '#3b82f6' : card.gradient.includes('purple') ? '#a855f7' : card.gradient.includes('emerald') ? '#10b981' : '#f59e0b' }} aria-hidden="true" />`;

/** The details panel category icon, now hidden. */
const DETAIL_CATEGORY_ICON = '<Layers size={16} className="text-muted-foreground" aria-hidden="true" />';

/** The same two tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = [STAT_CARD_ICON, DETAIL_CATEGORY_ICON].map((icon) =>
  icon.replace(' aria-hidden="true"', ''),
);

/** The five distinct icons that were already hidden (the eye lines render two icons each). */
const ALREADY_HIDDEN = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Brain className="w-6 h-6 text-white" aria-hidden="true" />',
  `<RefreshCw size={18} className={loading ? 'animate-spin' : ''} aria-hidden="true" />`,
  '<Users size={18} className="text-muted-foreground" aria-hidden="true" />',
  '<RefreshCw className="w-8 h-8 text-muted-foreground animate-spin mx-auto mb-4" aria-hidden="true" />',
] as const;

/** The stat card configuration the dynamic icon is drawn from. */
const STAT_CARDS = [
  "{ label: 'Domains', value: stats.domains, icon: Brain, gradient: 'from-blue-500 to-cyan-500', bg: 'bg-blue-500/10' },",
  "{ label: 'Categories', value: stats.categories, icon: Layers, gradient: 'from-purple-500 to-violet-500', bg: 'bg-purple-500/10' },",
  "{ label: 'Correlations', value: stats.correlations, icon: Link2, gradient: 'from-emerald-500 to-green-500', bg: 'bg-emerald-500/10' },",
  "{ label: 'Subscale Groups', value: stats.subscaleGroups, icon: Zap, gradient: 'from-amber-500 to-orange-500', bg: 'bg-amber-500/10' },",
] as const;

/** Every lucide icon usage the page renders, including the dynamic `<Icon>` card icon. */
const ICONS = /<(AlertCircle|Brain|Eye|EyeOff|Icon|Layers|RefreshCw|Users)\b[^>]*\/>/g;

describe('/domains: the stat card and details panel icons are hidden', () => {
  it('hides both icons exactly once, with the attribute last', () => {
    for (const icon of [STAT_CARD_ICON, DETAIL_CATEGORY_ICON]) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders either icon without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('keeps the already-hidden icons unchanged', () => {
    for (const icon of ALREADY_HIDDEN) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} stays as it was`);
    }
    assert.equal(count(page, /<Eye size=\{18\} aria-hidden="true" \/>/g), 2, 'both visible-eye icons stay hidden');
    assert.equal(count(page, /<EyeOff size=\{18\} aria-hidden="true" \/>/g), 2, 'both hidden-eye icons stay hidden');
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 11, 'eleven lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 11, 'all eleven usages are hidden');
    assert.equal(unhidden.length, 0, 'the icon audit of this file is closed');
    assert.ok(hidden.includes(STAT_CARD_ICON), 'the stat card icon counts as hidden');
    assert.ok(hidden.includes(DETAIL_CATEGORY_ICON), 'the details panel icon counts as hidden');
  });
});

describe('/domains: the card and panel context stays locked', () => {
  it('keeps the statCards configuration the icon is drawn from', () => {
    assert.ok(page.includes('const Icon = card.icon;'), 'the card icon is still dynamic');
    for (const config of STAT_CARDS) {
      assert.equal(page.split(config).length - 1, 1, `${config} stays exactly once`);
    }
  });

  it('keeps the value and label lines the card icon decorates', () => {
    assert.ok(
      page.includes('<div className="text-2xl font-bold text-foreground">{card.value}</div>'),
      'the card value line stays',
    );
    assert.ok(
      page.includes('<div className="text-xs text-muted-foreground">{card.label}</div>'),
      'the card label line stays',
    );
    assert.ok(
      page.includes(
        "cn('mx-auto w-10 h-10 rounded-xl flex items-center justify-center mb-2', card.bg)",
      ),
      'the icon wrapper keeps its classes',
    );
  });

  it('keeps the Category row the details panel icon decorates', () => {
    assert.ok(
      page.includes('<GraphDetailPanel open={!!selectedDomain} title={selectedDomain?.name} onClose={closeDetails}>'),
      'the details panel stays',
    );
    assert.ok(
      page.includes('<span className="text-sm text-muted-foreground">Category:</span>'),
      'the Category label stays',
    );
    assert.ok(
      page.includes('CATEGORY_COLORS[selectedDomain.canonicalCategory]?.bg'),
      'the category colour mapping stays',
    );
    assert.ok(
      page.includes('CATEGORY_COLORS[selectedDomain.canonicalCategory]?.text'),
      'the category text colour mapping stays',
    );
    assert.ok(
      page.includes('{selectedDomain.canonicalCategory}'),
      'the category value stays',
    );
  });
});

describe('/domains: the page around the icons stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 11, 'nine old icons plus the two new icons');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 9, 'nine lines carry the attribute, the eye lines hold two icons each');
    assert.equal(count(page, /focus-visible/g), 6, 'the focus pairs stay');
    assert.equal(count(page, /<button/g), 0, 'no plain button is added');
    assert.equal(count(page, /<motion\.button/g), 3, 'the three motion buttons stay');
    assert.equal(count(page, /type="button"/g), 3, 'the three motion buttons keep their type');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is added');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the polite status line stays');
    assert.equal(count(page, /aria-pressed/g), 2, 'the two toggles stay pressed buttons');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('domains-stats-detail-icon'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

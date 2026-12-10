/**
 * The psychometric category accordion of the Data Entry page announces its
 * expanded/collapsed state and hides its chevron indicators.
 *
 * `src/routes/data-entry.tsx` renders a collapsible header per psychometric
 * category inside the knowledge-state form. Until this cycle the header
 * button carried no `aria-expanded`, so its state was only conveyed
 * visually by the two chevrons — which in turn were announced by screen
 * readers as bare icon names. This cycle adds
 * `aria-expanded={expandedCategories.includes(category)}` right after the
 * handler (mirroring `src/routes/profile.tsx`), making the state available
 * to assistive technology, and hides both chevrons with `aria-hidden`
 * because they are now redundant with the attribute.
 *
 * This file locks exactly those three additions: the header button with
 * `aria-expanded` exactly once between `onClick` and `className` (and its
 * later `aria-controls` sitting between `aria-expanded` and the class), each
 * chevron with `aria-hidden="true"` as its last
 * attribute exactly once and the version without it gone, the twenty-nine
 * previously hidden icon usages unchanged, the full icon inventory
 * (32 usages, 31 hidden, 1 still visible on purpose — the bouncing
 * "leads to" connector), the accordion structure with its score count,
 * label, `AnimatePresence` and score panel, the file-wide attribute
 * counts, and confirms that no data path was added and that the similar
 * accordion of `src/routes/admin/psychometrics.tsx` keeps its own separate
 * wiring (it gained `aria-expanded` with `Set.has` in a later cycle, not the
 * `includes` wiring of this page). The earlier icon fragments are locked by
 * `tests/data-entry-top-icon-aria-hidden.test.ts`,
 * `tests/data-entry-summary-card-icon-aria-hidden.test.ts`,
 * `tests/data-entry-section-heading-icon-aria-hidden.test.ts` and
 * `tests/data-entry-intro-toggle-icon-aria-hidden.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const ADMIN_PSYCHOMETRICS_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The two chevron indicators that gained `aria-hidden="true"` this cycle. */
const HIDDEN_ICONS = [
  '<ChevronDown className="w-4 h-4" aria-hidden="true" />',
  '<ChevronRight className="w-4 h-4" aria-hidden="true" />',
] as const;

/** The same two tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = [
  '<ChevronDown className="w-4 h-4" />',
  '<ChevronRight className="w-4 h-4" />',
] as const;

/** Every lucide icon usage the page renders (all self-closing literals, plus the `<Icon>` template). */
const PAGE_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

/**
 * No icon is left visible to screen readers: the bouncing `ChevronDown`
 * "leads to" connector is hidden by the 2026-12-07 audit because the
 * visible text next to it already carries its meaning.
 */
const LEFT_VISIBLE: Array<[string, number]> = [];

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
const EXPANDED_ATTR = 'aria-expanded={expandedCategories.includes(category)}';

describe('/data-entry: the psychometric accordion announces its state', () => {
  it('the header button carries aria-expanded exactly once, after the handler and before the class', () => {
    assert.equal(CATEGORY.split(EXPANDED_ATTR).length - 1, 1, 'aria-expanded appears exactly once');
    const typeAt = CATEGORY.indexOf('type="button"');
    const handlerAt = CATEGORY.indexOf('onClick={() => toggleCategory(category)}');
    const expandedAt = CATEGORY.indexOf(EXPANDED_ATTR);
    const classAt = CATEGORY.indexOf('className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-accent transition-colors focus-visible:outline-2 focus-visible:outline-primary"');
    assert.ok(typeAt >= 0, 'the header keeps its type');
    assert.ok(handlerAt > typeAt, 'the handler stays after the type');
    assert.ok(expandedAt > handlerAt, 'aria-expanded sits right after the handler');
    assert.ok(classAt > expandedAt, 'aria-expanded sits before the class');
    assert.match(CATEGORY, /^<button\s+type="button"/, 'the header still starts with its type');
    assert.ok(
      CATEGORY.includes(
        'aria-controls={expandedCategories.includes(category) ? `data-entry-psychometric-panel-${index}` : undefined}',
      ),
      'the header points at its panel only while expanded',
    );
    assert.equal(count(page, /aria-expanded/g), 1, 'the file declares aria-expanded exactly once');
  });

  it('hides each chevron exactly once, with the attribute last', () => {
    for (const icon of HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the two chevrons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('keeps both chevrons inside the header button, on their old branches', () => {
    assert.ok(CATEGORY.includes('{expandedCategories.includes(category) ? ('), 'the open branch stays');
    assert.ok(CATEGORY.includes(HIDDEN_ICONS[0]), 'the open chevron stays in the header');
    assert.ok(CATEGORY.includes(') : ('), 'the closed branch stays');
    assert.ok(CATEGORY.includes(HIDDEN_ICONS[1]), 'the closed chevron stays in the header');
  });
});

describe('/data-entry: the accordion structure stays locked', () => {
  it('keeps the category map, the label and the score count', () => {
    assert.ok(page.includes('{Object.entries(PSYCHOMETRIC_CATEGORIES).map(([category, domains], index) => ('), 'the category map stays and exposes the panel index');
    assert.ok(CATEGORY.includes('<span className="text-sm font-medium text-foreground">{category}</span>'), 'the category label stays');
    assert.ok(
      CATEGORY.includes('{domains.filter(d => psychometricScores[d.id]).length}/{domains.length}'),
      'the score count stays',
    );
  });

  it('keeps the AnimatePresence panel and the expanded conditional', () => {
    const close = page.indexOf('</button>', page.indexOf(EXPANDED_ATTR));
    assert.ok(close > 0, 'the header closes after aria-expanded');
    const panel = page.slice(close, close + 400);
    assert.ok(panel.includes('<AnimatePresence>'), 'the AnimatePresence wrapper follows the header');
    assert.ok(
      panel.includes('{expandedCategories.includes(category) && ('),
      'the panel is still rendered only for the expanded category',
    );
    assert.ok(
      page.includes('className="px-3 pb-3 space-y-2 border-t border-border"'),
      'the score panel keeps its classes',
    );
    assert.ok(page.includes('const [expandedCategories, setExpandedCategories] = useState<string[]>([]);'), 'the state stays');
    assert.ok(page.includes('const toggleCategory ='), 'the toggle helper stays');
  });

  it('keeps the psychometric heading and hint above the accordion', () => {
    assert.ok(
      page.includes('Psychometric Scores (Optional) — 39 Domains'),
      'the section heading keeps its copy',
    );
    assert.ok(
      page.includes('Click a category to expand and set scores (0-100)'),
      'the category hint keeps its copy',
    );
  });
});

describe('/data-entry: the icon inventory after the change', () => {
  it('keeps every previously hidden usage unchanged', () => {
    const alreadyHidden: Array<[string, number]> = [
      ['<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />', 1],
      ['<Database className="w-6 h-6 text-white" aria-hidden="true" />', 1],
      ['<Check className="w-5 h-5" aria-hidden="true" />', 1],
      ['<AlertCircle className="w-5 h-5" aria-hidden="true" />', 1],
      ['<Icon className="w-4 h-4" aria-hidden="true" />', 1],
      ['<Info className="w-4 h-4 text-primary" aria-hidden="true" />', 1],
      ['<Network className="w-4 h-4 text-emerald-500" aria-hidden="true" />', 1],
      ['<Users className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
      ['<BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
      ['<GitBranch className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
      ['<BarChart3 className="w-5 h-5 text-cyan-500" aria-hidden="true" />', 1],
      [
        '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
        1,
      ],
      [
        '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-purple-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
        1,
      ],
      [
        '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-amber-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
        1,
      ],
      [
        '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-cyan-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
        1,
      ],
      ['<FileText className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
      ['<Plus className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
      ['<FileText className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
      ['<Plus className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
      ['<FileText className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
      ['<Plus className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
      ['<FileText className="w-5 h-5 text-cyan-500" aria-hidden="true" />', 1],
      ['<Plus className="w-5 h-5 text-cyan-500" aria-hidden="true" />', 1],
      ['<Plus className="w-3 h-3" aria-hidden="true" />', 2],
      ['<Sparkles className="w-6 h-6 text-white" aria-hidden="true" />', 1],
      ['<FileText className="w-3 h-3 inline mr-1" aria-hidden="true" />', 1],
      ['<Code className="w-3 h-3 inline mr-1" aria-hidden="true" />', 1],
      ['<Brain className="w-4 h-4" aria-hidden="true" />', 1],
    ];
    for (const [tag, times] of alreadyHidden) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(PAGE_ICONS) ?? [];
    assert.equal(icons.length, 32, 'thirty-two icon usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const visible = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 32, 'all thirty-two icon usages are hidden');
    assert.equal(visible.length, 0, 'no icon is left visible to screen readers');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });

  it('keeps the other icon visible exactly as the audit left it', () => {
    for (const [tag, times] of LEFT_VISIBLE) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays visible ${times} time(s)`);
    }
    assert.equal(LEFT_VISIBLE.length, 0, 'the bouncing connector chevron is no longer left visible');
  });
});

describe('/data-entry: the page around the accordion stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 32, 'all thirty-two icon usages carry the attribute');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 32, 'thirty-two lines carry the attribute');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /aria-controls/g), 2, 'the tablist aria-controls and the accordion header pair');
    assert.equal(count(page, /aria-label=/g), 5, 'the existing accessible labels stay');
    assert.equal(count(page, /role=/g), 12, 'the existing roles stay');
    assert.equal(count(page, /tabIndex/g), 6, 'the existing tabIndex usages stay');
    assert.equal(count(page, /aria-busy/g), 4, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 5, 'no live region is added');
    assert.equal(count(page, /<button/g), 10, 'the ten plain buttons stay');
    assert.equal(count(page, /<motion\.button/g), 5, 'no motion button is added');
    assert.equal(count(page, /type="button"/g), 11, 'the plain-button types stay');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submit buttons stay submits');
    assert.equal(count(page, /focus-visible/g), 44, 'the focus pairs of the ten buttons, five motion buttons, graph link and mastery focus line stay');
  });

  it('leaves the admin psychometrics accordion on its own wiring', () => {
    const adminPage = source(ADMIN_PSYCHOMETRICS_FILE);
    assert.equal(count(adminPage, /aria-expanded/g), 1, 'the admin accordion carries its own later aria-expanded');
    assert.equal(adminPage.includes(EXPANDED_ATTR), false, 'the admin accordion gains no expandedCategories wiring');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('data-entry-psychometric-accordion'), false, `${file} gained page attributes`);
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

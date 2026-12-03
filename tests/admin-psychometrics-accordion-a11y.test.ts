/**
 * The domain category accordion of admin → Psychometrics announces its
 * expanded/collapsed state and hides its chevron indicators.
 *
 * `src/routes/admin/psychometrics.tsx` renders a collapsible header per
 * domain category in the "Domain Scores by Category" card. Until this
 * cycle the header button carried no `aria-expanded`, so its state was
 * only conveyed visually by the two chevrons — which in turn were
 * announced by screen readers as bare icon names. This cycle adds
 * `aria-expanded={expandedCategories.has(category)}` right after the
 * handler (mirroring `src/routes/data-entry.tsx` from the previous
 * cycle), making the state available to assistive technology, and hides
 * both chevrons with `aria-hidden` because they are now redundant with
 * the attribute. Note that this page stores its expanded categories in
 * a `Set`, so the expression reads `.has(category)` — not `.includes`.
 *
 * This file locks exactly those three additions: the header button with
 * `aria-expanded` exactly once between `onClick` and `className` and no
 * `aria-controls` (the score panel has no id), each chevron with
 * `aria-hidden="true"` as its last attribute exactly once and the
 * version without it gone, the other icons still visible on purpose
 * (Brain, X, RefreshCw and Save are fragments of other cycles), the
 * accordion structure with its domain count, labels, score dots,
 * `AnimatePresence` and score panel, the file-wide attribute counts,
 * and confirms that no data path was added. The five button focus
 * classes stay locked by `tests/admin-psychometrics-button-focus.test.ts`
 * and the busy wiring by `tests/psychometrics-save-status.test.ts`.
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

/** The two chevron indicators that gained `aria-hidden="true"` this cycle. */
const HIDDEN_ICONS = [
  '<ChevronDown className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<ChevronRight className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
] as const;

/** The same two tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = [
  '<ChevronDown className="w-5 h-5 text-muted-foreground" />',
  '<ChevronRight className="w-5 h-5 text-muted-foreground" />',
] as const;

/**
 * The icons that stay visible to screen readers on purpose — the other
 * Brain/X/RefreshCw/Save usages of this page are fragments of other
 * cycles and may not gain the attribute here.
 */
const LEFT_VISIBLE: Array<[string, number]> = [
  ['<Brain className="w-6 h-6 text-pink-500" />', 1],
  ['<Brain className="w-8 h-8 text-muted-foreground" />', 1],
  ['<Brain className="w-5 h-5 text-purple-500" />', 1],
  ['<Brain className="w-5 h-5 text-blue-500" />', 1],
  ['<X className="w-4 h-4" />', 2],
  ["<RefreshCw className={cn('w-4 h-4', saving && 'animate-spin')} />", 1],
  ['<Save className="w-4 h-4" />', 1],
];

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

describe('/admin/psychometrics: the domain category accordion announces its state', () => {
  it('the header button carries aria-expanded exactly once, after the handler and before the class', () => {
    assert.equal(CATEGORY.split(EXPANDED_ATTR).length - 1, 1, 'aria-expanded appears exactly once');
    const typeAt = CATEGORY.indexOf('type="button"');
    const handlerAt = CATEGORY.indexOf('onClick={() => toggleCategory(category)}');
    const expandedAt = CATEGORY.indexOf(EXPANDED_ATTR);
    const classAt = CATEGORY.indexOf('className="w-full px-6 py-4 flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition-colors focus-visible:outline-2 focus-visible:outline-primary"');
    assert.ok(typeAt >= 0, 'the header keeps its type');
    assert.ok(handlerAt > typeAt, 'the handler stays after the type');
    assert.ok(expandedAt > handlerAt, 'aria-expanded sits right after the handler');
    assert.ok(classAt > expandedAt, 'aria-expanded sits before the class');
    assert.match(CATEGORY, /^<button\s+type="button"/, 'the header still starts with its type');
    assert.equal(
      CATEGORY.includes('aria-controls'),
      false,
      'no aria-controls is added to the header (the score panel has no id yet)',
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
    assert.ok(CATEGORY.includes('{expandedCategories.has(category) ? ('), 'the open branch stays');
    assert.ok(CATEGORY.includes(HIDDEN_ICONS[0]), 'the open chevron stays in the header');
    assert.ok(CATEGORY.includes(') : ('), 'the closed branch stays');
    assert.ok(CATEGORY.includes(HIDDEN_ICONS[1]), 'the closed chevron stays in the header');
  });
});

describe('/admin/psychometrics: the accordion structure stays locked', () => {
  it('keeps the category map, the card and the wrapper with both labels', () => {
    assert.ok(
      page.includes('{Object.entries(DOMAIN_CATEGORIES).map(([category, domains], index) => ('),
      'the category map stays',
    );
    assert.ok(page.includes('className="glass-card overflow-hidden"'), 'the glass card stays');
    assert.ok(CATEGORY.includes('<div className="flex items-center gap-3">'), 'the label wrapper stays');
    assert.ok(
      CATEGORY.includes('<span className="font-semibold text-foreground">{category}</span>'),
      'the category label stays',
    );
    assert.ok(
      CATEGORY.includes('<span className="text-sm text-muted-foreground">({domains.length} domains)</span>'),
      'the domain count stays',
    );
  });

  it('keeps the score dots row with its colours and titles', () => {
    assert.ok(CATEGORY.includes('className={cn(\'w-2 h-2 rounded-full\', getScoreColor(score))}'), 'the scored dot keeps its classes');
    assert.ok(CATEGORY.includes('title={`${getDomainName(domain)}: ${score}`}'), 'the scored dot keeps its title');
    assert.ok(
      CATEGORY.includes('<div key={domain} className="w-2 h-2 rounded-full bg-muted" />'),
      'the unscored dot stays',
    );
  });

  it('keeps the AnimatePresence panel and the expanded conditional', () => {
    const close = page.indexOf('</button>', page.indexOf(EXPANDED_ATTR));
    assert.ok(close > 0, 'the header closes after aria-expanded');
    const panel = page.slice(close, close + 400);
    assert.ok(panel.includes('<AnimatePresence>'), 'the AnimatePresence wrapper follows the header');
    assert.ok(
      panel.includes('{expandedCategories.has(category) && ('),
      'the panel is still rendered only for the expanded category',
    );
    assert.ok(page.includes('className="p-6 space-y-6"'), 'the score panel keeps its classes');
    assert.ok(page.includes('type="range"'), 'the score sliders stay');
    assert.ok(
      page.includes("const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['Big Five', 'Cognitive']));"),
      'the Set-based state stays',
    );
    assert.ok(page.includes('function toggleCategory(category: string) {'), 'the toggle helper stays');
  });
});

describe('/admin/psychometrics: the other icons stay visible on purpose', () => {
  it('keeps every other icon exactly as the audit left it', () => {
    for (const [tag, times] of LEFT_VISIBLE) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays visible ${times} time(s)`);
    }
  });
});

describe('/admin/psychometrics: the page around the accordion stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 2, 'only the two chevrons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 2, 'two lines carry the attribute');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /aria-controls/g), 0, 'no aria-controls is added');
    assert.equal(count(page, /aria-label=/g), 0, 'no aria-label is added');
    assert.equal(count(page, /role=/g), 1, 'the status role stays');
    assert.equal(count(page, /tabIndex/g), 0, 'no tabIndex is added');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /<button/g), 5, 'no button is added');
    assert.equal(count(page, /type="button"/g), 5, 'no plain-button type is added');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
    assert.equal(count(page, /focus-visible/g), 10, 'the focus pairs of the five buttons stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-psychometrics-accordion'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

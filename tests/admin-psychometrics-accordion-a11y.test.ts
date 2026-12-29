/**
 * The psychometric category accordion of admin → Psychometrics announces its
 * expanded/collapsed state and hides its chevron indicators.
 *
 * `src/routes/admin/psychometrics.tsx` renders a collapsible header per
 * domain category in the **Domain Scores by Category** cards. Until this
 * cycle the header button carried no `aria-expanded`, so its state was only
 * conveyed visually by the two chevrons — which in turn were announced by
 * screen readers as bare icon names. This cycle adds
 * `aria-expanded={expandedCategories.has(category)}` right after the
 * handler (mirroring `src/routes/profile.tsx` and the `data-entry.tsx`
 * accordion of PR #270, adapted to the `Set` state of this page), making
 * the state available to assistive technology, and hides both chevrons
 * with `aria-hidden` because they are now redundant with the attribute.
 *
 * This file locks exactly those three additions: the header button with
 * `aria-expanded` exactly once between `onClick` and `className` and no
 * `aria-controls` (the score panel has no `id` yet), each chevron with
 * `aria-hidden="true"` as its last attribute exactly once and the version
 * without it gone, the surrounding accordion structure with its category
 * map, label, domain count, score dots and `AnimatePresence` panel, the
 * file-wide attribute counts, and confirms that no data path was added.
 * The keyboard focus of the five buttons is locked by
 * `tests/admin-psychometrics-button-focus.test.ts`; the other decorative
 * icons of the page are hidden by
 * `tests/admin-psychometrics-icon-aria-hidden.test.ts`, with the two
 * banner-close `X` icons hidden and their buttons named by
 * `tests/admin-psychometrics-banner-close-aria.test.ts`.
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

describe('/admin/psychometrics: the category accordion announces its state', () => {
  it('the header button carries aria-expanded exactly once, after the handler and before the class', () => {
    assert.equal(CATEGORY.split(EXPANDED_ATTR).length - 1, 1, 'aria-expanded appears exactly once');
    const typeAt = CATEGORY.indexOf('type="button"');
    const handlerAt = CATEGORY.indexOf('onClick={() => toggleCategory(category)}');
    const expandedAt = CATEGORY.indexOf(EXPANDED_ATTR);
    const classAt = CATEGORY.indexOf(
      'className="w-full px-6 py-4 flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
    );
    assert.ok(typeAt >= 0, 'the header keeps its type');
    assert.ok(handlerAt > typeAt, 'the handler stays after the type');
    assert.ok(expandedAt > handlerAt, 'aria-expanded sits right after the handler');
    assert.ok(classAt > expandedAt, 'aria-expanded sits before the class');
    assert.match(CATEGORY, /^<button\s+type="button"/, 'the header still starts with its type');
    assert.equal(
      CATEGORY.includes('aria-controls={expandedCategories.has(category) ? `psychometrics-category-${index}` : undefined}'),
      true,
      'the header points at its panel while it is expanded',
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
  it('keeps the category map, the card, the label and the domain count', () => {
    assert.ok(
      page.includes('{Object.entries(DOMAIN_CATEGORIES).map(([category, domains], index) => ('),
      'the category map stays',
    );
    assert.ok(page.includes('className="glass-card overflow-hidden"'), 'the glass card stays');
    assert.ok(
      CATEGORY.includes('<div className="flex items-center gap-3">'),
      'the label wrapper stays',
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

  it('keeps the score dots of the header with their title tooltips', () => {
    assert.ok(CATEGORY.includes('<div className="flex items-center gap-1.5">'), 'the dot row wrapper stays');
    assert.ok(CATEGORY.includes('const score = editedScores[domain];'), 'the edited score lookup stays');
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

  it('keeps the AnimatePresence panel and the expanded conditional', () => {
    const close = page.indexOf('</button>', page.indexOf(EXPANDED_ATTR));
    assert.ok(close > 0, 'the header closes after aria-expanded');
    const panel = page.slice(close, close + 400);
    assert.ok(panel.includes('<AnimatePresence>'), 'the AnimatePresence wrapper follows the header');
    assert.ok(
      panel.includes('{expandedCategories.has(category) && ('),
      'the panel is still rendered only for the expanded category',
    );
    const panelClassesAt = page.indexOf('className="p-6 space-y-6"', close);
    assert.ok(panelClassesAt > close, 'the score panel keeps its classes');
  });

  it('keeps the toggle state and helper', () => {
    assert.ok(
      page.includes(
        "const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['Big Five', 'Cognitive']));",
      ),
      'the Set state stays',
    );
    assert.ok(page.includes('function toggleCategory(category: string) {'), 'the toggle helper stays');
  });
});

describe('/admin/psychometrics: the page around the accordion stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 15, 'the two chevrons plus the thirteen other icons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 15, 'fifteen lines carry the attribute');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /aria-controls/g), 1, 'the category header controls its panel');
    assert.equal(count(page, /aria-label=/g), 4, 'the two banner-close buttons, the score slider and the score progressbar are named');
    assert.equal(count(page, /role=/g), 4, 'the status, error-alert, success-status and progressbar roles stay');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'no live region is added');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
    assert.equal(count(page, /<button/g), 5, 'no button is added');
    assert.equal(count(page, /type="button"/g), 5, 'no plain-button type is added');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /focus-visible/g), 13, 'the focus pairs of the five buttons and the slider stay');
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

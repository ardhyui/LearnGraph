/**
 * The four remaining clearly decorative icons of the Data Entry page are
 * hidden from screen readers.
 *
 * `src/routes/data-entry.tsx` renders lucide icons next to text that already
 * carries their meaning. After the previous cycles hid the four top icons,
 * the eight summary-card icons and the eight section-heading icons, seven
 * literal usages were still visible; this fragment takes the four whose
 * neighbouring text already carries their meaning: the `Sparkles` inside the
 * gradient wrapper of the Introduction card next to the "Welcome to
 * LearnGraph Data Entry" heading, the `FileText` and `Code` inside the
 * Form/JSON input mode toggle buttons next to the button labels, and the
 * `Brain` on the "Psychometric Scores (Optional) — 39 Domains" heading.
 * A screen reader announced the icon names ("sparkles", "file-text",
 * "code", "brain") on top of the neighbouring text.
 *
 * Since the 2026-12-07 cycle the bouncing `ChevronDown` connector that sat
 * next to the visible "leads to" text is hidden too, so the page no longer
 * names the icon on top of that label. This file locks exactly those five
 * additions: each tag with `aria-hidden="true"` as its last attribute exactly
 * once, the version without it gone, the twenty-five previously hidden usages
 * unchanged, the full icon inventory (32 usages, 32 hidden, 0 still visible),
 * the Introduction card with its gradient wrapper and heading, the Form/JSON
 * toggle buttons with their type, handler, `cn(...)` focus pair and labels,
 * the psychometric heading, the file-wide attribute counts, and confirms
 * that no data path was added. The earlier fragments are locked by
 * `tests/data-entry-top-icon-aria-hidden.test.ts`,
 * `tests/data-entry-summary-card-icon-aria-hidden.test.ts` and
 * `tests/data-entry-section-heading-icon-aria-hidden.test.ts`; the two
 * accordion chevrons by
 * `tests/data-entry-psychometric-accordion-a11y.test.ts`.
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

/** The five icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_ICONS = [
  '<Sparkles className="w-6 h-6 text-white" aria-hidden="true" />',
  '<FileText className="w-3 h-3 inline mr-1" aria-hidden="true" />',
  '<Code className="w-3 h-3 inline mr-1" aria-hidden="true" />',
  '<Brain className="w-4 h-4" aria-hidden="true" />',
  '<ChevronDown className="w-6 h-6 animate-bounce" aria-hidden="true" />',
] as const;

/** The same five tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = [
  '<Sparkles className="w-6 h-6 text-white" />',
  '<FileText className="w-3 h-3 inline mr-1" />',
  '<Code className="w-3 h-3 inline mr-1" />',
  '<Brain className="w-4 h-4" />',
  '<ChevronDown className="w-6 h-6 animate-bounce" />',
] as const;

/** Every lucide icon usage the page renders (all self-closing literals, plus the `<Icon>` template). */
const PAGE_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

/**
 * No icon is left visible to screen readers: the bouncing chevron was the
 * last one and sits next to the visible "leads to" text; the two chevrons of
 * the psychometric category accordion were hidden by a later cycle together
 * with the `aria-expanded` on their header and are locked by
 * `tests/data-entry-psychometric-accordion-a11y.test.ts`.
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

const FORM_TOGGLE = buttonAt("onClick={() => setLearnerInputMode('form')}");
const JSON_TOGGLE = buttonAt("onClick={() => setLearnerInputMode('json')}");

describe('/data-entry: the four intro, toggle and psychometric-heading icons are hidden from screen readers', () => {
  it('hides each icon exactly once, with the attribute last', () => {
    for (const icon of HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the four icons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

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

  it('keeps the other icons visible exactly as the audit left them', () => {
    for (const [tag, times] of LEFT_VISIBLE) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays visible ${times} time(s)`);
    }
    assert.equal(LEFT_VISIBLE.length, 0, 'the bouncing connector chevron is no longer left visible');
  });
});

describe('/data-entry: the icon surroundings stay locked', () => {
  it('keeps the Introduction card, its gradient wrapper and its heading', () => {
    assert.ok(page.includes('{/* Introduction Section */}'), 'the Introduction Section comment stays');
    const idx = page.indexOf('<Sparkles className="w-6 h-6 text-white" aria-hidden="true" />');
    assert.ok(idx > 0, 'the intro icon is rendered');
    const cardOpen = page.lastIndexOf('<motion.div variants={itemVariants} className="glass-card p-6">', idx);
    assert.ok(cardOpen >= 0, 'the Introduction card opening tag stays before the icon');
    const cardClose = page.indexOf('</motion.div>', idx);
    assert.ok(cardClose > idx, 'the Introduction card closing tag stays after the icon');
    assert.ok(
      page.includes(
        '<div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25">',
      ),
      'the intro gradient wrapper keeps its classes',
    );
    assert.ok(
      page.indexOf('p-3 rounded-xl bg-gradient-to-br') < idx,
      'the gradient wrapper stays before the icon',
    );
    assert.ok(
      page.includes('<h2 className="text-xl font-bold text-foreground mb-2">\n                        Welcome to LearnGraph Data Entry\n                      </h2>'),
      'the Welcome heading stays next to the icon',
    );
    assert.ok(page.includes('adaptive education system'), 'the intro paragraph keeps its copy');
  });

  it('keeps the Form/JSON toggle buttons with their type, handler and focus pair', () => {
    assert.ok(page.includes('<div className="flex bg-accent rounded-lg p-1">'), 'the toggle wrapper stays');
    for (const { name, element, mode, label, icon } of [
      {
        name: 'Form toggle',
        element: FORM_TOGGLE,
        mode: 'form',
        label: 'Form',
        icon: '<FileText className="w-3 h-3 inline mr-1" aria-hidden="true" />',
      },
      {
        name: 'JSON toggle',
        element: JSON_TOGGLE,
        mode: 'json',
        label: 'JSON',
        icon: '<Code className="w-3 h-3 inline mr-1" aria-hidden="true" />',
      },
    ] as const) {
      assert.match(element, /^<button\s+type="button"/, `${name} starts with its type`);
      assert.ok(
        element.includes(`onClick={() => setLearnerInputMode('${mode}')}`),
        `${name} keeps its handler`,
      );
      assert.ok(
        element.includes("'px-3 py-1.5 text-xs font-medium rounded-md transition-all',"),
        `${name} keeps its base class argument`,
      );
      assert.ok(
        element.includes(`'focus-visible:outline-2 focus-visible:outline-primary',`),
        `${name} keeps the focus pair as the last cn argument`,
      );
      assert.ok(element.includes(icon), `${name} keeps its icon`);
      assert.ok(element.includes(`\n                        ${label}\n`), `${name} keeps its label`);
    }
  });

  it('keeps the psychometric scores heading and its hint', () => {
    assert.ok(
      page.includes(
        '<h3 className="text-sm font-semibold text-emerald-500 dark:text-emerald-400 border-b border-border pb-1 flex items-center gap-2">\n                            <Brain className="w-4 h-4" aria-hidden="true" />\n                            Psychometric Scores (Optional) — 39 Domains\n                          </h3>',
      ),
      'the psychometric heading keeps its class, icon and text',
    );
    assert.ok(
      page.includes('Click a category to expand and set scores (0-100)'),
      'the category hint keeps its copy',
    );
  });
});

describe('/data-entry: the page around the icons stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 32, 'all thirty-two icon usages carry the attribute');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 32, 'thirty-two lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 5, 'the existing accessible labels stay');
    assert.equal(count(page, /role=/g), 12, 'the existing roles stay');
    assert.equal(count(page, /tabIndex/g), 6, 'the existing tabIndex usages stay');
    assert.equal(count(page, /aria-busy/g), 4, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 5, 'no live region is added');
    assert.equal(count(page, /<button/g), 10, 'the ten plain buttons stay');
    assert.equal(count(page, /<motion\.button/g), 5, 'no motion button is added');
    assert.equal(count(page, /type="button"/g), 11, 'the plain-button types stay');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submit buttons stay submits');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('data-entry-intro-toggle-icon'), false, `${file} gained page icons`);
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

/**
 * The four top icons of the Data Entry page are hidden from screen readers.
 *
 * `src/routes/data-entry.tsx` renders lucide icons next to text that already
 * carries their meaning. Until this cycle five usages were already hidden
 * (`Check`/`AlertCircle` in the message banner, the `<Icon>` category-tab
 * template and both `Plus w-3 h-3` data-list markers), but four icons at the
 * top of the page were not: the `AlertCircle` of the full-screen database
 * error (its class order differs from the admin pages: `w-8 h-8 mx-auto
 * mb-3`), the `Database` inside the gradient header wrapper next to the
 * `Data Entry` heading, and the `Info`/`Network` of the **How It Works** and
 * **Key Data Types** overview card headings. A screen reader announced the
 * icon names ("alert-circle", "database", "info", "network") on top of the
 * neighbouring text.
 *
 * This file locks exactly those four additions: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the version
 * without it gone, the five previously hidden usages unchanged, the full
 * icon inventory (32 usages, 9 hidden, 23 still visible on purpose as the
 * next fragments), the DB error screen, the header gradient wrapper, both
 * overview card headings, the file-wide attribute counts, and confirms that
 * no data path was added.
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

/** The four icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Database className="w-6 h-6 text-white" aria-hidden="true" />',
  '<Info className="w-4 h-4 text-primary" aria-hidden="true" />',
  '<Network className="w-4 h-4 text-emerald-500" aria-hidden="true" />',
] as const;

/** The same four tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" />',
  '<Database className="w-6 h-6 text-white" />',
  '<Info className="w-4 h-4 text-primary" />',
  '<Network className="w-4 h-4 text-emerald-500" />',
] as const;

/** Every lucide icon usage the page renders (all self-closing literals, plus the `<Icon>` template). */
const PAGE_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

/**
 * The icons that are still visible to screen readers on purpose — the next
 * fragments of the audit — none of which may gain the attribute this cycle.
 */
const LEFT_VISIBLE: Array<[string, number]> = [
  ['<Sparkles className="w-6 h-6 text-white" />', 1],
  ['<Users className="w-5 h-5 text-emerald-500" />', 1],
  ['<BookOpen className="w-5 h-5 text-purple-500" />', 1],
  ['<GitBranch className="w-5 h-5 text-amber-500" />', 1],
  ['<BarChart3 className="w-5 h-5 text-cyan-500" />', 1],
  ['<FileText className="w-5 h-5 text-emerald-500" />', 1],
  ['<Plus className="w-5 h-5 text-emerald-500" />', 1],
  ['<FileText className="w-5 h-5 text-purple-500" />', 1],
  ['<Plus className="w-5 h-5 text-purple-500" />', 1],
  ['<FileText className="w-5 h-5 text-amber-500" />', 1],
  ['<Plus className="w-5 h-5 text-amber-500" />', 1],
  ['<FileText className="w-5 h-5 text-cyan-500" />', 1],
  ['<Plus className="w-5 h-5 text-cyan-500" />', 1],
  ['<FileText className="w-3 h-3 inline mr-1" />', 1],
  ['<Code className="w-3 h-3 inline mr-1" />', 1],
  ['<Brain className="w-4 h-4" />', 1],
  ['<ChevronDown className="w-4 h-4" />', 1],
  ['<ChevronRight className="w-4 h-4" />', 1],
  ['<ChevronDown className="w-6 h-6 animate-bounce" />', 1],
];

describe('/data-entry: the four top icons are hidden from screen readers', () => {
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
      ['<Check className="w-5 h-5" aria-hidden="true" />', 1],
      ['<AlertCircle className="w-5 h-5" aria-hidden="true" />', 1],
      ['<Icon className="w-4 h-4" aria-hidden="true" />', 1],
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
    assert.equal(hidden.length, 9, 'the five old plus the four new usages are hidden');
    assert.equal(visible.length, 23, 'the leftover icons of the next fragments stay visible');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });

  it('keeps the other icons visible exactly as the audit left them', () => {
    for (const [tag, times] of LEFT_VISIBLE) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays visible ${times} time(s)`);
    }
    assert.equal(
      count(page, /<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-[a-z]+-500 group-hover:translate-x-1 transition-all" \/>/g),
      4,
      'the four summary-card arrows stay visible',
    );
  });
});

describe('/data-entry: the icon surroundings stay locked', () => {
  it('keeps the DB error screen and its text', () => {
    assert.ok(
      page.includes('<div className="flex min-h-screen bg-background items-center justify-center">'),
      'the full-screen wrapper stays',
    );
    assert.ok(page.includes('<div className="text-center text-destructive">'), 'the destructive block stays');
    assert.equal(count(page, /Database error: \{dbError\.message\}/g), 1, 'the error copy stays once');
    assert.ok(page.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(page.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });

  it('keeps the header gradient wrapper and the Data Entry heading', () => {
    assert.ok(
      page.includes('className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25"'),
      'the gradient wrapper keeps its classes',
    );
    assert.ok(
      page.includes('<h1 className="text-3xl font-bold tracking-tight text-foreground">\n                  Data Entry\n                </h1>'),
      'the Data Entry heading stays next to the icon',
    );
    assert.ok(
      page.includes('Build your knowledge graph and learner profiles'),
      'the header subtitle stays',
    );
  });

  it('keeps both overview card headings', () => {
    assert.ok(
      page.includes('<Info className="w-4 h-4 text-primary" aria-hidden="true" />\n                            How It Works'),
      'the How It Works heading keeps its icon',
    );
    assert.ok(
      page.includes('<Network className="w-4 h-4 text-emerald-500" aria-hidden="true" />\n                            Key Data Types'),
      'the Key Data Types heading keeps its icon',
    );
    assert.ok(
      page.includes('<div className="rounded-xl bg-primary/5 p-4 border border-primary/10">'),
      'the How It Works card keeps its classes',
    );
    assert.ok(
      page.includes('<div className="rounded-xl bg-emerald-500/5 p-4 border border-emerald-500/10">'),
      'the Key Data Types card keeps its classes',
    );
  });
});

describe('/data-entry: the page around the icons stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 9, 'five old plus the four new attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 9, 'nine lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 5, 'the existing accessible labels stay');
    assert.equal(count(page, /role=/g), 12, 'the existing roles stay');
    assert.equal(count(page, /tabIndex/g), 6, 'the existing tabIndex usages stay');
    assert.equal(count(page, /aria-busy/g), 4, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 5, 'no live region is added');
    assert.equal(count(page, /<button/g), 9, 'no button is added');
    assert.equal(count(page, /<motion\.button/g), 5, 'no motion button is added');
    assert.equal(count(page, /type="button"/g), 10, 'no plain-button type is added');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submit buttons stay submits');
  });

  it('keeps the summary cards and tab icons out of this fragment', () => {
    assert.equal(
      count(page, /className="glass-card p-5 text-left group focus-visible:outline-2 focus-visible:outline-primary"/g),
      4,
      'the four summary cards keep their focus styling',
    );
    assert.equal(
      count(page, /<Icon className="w-4 h-4" aria-hidden="true" \/>/g),
      1,
      'the category-tab template stays the only hidden Icon',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('data-entry-top-icon'), false, `${file} gained page icons`);
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

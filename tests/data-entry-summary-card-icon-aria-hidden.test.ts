/**
 * The eight icons of the four Data Type Summary Cards of the Data Entry page
 * are hidden from screen readers.
 *
 * `src/routes/data-entry.tsx` renders four summary cards — Learners,
 * Concepts, Prerequisites and Knowledge States — as `motion.button`s that
 * switch the active tab. Each card shows a category icon inside a coloured
 * wrapper next to its heading and an `ArrowRight` on its bottom row next to
 * the count or the "View in Graph" link. After the previous cycle hid the
 * four top icons of the page, those eight icons were still announced by
 * screen readers ("users", "book-open", "git-branch", "bar-chart-3",
 * "arrow-right") on top of the neighbouring text, which already carries
 * their meaning.
 *
 * This file locks exactly those eight additions: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the version
 * without it gone, the nine previously hidden usages unchanged, the full
 * icon inventory (32 usages, 17 hidden, 15 still visible on purpose as the
 * next fragments), the `motion.button` card wrappers with their type,
 * handler, animations and focus styling, the coloured icon wrappers, the
 * headings, descriptions, counts and the "View in Graph" link, the
 * file-wide attribute counts, and confirms that no data path was added.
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

/** The four summary cards whose icons gained `aria-hidden="true"` this cycle. */
const CARDS: Array<{
  name: string;
  tab: string;
  icon: string;
  wrapper: string;
  heading: string;
  detail: string;
  tail: string;
  arrow: string;
}> = [
  {
    name: 'Learners card',
    tab: 'learners',
    icon: '<Users className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
    wrapper: 'p-2.5 rounded-xl bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors',
    heading: 'Learners',
    detail: 'User profiles with psychometric assessments',
    tail: '<span className="text-2xl font-bold text-emerald-500">{learners.length}</span>',
    arrow:
      '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
  },
  {
    name: 'Concepts card',
    tab: 'concepts',
    icon: '<BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />',
    wrapper: 'p-2.5 rounded-xl bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors',
    heading: 'Concepts',
    detail: 'Knowledge units with Bloom taxonomy levels',
    tail: '<span className="text-2xl font-bold text-purple-500">{concepts.length}</span>',
    arrow:
      '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-purple-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
  },
  {
    name: 'Prerequisites card',
    tab: 'prerequisites',
    icon: '<GitBranch className="w-5 h-5 text-amber-500" aria-hidden="true" />',
    wrapper: 'p-2.5 rounded-xl bg-amber-500/10 group-hover:bg-amber-500/20 transition-colors',
    heading: 'Prerequisites',
    detail: 'Dependency edges between concepts',
    tail: '<Link to="/graph" className="text-sm text-amber-500 hover:underline">View in Graph</Link>',
    arrow:
      '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-amber-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
  },
  {
    name: 'Knowledge States card',
    tab: 'knowledge-states',
    icon: '<BarChart3 className="w-5 h-5 text-cyan-500" aria-hidden="true" />',
    wrapper: 'p-2.5 rounded-xl bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-colors',
    heading: 'Knowledge States',
    detail: 'Learner progress on each concept',
    tail: '<span className="text-sm text-muted-foreground">mastery & bloom</span>',
    arrow:
      '<ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-cyan-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />',
  },
];

/** Every hidden icon this cycle, flattened for the shared guards. */
const HIDDEN_ICONS = CARDS.flatMap((card) => [card.icon, card.arrow]);

/** The same eight tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** Every lucide icon usage the page renders (all self-closing literals, plus the `<Icon>` template). */
const PAGE_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

/**
 * The icons that are still visible to screen readers on purpose — the next
 * fragments of the audit — none of which may gain the attribute this cycle.
 */
const LEFT_VISIBLE: Array<[string, number]> = [
  ['<Sparkles className="w-6 h-6 text-white" />', 1],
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

describe('/data-entry: the eight summary-card icons are hidden from screen readers', () => {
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

  it('no longer renders any of the eight icons without aria-hidden', () => {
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
    assert.equal(hidden.length, 17, 'the nine old plus the eight new usages are hidden');
    assert.equal(visible.length, 15, 'the leftover icons of the next fragments stay visible');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });

  it('keeps the other icons visible exactly as the audit left them', () => {
    for (const [tag, times] of LEFT_VISIBLE) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays visible ${times} time(s)`);
    }
  });
});

describe('/data-entry: the summary cards around the icons stay locked', () => {
  it('keep their motion.button wrapper, type, handler and animations', () => {
    for (const { name, tab, icon } of CARDS) {
      const idx = page.indexOf(icon);
      assert.ok(idx > 0, `${name} keeps its icon`);
      const open = page.lastIndexOf('<motion.button', idx);
      assert.ok(open >= 0, `${name} keeps its motion.button opening tag`);
      const close = page.indexOf('</motion.button>', idx);
      assert.ok(close > idx, `${name} keeps its motion.button closing tag`);
      const element = page.slice(open, close);
      assert.match(element, /^<motion\.button\s+type="button"/, `${name} starts with its type`);
      assert.ok(element.includes(`onClick={() => setActiveTab('${tab}')}`), `${name} keeps its handler`);
      assert.ok(element.includes('whileHover={{ scale: 1.02, y: -2 }}'), `${name} keeps its hover animation`);
      assert.ok(element.includes('whileTap={{ scale: 0.98 }}'), `${name} keeps its tap animation`);
      assert.ok(
        element.includes(
          'className="glass-card p-5 text-left group focus-visible:outline-2 focus-visible:outline-primary"',
        ),
        `${name} keeps its card class with the focus pair`,
      );
    }
    assert.equal(
      count(page, /className="glass-card p-5 text-left group focus-visible:outline-2 focus-visible:outline-primary"/g),
      4,
      'exactly four summary cards carry the class',
    );
  });

  it('keep their coloured icon wrapper, heading, description and tail', () => {
    for (const { name, icon, wrapper, heading, detail, tail, arrow } of CARDS) {
      assert.ok(
        page.includes(`className="${wrapper}"`) && page.indexOf(wrapper) < page.indexOf(icon),
        `${name} keeps its coloured wrapper before the icon`,
      );
      assert.ok(
        page.includes(`<h3 className="font-semibold text-foreground">${heading}</h3>`),
        `${name} keeps its heading`,
      );
      assert.ok(page.includes(detail), `${name} keeps its description`);
      assert.ok(page.includes(tail), `${name} keeps its tail`);
      assert.ok(
        page.indexOf(tail) < page.indexOf(arrow),
        `${name} keeps the arrow after the tail on the bottom row`,
      );
    }
  });
});

describe('/data-entry: the page around the icons stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 17, 'nine old plus the eight new attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 17, 'seventeen lines carry the attribute');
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

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('data-entry-summary-card-icon'), false, `${file} gained page icons`);
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

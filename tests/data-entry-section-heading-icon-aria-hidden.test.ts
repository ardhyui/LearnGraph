/**
 * The eight section-heading icons of the Data Entry page are hidden from
 * screen readers.
 *
 * `src/routes/data-entry.tsx` renders each of its four sections — Learners,
 * Concepts, Prerequisites and Knowledge States — as a pair of
 * `glass-card p-6` cards: a Documentation card (heading `FileText` next to
 * "<name> Data Structure"/"Prerequisite Edge Structure") and a Form card
 * (heading `Plus` next to the "Add …" heading, the learners one inside the
 * wrapper that also carries the Form/JSON toggle). After the previous
 * cycles hid the four top icons and the eight summary-card icons, those
 * eight heading icons were still announced by screen readers ("file-text",
 * "plus") on top of the heading text that already carries their meaning.
 *
 * This file locks exactly those eight additions: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the version
 * without it gone, the seventeen previously hidden usages unchanged, the
 * full icon inventory (32 usages, 31 hidden, 1 still visible on purpose),
 * the Documentation and Form card wrappers with their `motion.div`
 * variants, the `<h2>` headings and their companion text, the Required
 * Fields blocks, the learners Form/JSON toggle, the file-wide attribute
 * counts, and confirms that no data path was added. The four intro, toggle
 * and psychometric-heading icons were hidden by a later cycle and are
 * locked by `tests/data-entry-intro-toggle-icon-aria-hidden.test.ts`; the
 * two accordion chevrons by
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

/** The shared heading class of every section card except the learners form card. */
const H2_WITH_MARGIN = 'text-lg font-bold text-foreground mb-4 flex items-center gap-2';

/** The learners form card heading sits inside the wrapper with the toggle. */
const H2_LEARNERS_FORM = 'text-lg font-bold text-foreground flex items-center gap-2';

/** The four sections whose heading icons gained `aria-hidden="true"` this cycle. */
const SECTIONS: Array<{
  name: string;
  color: string;
  docsIcon: string;
  docsHeading: string;
  formIcon: string;
  formHeading: string;
  formH2: string;
}> = [
  {
    name: 'learners',
    color: 'emerald',
    docsIcon: '<FileText className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
    docsHeading: 'Learner Data Structure',
    formIcon: '<Plus className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
    formHeading: 'Add New Learner',
    formH2: H2_LEARNERS_FORM,
  },
  {
    name: 'concepts',
    color: 'purple',
    docsIcon: '<FileText className="w-5 h-5 text-purple-500" aria-hidden="true" />',
    docsHeading: 'Concept Data Structure',
    formIcon: '<Plus className="w-5 h-5 text-purple-500" aria-hidden="true" />',
    formHeading: 'Add New Concept',
    formH2: H2_WITH_MARGIN,
  },
  {
    name: 'prerequisites',
    color: 'amber',
    docsIcon: '<FileText className="w-5 h-5 text-amber-500" aria-hidden="true" />',
    docsHeading: 'Prerequisite Edge Structure',
    formIcon: '<Plus className="w-5 h-5 text-amber-500" aria-hidden="true" />',
    formHeading: 'Add Prerequisite Edge',
    formH2: H2_WITH_MARGIN,
  },
  {
    name: 'knowledge states',
    color: 'cyan',
    docsIcon: '<FileText className="w-5 h-5 text-cyan-500" aria-hidden="true" />',
    docsHeading: 'Knowledge State Structure',
    formIcon: '<Plus className="w-5 h-5 text-cyan-500" aria-hidden="true" />',
    formHeading: 'Add/Update Knowledge State',
    formH2: H2_WITH_MARGIN,
  },
];

/** Every hidden icon this cycle, flattened for the shared guards. */
const HIDDEN_ICONS = SECTIONS.flatMap((section) => [section.docsIcon, section.formIcon]);

/** The same eight tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** Every lucide icon usage the page renders (all self-closing literals, plus the `<Icon>` template). */
const PAGE_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

/**
 * The icons that are still visible to screen readers on purpose — only the
 * bouncing "leads to" connector chevron may not gain the attribute; the two
 * accordion chevrons were hidden by a later cycle and are locked by
 * `tests/data-entry-psychometric-accordion-a11y.test.ts`.
 */
const LEFT_VISIBLE: Array<[string, number]> = [
  ['<ChevronDown className="w-6 h-6 animate-bounce" />', 1],
];

describe('/data-entry: the eight section-heading icons are hidden from screen readers', () => {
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
    assert.equal(hidden.length, 31, 'the twenty-nine old plus the two new chevrons are hidden');
    assert.equal(visible.length, 1, 'the leftover icon stays visible');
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

describe('/data-entry: the section cards around the icons stay locked', () => {
  it('keep their motion.div card wrappers in Documentation/Form pairs', () => {
    for (const { name, docsIcon, formIcon } of SECTIONS) {
      for (const [label, icon] of [
        ['Documentation', docsIcon],
        ['Form', formIcon],
      ] as const) {
        const idx = page.indexOf(icon);
        assert.ok(idx > 0, `${name} keeps its ${label} icon`);
        const open = page.lastIndexOf('<motion.div variants={itemVariants} className="glass-card p-6">', idx);
        assert.ok(open >= 0, `${name} ${label} keeps its card opening tag before the icon`);
        const close = page.indexOf('</motion.div>', idx);
        assert.ok(close > idx, `${name} ${label} keeps its card closing tag after the icon`);
      }
    }
    assert.equal(
      count(page, /<motion\.div variants=\{itemVariants\} className="glass-card p-6">/g),
      10,
      'the same ten glass cards as before are rendered',
    );
    assert.equal(count(page, /\{\/\* Documentation \*\/\}/g), 4, 'four Documentation comments stay');
    assert.equal(count(page, /\{\/\* Form \*\/\}/g), 4, 'four Form comments stay');
  });

  it('keep their h2 heading class, icon first and heading text after it', () => {
    for (const { name, docsIcon, docsHeading, formIcon, formHeading, formH2 } of SECTIONS) {
      assert.ok(
        page.includes(
          `<h2 className="${H2_WITH_MARGIN}">\n                    ${docsIcon}\n                    ${docsHeading}\n                  </h2>`,
        ),
        `${name} Documentation keeps its h2, icon and "${docsHeading}" text`,
      );
      // The learners form heading is nested one level deeper, inside the
      // wrapper that also carries the Form/JSON toggle.
      const deep = formH2 === H2_LEARNERS_FORM;
      const iconIndent = ' '.repeat(deep ? 22 : 20);
      const closeIndent = ' '.repeat(deep ? 20 : 18);
      assert.ok(
        page.includes(
          `<h2 className="${formH2}">\n${iconIndent}${formIcon}\n${iconIndent}${formHeading}\n${closeIndent}</h2>`,
        ),
        `${name} Form keeps its h2, icon and "${formHeading}" text`,
      );
    }
    assert.equal(page.split(`className="${H2_WITH_MARGIN}"`).length - 1, 8, 'the seven section cards plus Live Data Preview keep the mb-4 heading');
    assert.equal(page.split(`className="${H2_LEARNERS_FORM}"`).length - 1, 1, 'the learners form heading keeps its own class');
  });

  it('keep the Required Fields documentation blocks', () => {
    assert.equal(
      count(page, /<h3 className="font-semibold text-foreground text-sm mb-2">Required Fields<\/h3>/g),
      4,
      'each Documentation card keeps its Required Fields heading',
    );
    assert.ok(page.includes('Example JSON'), 'the learners documentation keeps its example block');
  });

  it('keeps the learners form heading wrapper and the Form/JSON toggle', () => {
    assert.equal(page.split('<div className="flex items-center justify-between mb-4">').length - 1, 1, 'the wrapper stays once');
    assert.ok(page.includes("onClick={() => setLearnerInputMode('form')}"), 'the Form toggle keeps its handler');
    assert.ok(page.includes("onClick={() => setLearnerInputMode('json')}"), 'the JSON toggle keeps its handler');
    assert.ok(page.includes('<FileText className="w-3 h-3 inline mr-1" aria-hidden="true" />\n                        Form'), 'the Form toggle keeps its hidden icon');
    assert.ok(page.includes('<Code className="w-3 h-3 inline mr-1" aria-hidden="true" />\n                        JSON'), 'the JSON toggle keeps its hidden icon');
  });
});

describe('/data-entry: the page around the icons stays locked', () => {
  it('adds no new attribute, handler, button or type', () => {
    assert.equal(count(page, /aria-hidden/g), 31, 'the seventeen old, the eight heading, the four intro/toggle and the two chevron attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 31, 'thirty-one lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 5, 'the existing accessible labels stay');
    assert.equal(count(page, /role=/g), 12, 'the existing roles stay');
    assert.equal(count(page, /tabIndex/g), 6, 'the existing tabIndex usages stay');
    assert.equal(count(page, /aria-busy/g), 4, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 5, 'no live region is added');
    assert.equal(count(page, /<button/g), 10, 'only the Clear scores button is added');
    assert.equal(count(page, /<motion\.button/g), 5, 'no motion button is added');
    assert.equal(count(page, /type="button"/g), 11, 'only the Clear scores button adds a plain-button type');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submit buttons stay submits');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('data-entry-section-heading-icon'), false, `${file} gained page icons`);
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

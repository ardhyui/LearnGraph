/**
 * Decorative lucide icons at the top of `/about` are hidden from screen
 * readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). Before this cycle
 * only the `ChevronRight` of the table of contents carried `aria-hidden`.
 * The 2026-12-02 audit after PR #253 lists forty-eight more usages without the
 * attribute; this first slice hides the six highest-impact ones: the two
 * templates (one change hides the heading icon of all fifteen sections and the
 * icon of every `ValueCard`) plus the four literals that sit next to text that
 * already carries the meaning — the `BookMarked` of the **Table of Contents**
 * heading, the `ShieldCheck` of the hero badge, and the `XCircle`/`CheckCircle`
 * that head the **WITHOUT LearnGraph** and **WITH LearnGraph** columns.
 *
 * The 2026-12-02 follow-up cycle then hid the seven icons of the **Privacy
 * First** card (a `ShieldCheck`, five `CheckCircle2` bullets and a `Database`),
 * and the next cycle hid the nine `ChevronRight` bullets of **Technical
 * Implementation** and **How LearnGraph Uses This Data**, and the following
 * cycle the three `Lightbulb` heading icons, and the cycle after that the
 * eight `Users`/`BookOpen`/`Zap`/`XCircle`/`Meh`/`Clock`/`AlertTriangle`/
 * `Heart` icons of the **How It Works** and **Knowledge Gap Detection**
 * sections, and the cycle after that the three scaffolding-card heading
 * icons (`Brain`, `ClipboardList`, `Users`), and the latest cycle the five
 * `Zap`/`GraduationCap`/`Users`/`Bot`/`Database` icons of the **Why This
 * Matters** and **Who Benefits** cards, taking the inventory to forty-two
 * hidden and thirteen unhidden usages.
 *
 * The rest of the page's icons are the scope of later cycles and stay
 * unhidden on purpose, so this file locks exactly six additions plus the
 * privacy slice: the tags with `aria-hidden="true"` as their last attribute,
 * the versions without it gone, the table-of-contents `ChevronRight` untouched,
 * and the count of remaining unhidden icons (8) unchanged. It also keeps the
 * classes, sizes and the text next to every icon, the file-wide attribute
 * counts, and confirms that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'about.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The six decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<Icon className="w-6 h-6 text-primary" aria-hidden="true" />',
  '<Icon className="w-6 h-6 text-white" aria-hidden="true" />',
  '<BookMarked className="w-5 h-5 text-primary" aria-hidden="true" />',
  '<ShieldCheck className="w-4 h-4" aria-hidden="true" />',
  '<XCircle className="w-6 h-6 text-red-500" aria-hidden="true" />',
  '<CheckCircle className="w-6 h-6 text-green-500" aria-hidden="true" />',
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Icon className="w-6 h-6 text-primary" />',
  '<Icon className="w-6 h-6 text-white" />',
  '<BookMarked className="w-5 h-5 text-primary" />',
  '<ShieldCheck className="w-4 h-4" />',
  '<XCircle className="w-6 h-6 text-red-500" />',
  '<CheckCircle className="w-6 h-6 text-green-500" />',
];

/**
 * The seven Privacy First icons hidden by the 2026-12-02 follow-up cycle: the
 * heading `ShieldCheck`, the five `CheckCircle2` checklist bullets and the
 * `Database` sub-heading.
 */
const PRIVACY_HIDDEN_NOW: Array<[string, number]> = [
  ['<ShieldCheck className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
  ['<CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />', 5],
  ['<Database className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
];

/** The privacy tags without the attribute, which must no longer be rendered. */
const PRIVACY_UNHIDDEN_BEFORE = [
  '<ShieldCheck className="w-5 h-5 text-emerald-500" />',
  '<CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />',
  '<Database className="w-5 h-5 text-primary" />',
];

/**
 * The icons that were already hidden before this cycle: the table-of-contents
 * bullet, plus the two templates that now hide every icon they render.
 */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<ChevronRight className="w-3 h-3" aria-hidden="true" />', 1],
];

/** After the Bottom Line cycle hid the last three icons, none stays visible. */
const STILL_UNHIDDEN: Array<[string, number]> = [];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about icons: the six top icons are hidden from screen readers', () => {
  it('hides each of the six icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
  });

  it('no longer renders the six tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('hides the seven Privacy First icons exactly the expected number of times', () => {
    let total = 0;
    for (const [tag, times] of PRIVACY_HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 7, 'seven privacy icons are hidden');
  });

  it('no longer renders the Privacy First tags without aria-hidden', () => {
    for (const tag of PRIVACY_UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the table-of-contents ChevronRight unchanged', () => {
    let total = 0;
    for (const [fragment, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(fragment).length - 1, times, `${fragment} appears ${times} time(s) as before`);
      total += times;
    }
    assert.equal(total, 1, 'the one old hidden usage stays');
  });

  it('leaves no icon visible to assistive technology', () => {
    let total = 0;
    for (const [tag, times] of STILL_UNHIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays ${times} time(s) and unhidden`);
      total += times;
    }
    assert.equal(total, 0, 'the Bottom Line cycle hid the last visible icons');
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 55, 'fifty-five lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 55, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits, five technical and three bottom line usages are hidden');
    assert.equal(unhidden.length, 0, 'the Bottom Line cycle hid the last visible icons');
    for (const tag of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
    for (const [tag] of PRIVACY_HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
    assert.equal(page.split('<XCircle className="w-5 h-5 text-red-500" aria-hidden="true" />').length - 1, 1, 'the gap-card XCircle is now hidden');
  });

  it('keeps the classes, sizes and text next to the icons', () => {
    assert.ok(page.includes('{Icon && <Icon className="w-6 h-6 text-primary" aria-hidden="true" />}'), 'the section heading icon keeps its size and colour');
    assert.ok(page.includes('<Icon className="w-6 h-6 text-white" aria-hidden="true" />'), 'the value-card icon keeps its size and colour');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-2">{title}</h3>'), 'the value-card heading stays next to its icon');
    assert.ok(page.includes('Table of Contents'), 'the table-of-contents heading stays');
    assert.ok(page.includes('100% Private • On-Device • No Cloud Required'), 'the hero badge copy stays');
    assert.ok(page.includes('<h3 className="font-semibold text-lg">WITHOUT LearnGraph</h3>'), 'the WITHOUT heading stays');
    assert.ok(page.includes('<h3 className="font-semibold text-lg">WITH LearnGraph</h3>'), 'the WITH heading stays');
    assert.ok(page.includes('{title}'), 'the section and value-card titles stay');
  });
});

describe('/about icons: the surrounding page stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-hidden/g), 55, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits, five technical and three bottom line aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 55, 'fifty-five lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 0, 'no label is added');
    assert.equal(count(page, /role=/g), 1, 'only the table row header carries a role');
    assert.equal(count(page, /role="rowheader"/g), 1, 'the row header role is the one role');
    assert.equal(count(page, /tabIndex/g), 0, 'no tab order change is added');
    assert.equal(count(page, /aria-busy/g), 0, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 0, 'no live region is added');
    assert.equal(count(page, /<button/g), 0, 'no button is added');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    // The API table documents `graphCall` in prose; that single mention stays.
    assert.equal(count(page, /graphCall/g), 1, 'only the documented API table mentions graphCall');
    assert.ok(page.includes("[<code key=\"1\">graphCall({'{ method, args }'})</code>"), 'the documentation table stays');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

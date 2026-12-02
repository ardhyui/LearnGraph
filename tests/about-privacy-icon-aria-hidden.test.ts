/**
 * The decoration icons of the **Privacy First** card on `/about` are hidden
 * from screen readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages. After PR #253 hid six
 * top-of-page icons (and PR #254 the six peak icons), thirteen usages carried
 * `aria-hidden="true"`. The 2026-12-02 follow-up cycle hides the seven
 * literals of the Privacy First card: the `ShieldCheck` that heads the
 * **What This Means For You** column, the five `CheckCircle2` checklist
 * bullets below it, and the `Database` that heads **Technical
 * Implementation**. All seven sit next to text that already carries the
 * meaning, so they are purely decorative.
 *
 * A later cycle hid the nine `ChevronRight` list bullets, the next one the
 * three `Lightbulb` heading icons, the cycle after that the eight
 * `Users`/`BookOpen`/`Zap`/`XCircle`/`Meh`/`Clock`/`AlertTriangle`/`Heart`
 * icons of the **How It Works** and **Knowledge Gap Detection** sections,
 * and the cycle after that the three scaffolding-card heading icons
 * (`Brain`, `ClipboardList`, `Users`), and the latest cycle the five
 * `Zap`/`GraduationCap`/`Users`/`Bot`/`Database` icons of the **Why This
 * Matters** and **Who Benefits** cards, taking the inventory to forty-two
 * hidden and thirteen unhidden usages.
 *
 * This file locks exactly those seven additions: the tags with
 * `aria-hidden="true"` as their last attribute, the versions without it gone,
 * the lookalike variants untouched, the remaining unhidden inventory (13), the
 * text of the checklist and the two headings, the file-wide attribute counts,
 * and confirms that no data path was added.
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

/** The seven Privacy First icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW: Array<[string, number]> = [
  ['<ShieldCheck className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
  ['<CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />', 5],
  ['<Database className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<ShieldCheck className="w-5 h-5 text-emerald-500" />',
  '<CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />',
  '<Database className="w-5 h-5 text-primary" />',
];

/**
 * Similar variants that stay visible to assistive technology: hiding them is
 * the scope of later cycles, and the larger/other-coloured lookalikes must not
 * be touched by mistake.
 */
const STILL_UNHIDDEN: Array<[string, number]> = [
  ['<ShieldCheck className="w-8 h-8 text-white" />', 1],
];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about Privacy First icons: hidden from screen readers', () => {
  it('hides each of the seven icons that gained aria-hidden the expected number of times', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 7, 'seven privacy icons are hidden');
  });

  it('no longer renders the seven tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('leaves the lookalike variants and later-cycle icons untouched', () => {
    for (const [tag, times] of STILL_UNHIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays ${times} time(s)`);
    }
    assert.equal(page.split('<Lightbulb className="w-5 h-5 text-primary" aria-hidden="true" />').length - 1, 1, 'the primary Lightbulb is now hidden');
    assert.equal(page.split('<Lightbulb className="w-5 h-5 text-amber-500" aria-hidden="true" />').length - 1, 2, 'both amber Lightbulbs are now hidden');
    assert.equal(page.split('<CheckCircle className="w-6 h-6 text-green-500" aria-hidden="true" />').length - 1, 1, 'the earlier hidden CheckCircle stays hidden');
    assert.equal(page.split('<XCircle className="w-5 h-5 text-red-500" aria-hidden="true" />').length - 1, 1, 'the gap-card XCircle is now hidden');
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 55, 'fifty-five lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 52, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold and five benefits, five Magic Moments and five technical usages are hidden');
    assert.equal(unhidden.length, 3, 'three Bottom Line icons stay visible for the next slice');
    for (const [tag] of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
  });

  it('keeps the classes, sizes and text next to the icons', () => {
    assert.ok(page.includes("<h3 className=\"font-semibold text-lg mb-4 flex items-center gap-2\">\n                    <ShieldCheck className=\"w-5 h-5 text-emerald-500\" aria-hidden=\"true\" />\n                    What This Means For You"), 'the What This Means For You heading keeps its icon and copy');
    assert.ok(page.includes("<h3 className=\"font-semibold text-lg mb-4 flex items-center gap-2\">\n                    <Database className=\"w-5 h-5 text-primary\" aria-hidden=\"true\" />\n                    Technical Implementation"), 'the Technical Implementation heading keeps its icon and copy');
    for (const copy of [
      '<strong>No account required</strong>',
      '<strong>No data transmitted</strong>',
      '<strong>No tracking</strong>',
      '<strong>Your data, your control</strong>',
      '<strong>Works offline</strong>',
    ]) {
      assert.equal(page.split(copy).length - 1, 1, `${copy} stays once`);
    }
    assert.equal(page.split('<li className="flex items-start gap-2">').length - 1, 27, 'the page bullet lists stay listed');
  });
});

describe('/about Privacy First icons: the surrounding page stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-hidden/g), 52, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold and five benefits, five Magic Moments and five technical aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 52, 'fifty-two lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 0, 'no label is added');
    assert.equal(count(page, /role=/g), 0, 'no role is added');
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

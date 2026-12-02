/**
 * The eight decorative icons of the **How It Works** and **Knowledge Gap
 * Detection** sections of `/about` are hidden from screen readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). After PR #257 hid
 * the three `Lightbulb` heading icons, twenty-six usages carried
 * `aria-hidden="true"` and twenty-nine did not. This cycle hides the eight
 * literals that sit next to text which already carries the meaning: the
 * `Users`, `BookOpen` and `Zap` of the **Graph A**, **Graph B** and
 * **ZPD Bridge** headings, the `XCircle`/`Meh`/`Clock`/`AlertTriangle` of the
 * four gap cards, and the `Heart` of the **Why This Matters** heading.
 *
 * This file locks exactly those eight additions: each tag with
 * `aria-hidden="true"` as its last attribute, the versions without it gone,
 * the already-hidden chevrons, `Lightbulb` and privacy icons untouched, the
 * lookalike variants still visible, the remaining unhidden inventory (13),
 * the surrounding headings and copy, the file-wide attribute counts, and
 * confirms that no data path was added.
 *
 * The cycle after this one hid the three scaffolding-card heading icons
 * (`Brain`, `ClipboardList`, `Users`) of the **Personalized Scaffolding**
 * section, and the latest cycle the five `Zap`/`GraduationCap`/`Users`/
 * `Bot`/`Database` icons of the **Why This Matters** and **Who Benefits**
 * cards, taking the inventory to forty-two hidden and thirteen unhidden
 * usages.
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

/** The eight icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW: Array<[string, number]> = [
  ['<Users className="w-5 h-5 text-indigo-500" aria-hidden="true" />', 1],
  ['<BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
  ['<Zap className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
  ['<XCircle className="w-5 h-5 text-red-500" aria-hidden="true" />', 1],
  ['<Meh className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
  ['<Clock className="w-5 h-5 text-blue-500" aria-hidden="true" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
  ['<Heart className="w-5 h-5 text-green-500" aria-hidden="true" />', 1],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Users className="w-5 h-5 text-indigo-500" />',
  '<BookOpen className="w-5 h-5 text-purple-500" />',
  '<Zap className="w-5 h-5 text-amber-500" />',
  '<XCircle className="w-5 h-5 text-red-500" />',
  '<Meh className="w-5 h-5 text-amber-500" />',
  '<Clock className="w-5 h-5 text-blue-500" />',
  '<AlertTriangle className="w-5 h-5 text-purple-500" />',
  '<Heart className="w-5 h-5 text-green-500" />',
];

/** Icons already hidden before this cycle, which must not change. */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<ChevronRight className="w-3 h-3" aria-hidden="true" />', 1],
  ['<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />', 9],
  ['<Database className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Lightbulb className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Lightbulb className="w-5 h-5 text-amber-500" aria-hidden="true" />', 2],
];

/** Lookalike variants that stay visible this cycle and belong to later ones. */
const STILL_UNHIDDEN: Array<[string, number]> = [
  ['<ShieldCheck className="w-8 h-8 text-white" />', 1],
  ['<Database className="w-5 h-5 text-indigo-500" />', 1],
  ['<Zap className="w-4 h-4 text-pink-500" />', 1],
  ['<Clock className="w-5 h-5 text-white" />', 1],
  ['<Heart className="w-5 h-5 text-white" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-white" />', 1],
];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about gap icons: hidden from screen readers', () => {
  it('hides each of the eight icons that gained aria-hidden exactly once', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 8, 'eight gap-section icons are hidden');
  });

  it('no longer renders the eight tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the already-hidden chevrons, lightbulbs and privacy icons unchanged', () => {
    for (const [tag, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
    }
  });

  it('leaves the lookalike variants for later cycles', () => {
    for (const [tag, times] of STILL_UNHIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays ${times} time(s) and unhidden`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 55, 'fifty-five lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 42, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold and five benefits usages are hidden');
    assert.equal(unhidden.length, 13, 'thirteen icons stay visible for later cycles');
    for (const [tag] of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
  });

  it('keeps the headings and copy next to the icons', () => {
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3 flex items-center gap-2">\n                    <Users className="w-5 h-5 text-indigo-500" aria-hidden="true" />\n                    Graph A: The Learner Model'), 'the Graph A heading keeps its icon and copy');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3 flex items-center gap-2">\n                    <BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />\n                    Graph B: The Knowledge Model'), 'the Graph B heading keeps its icon and copy');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3 flex items-center gap-2">\n                  <Zap className="w-5 h-5 text-amber-500" aria-hidden="true" />\n                  The ZPD Bridge: Where Magic Happens'), 'the ZPD Bridge heading keeps its icon and copy');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3 flex items-center gap-2">\n                  <Heart className="w-5 h-5 text-green-500" aria-hidden="true" />\n                  Why This Matters'), 'the Why This Matters heading keeps its icon and copy');
    for (const copy of [
      '<h4 className="font-semibold">Missing Gaps</h4>',
      '<p className="text-xs text-muted-foreground">Never learned at all</p>',
      '<h4 className="font-semibold">Partial Gaps</h4>',
      '<p className="text-xs text-muted-foreground">Started but not mastered</p>',
      '<h4 className="font-semibold">Forgotten Gaps</h4>',
      '<p className="text-xs text-muted-foreground">Knew it, lost it</p>',
      '<h4 className="font-semibold">Misconception Gaps</h4>',
      '<p className="text-xs text-muted-foreground">Wrong mental model</p>',
    ]) {
      assert.equal(page.split(copy).length - 1, 1, `${copy} stays once`);
    }
  });
});

describe('/about gap icons: the surrounding page stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-hidden/g), 42, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold and five benefits aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 42, 'forty-two lines carry the attribute');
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

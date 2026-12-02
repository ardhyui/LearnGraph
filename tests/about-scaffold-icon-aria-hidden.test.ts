/**
 * The three decorative heading icons of the scaffolding-strategy cards of
 * `/about` are hidden from screen readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). After PR #258 hid
 * the eight icons of the **How It Works** and **Knowledge Gap Detection**
 * sections, thirty-four usages carried `aria-hidden="true"` and twenty-one did
 * not. This cycle hides the three literals that head the strategy cards of
 * the **Personalized Scaffolding** section: the `Brain` of **Cognitive
 * Scaffolds**, the `ClipboardList` of **Procedural Scaffolds** and the `Users`
 * of **Social Scaffolds** — each sits next to a heading whose text already
 * carries the meaning. (The fourth card, **Metacognitive Scaffolds**, already
 * had its `Lightbulb` hidden by PR #257.)
 *
 * This file locks exactly those three additions: each tag with
 * `aria-hidden="true"` as its last attribute, the versions without it gone,
 * the already-hidden chevrons, `Lightbulb` and privacy icons untouched, the
 * lookalike variants still visible, the remaining unhidden inventory (18),
 * the surrounding headings and copy, the file-wide attribute counts, and
 * confirms that no data path was added.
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

/** The three heading icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW: Array<[string, number]> = [
  ['<Brain className="w-5 h-5 text-indigo-500" aria-hidden="true" />', 1],
  ['<ClipboardList className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
  ['<Users className="w-5 h-5 text-pink-500" aria-hidden="true" />', 1],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Brain className="w-5 h-5 text-indigo-500" />',
  '<ClipboardList className="w-5 h-5 text-emerald-500" />',
  '<Users className="w-5 h-5 text-pink-500" />',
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
  ['<Database className="w-6 h-6 text-white" />', 1],
  ['<Database className="w-5 h-5 text-indigo-500" />', 1],
  ['<Users className="w-6 h-6 text-white" />', 1],
  ['<Zap className="w-5 h-5 text-blue-500" />', 1],
  ['<Zap className="w-4 h-4 text-pink-500" />', 1],
  ['<Clock className="w-5 h-5 text-white" />', 1],
  ['<Heart className="w-5 h-5 text-white" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-white" />', 1],
  ['<BrainCircuit className="w-8 h-8 text-white" />', 1],
];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about scaffold icons: hidden from screen readers', () => {
  it('hides each of the three icons that gained aria-hidden exactly once', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 3, 'three scaffold-card icons are hidden');
  });

  it('no longer renders the three tags without aria-hidden', () => {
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
    assert.equal(hidden.length, 37, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap and three scaffold usages are hidden');
    assert.equal(unhidden.length, 18, 'eighteen icons stay visible for later cycles');
    for (const [tag] of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
  });

  it('keeps the headings and copy next to the icons', () => {
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-4 flex items-center gap-2">\n                    <Brain className="w-5 h-5 text-indigo-500" aria-hidden="true" />\n                    Cognitive Scaffolds'), 'the Cognitive Scaffolds heading keeps its icon and copy');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-4 flex items-center gap-2">\n                    <ClipboardList className="w-5 h-5 text-emerald-500" aria-hidden="true" />\n                    Procedural Scaffolds'), 'the Procedural Scaffolds heading keeps its icon and copy');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-4 flex items-center gap-2">\n                    <Users className="w-5 h-5 text-pink-500" aria-hidden="true" />\n                    Social Scaffolds'), 'the Social Scaffolds heading keeps its icon and copy');
    for (const copy of [
      '<p className="text-sm text-muted-foreground mb-4">Help you process and understand new information.</p>',
      '<p className="text-sm text-muted-foreground mb-4">Provide structure for how to approach learning.</p>',
      '<p className="text-sm text-muted-foreground mb-4">Leverage social interaction for learning.</p>',
      '<p className="text-sm text-muted-foreground mb-4">Help you think about your own learning.</p>',
    ]) {
      assert.equal(page.split(copy).length - 1, 1, `${copy} stays once`);
    }
    for (const bullet of [
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">CHUNKING</code>',
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">WORKED_EXAMPLES</code>',
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">SELF_EXPLANATION</code>',
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">CHECKLIST</code>',
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">HINTS</code>',
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">PEER_DISCUSSION</code>',
      '<code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0">COLLABORATIVE</code>',
    ]) {
      assert.equal(page.split(bullet).length - 1, 1, `${bullet} stays once`);
    }
  });
});

describe('/about scaffold icons: the surrounding page stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-hidden/g), 37, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap and three scaffold aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 37, 'thirty-seven lines carry the attribute');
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

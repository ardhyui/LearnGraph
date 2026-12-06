/**
 * The three decorative icons of the "The Bottom Line" cards of `/about` are
 * hidden from screen readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). After PR #262 hid
 * the five technical-heading icons, fifty-two usages carried
 * `aria-hidden="true"` and three did not. This cycle hides those last three:
 * the icons inside the gradient wrappers of the **The Bottom Line** cards —
 * `Fingerprint` (**Deeply Personal**), `ShieldCheck` (**100% Private**) and
 * `BrainCircuit` (**Scientifically Grounded**). Each sits next to a heading
 * whose text already carries the meaning, so the icons are decorative.
 *
 * This file locks exactly those three additions: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the versions
 * without it gone, every other hidden usage and the coloured lookalike
 * variants unchanged, the complete inventory (55/55/0 — the page now exposes
 * no icon to screen readers), the card wrappers, headings and paragraphs, the
 * file-wide attribute counts, and confirms that no data path was added.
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

/** The three card icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW: Array<[string, number]> = [
  ['<Fingerprint className="w-8 h-8 text-white" aria-hidden="true" />', 1],
  ['<ShieldCheck className="w-8 h-8 text-white" aria-hidden="true" />', 1],
  ['<BrainCircuit className="w-8 h-8 text-white" aria-hidden="true" />', 1],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Fingerprint className="w-8 h-8 text-white" />',
  '<ShieldCheck className="w-8 h-8 text-white" />',
  '<BrainCircuit className="w-8 h-8 text-white" />',
];

/** Every other hidden usage in the page, which must not change. */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<AlertTriangle className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<BookMarked className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
  ['<Bot className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Brain className="w-5 h-5 text-indigo-500" aria-hidden="true" />', 1],
  ['<CheckCircle className="w-6 h-6 text-green-500" aria-hidden="true" />', 1],
  ['<CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />', 5],
  ['<ChevronRight className="w-3 h-3" aria-hidden="true" />', 1],
  ['<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />', 9],
  ['<ClipboardList className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
  ['<Clock className="w-5 h-5 text-blue-500" aria-hidden="true" />', 1],
  ['<Clock className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<Database className="w-5 h-5 text-indigo-500" aria-hidden="true" />', 1],
  ['<Database className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Database className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<GitBranch className="w-4 h-4 text-emerald-500" aria-hidden="true" />', 1],
  ['<GraduationCap className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Heart className="w-5 h-5 text-green-500" aria-hidden="true" />', 1],
  ['<Heart className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<Icon className="w-6 h-6 text-primary" aria-hidden="true" />', 1],
  ['<Icon className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Layers className="w-4 h-4 text-indigo-500" aria-hidden="true" />', 1],
  ['<Lightbulb className="w-5 h-5 text-amber-500" aria-hidden="true" />', 2],
  ['<Lightbulb className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Meh className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
  ['<RouteIcon className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<Search className="w-4 h-4 text-amber-500" aria-hidden="true" />', 1],
  ['<ShieldCheck className="w-4 h-4" aria-hidden="true" />', 1],
  ['<ShieldCheck className="w-5 h-5 text-emerald-500" aria-hidden="true" />', 1],
  ['<Target className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<Users className="w-5 h-5 text-indigo-500" aria-hidden="true" />', 1],
  ['<Users className="w-5 h-5 text-pink-500" aria-hidden="true" />', 1],
  ['<Users className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<XCircle className="w-5 h-5 text-red-500" aria-hidden="true" />', 1],
  ['<XCircle className="w-6 h-6 text-red-500" aria-hidden="true" />', 1],
  ['<Zap className="w-4 h-4 text-pink-500" aria-hidden="true" />', 1],
  ['<Zap className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
  ['<Zap className="w-5 h-5 text-blue-500" aria-hidden="true" />', 1],
];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about The Bottom Line icons: hidden from screen readers', () => {
  it('hides each of the three card icons that gained aria-hidden exactly once', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      assert.equal(count(tag, /aria-hidden/g), 1, `${tag} carries the attribute exactly once`);
      total += times;
    }
    assert.equal(total, 3, 'three Bottom Line card icons are hidden');
  });

  it('no longer renders the three tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps every other hidden usage and the lookalike variants unchanged', () => {
    let total = 0;
    for (const [tag, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
      total += times;
    }
    assert.equal(total, 52, 'the fifty-two previously hidden usages stay hidden');
    for (const lookalike of [
      '<ShieldCheck className="w-4 h-4" aria-hidden="true" />',
      '<ShieldCheck className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
      '<Bot className="w-6 h-6 text-white" aria-hidden="true" />',
      '<GraduationCap className="w-6 h-6 text-white" aria-hidden="true" />',
    ]) {
      assert.equal(page.split(lookalike).length - 1, 1, `${lookalike} stays hidden`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 55, 'fifty-five lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 55, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits, five Magic Moments, five technical and three bottom line usages are hidden');
    assert.equal(unhidden.length, 0, 'no icon stays visible to screen readers');
    for (const [tag] of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
  });

  it('keeps the gradient wrappers, headings and paragraphs of the three cards', () => {
    assert.ok(
      page.includes('<div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center mx-auto mb-3">\n                      <Fingerprint className="w-8 h-8 text-white" aria-hidden="true" />\n                    </div>\n                    <h3 className="font-semibold mb-1">Deeply Personal</h3>\n                    <p className="text-sm text-muted-foreground">39 psychological dimensions create a complete picture of how you learn</p>'),
      'the Deeply Personal card keeps its wrapper, icon, heading and paragraph',
    );
    assert.ok(
      page.includes('<div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-500 flex items-center justify-center mx-auto mb-3">\n                      <ShieldCheck className="w-8 h-8 text-white" aria-hidden="true" />\n                    </div>\n                    <h3 className="font-semibold mb-1">100% Private</h3>\n                    <p className="text-sm text-muted-foreground">Your most intimate data never leaves your device</p>'),
      'the 100% Private card keeps its wrapper, icon, heading and paragraph',
    );
    assert.ok(
      page.includes('<div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-3">\n                      <BrainCircuit className="w-8 h-8 text-white" aria-hidden="true" />\n                    </div>\n                    <h3 className="font-semibold mb-1">Scientifically Grounded</h3>\n                    <p className="text-sm text-muted-foreground">Built on decades of research in educational psychology</p>'),
      'the Scientifically Grounded card keeps its wrapper, icon, heading and paragraph',
    );
    for (const copy of [
      "LearnGraph isn't just another educational tool.",
      "It's a fundamentally different approach to how AI understands learners.",
      'Every learner deserves an AI tutor that truly understands them.',
    ]) {
      assert.equal(page.split(copy).length - 1, 1, `${copy} stays once`);
    }
  });
});

describe('/about The Bottom Line icons: the surrounding page stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-hidden/g), 55, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits, five Magic Moments, five technical and three bottom line aria-hidden attributes');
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

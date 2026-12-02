/**
 * The five decorative icons of the "Why This Matters" card of the spaced
 * repetition section and of the four **Who Benefits** cards of `/about` are
 * hidden from screen readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). After PR #259 hid
 * the three scaffold-card heading icons, thirty-seven usages carried
 * `aria-hidden="true"` and eighteen did not. This cycle hides five of those
 * eighteen: the `Zap` that heads the blue **Why This Matters** card of the
 * spaced repetition section plus the four icons inside the gradient wrappers
 * of the **Who Benefits** cards — `GraduationCap` (Self-Directed Learners),
 * `Users` (Teachers & Tutors), `Bot` (AI Application Builders) and `Database`
 * (Curriculum Designers). Each sits next to a heading whose text already
 * carries the meaning.
 *
 * This file locks exactly those five additions: each tag with
 * `aria-hidden="true"` as its last attribute, the versions without it gone,
 * the already-hidden chevrons, lightbulbs, privacy and gap icons untouched,
 * the lookalike variants and the thirteen icons of later slices still
 * visible, the remaining unhidden inventory (13), the surrounding headings
 * and copy, the file-wide attribute counts, and confirms that no data path
 * was added.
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

/** The five icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW: Array<[string, number]> = [
  ['<Zap className="w-5 h-5 text-blue-500" aria-hidden="true" />', 1],
  ['<GraduationCap className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Users className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Bot className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Database className="w-6 h-6 text-white" aria-hidden="true" />', 1],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Zap className="w-5 h-5 text-blue-500" />',
  '<GraduationCap className="w-6 h-6 text-white" />',
  '<Users className="w-6 h-6 text-white" />',
  '<Bot className="w-6 h-6 text-white" />',
  '<Database className="w-6 h-6 text-white" />',
];

/** Icons already hidden before this cycle, which must not change. */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<ChevronRight className="w-3 h-3" aria-hidden="true" />', 1],
  ['<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />', 9],
  ['<Database className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Lightbulb className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Lightbulb className="w-5 h-5 text-amber-500" aria-hidden="true" />', 2],
  ['<Users className="w-5 h-5 text-indigo-500" aria-hidden="true" />', 1],
  ['<Zap className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
];

/**
 * The thirteen icons that stay visible for later slices: five Magic Moments
 * cards, five technical headings and three Bottom Line cards, plus the
 * lookalike variants that must not be touched by mistake.
 */
const STILL_UNHIDDEN: Array<[string, number]> = [
  ['<Target className="w-5 h-5 text-white" />', 1],
  ['<Clock className="w-5 h-5 text-white" />', 1],
  ['<Heart className="w-5 h-5 text-white" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-white" />', 1],
  ['<RouteIcon className="w-5 h-5 text-white" />', 1],
  ['<Database className="w-5 h-5 text-indigo-500" />', 1],
  ['<Layers className="w-4 h-4 text-indigo-500" />', 1],
  ['<GitBranch className="w-4 h-4 text-emerald-500" />', 1],
  ['<Search className="w-4 h-4 text-amber-500" />', 1],
  ['<Zap className="w-4 h-4 text-pink-500" />', 1],
  ['<Fingerprint className="w-8 h-8 text-white" />', 1],
  ['<ShieldCheck className="w-8 h-8 text-white" />', 1],
  ['<BrainCircuit className="w-8 h-8 text-white" />', 1],
];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about benefits icons: hidden from screen readers', () => {
  it('hides each of the five icons that gained aria-hidden exactly once', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 5, 'five benefit-card icons are hidden');
  });

  it('no longer renders the five tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the already-hidden chevrons, lightbulbs, privacy and gap icons unchanged', () => {
    for (const [tag, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
    }
  });

  it('leaves the lookalike variants and the later-slice icons visible', () => {
    let total = 0;
    for (const [tag, times] of STILL_UNHIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays ${times} time(s) and unhidden`);
      total += times;
    }
    assert.equal(total, 13, 'thirteen icons stay visible for later cycles');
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
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3 flex items-center gap-2">\n                  <Zap className="w-5 h-5 text-blue-500" aria-hidden="true" />\n                  Why This Matters'), 'the Why This Matters heading keeps its icon and copy');
    assert.ok(page.includes('<div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-4">\n                  <GraduationCap className="w-6 h-6 text-white" aria-hidden="true" />\n                </div>\n                <h3 className="font-semibold text-lg mb-2">Self-Directed Learners</h3>'), 'the Self-Directed Learners card keeps its wrapper, icon and heading');
    assert.ok(page.includes('<div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-4">\n                  <Users className="w-6 h-6 text-white" aria-hidden="true" />\n                </div>\n                <h3 className="font-semibold text-lg mb-2">Teachers & Tutors</h3>'), 'the Teachers & Tutors card keeps its wrapper, icon and heading');
    assert.ok(page.includes('<div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mb-4">\n                  <Bot className="w-6 h-6 text-white" aria-hidden="true" />\n                </div>\n                <h3 className="font-semibold text-lg mb-2">AI Application Builders</h3>'), 'the AI Application Builders card keeps its wrapper, icon and heading');
    assert.ok(page.includes('<div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-500 flex items-center justify-center mb-4">\n                  <Database className="w-6 h-6 text-white" aria-hidden="true" />\n                </div>\n                <h3 className="font-semibold text-lg mb-2">Curriculum Designers</h3>'), 'the Curriculum Designers card keeps its wrapper, icon and heading');
    for (const copy of [
      '<p className="text-sm text-muted-foreground">\n                  Finally, an AI tutor that actually understands you. Stop getting generic advice and start getting recommendations based on your real knowledge state and learning style.\n                </p>',
      '<p className="text-sm text-muted-foreground">\n                  Use LearnGraph to track individual students, identify gaps before they become problems, and get recommendations for how to teach each student effectively.\n                </p>',
      '<p className="text-sm text-muted-foreground">\n                  Building an AI tutor or learning assistant? LearnGraph provides the personalization layer you need. Use our RAG context API to make any LLM dramatically smarter about your users.\n                </p>',
      '<p className="text-sm text-muted-foreground">\n                  Model any knowledge domain as a prerequisite graph. Use LearnGraph\'s gap analysis to see where learners struggle, and optimize your curriculum based on real data.\n                </p>',
    ]) {
      assert.equal(page.split(copy).length - 1, 1, `${copy} stays once`);
    }
    assert.ok(page.includes('reduce learning time by up to 50%'), 'the Why This Matters copy keeps its statistics');
  });
});

describe('/about benefits icons: the surrounding page stays locked', () => {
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

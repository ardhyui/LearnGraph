/**
 * The five decorative icons of the **Magic Moments** cards of `/about` are
 * hidden from screen readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). After PR #260 hid
 * the five **Why This Matters** and **Who Benefits** icons, forty-two usages
 * carried `aria-hidden="true"` and thirteen did not. This cycle hides the five
 * icons inside the gradient wrappers of the **Magic Moments: When LearnGraph
 * Shines** cards — `Target` (indigo-purple), `Clock` (emerald-green), `Heart`
 * (pink-rose), `AlertTriangle` (amber-orange) and `RouteIcon` (blue-cyan).
 * Each sits next to a quoted heading whose text already carries the meaning.
 *
 * This file locks exactly those five additions: each tag with
 * `aria-hidden="true"` as its last attribute, the versions without it gone,
 * the already-hidden chevrons, lightbulbs, gap, scaffold, benefits and privacy
 * icons untouched, the coloured lookalike variants still hidden, the eight
 * icons of later slices still visible, the surrounding quoted headings and
 * descriptions, the file-wide attribute counts, and confirms that no data path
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
  ['<Target className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<Clock className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<Heart className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['<RouteIcon className="w-5 h-5 text-white" aria-hidden="true" />', 1],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Target className="w-5 h-5 text-white" />',
  '<Clock className="w-5 h-5 text-white" />',
  '<Heart className="w-5 h-5 text-white" />',
  '<AlertTriangle className="w-5 h-5 text-white" />',
  '<RouteIcon className="w-5 h-5 text-white" />',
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
  ['<Bot className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<GraduationCap className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<Clock className="w-5 h-5 text-blue-500" aria-hidden="true" />', 1],
  ['<Heart className="w-5 h-5 text-green-500" aria-hidden="true" />', 1],
  ['<AlertTriangle className="w-5 h-5 text-purple-500" aria-hidden="true" />', 1],
];

/** The eight icons that stay visible for later slices. */
const STILL_UNHIDDEN: Array<[string, number]> = [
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

describe('/about Magic Moments icons: hidden from screen readers', () => {
  it('hides each of the five icons that gained aria-hidden exactly once', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 5, 'five Magic Moments icons are hidden');
  });

  it('no longer renders the five tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the already-hidden and coloured lookalike variants unchanged', () => {
    for (const [tag, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
    }
  });

  it('leaves the eight later-slice icons visible', () => {
    let total = 0;
    for (const [tag, times] of STILL_UNHIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays ${times} time(s) and unhidden`);
      total += times;
    }
    assert.equal(total, 8, 'eight icons stay visible for later cycles');
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 55, 'fifty-five lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 47, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits and five Magic Moments usages are hidden');
    assert.equal(unhidden.length, 8, 'eight icons stay visible for later cycles');
    for (const [tag] of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
  });

  it('keeps the quoted headings and descriptions of the five cards', () => {
    for (const heading of [
      '"How did it know I\'d struggle with that?"',
      '"I would have completely forgotten that!"',
      '"This explanation actually makes sense to me!"',
      '"I didn\'t even know I had that misconception!"',
      '"The path to my goal is actually achievable!"',
    ]) {
      assert.equal(page.split(heading).length - 1, 1, `${heading} stays once`);
    }
    for (const copy of [
      'LearnGraph predicted you\'d find this concept difficult based on your anxiety levels and the abstract nature of the material—and recommended an easier prerequisite first.',
      'LearnGraph\'s forgetting curve model predicted you\'d drop below 60% retention tomorrow and scheduled a quick review today.',
      'Based on your visual learning style and preference for analogies, LearnGraph told the AI tutor to use diagrams and connect to real-world examples you\'d understand.',
      'LearnGraph detected a pattern in your errors that revealed a subtle mental model problem—and provided targeted correction with counterexamples.',
      'Instead of an overwhelming 50-concept curriculum, LearnGraph showed you the 12 concepts you actually need—you already know the prerequisites for the rest.',
    ]) {
      assert.equal(page.split(copy).length - 1, 1, `${copy} stays once`);
    }
  });
});

describe('/about Magic Moments icons: the surrounding page stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-hidden/g), 47, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits and five Magic Moments aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 47, 'forty-seven lines carry the attribute');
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

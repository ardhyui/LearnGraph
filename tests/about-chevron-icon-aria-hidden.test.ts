/**
 * The `ChevronRight` bullets of two `/about` lists are hidden from screen
 * readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages. After PR #253 hid six
 * top-of-page icons and PR #255 the seven Privacy First icons, fourteen usages
 * carried `aria-hidden="true"` and forty-one did not. This cycle hides the nine
 * remaining `ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0"`
 * bullets that sit next to text already carrying the meaning: five in the
 * **Technical Implementation** card and four in **How LearnGraph Uses This
 * Data**.
 *
 * This file locks exactly those nine additions: the tag with
 * `aria-hidden="true"` as its last attribute nine times, the version without it
 * gone, the table-of-contents `ChevronRight` untouched, the three `Lightbulb`
 * icons (hidden by the following cycle) not counted here, the remaining
 * unhidden inventory (13), the list copy and both headings, the file-wide
 * attribute counts, and confirms that no data path was added.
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

/** The nine list bullets that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = '<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />';

/** The same tag without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = '<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />';

/** Icons already hidden or left for later cycles, which must not change. */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<ChevronRight className="w-3 h-3" aria-hidden="true" />', 1],
];

/**
 * After the chevron cycle, later ones hid the three `Lightbulb` heading icons,
 * the eight `Users`/`BookOpen`/`Zap`/`XCircle`/`Meh`/`Clock`/`AlertTriangle`/
 * `Heart` icons of the **How It Works** and **Knowledge Gap Detection**
 * sections, the three scaffolding-card heading icons (`Brain`,
 * `ClipboardList`, `Users`), the five `Zap`/`GraduationCap`/`Users`/`Bot`/
 * `Database` icons of the **Why This Matters** and **Who Benefits** cards,
 * the five technical-heading icons, and the latest cycle the three **The
 * Bottom Line** icons, taking the inventory to fifty-five hidden and no
 * unhidden usages.
 */
const STILL_UNHIDDEN: Array<[string, number]> = [];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

/** The five **Technical Implementation** bullets and four usage bullets. */
const TECHNICAL_ITEMS = [
  '<strong>PostgreSQL</strong> — Graph data stored per account (Kysely, PGlite in local dev)',
  '<strong>Better Auth</strong> — Email/password sign-in, data scoped to your account',
  '<strong>No server calls</strong> — All graph operations happen locally',
  '<strong>Open source</strong> — Verify our privacy claims yourself',
  '<strong>Custom Graph DB</strong> — 2,000+ line dual-graph engine with zero external dependencies',
];

const USAGE_ITEMS = [
  '<strong>High neuroticism + difficult concept</strong> → Lower readiness score, recommend easier prerequisite first',
  '<strong>Visual learner + abstract concept</strong> → Add VISUAL_REPRESENTATION scaffolding strategy',
  '<strong>Low self-efficacy</strong> → Include WORKED_EXAMPLES and gentle encouragement in AI context',
  '<strong>High extraversion</strong> → Recommend PEER_DISCUSSION and COLLABORATIVE activities',
];

describe('/about ChevronRight bullets: hidden from screen readers', () => {
  it('hides the nine chevron bullets exactly once each', () => {
    assert.equal(page.split(HIDDEN_NOW).length - 1, 9, 'nine chevrons carry aria-hidden="true"');
    assert.equal(page.split(UNHIDDEN_BEFORE).length - 1, 0, 'the visible chevron tag is gone');
  });

  it('keeps the table-of-contents chevron and later-cycle icons unchanged', () => {
    for (const [fragment, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(fragment).length - 1, times, `${fragment} appears ${times} time(s) as before`);
    }
    for (const [tag, times] of STILL_UNHIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} stays ${times} time(s) and unhidden`);
    }
    assert.equal(page.split('<XCircle className="w-5 h-5 text-red-500" aria-hidden="true" />').length - 1, 1, 'the gap-card XCircle is now hidden');
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 55, 'fifty-five lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 55, 'one old, six top, seven privacy, nine chevron, three lightbulb, eight gap, three scaffold, five benefits, five technical and three bottom line usages are hidden');
    assert.equal(unhidden.length, 0, 'the Bottom Line cycle hid the last visible icons');
    assert.equal(hidden.filter((icon) => icon === HIDDEN_NOW).length, 9, 'all nine chevrons count as hidden');
  });

  it('keeps the bullets and both headings', () => {
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-4 flex items-center gap-2">\n                    <Database className="w-5 h-5 text-primary" aria-hidden="true" />\n                    Technical Implementation'), 'the Technical Implementation heading stays');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3">How LearnGraph Uses This Data</h3>'), 'the usage heading stays');
    for (const item of [...TECHNICAL_ITEMS, ...USAGE_ITEMS]) {
      assert.equal(page.split(item).length - 1, 1, `${item} stays once`);
    }
    assert.equal(count(page, /<li className="flex items-start gap-2">/g), 27, 'the page bullet lists stay listed');
  });
});

describe('/about ChevronRight bullets: the surrounding page stays locked', () => {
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

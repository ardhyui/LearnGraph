/**
 * The three `Lightbulb` heading icons of `/about` are hidden from screen
 * readers.
 *
 * `src/routes/about.tsx` renders 55 lucide icon usages (53 literal tags plus
 * the two `<Icon>` templates of `Section` and `ValueCard`). After PR #256 hid
 * the nine `ChevronRight` list bullets, twenty-three usages carried
 * `aria-hidden="true"` and thirty-two did not. This cycle hides the three
 * remaining `Lightbulb` icons that sit beside headings whose text already
 * carries the meaning: **Why Two Graphs?**, **Why This is Revolutionary** and
 * **Metacognitive Scaffolds**.
 *
 * This file locks exactly those three additions: each tag with
 * `aria-hidden="true"` as its last attribute, the versions without it gone,
 * the already-hidden `ChevronRight` bullets untouched, the remaining unhidden
 * inventory (13), the surrounding headings and copy, the file-wide attribute
 * counts, and confirms that no data path was added.
 *
 * The cycle after this one hid the eight `Users`/`BookOpen`/`Zap`/`XCircle`/
 * `Meh`/`Clock`/`AlertTriangle`/`Heart` icons of the **How It Works** and
 * **Knowledge Gap Detection** sections, and the cycle after that the three
 * scaffolding-card heading icons (`Brain`, `ClipboardList`, `Users`), then
 * the five `Zap`/`GraduationCap`/`Users`/`Bot`/`Database` icons of the
 * **Why This Matters** and **Who Benefits** cards, the five technical-heading
 * icons, and the latest cycle the three **The Bottom Line** icons, taking
 * the inventory to fifty-five hidden and no unhidden usages.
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
  ['<Lightbulb className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
  ['<Lightbulb className="w-5 h-5 text-amber-500" aria-hidden="true" />', 2],
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Lightbulb className="w-5 h-5 text-primary" />',
  '<Lightbulb className="w-5 h-5 text-amber-500" />',
];

/** Icons already hidden before this cycle, which must not change. */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<ChevronRight className="w-3 h-3" aria-hidden="true" />', 1],
  ['<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />', 9],
  ['<Database className="w-5 h-5 text-primary" aria-hidden="true" />', 1],
];

/** After the Bottom Line cycle hid the last three icons, none stays visible. */
const STILL_UNHIDDEN: Array<[string, number]> = [];

/** Every lucide icon usage rendered by the page, literals and templates. */
const LUCIDE_ICONS =
  /<(Brain|GitBranch|Lightbulb|Target|Clock|Users|Sparkles|BookOpen|Zap|Heart|CheckCircle2|Database|Network|AlertTriangle|GraduationCap|Bot|ClipboardList|Play|Code|BookMarked|Layers|Search|Puzzle|Scale|Lock|ChevronRight|CheckCircle|XCircle|ShieldCheck|Fingerprint|Meh|BrainCircuit|RouteIcon|Icon)\b[^>]*\/>/g;

describe('/about Lightbulb heading icons: hidden from screen readers', () => {
  it('hides the three Lightbulb icons the expected number of times', () => {
    let total = 0;
    for (const [tag, times] of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) with its aria-hidden attribute`);
      total += times;
    }
    assert.equal(total, 3, 'three Lightbulb icons are hidden');
  });

  it('no longer renders the Lightbulb tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the already-hidden chevrons and later-cycle icons unchanged', () => {
    for (const [tag, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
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
    for (const [tag] of HIDDEN_NOW) {
      assert.ok(hidden.includes(tag), `${tag} counts as hidden`);
    }
  });

  it('keeps the headings and copy next to the icons', () => {
    assert.ok(page.includes('Why Two Graphs?'), 'the Why Two Graphs? heading stays');
    assert.ok(page.includes('Why This is Revolutionary'), 'the Why This is Revolutionary heading stays');
    assert.ok(page.includes('Metacognitive Scaffolds'), 'the Metacognitive Scaffolds heading stays');
    assert.ok(page.includes('<h3 className="font-semibold mb-2 flex items-center gap-2">'), 'the Why Two Graphs? heading keeps its layout');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-3 flex items-center gap-2">'), 'the revolutionary heading keeps its layout');
    assert.ok(page.includes('<h3 className="font-semibold text-lg mb-4 flex items-center gap-2">'), 'the scaffolds heading keeps its layout');
  });
});

describe('/about Lightbulb heading icons: the surrounding page stays locked', () => {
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

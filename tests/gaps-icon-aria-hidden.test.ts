/**
 * Decorative icons on `/gaps` are hidden from screen readers.
 *
 * The page pairs most lucide icons with a visible text label (a heading, a
 * status line, an empty state or a labelled button). Without `aria-hidden`,
 * assistive technology reads the icon name again next to that label. The
 * audit for this cycle found six icons that were still announced: the
 * database-error `AlertCircle`, the `AlertTriangle` inside the (already
 * hidden) gradient header wrapper, both `RefreshCw` icons (the labelled
 * Refresh button and the loading spinner), the empty-state `CheckCircle`
 * next to "No shaky spots right now — nice work!" and the `Brain` next to
 * "No learner yet". This file locks those six plus the icons that were
 * already hidden and the file-wide counts. No server function, RPC schema
 * or migration is involved.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'gaps.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/**
 * The six decorative icons that gained `aria-hidden="true"` this cycle.
 * The big `CheckCircle` literal is shared with the already-hidden review
 * empty state, so it appears exactly twice with the attribute.
 */
const HIDDEN_NOW = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<AlertTriangle className="w-6 h-6 text-white" aria-hidden="true" />',
  "<RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />",
  '<RefreshCw size={48} className="mx-auto text-primary" aria-hidden="true" />',
  '<CheckCircle size={48} className="mx-auto text-emerald-500 mb-2" aria-hidden="true" />',
  '<Brain size={64} className="mx-auto text-muted-foreground/30 mb-4" aria-hidden="true" />',
] as const;

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS = /<(AlertCircle|AlertTriangle|BellOff|BookOpen|Brain|CheckCircle|Clock|Loader2|RefreshCw|Target|TrendingDown)\b[^>]*\/>/g;

describe('/gaps: decorative icons are hidden from screen readers', () => {
  it('hides each of the six icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      const expected = tag.includes('<CheckCircle size={48}') ? 2 : 1;
      assert.equal(
        page.split(tag).length - 1,
        expected,
        `${tag} appears ${expected === 2 ? 'twice (lesson and review empty states)' : 'once'} with its aria-hidden attribute`,
      );
    }
  });

  it('keeps the already-hidden icons unchanged', () => {
    for (const tag of [
      '<BookOpen className="text-sky-500 shrink-0" size={20} aria-hidden="true" />',
      '<Target className="text-amber-500 shrink-0" size={20} aria-hidden="true" />',
      '<TrendingDown className="text-orange-500 shrink-0" size={20} aria-hidden="true" />',
      '<AlertTriangle className="text-purple-500 shrink-0" size={20} aria-hidden="true" />',
      '<Brain size={20} aria-hidden="true" />',
      '<Brain className="text-primary" aria-hidden="true" />',
      '<AlertTriangle size={16} aria-hidden="true" />',
      '<Clock className="text-primary" aria-hidden="true" />',
      '<BellOff size={16} className="text-muted-foreground" aria-hidden="true" />',
      '<Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />',
      '<Target className="text-primary" aria-hidden="true" />',
    ] as const) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} stays as it was`);
    }
    assert.equal(
      page.split('<BookOpen className="h-3 w-3" aria-hidden="true" />').length - 1,
      7,
      'the seven small lesson-link icons stay hidden and shared',
    );
    assert.equal(
      page.split('<CheckCircle size={48} className="mx-auto text-emerald-500 mb-2" aria-hidden="true" />').length - 1,
      2,
      'both big check icons (lesson and review empty states) stay hidden',
    );
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 25, 'the page still renders twenty-five literal lucide icons');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the icon classes, sizes and text next to them', () => {
    assert.ok(page.includes('<AlertTriangle className="w-6 h-6 text-white"'), 'the header icon keeps its classes');
    assert.ok(page.includes('Gap Analysis'), 'the header copy stays');
    assert.ok(page.includes('Database error: {dbError.message}'), 'the database-error text stays');
    assert.ok(page.includes('Refreshing gaps'), 'the refresh status copy stays');
    assert.ok(page.includes('Checking what needs attention…'), 'the loading text stays');
    assert.ok(page.includes('No shaky spots right now — nice work!'), 'the empty state copy stays');
    assert.ok(page.includes('No learner yet'), 'the no-learner copy stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 29, 'twenty-three icons and wrappers plus the six new icons');
    assert.equal(count(page, /focus-visible/g), 28, 'the focus pairs stay');
    assert.equal(count(page, /<button/g), 1, 'the one plain button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the one Refresh button stays');
    assert.equal(count(page, /type="button"/g), 1, 'the Refresh button keeps its type');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-live/g), 2, 'the two polite status lines stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden'), false, `${file} gained page icons`);
    }
  });
});

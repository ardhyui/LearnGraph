/**
 * Decorative icons on `/domains` are hidden from screen readers.
 *
 * The page pairs most lucide icons with a visible text label (a heading, a
 * status line or a labelled button). Without `aria-hidden`, assistive
 * technology reads the icon name again next to that label. The audit for this
 * cycle found three icons that were still announced: the database-error
 * `AlertCircle`, the `Brain` in the gradient header (its wrapper is not
 * hidden, unlike `/gaps` and `/progress`), and the loading spinner next to
 * "Building domain graph...". A follow-up audit that also covers the dynamic
 * `<Icon ...>` stat-card pattern and `Layers` icons found two more: the
 * stat-card `<Icon>` above `{card.value}`/`{card.label}` and the `Layers`
 * next to the "Category:" label of the details panel — both are locked in
 * detail by `tests/domains-stats-detail-icon-aria-hidden.test.ts`. This file
 * locks those three plus the six icons that were already hidden and the
 * file-wide counts. No server function, RPC schema or migration is involved.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'domains.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The three decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Brain className="w-6 h-6 text-white" aria-hidden="true" />',
  '<RefreshCw className="w-8 h-8 text-muted-foreground animate-spin mx-auto mb-4" aria-hidden="true" />',
] as const;

/** The six icons that were already hidden and must stay untouched. */
const ALREADY_HIDDEN = [
  "<RefreshCw size={18} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />",
  '<Users size={18} className="text-muted-foreground" aria-hidden="true" />',
] as const;

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS = /<(AlertCircle|Brain|Eye|EyeOff|RefreshCw|Users)\b[^>]*\/>/g;

describe('/domains: decorative icons are hidden from screen readers', () => {
  it('hides each of the three icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
  });

  it('keeps the already-hidden icons unchanged', () => {
    for (const tag of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} stays as it was`);
    }
    assert.equal(count(page, /<Eye size=\{18\} aria-hidden="true" \/>/g), 2, 'both visible-eye icons stay hidden');
    assert.equal(count(page, /<EyeOff size=\{18\} aria-hidden="true" \/>/g), 2, 'both hidden-eye icons stay hidden');
    assert.equal(
      page.split("<RefreshCw size={18} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />").length - 1,
      1,
      'the labelled Refresh button icon stays distinct from the loading spinner',
    );
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 9, 'the page still renders nine literal lucide icons');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the icon classes, sizes and text next to them', () => {
    assert.ok(page.includes('<AlertCircle className="w-8 h-8 mx-auto mb-3"'), 'the error icon keeps its classes');
    assert.ok(page.includes('<Brain className="w-6 h-6 text-white"'), 'the header icon keeps its classes');
    assert.ok(
      page.includes('<RefreshCw className="w-8 h-8 text-muted-foreground animate-spin mx-auto mb-4"'),
      'the loading icon keeps its classes',
    );
    assert.ok(page.includes('Database error: {dbError.message}'), 'the database-error text stays');
    assert.ok(page.includes('Psychometric Domain Graph'), 'the header copy stays');
    assert.ok(page.includes('Building domain graph...'), 'the loading copy stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 11, 'six old icons plus the three new icons plus the two stats/detail icons');
    assert.equal(count(page, /focus-visible/g), 6, 'the focus pairs stay');
    assert.equal(count(page, /<button/g), 0, 'no plain button is added');
    assert.equal(count(page, /<motion\.button/g), 3, 'the three motion buttons stay');
    assert.equal(count(page, /type="button"/g), 3, 'the three motion buttons keep their type');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is added');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the polite status line stays');
    assert.equal(count(page, /aria-pressed/g), 2, 'the two toggles stay pressed buttons');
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

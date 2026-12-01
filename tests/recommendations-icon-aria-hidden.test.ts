/**
 * Decorative icons on `/recommendations` are hidden from screen readers.
 *
 * The page pairs most lucide icons with a visible text label (a heading, a
 * metric, a reason or an empty state). Without `aria-hidden`, assistive
 * technology reads the icon name again next to that label. The audit for this
 * cycle started from nine icons and found three more in the same file
 * (`AlertCircle` in the database-error state, `AlertTriangle` on the "Not yet"
 * zone heading and `RouteIcon` on "Suggested Learning Path"), so this file
 * locks all twelve plus the icons that were already hidden and the file-wide
 * counts. No server function, RPC schema or migration is involved.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'recommendations.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The twelve decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Sparkles className="w-6 h-6 text-white" aria-hidden="true" />',
  '<Brain className="w-5 h-5 text-purple-500" aria-hidden="true" />',
  '<CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto mb-4" aria-hidden="true" />',
  "<Zap className={cn('w-4 h-4', getReadinessColor(rec.readinessScore))} aria-hidden=\"true\" />",
  '<Clock className="w-4 h-4 text-muted-foreground" aria-hidden="true" />',
  '<Brain className="w-4 h-4 text-purple-500" aria-hidden="true" />',
  '<CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" aria-hidden="true" />',
  '<CheckCircle2 className="w-5 h-5" aria-hidden="true" />',
  '<Target className="w-5 h-5" aria-hidden="true" />',
  '<AlertTriangle className="w-5 h-5" aria-hidden="true" />',
  '<RouteIcon className="w-5 h-5 text-purple-500" aria-hidden="true" />',
];

/** Icons that were already hidden before this cycle and must stay as they are. */
const ALREADY_HIDDEN = [
  '<RefreshCw size={16} className={loading ? \'animate-spin\' : \'\'} aria-hidden="true" />',
  '<tab.icon className="w-4 h-4" aria-hidden="true" />',
  '<BookOpen className="h-4 w-4" aria-hidden="true" />',
  '<span aria-hidden="true">{SCAFFOLDING_ICONS[strategy.type] || \'📚\'}</span>',
  '<div className="w-8 text-center text-muted-foreground text-xl" aria-hidden="true">↓</div>',
];

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS = /<(AlertCircle|AlertTriangle|BookOpen|Brain|CheckCircle2|Clock|RefreshCw|RouteIcon|Sparkles|Target|Zap)\b[^>]*\/>/g;

describe('/recommendations: decorative icons are hidden from screen readers', () => {
  it('hides each of the twelve icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(
        page.split(tag).length - 1,
        1,
        `${tag} appears once with its aria-hidden attribute`,
      );
    }
  });

  it('keeps the already-hidden icons unchanged', () => {
    assert.equal(
      page.split('<BookOpen className="h-3 w-3" aria-hidden="true" />').length - 1,
      2,
      'both small lesson-link icons stay hidden and shared',
    );
    for (const tag of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} stays as it was`);
    }
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 16, 'the page still renders sixteen literal lucide icons');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the icon classes, sizes and text next to them', () => {
    assert.ok(page.includes('<Sparkles className="w-6 h-6 text-white"'), 'the header icon keeps its classes');
    assert.ok(page.includes('What Should I Learn Next?'), 'the header copy stays');
    assert.ok(page.includes('Your Learning Profile'), 'the profile heading stays');
    assert.ok(page.includes('All caught up!'), 'the empty state copy stays');
    assert.ok(page.includes('Readiness: {Math.round(rec.readinessScore * 100)}%'), 'the readiness text stays');
    assert.ok(page.includes('Est. time: {formatDuration(rec.estimatedMasteryTime)}'), 'the time text stays');
    assert.ok(page.includes('Profile match: {Math.round(rec.psychometricMatch * 100)}%'), 'the match text stays');
    assert.ok(page.includes('Mastered ({zpd.tooEasy.length})'), 'the mastered heading stays');
    assert.ok(page.includes('Ready to Learn ({zpd.zpd.length})'), 'the ready heading stays');
    assert.ok(page.includes('Not yet ({zpd.tooHard.length})'), 'the not-yet heading stays');
    assert.ok(page.includes('Suggested Learning Path'), 'the path heading stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 19, 'seventeen icons plus the arrow and scaffolding');
    assert.equal(count(page, /focus-visible/g), 11, 'the tab focus pair and the three lesson links');
    assert.equal(count(page, /<button/g), 1, 'the one plain button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the one tab template stays');
    assert.equal(count(page, /type="button"/g), 2, 'the Refresh button and the tab template');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the one status line stays');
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

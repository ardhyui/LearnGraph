/**
 * Decorative icons on `/graph` are hidden from screen readers.
 *
 * The page pairs its lucide icons with visible text (headings, labels, status
 * lines or the surrounding copy). Without `aria-hidden`, assistive technology
 * announces the icon name again next to that text. The audit for this cycle
 * found nine icons that were still announced: the database-error `AlertCircle`,
 * the `Network` in the gradient header, the `User` beside "Show progress of",
 * the dynamic summary-card `Icon`, the loading spinner, the empty-state
 * `Layers`, the `BookOpen` beside "Domain:", the `GitBranch` beside
 * "Prerequisites" and the `Clock` beside "Unlocks". This file locks those nine
 * plus the four icons that were already hidden and the file-wide counts.
 * The React Flow `Handle`/`Background`/`Controls`/`MiniMap` components are not
 * lucide icons and stay untouched. No server function, RPC schema or migration
 * is involved.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'graph.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The nine decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Network className="w-6 h-6 text-white" aria-hidden="true" />',
  '<User size={18} className="text-muted-foreground" aria-hidden="true" />',
  '<RefreshCw className="w-8 h-8 text-muted-foreground animate-spin mx-auto mb-4" aria-hidden="true" />',
  '<Layers className="w-12 h-12 text-muted-foreground mx-auto mb-4" aria-hidden="true" />',
  '<BookOpen size={16} className="text-muted-foreground" aria-hidden="true" />',
  '<GitBranch size={16} className="text-muted-foreground" aria-hidden="true" />',
  '<Clock size={16} className="text-muted-foreground" aria-hidden="true" />',
] as const;

/** The dynamic summary-card icon gained `aria-hidden` after its inline style. */
const CARD_ICON =
  '<Icon className="w-5 h-5" style={{ color: card.gradient.includes(\'blue\') ? \'#3b82f6\' : card.gradient.includes(\'purple\') ? \'#a855f7\' : card.gradient.includes(\'emerald\') ? \'#10b981\' : \'#f59e0b\' }} aria-hidden="true" />';

/** The four icons that were already hidden and must stay untouched. */
const ALREADY_HIDDEN = [
  "<RefreshCw size={18} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />",
] as const;

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS = /<(AlertCircle|Network|RefreshCw|User|Layers|BookOpen|GitBranch|Clock)\b[^>]*\/>/g;

describe('/graph: decorative icons are hidden from screen readers', () => {
  it('hides each of the nine icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
    assert.equal(page.split(CARD_ICON).length - 1, 1, 'the dynamic summary-card icon is hidden after its style');
  });

  it('keeps the already-hidden icons unchanged', () => {
    for (const tag of ALREADY_HIDDEN) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} stays as it was`);
    }
    assert.equal(
      count(page, /<BookOpen className="h-3 w-3" aria-hidden="true" \/>/g),
      3,
      'the three lesson-link BookOpen icons stay hidden',
    );
    assert.equal(
      page.split("<RefreshCw size={18} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />").length - 1,
      1,
      'the labelled Refresh button icon stays distinct from the loading spinner',
    );
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 12, 'the page still renders twelve literal lucide icons');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the icon classes, sizes and text next to them', () => {
    assert.ok(page.includes('<AlertCircle className="w-8 h-8 mx-auto mb-3"'), 'the error icon keeps its classes');
    assert.ok(page.includes('<Network className="w-6 h-6 text-white"'), 'the header icon keeps its classes');
    assert.ok(page.includes('<User size={18} className="text-muted-foreground"'), 'the progress icon keeps its classes');
    assert.ok(page.includes('<Layers className="w-12 h-12 text-muted-foreground mx-auto mb-4"'), 'the empty icon keeps its classes');
    assert.ok(page.includes('<BookOpen size={16} className="text-muted-foreground"'), 'the domain icon keeps its classes');
    assert.ok(page.includes('<GitBranch size={16} className="text-muted-foreground"'), 'the prerequisites icon keeps its classes');
    assert.ok(page.includes('<Clock size={16} className="text-muted-foreground"'), 'the unlocks icon keeps its classes');
    assert.ok(page.includes("style={{ color: card.gradient.includes('blue')"), 'the card icon keeps its inline style');
    assert.ok(page.includes('Database error: {dbError.message}'), 'the database-error text stays');
    assert.ok(page.includes('Show progress of'), 'the learner-select label stays');
    assert.ok(page.includes('Loading graph...'), 'the loading copy stays');
    assert.ok(page.includes('No concepts in the graph yet'), 'the empty-state copy stays');
    assert.ok(page.includes('Domain:'), 'the domain label stays');
    assert.ok(page.includes('Prerequisites ('), 'the prerequisites heading stays');
    assert.ok(page.includes('Unlocks ('), 'the unlocks heading stays');
  });

  it('leaves the React Flow components untouched', () => {
    assert.equal(count(page, /<Handle\b/g), 2, 'both React Flow handles stay');
    assert.equal(count(page, /<Background className="!bg-transparent" \/>/g), 1, 'the background keeps its props');
    assert.equal(count(page, /<Controls className="!bg-card !border-border !rounded-xl !shadow-lg" \/>/g), 1, 'the controls keep their props');
    assert.equal(count(page, /<MiniMap\b/g), 1, 'the minimap stays');
    for (const tag of ['<Handle', '<Background', '<Controls', '<MiniMap']) {
      const start = page.indexOf(tag);
      assert.ok(start >= 0, `${tag} is present`);
      const nearby = page.slice(start, start + 160);
      assert.equal(nearby.includes('aria-hidden'), false, `${tag} gains no aria-hidden`);
    }
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 13, 'four old icons plus the nine new icons');
    assert.equal(count(page, /focus-visible/g), 11, 'the focus pairs stay');
    assert.equal(count(page, /<button/g), 0, 'no plain button is added');
    assert.equal(count(page, /<motion\.button/g), 1, 'the motion button stays');
    assert.equal(count(page, /type="button"/g), 1, 'the motion button keeps its type');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is added');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the polite status line stays');
    assert.equal(count(page, /aria-pressed/g), 0, 'no toggle is added');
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

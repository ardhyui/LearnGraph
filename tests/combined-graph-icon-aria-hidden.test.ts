/**
 * Decorative lucide icons on `/combined-graph` are hidden from screen readers.
 *
 * `src/routes/combined-graph.tsx` renders nineteen literal lucide icons.
 * Eleven were already decorative and hidden (the multi-line `RefreshCw` of the
 * **Refresh** button, the `User` beside **Select Learner:**, three `Eye`/
 * `EyeOff` toggle pairs with their `Brain`/`Network`/`ArrowRight` companions).
 * The 2026-12-02 audit after PR #251 listed seven more that sat next to text
 * already carrying the meaning — the `User` of `LearnerNode`, the `AlertCircle`
 * of the database-error screen, the `Layers` beside the `<h1>Combined Graph
 * View</h1>`, the `User` of the empty state, the `RefreshCw` spinner, and the
 * legend `Brain`/`Network` — and an eighth one the audit missed, the
 * `ArrowRight size={16}` beside "Knowledge State Bridge" in the same
 * Architecture Legend as the `Brain`/`Network` icons. Assistive technology
 * announced each icon name again next to that text. This file locks the eight
 * tags with `aria-hidden="true"` as their last attribute, the eleven
 * `aria-hidden` that existed before, the absence of any literal lucide icon
 * without `aria-hidden`, the toolbar buttons with their `aria-pressed` wiring,
 * the learner selector, the screen-reader status, the React Flow diagram
 * components, the copy next to the icons, the file-wide counts, and that no
 * data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'combined-graph.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The eight decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<User size={16} className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />',
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Layers className="w-6 h-6 text-white" aria-hidden="true" />',
  '<User className="w-12 h-12 text-muted-foreground mx-auto mb-4" aria-hidden="true" />',
  '<RefreshCw className="w-8 h-8 text-muted-foreground animate-spin mx-auto mb-4" aria-hidden="true" />',
  '<Brain size={16} aria-hidden="true" />',
  '<Network size={16} aria-hidden="true" />',
  '<ArrowRight size={16} aria-hidden="true" />',
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<User size={16} className="text-indigo-600 dark:text-indigo-400" />',
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" />',
  '<Layers className="w-6 h-6 text-white" />',
  '<User className="w-12 h-12 text-muted-foreground mx-auto mb-4" />',
  '<RefreshCw className="w-8 h-8 text-muted-foreground animate-spin mx-auto mb-4" />',
  '<Brain size={16} />',
  '<Network size={16} />',
  '<ArrowRight size={16} />',
];

/** Icon usages that were already hidden before this cycle. */
const ALREADY_HIDDEN = [
  'className={loading ? \'animate-spin\' : \'\'}\n                  aria-hidden="true"',
  '<User size={18} className="text-muted-foreground" aria-hidden="true" />',
  '{showDomains ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}',
  '<Brain size={14} aria-hidden="true" />',
  '{showConcepts ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}',
  '<Network size={14} aria-hidden="true" />',
  '{showBridges ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}',
  '<ArrowRight size={14} aria-hidden="true" />',
];

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS = /<(User|AlertCircle|Layers|RefreshCw|Brain|Network|Eye|EyeOff|ArrowRight)\b[^>]*\/>/g;

describe('CombinedGraph: decorative icons are hidden from screen readers', () => {
  it('hides each of the eight icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
  });

  it('no longer renders the eight tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the eleven already-hidden icon usages unchanged', () => {
    for (const fragment of ALREADY_HIDDEN) {
      assert.equal(page.split(fragment).length - 1, 1, `${fragment} stays as it was`);
    }
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 19, 'nineteen literal lucide icons are rendered');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the classes, sizes and text next to the icons', () => {
    assert.ok(
      page.includes('<User size={16} className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />'),
      'the learner node icon keeps its size and colour',
    );
    assert.ok(
      page.includes('<span className="font-bold text-indigo-700 dark:text-indigo-300">{data.label as string}</span>'),
      'the learner node label stays',
    );
    assert.ok(page.includes('Learner Profile'), 'the learner node subtitle stays');
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the database error text stays');
    assert.ok(
      page.includes('<h1 className="text-3xl font-bold tracking-tight text-foreground">'),
      'the page title element stays',
    );
    assert.ok(page.includes('Combined Graph View'), 'the page title text stays');
    assert.ok(
      page.includes('<h3 className="text-lg font-semibold text-foreground mb-2">Select a Learner</h3>'),
      'the empty-state heading stays',
    );
    assert.ok(
      page.includes('<p className="text-muted-foreground">Loading combined graph...</p>'),
      'the loading text stays',
    );
    assert.ok(page.includes('Graph A: Learner Model'), 'the Graph A legend label stays');
    assert.ok(page.includes('Graph B: Knowledge Model'), 'the Graph B legend label stays');
    assert.ok(page.includes('Knowledge State Bridge'), 'the bridge legend label stays');
  });
});

describe('CombinedGraph: the surrounding behaviour stays locked', () => {
  it('keeps the toolbar buttons with their handlers and aria wiring', () => {
    assert.equal(count(page, /<motion\.button/g), 4, 'the four toolbar buttons stay');
    assert.equal(count(page, /<button/g), 0, 'no plain button appears');
    assert.equal(count(page, /type="button"/g), 4, 'all four buttons stay plain buttons');
    assert.ok(page.includes('onClick={buildGraph}'), 'the refresh handler stays');
    assert.ok(page.includes('disabled={loading}'), 'the refresh busy gate stays');
    assert.ok(page.includes('aria-busy={loading}'), 'the refresh busy state stays');
    assert.ok(page.includes('onClick={() => setShowDomains(!showDomains)}'), 'the Graph A toggle stays');
    assert.ok(page.includes('aria-pressed={showDomains}'), 'the Graph A toggle state stays');
    assert.ok(page.includes('onClick={() => setShowConcepts(!showConcepts)}'), 'the Graph B toggle stays');
    assert.ok(page.includes('aria-pressed={showConcepts}'), 'the Graph B toggle state stays');
    assert.ok(page.includes('onClick={() => setShowBridges(!showBridges)}'), 'the Bridge toggle stays');
    assert.ok(page.includes('aria-pressed={showBridges}'), 'the Bridge toggle state stays');
    assert.ok(page.includes('Domains (Graph A)'), 'the Graph A toggle label stays');
    assert.ok(page.includes('Concepts (Graph B)'), 'the Graph B toggle label stays');
    assert.ok(page.includes('Knowledge States (Bridge)'), 'the Bridge toggle label stays');
    assert.ok(page.includes('Refresh\n              </motion.button>'), 'the refresh label stays');
  });

  it('keeps the learner selector and its status announcement', () => {
    assert.ok(page.includes('<label htmlFor="combined-graph-learner"'), 'the selector label stays');
    assert.ok(page.includes('<select\n                  id="combined-graph-learner"'), 'the selector input stays');
    assert.equal(count(page, /aria-live/g), 1, 'the single status announcement stays');
    assert.ok(
      page.includes(
        "{loading ? 'Refreshing the combined graph…' : nodes.length ? `${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'} in the graph` : ''}",
      ),
      'the status copy stays, then announces the node count',
    );
  });

  it('keeps the React Flow diagram components unchanged', () => {
    assert.ok(page.includes('<ReactFlow\n                  nodes={nodes}'), 'the canvas stays');
    assert.ok(page.includes('<Background className="!bg-transparent" />'), 'the background stays plain');
    assert.ok(
      page.includes('<Controls className="!bg-card !border-border !rounded-xl !shadow-lg" />'),
      'the controls stay plain',
    );
    assert.ok(page.includes('<Handle type="source" position={Position.Right} className="w-3 h-3 !bg-indigo-500" />'), 'the learner handle stays plain');
    assert.ok(page.includes('<Handle type="target" position={Position.Left} className="w-2 h-2 !bg-pink-500" />'), 'the bridge handle stays plain');
    assert.ok(page.includes('nodeColor={(node) => {'), 'the minimap colouring stays');
  });

  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-busy/g), 1, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 1, 'no live region is added');
    assert.equal(count(page, /aria-pressed/g), 3, 'the three toggle states stay');
    assert.equal(count(page, /aria-label=/g), 0, 'no label is added');
    assert.equal(count(page, /tabIndex/g), 0, 'no tab order change is added');
    assert.equal(count(page, /role=/g), 1, 'the single status role stays');
    assert.equal(count(page, /focus-visible/g), 8, 'the four focus pairs stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 19, 'eleven old plus eight new aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 16, 'sixteen lines carry the attribute');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

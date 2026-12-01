/**
 * Keyboard focus is visible, and the type is declared, on the tab template of
 * the recommendations page (`src/routes/recommendations.tsx`).
 *
 * The page renders its three-tab strip (Recommendations, Ready / not yet and
 * Learning Path) through one `motion.button` template in a `map`. The template
 * composes its classes with `cn(...)` and never carried a `:focus-visible`
 * style of its own (`src/styles.css` has no global rule), so a keyboard user
 * tabbing through the toolbar saw no focus indicator at all. It declared no
 * `type` either, which would make it a submit button if it ever moved inside a
 * form. The tab icon was also read out by screen readers next to its label.
 * This file locks `type="button"` right after `key`, the focus pair as the
 * last `cn(...)` argument, `aria-hidden` on the icon, the tab role and roving
 * wiring, the animations, the label, the untouched Refresh button and lesson
 * links, plus the file-wide counts. No server function, RPC schema or
 * migration is added.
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

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The whole `<motion.button>...</motion.button>` template of the tab strip. */
const TAB = (() => {
  const anchor = 'role="tab"';
  assert.equal(page.split(anchor).length - 1, 1, 'the tab template appears once');
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<motion.button', idx);
  assert.ok(open >= 0, 'the tab template has an opening motion button');
  const close = page.indexOf('</motion.button>', open);
  assert.ok(close > open, 'the tab template is closed');
  return page.slice(open, close + '</motion.button>'.length);
})();

const LESSON_LINK_CLASS =
  'text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded';

describe('/recommendations: the tab template shows keyboard focus and declares its type', () => {
  it('puts type="button" right after key and before ref', () => {
    const keyAt = TAB.indexOf('key={tab.id}');
    const typeAt = TAB.indexOf('type="button"');
    const refAt = TAB.indexOf('ref=');
    assert.ok(keyAt >= 0, 'the template keeps its key');
    assert.ok(typeAt > keyAt, 'type sits after the key');
    assert.ok(refAt > typeAt, 'type sits before the ref');
  });

  it('ends cn() with the focus pair as the last argument', () => {
    const classAt = TAB.indexOf('className={cn(');
    assert.ok(classAt > 0, 'the template still uses cn(...)');
    const cnBody = TAB.slice(classAt, TAB.indexOf(')}', classAt));
    assert.ok(
      cnBody.includes(
        "'px-4 py-2.5 rounded-xl font-medium transition-all duration-200 flex items-center gap-2',",
      ),
      'the template keeps its base classes',
    );
    assert.ok(
      cnBody.includes("? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'"),
      'the active branch stays',
    );
    assert.ok(
      cnBody.includes(": 'bg-secondary hover:bg-secondary/80 text-secondary-foreground',"),
      'the inactive branch stays and ends with a comma',
    );
    assert.match(
      cnBody,
      new RegExp(`\\n\\s*'${FOCUS_PAIR}',\\n\\s*$`),
      'the template ends cn() with the focus pair as the last argument',
    );
    assert.equal(count(TAB, /focus-visible/g), 2, 'both focus classes, nothing more');
  });

  it('hides the tab icon from screen readers', () => {
    assert.ok(
      TAB.includes('<tab.icon className="w-4 h-4" aria-hidden="true" />'),
      'the tab icon is aria-hidden and keeps its size',
    );
  });

  it('keeps the tab role, the roving tab stop and the keyboard wiring', () => {
    for (const snippet of [
      'ref={(node) => {',
      'tabRefs.current[index] = node;',
      'role="tab"',
      'id={`rec-tab-${tab.id}`}',
      'aria-selected={selected}',
      'aria-controls={selected ? `rec-panel-${tab.id}` : undefined}',
      'tabIndex={selected ? 0 : -1}',
      'onClick={() => setActiveTab(tab.id)}',
      'onKeyDown={(event) => handleTabKeyDown(event, index)}',
    ]) {
      assert.ok(TAB.includes(snippet), `the template keeps ${snippet}`);
    }
  });

  it('keeps the animations, variants and label', () => {
    for (const snippet of [
      'variants={tabVariants}',
      "animate={selected ? 'active' : 'inactive'}",
      'whileHover={{ scale: 1.02 }}',
      'whileTap={{ scale: 0.98 }}',
      '{tab.label}',
    ]) {
      assert.ok(TAB.includes(snippet), `the template keeps ${snippet}`);
    }
  });

  it('keeps the three tab definitions and the tablist around them', () => {
    assert.ok(page.includes('role="tablist"'));
    assert.ok(page.includes('aria-label="Recommendation views"'));
    assert.ok(page.includes('`Recommendations (${zpd.recommendations.length})`'));
    assert.ok(page.includes("'Ready / not yet'"));
    assert.ok(page.includes("'Learning Path'"));
  });
});

describe('/recommendations: the other controls stay untouched', () => {
  it('keeps the Refresh button on the shared btn class without a focus pair', () => {
    const open = page.indexOf('<button');
    const close = page.indexOf('</button>', open);
    assert.ok(open >= 0 && close > open, 'the Refresh button is rendered');
    const refresh = page.slice(open, close);
    assert.ok(refresh.includes('type="button"'), 'the Refresh button keeps its type');
    assert.ok(refresh.includes('onClick={() => void computeZPD()}'), 'the Refresh handler stays');
    assert.ok(
      refresh.includes('className="btn btn-secondary inline-flex items-center gap-2"'),
      'the Refresh button keeps its class',
    );
    assert.ok(
      refresh.includes("className={loading ? 'animate-spin' : ''}"),
      'the Refresh icon keeps its conditional spin',
    );
    assert.equal(
      count(refresh, /<RefreshCw size=\{16\}/g),
      1,
      'the Refresh icon keeps its size and stays the only one',
    );
    assert.ok(refresh.includes('disabled={loading || !selectedLearner}'), 'the Refresh guard stays');
    assert.ok(refresh.includes('aria-busy={loading}'), 'the Refresh busy marker stays');
  });

  it('keeps the three lesson links on their violet ring styles', () => {
    assert.equal(
      page.split(`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500`)
        .length - 1,
      3,
      'the three lesson links keep their own focus styles',
    );
    assert.equal(page.split(LESSON_LINK_CLASS).length - 1, 3, 'the lesson link classes are shared');
    assert.equal(page.split('Open the lesson').length - 1, 3, 'the lesson link labels stay');
  });
});

describe('/recommendations: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 11, 'nine on the links plus the focus pair');
    assert.equal(count(page, /<button/g), 1, 'the one plain button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the one tab template stays');
    assert.equal(count(page, /type="button"/g), 2, 'the Refresh button and the tab template');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit buttons on this page');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the one status line stays');
    assert.equal(count(page, /aria-hidden/g), 19, 'seventeen icons plus the arrow and scaffolding');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

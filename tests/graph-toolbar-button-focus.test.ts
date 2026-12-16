/**
 * Keyboard focus is visible on the toolbar Refresh button (/graph).
 *
 * The toolbar's Refresh `motion.button` is the one button on the page that does
 * not compose the shared `btn` class, and it had no `:focus-visible` style of
 * its own — while `src/styles.css` has no global rule — so a keyboard user
 * tabbing to it saw no focus indicator. This file locks the exact class string
 * now ending with the two focus classes, `type="button"` staying the first
 * attribute, and the untouched animations, handler, `disabled`/`aria-busy`
 * wiring, icon and label, plus the file-wide counts. No live region, focus
 * handler or new control is added, and no server function, RPC schema or
 * migration appears.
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

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The Refresh button: the only `motion.button` on the page. */
const refreshStart = page.indexOf('<motion.button');
assert.ok(refreshStart > 0, 'the Refresh button is rendered');
const refreshEnd = page.indexOf('</motion.button>', refreshStart) + '</motion.button>'.length;
const REFRESH = page.slice(refreshStart, refreshEnd);

const REFRESH_CLASSES = `flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all ${FOCUS_PAIR}`;

describe('/graph: the toolbar Refresh button shows keyboard focus', () => {
  it('ends its exact class string with the focus pair', () => {
    assert.ok(REFRESH.includes(`className="${REFRESH_CLASSES}"`), 'the button keeps its exact classes');
    assert.ok(REFRESH_CLASSES.endsWith(FOCUS_PAIR), 'the classes end with the focus pair');
  });

  it('carries the focus pair exactly once', () => {
    assert.equal(count(REFRESH, /focus-visible/g), 2, 'both focus classes, nothing more');
  });

  it('keeps type="button" as the first attribute', () => {
    assert.match(REFRESH, /^<motion\.button\s+type="button"/, 'the button starts with its type');
  });

  it('keeps type before the animations, handler, busy wiring and classes', () => {
    const typeAt = REFRESH.indexOf('type="button"');
    assert.ok(typeAt > 0, 'the button declares its type');
    for (const attribute of ['whileHover=', 'whileTap=', 'onClick=', 'disabled=', 'aria-busy=', 'className=']) {
      assert.ok(
        REFRESH.includes(attribute) && typeAt < REFRESH.indexOf(attribute),
        `type stays before ${attribute}`,
      );
    }
  });
});

describe('/graph: the button keeps its behaviour', () => {
  it('keeps its animation, handler, busy wiring, icon and label', () => {
    assert.ok(REFRESH.includes('whileHover={{ scale: 1.02 }}'), 'the hover animation stays');
    assert.ok(REFRESH.includes('whileTap={{ scale: 0.98 }}'), 'the tap animation stays');
    assert.ok(REFRESH.includes('onClick={buildGraph}'), 'the click handler stays');
    assert.ok(REFRESH.includes('disabled={loading}'), 'disabled is still driven by loading');
    assert.ok(REFRESH.includes('aria-busy={loading}'), 'aria-busy is still driven by loading');
    const clickAt = REFRESH.indexOf('onClick={buildGraph}');
    const disabledAt = REFRESH.indexOf('disabled={loading}');
    const busyAt = REFRESH.indexOf('aria-busy={loading}');
    assert.ok(clickAt < disabledAt && disabledAt < busyAt, 'the order is click, disabled, aria-busy');
    assert.ok(
      REFRESH.includes("<RefreshCw size={18} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />"),
      'the decorative spinner keeps its size, loading class and hidden state',
    );
    assert.equal(count(REFRESH, />\s*Refresh\s*</g), 1, 'the Refresh label stays once');
  });
});

describe('/graph: the page structure and counts stay locked', () => {
  it('adds no focus handler, pressed state or new control beyond returning focus to the node', () => {
    assert.equal(count(REFRESH, /aria-pressed/g), 0, 'the Refresh button gains no pressed state');
    assert.doesNotMatch(page, /tabIndex|tabindex/);
    assert.equal(count(page, /\.focus\(/g), 1, 'only the detail panel trigger focus return was added');
  });

  it('matches the file-wide counts', () => {
    // Nine of the eleven focus-visible classes belong to the three lesson
    // links further down the page; the toolbar adds the other two.
    assert.equal(count(page, /focus-visible/g), 11, 'two new focus classes over the existing nine');
    assert.equal(count(page, /<motion\.button/g), 1, 'the single toolbar button stays');
    assert.equal(count(page, /<button/g), 0, 'no plain button is introduced');
    assert.equal(count(page, /type="button"/g), 1, 'only the Refresh button declares its type');
    assert.equal(count(page, /aria-busy/g), 1, 'only the Refresh button reports busy');
    assert.equal(count(page, /aria-live/g), 1, 'the refresh status line stays the one live region');
    assert.equal(count(page, /disabled=/g), 1, 'only the Refresh button is disabled');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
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

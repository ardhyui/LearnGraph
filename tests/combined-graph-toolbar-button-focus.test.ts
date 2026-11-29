/**
 * Keyboard focus is visible on the four toolbar buttons (/combined-graph).
 *
 * The combined graph toolbar renders four `motion.button`s — **Refresh** and
 * the three view toggles **Domains (Graph A)**, **Concepts (Graph B)** and
 * **Knowledge States (Bridge)** — none of which compose the shared `btn`
 * class, and none had a `:focus-visible` style of its own (src/styles.css has
 * no global rule), so a keyboard user tabbing through the toolbar saw no
 * focus indicator. The three toggles also lacked a `type`, which would make
 * them submit buttons if the toolbar ever moved inside a form. This file
 * locks the Refresh class string now ending with the two focus classes,
 * `type="button"` as the first attribute on the three toggles, the focus pair
 * as the last `cn(...)` argument after the conditional branches on the
 * toggles, and the untouched animations, handlers,
 * `aria-pressed`/`disabled`/`aria-busy` wiring, icons and labels, plus the
 * file-wide counts. No live region, focus handler or new control is added,
 * and no server function, RPC schema or migration appears.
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

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The whole element around a unique anchor, using its own opening tag. */
const elementAt = (anchor: string, tag: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf(`<${tag}`, idx);
  assert.ok(open >= 0, `the "${anchor}" element has an opening tag`);
  const close = page.indexOf(`</${tag}>`, open);
  assert.ok(close > open, `the "${anchor}" element is closed`);
  return page.slice(open, close + `</${tag}>`.length);
};

const REFRESH = elementAt('onClick={buildGraph}', 'motion.button');

const REFRESH_CLASSES = `flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium shadow-lg shadow-primary/25 ${FOCUS_PAIR}`;

const TOGGLE_BASE = "'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',";
const INACTIVE_CLASSES = "'bg-secondary text-muted-foreground border border-transparent'";

const TOGGLES: Array<{
  name: string;
  element: string;
  anchor: string;
  state: string;
  branch: string;
  icon: string;
  label: string;
}> = [
  {
    name: 'Domains',
    element: elementAt('onClick={() => setShowDomains(!showDomains)}', 'motion.button'),
    anchor: 'setShowDomains(!showDomains)',
    state: 'showDomains',
    branch: "'bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/50'",
    icon: '<Brain size={14} aria-hidden="true" />',
    label: 'Domains (Graph A)',
  },
  {
    name: 'Concepts',
    element: elementAt('onClick={() => setShowConcepts(!showConcepts)}', 'motion.button'),
    anchor: 'setShowConcepts(!showConcepts)',
    state: 'showConcepts',
    branch: "'bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/50'",
    icon: '<Network size={14} aria-hidden="true" />',
    label: 'Concepts (Graph B)',
  },
  {
    name: 'Knowledge States',
    element: elementAt('onClick={() => setShowBridges(!showBridges)}', 'motion.button'),
    anchor: 'setShowBridges(!showBridges)',
    state: 'showBridges',
    branch: "'bg-pink-500/20 text-pink-700 dark:text-pink-300 border border-pink-500/50'",
    icon: '<ArrowRight size={14} aria-hidden="true" />',
    label: 'Knowledge States (Bridge)',
  },
];

describe('/combined-graph: the toolbar Refresh button shows keyboard focus', () => {
  it('ends its exact class string with the focus pair', () => {
    assert.ok(REFRESH.includes(`className="${REFRESH_CLASSES}"`), 'the button keeps its exact classes');
    assert.ok(REFRESH_CLASSES.endsWith(FOCUS_PAIR), 'the classes end with the focus pair');
    assert.equal(count(REFRESH, /focus-visible/g), 2, 'both focus classes, nothing more');
  });

  it('keeps its type, animation, handler, busy wiring, icon and label', () => {
    assert.match(REFRESH, /^<motion\.button\s+type="button"/, 'the button starts with its type');
    assert.ok(REFRESH.includes('whileHover={{ scale: 1.02 }}'), 'the hover animation stays');
    assert.ok(REFRESH.includes('whileTap={{ scale: 0.98 }}'), 'the tap animation stays');
    assert.ok(REFRESH.includes('onClick={buildGraph}'), 'the click handler stays');
    assert.ok(REFRESH.includes('disabled={loading}'), 'disabled is still driven by loading');
    assert.ok(REFRESH.includes('aria-busy={loading}'), 'aria-busy is still driven by loading');
    const typeAt = REFRESH.indexOf('type="button"');
    const clickAt = REFRESH.indexOf('onClick={buildGraph}');
    const disabledAt = REFRESH.indexOf('disabled={loading}');
    const busyAt = REFRESH.indexOf('aria-busy={loading}');
    assert.ok(typeAt < clickAt && clickAt < disabledAt && disabledAt < busyAt, 'the order stays type, click, disabled, aria-busy');
    assert.match(
      REFRESH,
      /<RefreshCw\s+size=\{18\}\s+className=\{loading \? 'animate-spin' : ''\}\s+aria-hidden="true"\s*\/>/,
      'the decorative spinner keeps its size, loading class and hidden state',
    );
    assert.equal(count(REFRESH, />\s*Refresh\s*</g), 1, 'the Refresh label stays once');
  });
});

describe('/combined-graph: the three view toggles show focus and declare their type', () => {
  it('declare type="button" as the first attribute', () => {
    for (const { name, element } of TOGGLES) {
      assert.match(element, /^<motion\.button\s+type="button"/, `${name} starts with its type`);
    }
  });

  it('keep type before the animations, handler, pressed state and classes', () => {
    for (const { name, element } of TOGGLES) {
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt > 0, `${name} declares its type`);
      for (const attribute of ['whileHover=', 'whileTap=', 'onClick=', 'aria-pressed=', 'className=']) {
        assert.ok(
          element.includes(attribute) && typeAt < element.indexOf(attribute),
          `${name} puts type before ${attribute}`,
        );
      }
    }
  });

  it('compose base, conditional and focus classes in that order', () => {
    for (const { name, element } of TOGGLES) {
      assert.ok(element.includes('className={cn('), `${name} still composes its classes`);
      assert.ok(element.includes(TOGGLE_BASE), `${name} keeps the shared classes`);
      const baseAt = element.indexOf(TOGGLE_BASE);
      const inactiveAt = element.indexOf(INACTIVE_CLASSES);
      const focusAt = element.indexOf(`'${FOCUS_PAIR}',`);
      assert.ok(baseAt > 0, `${name} has the base classes`);
      assert.ok(inactiveAt > baseAt, `${name} keeps the conditional branches after the base classes`);
      assert.ok(focusAt > inactiveAt, `${name} puts the focus pair after the conditional branches`);
      assert.ok(
        element.includes(`'${FOCUS_PAIR}',\n                )}`),
        `${name} ends cn(...) with the focus pair`,
      );
      assert.equal(count(element, /focus-visible/g), 2, `${name} carries the focus pair once`);
    }
  });

  it('keep their toggle contract, icons and labels untouched', () => {
    for (const { name, element, anchor, state, branch, icon, label } of TOGGLES) {
      assert.ok(element.includes('whileHover={{ scale: 1.02 }}'), `${name} keeps the hover animation`);
      assert.ok(element.includes('whileTap={{ scale: 0.98 }}'), `${name} keeps the tap animation`);
      assert.ok(element.includes(`aria-pressed={${state}}`), `${name} keeps aria-pressed`);
      assert.ok(element.includes(`onClick={() => ${anchor}}`), `${name} keeps its handler`);
      assert.ok(element.includes(branch), `${name} keeps its active branch classes`);
      assert.equal(count(element, /<Eye size=\{16\} aria-hidden="true" \/>/g), 1, `${name} keeps the visible-eye icon`);
      assert.equal(count(element, /<EyeOff size=\{16\} aria-hidden="true" \/>/g), 1, `${name} keeps the hidden-eye icon`);
      assert.ok(element.includes(icon), `${name} keeps its second decorative icon`);
      assert.ok(
        element.includes(`\n                ${label}\n              </motion.button>`),
        `${name} keeps its label as the button text`,
      );
      assert.ok(!element.includes('aria-busy'), `${name} gains no busy state`);
      assert.ok(!element.includes('disabled='), `${name} stays clickable`);
    }
  });
});

describe('/combined-graph: the page structure and counts stay locked', () => {
  it('adds no focus handler or new control', () => {
    assert.doesNotMatch(page, /tabIndex|tabindex/);
    assert.doesNotMatch(page, /\.focus\(/);
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 8, 'two focus classes on each of the four buttons');
    assert.equal(count(page, /<motion\.button/g), 4, 'the four toolbar buttons stay');
    assert.equal(count(page, /<button/g), 0, 'no plain button is introduced');
    assert.equal(count(page, /type="button"/g), 4, 'all four buttons declare their type');
    assert.equal(count(page, /aria-busy/g), 1, 'only the Refresh button reports busy');
    assert.equal(count(page, /aria-live/g), 1, 'the refresh status line stays the one live region');
    assert.equal(count(page, /disabled=/g), 1, 'only the Refresh button is disabled');
    assert.equal(count(page, /aria-pressed/g), 3, 'the three toggles stay pressed buttons');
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

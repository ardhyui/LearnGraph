/**
 * Keyboard focus is visible on both buttons of the Functional Tests page
 * (`src/routes/tests.tsx`).
 *
 * The page renders exactly two buttons: **Run All Tests** (`motion.button`) and
 * the header of every test group (`button`). Neither had a `:focus-visible`
 * style, while `src/styles.css` has no global rule, so a keyboard user tabbing
 * through the page saw no focus indicator. Neither declared a `type` either,
 * which would make them submit buttons if they ever moved inside a form. This
 * file locks `type="button"` as the first attribute on both, the exact class
 * string with the two focus classes at the end (the run button composes its
 * classes with `cn(...)`), their handlers, icons, labels and existing
 * `disabled`/`aria-busy`/`aria-expanded`/`aria-controls` wiring, and the
 * file-wide counts. Both buttons are synchronous UI toggles, so no new
 * `aria-busy`, live region or focus handler is added. No server function, RPC
 * schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'tests.tsx');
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

const RUN = elementAt('onClick={runAllTests}', 'motion.button');
const GROUP = elementAt('onClick={() => toggleGroup(groupIndex)}', 'button');

const RUN_BASE_CLASSES =
  "'flex items-center gap-2 px-6 py-3 rounded-xl font-medium shadow-lg transition-all',";
const RUN_IDLE_CLASSES =
  ": 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/25 hover:shadow-xl hover:shadow-emerald-600/30',";
const GROUP_CLASSES = `w-full px-5 py-4 flex items-center justify-between hover:bg-secondary/30 transition-colors ${FOCUS_PAIR}`;

const BUTTONS: Array<{ name: string; element: string; type: string }> = [
  { name: 'Run All Tests', element: RUN, type: 'button' },
  { name: 'test group header', element: GROUP, type: 'button' },
];

describe('/tests: both buttons show keyboard focus', () => {
  it('the group header carries the exact class string with the focus pair at the end', () => {
    assert.ok(GROUP.includes(`className="${GROUP_CLASSES}"`), 'the group header keeps its exact classes');
    assert.ok(GROUP_CLASSES.endsWith(FOCUS_PAIR), 'the group header ends with the focus pair');
  });

  it('the run button composes base, conditional and focus classes in that order', () => {
    assert.ok(RUN.includes('className={cn('), 'the run button still composes its classes');
    assert.ok(RUN.includes(RUN_BASE_CLASSES), 'the shared classes stay');
    assert.ok(RUN.includes("? 'bg-muted text-muted-foreground cursor-not-allowed'"), 'the running classes stay');
    assert.ok(RUN.includes(RUN_IDLE_CLASSES), 'the idle classes stay');

    const baseAt = RUN.indexOf(RUN_BASE_CLASSES);
    const conditionalAt = RUN.indexOf('isRunning\n');
    const focusAt = RUN.indexOf(`'${FOCUS_PAIR}',`);
    assert.ok(baseAt > 0, 'the base classes are present');
    assert.ok(conditionalAt > baseAt, 'the conditional branches follow the base classes');
    assert.ok(focusAt > conditionalAt, 'the focus pair is the last argument of cn(...)');
  });

  it('each button carries the focus pair exactly once', () => {
    for (const { name, element } of BUTTONS) {
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
    assert.equal(count(page, /focus-visible/g), 4, 'four focus classes across the two buttons');
  });

  it('each button declares type="button" as the first attribute', () => {
    for (const { name, element, type } of BUTTONS) {
      assert.match(element, new RegExp(`^<[a-z.]+\\s+type="${type}"`), `${name} starts with its type`);
    }
  });

  it('keeps type before the animations, handler and classes', () => {
    for (const { name, element } of BUTTONS) {
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt > 0, `${name} declares its type`);
      for (const attribute of ['whileHover=', 'whileTap=', 'onClick=', 'className=']) {
        if (element.includes(attribute)) {
          assert.ok(typeAt < element.indexOf(attribute), `${name} puts type before ${attribute}`);
        }
      }
    }
  });
});

describe('/tests: the buttons keep their behaviour', () => {
  it('the run button keeps its animation, handler, busy wiring, icon and label', () => {
    assert.ok(RUN.includes('whileHover={{ scale: 1.02 }}'), 'the hover animation stays');
    assert.ok(RUN.includes('whileTap={{ scale: 0.98 }}'), 'the tap animation stays');
    assert.ok(RUN.includes('onClick={runAllTests}'), 'the click handler stays');
    assert.ok(RUN.includes('disabled={isRunning}'), 'disabled is still driven by isRunning');
    assert.ok(RUN.includes('aria-busy={isRunning}'), 'aria-busy is still driven by isRunning');
    const clickAt = RUN.indexOf('onClick={runAllTests}');
    const disabledAt = RUN.indexOf('disabled={isRunning}');
    const busyAt = RUN.indexOf('aria-busy={isRunning}');
    assert.ok(clickAt < disabledAt && disabledAt < busyAt, 'the order is click, disabled, aria-busy');
    assert.ok(
      RUN.includes(
        "<Play size={20} className={isRunning ? 'animate-pulse' : ''} aria-hidden=\"true\" />",
      ),
      'the decorative Play icon keeps its size, pulse and hidden state',
    );
    assert.ok(
      RUN.includes("{isRunning ? 'Running Tests...' : 'Run All Tests'}"),
      'the visible label still flips between running and idle',
    );
  });

  it('the group header keeps its toggle contract and expansion wiring', () => {
    assert.ok(GROUP.includes('onClick={() => toggleGroup(groupIndex)}'), 'the toggle handler stays');
    assert.ok(GROUP.includes('aria-expanded={isExpanded}'), 'the open state still announces');
    assert.ok(
      GROUP.includes('aria-controls={`tests-group-${groupIndex}`}'),
      'the header still names the group content',
    );
    assert.ok(
      GROUP.includes('<ChevronRight size={18} className="text-muted-foreground" aria-hidden="true" />'),
      'the chevron icon stays',
    );
    assert.ok(GROUP.includes('{group.name}'), 'the group title stays');
    assert.ok(GROUP.includes('{group.description}'), 'the group description stays');
  });
});

describe('/tests: the page structure and counts stay locked', () => {
  it('keeps the single run status line and adds no focus handler or new control', () => {
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the run status line stays the one live region',
    );
    assert.ok(
      page.replace(/\s*\n\s*/g, " ").includes(
        "{isRunning ? 'Running your tests…' : summary.total ? `${summary.passed} of ${summary.total} tests passed${summary.failed ? `, ${summary.failed} failed` : ''}` : ''}",
      ),
      'the status copy stays',
    );
    assert.doesNotMatch(page, /tabIndex|tabindex/);
    assert.doesNotMatch(page, /\.focus\(/);
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 4, 'two focus classes on each of the two buttons');
    assert.equal(count(page, /<button/g), 1, 'the single group header button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the single run button stays');
    assert.equal(count(page, /type="button"/g), 2, 'both buttons declare their type');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 1, 'only the run button reports busy');
    assert.equal(count(page, /aria-live/g), 1, 'the run status line stays the one live region');
    assert.equal(count(page, /\brole=/g), 1, 'only the run status line carries a role');
    assert.equal(count(page, /className="sr-only"/g), 2, 'the per-row word and the run line stay');
    assert.equal(count(page, /disabled=/g), 1, 'only the run button is disabled');
    assert.equal(count(page, /aria-label=/g), 0, 'no aria-label is added');
    assert.equal(count(page, /aria-expanded/g), 1, 'the group header still announces its state');
    assert.equal(count(page, /aria-controls/g), 1, 'the group header still names its content');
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

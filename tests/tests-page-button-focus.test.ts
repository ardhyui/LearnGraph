/**
 * Keyboard focus is visible on both controls of the functional tests page
 * (`src/routes/tests.tsx`).
 *
 * The page renders exactly two interactive controls: **Run All Tests** (a
 * `motion.button`) and the collapsible test group header. Neither carried a
 * `:focus-visible` style, while `src/styles.css` has no global rule, so a
 * keyboard user tabbing through the page saw no focus indicator. Neither had
 * a `type`, which would make them submit buttons if they ever moved inside a
 * form. This file locks **type** first on both, the exact class composition
 * with the two focus classes appended at the end of each class list, the
 * handler, animation, icon, label and busy wiring of the run button, the
 * `aria-expanded`/`aria-controls` pair of the group header, and the
 * file-wide counts. Both controls keep their existing behaviour, so no new
 * `aria-busy` or live region is added. No server function, RPC schema or
 * migration is added.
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

/** The whole `<motion.button>…</motion.button>` element of the run button. */
const runStart = page.indexOf('<motion.button');
assert.ok(runStart > 0, 'the run button is rendered');
const runEnd = page.indexOf('</motion.button>', runStart) + '</motion.button>'.length;
const RUN_BUTTON = page.slice(runStart, runEnd);

/** The whole `<button>…</button>` element of the test group header. */
const headerStart = page.indexOf('<button');
assert.ok(headerStart > 0, 'the group header button is rendered');
const headerEnd = page.indexOf('</button>', headerStart) + '</button>'.length;
const GROUP_HEADER = page.slice(headerStart, headerEnd);

describe('/tests: both controls show keyboard focus', () => {
  it('the run button appends the focus pair as the last cn argument', () => {
    assert.ok(
      RUN_BUTTON.includes(
        "'flex items-center gap-2 px-6 py-3 rounded-xl font-medium shadow-lg transition-all',",
      ),
      'the shared classes stay',
    );
    assert.ok(
      RUN_BUTTON.includes("? 'bg-muted text-muted-foreground cursor-not-allowed'"),
      'the running classes stay',
    );
    const idleAt = RUN_BUTTON.indexOf(
      ": 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/25 hover:shadow-xl hover:shadow-emerald-600/30',",
    );
    assert.ok(idleAt > 0, 'the idle classes stay and end with a comma');
    const focusAt = RUN_BUTTON.indexOf(`'${FOCUS_PAIR}',`);
    assert.ok(focusAt > idleAt, 'the focus pair follows the conditional classes');
    assert.equal(RUN_BUTTON.split(`'${FOCUS_PAIR}'`).length - 1, 1, 'one focus pair only');
  });

  it('the group header carries the exact class string with the focus pair at the end', () => {
    const className = `w-full px-5 py-4 flex items-center justify-between hover:bg-secondary/30 transition-colors ${FOCUS_PAIR}`;
    assert.ok(GROUP_HEADER.includes(`className="${className}"`), 'the exact classes stay');
    assert.ok(className.endsWith(FOCUS_PAIR), 'the class list ends with the focus pair');
    assert.equal(count(GROUP_HEADER, /focus-visible/g), 2, 'both focus classes, once each');
  });

  it('each control carries the focus pair exactly once', () => {
    assert.equal(count(RUN_BUTTON, /focus-visible/g), 2, 'the run button has both focus classes');
  });

  it('each control declares type="button" as its first attribute', () => {
    assert.match(RUN_BUTTON, /^<motion\.button\s+type="button"/, 'the run button starts with type');
    assert.match(GROUP_HEADER, /^<button\s+type="button"/, 'the group header starts with type');
  });

  it('keeps type before the animation, the handler and the class list', () => {
    for (const [name, element] of [
      ['run button', RUN_BUTTON],
      ['group header', GROUP_HEADER],
    ] as const) {
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt > 0, `${name} declares its type`);
      for (const after of ['whileHover=', 'onClick=', 'className=']) {
        if (element.includes(after)) {
          assert.ok(typeAt < element.indexOf(after), `${name} puts type before ${after}`);
        }
      }
    }
  });
});

describe('/tests: the controls keep their behaviour', () => {
  it('the run button keeps its animation, handler, guards, icon and label', () => {
    assert.ok(RUN_BUTTON.includes('whileHover={{ scale: 1.02 }}'), 'the hover animation stays');
    assert.ok(RUN_BUTTON.includes('whileTap={{ scale: 0.98 }}'), 'the tap animation stays');
    assert.ok(RUN_BUTTON.includes('onClick={runAllTests}'), 'the button still calls runAllTests');
    assert.ok(RUN_BUTTON.includes('disabled={isRunning}'), 'disabled is still driven by isRunning');
    assert.ok(RUN_BUTTON.includes('aria-busy={isRunning}'), 'aria-busy is driven by isRunning');
    assert.ok(
      RUN_BUTTON.includes(
        "<Play size={20} className={isRunning ? 'animate-pulse' : ''} aria-hidden=\"true\" />",
      ),
      'the decorative Play icon keeps its pulse and hidden state',
    );
    assert.ok(
      RUN_BUTTON.includes("{isRunning ? 'Running Tests...' : 'Run All Tests'}"),
      'the visible label still flips between running and idle',
    );
    const typeAt = RUN_BUTTON.indexOf('type="button"');
    const hoverAt = RUN_BUTTON.indexOf('whileHover=');
    const clickAt = RUN_BUTTON.indexOf('onClick={runAllTests}');
    const disabledAt = RUN_BUTTON.indexOf('disabled={isRunning}');
    const busyAt = RUN_BUTTON.indexOf('aria-busy={isRunning}');
    const classAt = RUN_BUTTON.indexOf('className={cn(');
    assert.ok(
      typeAt < hoverAt &&
        hoverAt < clickAt &&
        clickAt < disabledAt &&
        disabledAt < busyAt &&
        busyAt < classAt,
      'type, animation, handler, guards and class stay in order',
    );
  });

  it('the group header keeps its toggle contract, chevron and badges', () => {
    assert.ok(
      GROUP_HEADER.includes('onClick={() => toggleGroup(groupIndex)}'),
      'the header still toggles its group',
    );
    assert.ok(
      GROUP_HEADER.includes('aria-expanded={isExpanded}'),
      'the open state still announces',
    );
    assert.ok(
      GROUP_HEADER.includes('aria-controls={`tests-group-${groupIndex}`}'),
      'the header still names the content it controls',
    );
    assert.ok(
      GROUP_HEADER.includes(
        '<ChevronRight size={18} className="text-muted-foreground" aria-hidden="true" />',
      ),
      'the hidden chevron icon stays',
    );
    assert.ok(
      GROUP_HEADER.includes('animate={{ rotate: isExpanded ? 90 : 0 }}'),
      'the rotating chevron wrapper stays',
    );
    assert.ok(
      GROUP_HEADER.includes('<h2 className="font-semibold text-foreground">{group.name}</h2>'),
      'the group title stays',
    );
    assert.ok(
      GROUP_HEADER.includes('<p className="text-xs text-muted-foreground">{group.description}</p>'),
      'the group description stays',
    );
    assert.ok(GROUP_HEADER.includes('{stats.passed} passed'), 'the passed badge stays');
    assert.ok(GROUP_HEADER.includes('{stats.failed} failed'), 'the failed badge stays');
    assert.equal(GROUP_HEADER.includes('aria-busy'), false, 'no aria-busy on the sync toggle');
    assert.equal(GROUP_HEADER.includes('aria-live'), false, 'no new live region on the header');
  });
});

describe('/tests: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 4, 'a focus pair on each of the two controls');
    assert.equal(count(page, /<button/g), 1, 'the single group header button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the single run button stays');
    assert.equal(count(page, /type="button"/g), 2, 'both controls declare the button type');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is added');
    assert.equal(count(page, /aria-busy/g), 1, 'the run marker stays the only busy marker');
    assert.equal(count(page, /aria-live/g), 1, 'the run status line stays the only live region');
    assert.equal(count(page, /\brole=/g), 1, 'the run status line stays the only role');
    assert.equal(count(page, /className="sr-only"/g), 2, 'the two sr-only nodes stay');
    assert.equal(count(page, /disabled=/g), 1, 'the run guard stays the only disabled guard');
    assert.equal(count(page, /aria-label=/g), 0, 'no aria-label is added');
    assert.equal(count(page, /aria-expanded/g), 1, 'the group header keeps its open state');
    assert.equal(count(page, /aria-controls/g), 1, 'the group header keeps its controls pair');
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

/**
 * Keyboard focus is visible on the five `motion.button`s of the data entry
 * page (`src/routes/data-entry.tsx`).
 *
 * The overview tab renders its tab strip template in `TAB_CONFIG.map` and four
 * summary cards — Learners, Concepts, Prerequisites and Knowledge States — as
 * `motion.button`s. None of them compose the shared `btn` class, and none had
 * a `:focus-visible` style of its own (`src/styles.css` has no global rule),
 * so a keyboard user tabbing through the tab strip or the cards saw no focus
 * indicator at all. None of them declared a `type` either, which would make
 * them submit buttons if they ever moved inside a form. This file locks
 * `type="button"` right after `key` on the tab template and as the first
 * attribute on the four cards, the focus pair as the last `cn(...)` argument
 * on the tab template and the exact card class string ending with the two
 * focus classes, each handler, the tab role and roving wiring, the animations
 * and the card content, plus the file-wide counts. No server function, RPC
 * schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The whole `<motion.button>...</motion.button>` element around a unique anchor. */
const motionButtonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<motion.button', idx);
  assert.ok(open >= 0, `the "${anchor}" motion button has an opening tag`);
  const close = page.indexOf('</motion.button>', open);
  assert.ok(close > open, `the "${anchor}" motion button is closed`);
  return page.slice(open, close + '</motion.button>'.length);
};

const TAB = motionButtonAt('role="tab"');
const LEARNERS_CARD = motionButtonAt('<Users className="w-5 h-5 text-emerald-500" aria-hidden="true" />');
const CONCEPTS_CARD = motionButtonAt('<BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />');
const PREREQUISITES_CARD = motionButtonAt('<GitBranch className="w-5 h-5 text-amber-500" aria-hidden="true" />');
const KNOWLEDGE_STATES_CARD = motionButtonAt('<BarChart3 className="w-5 h-5 text-cyan-500" aria-hidden="true" />');

const CARD_CLASS = `glass-card p-5 text-left group ${FOCUS_PAIR}`;

const CARDS: Array<{
  name: string;
  element: string;
  tab: string;
  icon: string;
  heading: string;
  detail: string;
  tail: string;
  arrow: string;
  focusCount: number;
}> = [
  {
    name: 'Learners card',
    element: LEARNERS_CARD,
    tab: 'learners',
    icon: '<Users className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
    heading: 'Learners',
    detail: 'User profiles with psychometric assessments',
    tail: '<span className="text-2xl font-bold text-emerald-500">{learners.length}</span>',
    arrow: 'group-hover:text-emerald-500',
    focusCount: 2,
  },
  {
    name: 'Concepts card',
    element: CONCEPTS_CARD,
    tab: 'concepts',
    icon: '<BookOpen className="w-5 h-5 text-purple-500" aria-hidden="true" />',
    heading: 'Concepts',
    detail: 'Knowledge units with Bloom taxonomy levels',
    tail: '<span className="text-2xl font-bold text-purple-500">{concepts.length}</span>',
    arrow: 'group-hover:text-purple-500',
    focusCount: 2,
  },
  {
    name: 'Prerequisites card',
    element: PREREQUISITES_CARD,
    tab: 'prerequisites',
    icon: '<GitBranch className="w-5 h-5 text-amber-500" aria-hidden="true" />',
    heading: 'Prerequisites',
    detail: 'Dependency edges between concepts',
    tail: '<Link to="/graph" className="text-sm text-amber-500 hover:underline focus-visible:outline-2 focus-visible:outline-primary">View in Graph</Link>',
    arrow: 'group-hover:text-amber-500',
    focusCount: 4,
  },
  {
    name: 'Knowledge States card',
    element: KNOWLEDGE_STATES_CARD,
    tab: 'knowledge-states',
    icon: '<BarChart3 className="w-5 h-5 text-cyan-500" aria-hidden="true" />',
    heading: 'Knowledge States',
    detail: 'Learner progress on each concept',
    tail: '<span className="text-sm text-muted-foreground">mastery & bloom</span>',
    arrow: 'group-hover:text-cyan-500',
    focusCount: 2,
  },
];

describe('/data-entry: the tab template shows keyboard focus and declares its type', () => {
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
      cnBody.includes("'flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200',"),
      'the template keeps its base classes',
    );
    assert.ok(cnBody.includes("? 'bg-primary text-primary-foreground shadow-lg'"), 'the active branch stays');
    assert.ok(
      cnBody.includes(": 'text-muted-foreground hover:text-foreground hover:bg-accent',"),
      'the inactive branch stays and ends with a comma',
    );
    assert.match(
      cnBody,
      new RegExp(`\\n\\s*'${FOCUS_PAIR}',\\n\\s*$`),
      'the template ends cn() with the focus pair as the last argument',
    );
    assert.equal(count(TAB, /focus-visible/g), 2, 'both focus classes, nothing more');
  });

  it('keeps the tab role, the roving tab stop and the keyboard wiring', () => {
    for (const snippet of [
      'ref={(node) => {',
      'tabRefs.current[index] = node;',
      'role="tab"',
      'id={`data-entry-tab-${tab.id}`}',
      'aria-selected={isActive}',
      'aria-controls={isActive ? `data-entry-panel-${tab.id}` : undefined}',
      'tabIndex={isActive ? 0 : -1}',
      'onClick={() => setActiveTab(tab.id)}',
      'onKeyDown={(event) => handleTabKeyDown(event, index)}',
    ]) {
      assert.ok(TAB.includes(snippet), `the template keeps ${snippet}`);
    }
  });

  it('keeps the animations, icon and label', () => {
    for (const snippet of [
      'whileHover={{ scale: 1.02 }}',
      'whileTap={{ scale: 0.98 }}',
      'initial={{ opacity: 0, x: -20 }}',
      'animate={{ opacity: 1, x: 0 }}',
      'transition={{ delay: index * 0.05 }}',
      '<Icon className="w-4 h-4" aria-hidden="true" />',
      '<span>{tab.label}</span>',
    ]) {
      assert.ok(TAB.includes(snippet), `the template keeps ${snippet}`);
    }
  });
});

describe('/data-entry: the four summary cards show keyboard focus and declare their type', () => {
  it('declare type="button" as the first attribute', () => {
    for (const { name, element } of CARDS) {
      assert.match(element, /^<motion\.button\s+type="button"/, `${name} starts with its type`);
    }
  });

  it('put type before the animations, handler and class', () => {
    for (const { name, element } of CARDS) {
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt > 0, `${name} declares its type`);
      for (const attribute of ['onClick=', 'whileHover=', 'whileTap=', 'className=']) {
        assert.ok(
          element.includes(attribute) && typeAt < element.indexOf(attribute),
          `${name} puts type before ${attribute}`,
        );
      }
    }
  });

  it('end the exact class string with the focus pair exactly once', () => {
    for (const { name, element, focusCount } of CARDS) {
      assert.equal(
        element.split(`className="${CARD_CLASS}"`).length - 1,
        1,
        `${name} carries the exact card class exactly once`,
      );
      assert.ok(CARD_CLASS.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), focusCount, `${name} has its focus classes (the Prerequisites link adds its own pair)`);
    }
    assert.equal(page.split(`className="${CARD_CLASS}"`).length - 1, 4, 'exactly four cards carry the class');
  });

  it('keep their handler, animations, icon and content', () => {
    for (const { name, element, tab, icon, heading, detail, tail, arrow } of CARDS) {
      assert.ok(element.includes(`onClick={() => setActiveTab('${tab}')}`), `${name} keeps its handler`);
      assert.ok(element.includes('whileHover={{ scale: 1.02, y: -2 }}'), `${name} keeps its hover animation`);
      assert.ok(element.includes('whileTap={{ scale: 0.98 }}'), `${name} keeps its tap animation`);
      assert.ok(element.includes(icon), `${name} keeps its icon`);
      assert.ok(
        element.includes(`<h3 className="font-semibold text-foreground">${heading}</h3>`),
        `${name} keeps its heading`,
      );
      assert.ok(element.includes(detail), `${name} keeps its description`);
      assert.ok(element.includes(tail), `${name} keeps its tail`);
      assert.ok(element.includes(arrow), `${name} keeps its arrow colour`);
      assert.equal(count(element, /ArrowRight/g), 1, `${name} keeps one arrow`);
    }
  });
});

describe('/data-entry: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 44, 'a focus pair on the ten buttons, five motion buttons, graph link and mastery focus line');
    assert.equal(count(page, /<button/g), 10, 'the ten plain buttons stay');
    assert.equal(count(page, /<motion\.button/g), 5, 'the five motion buttons stay');
    assert.equal(count(page, /type="button"/g), 11, 'six plain buttons and five motion buttons');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submit buttons stay');
    assert.equal(count(page, /aria-busy/g), 4, 'the four submit markers stay');
    assert.equal(count(page, /aria-live/g), 5, 'the five status lines stay');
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

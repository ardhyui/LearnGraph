/**
 * Keyboard focus is visible on the seven remaining links of the lesson page
 * `/learn/$conceptId` (`src/routes/learn.$conceptId.tsx`).
 *
 * Three buttons and the learner select in this file already carry a focus
 * style (PR #235), while the seven links locked here (**Back to Today** above
 * the article, **dashboard** in the no-learner empty state, the **Builds on**
 * prerequisite chips, the external material link, **open the Japanese page**,
 * the bottom **Back to Today**, and **Next: {lesson.next.name}**) relied on
 * the browser outline only. `src/styles.css` has no global `:focus-visible`
 * rule, so a keyboard user tabbing through the lesson saw no indicator.
 * This file locks each exact class string now ending with the two focus
 * classes (old classes kept and not reordered), the untouched
 * `to`/`params`/`href`/`target`/`rel`, labels, `sr-only` helpers and icons,
 * the already-focused controls, the file-wide counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'learn.$conceptId.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag whose first attribute follows `openTag` before `anchor`. */
const elementAt = (anchor: string, openTag: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf(openTag, anchorIdx);
  assert.ok(open >= 0, `the anchor has a ${openTag} opening tag`);
  const close = page.indexOf('>', open);
  assert.ok(close > open, `the anchor's ${openTag} opening tag is closed`);
  return page.slice(open, close + 1);
};

/** The first `openTag` after `anchor` (used when the anchor is its container). */
const elementAfter = (anchor: string, openTag: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.indexOf(openTag, anchorIdx);
  assert.ok(open >= 0, `a ${openTag} follows the anchor`);
  const close = page.indexOf('>', open);
  assert.ok(close > open, `the anchor's ${openTag} opening tag is closed`);
  return page.slice(open, close + 1);
};

const LINKS: Array<{ name: string; element: string; className: string; route: string }> = [
  {
    name: 'Back to Today (top)',
    element: elementAt('<ArrowLeft', '<Link'),
    className: `inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}`,
    route: 'to="/"',
  },
  {
    name: 'dashboard',
    element: elementAt('dashboard', '<Link'),
    className: `font-medium text-primary underline ${FOCUS_PAIR}`,
    route: 'to="/"',
  },
  {
    name: 'Builds on',
    element: elementAt('params={{ conceptId: p.conceptId }}', '<Link'),
    className: `inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 hover:bg-primary/5 ${FOCUS_PAIR}`,
    route: 'to="/learn/$conceptId"',
  },
  {
    name: 'external material link',
    element: elementAt('href={item.url}', '<a'),
    className: `mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline ${FOCUS_PAIR}`,
    route: 'href={item.url}',
  },
  {
    name: 'open the Japanese page',
    element: elementAt('open the Japanese page', '<Link'),
    className: `font-medium text-primary underline ${FOCUS_PAIR}`,
    route: 'to="/japanese"',
  },
  {
    name: 'Back to Today (next step)',
    element: elementAfter('aria-label="Next step"', '<Link'),
    className: `text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}`,
    route: 'to="/"',
  },
  {
    name: 'Next: {lesson.next.name}',
    element: elementAt('Next: {lesson.next.name}', '<Link'),
    className: `inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-primary/10 ${FOCUS_PAIR}`,
    route: 'to="/learn/$conceptId"',
  },
];

describe('/learn lesson: the seven remaining links show keyboard focus', () => {
  it('each ends its exact class string with the focus pair', () => {
    for (const { name, element, className } of LINKS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /className=/g), 1, `${name} has one class attribute`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
    // Two links share the same plain link classes.
    assert.equal(
      count(page, new RegExp(`className="font-medium text-primary underline ${FOCUS_PAIR}"`, 'g')),
      2,
      'the two plain links each carry the focus pair once',
    );
    assert.equal(
      count(page, new RegExp(`className="[^"]*${FOCUS_PAIR}"`, 'g')),
      10,
      'the seven link classes and the three already-focused button classes end with the focus pair',
    );
  });

  it('keeps each destination and adds no attributes to the links', () => {
    for (const { name, element, route } of LINKS) {
      assert.ok(element.includes(route), `${name} keeps its destination`);
      assert.equal(/tabIndex|tabindex/.test(element), false, `${name} gains no tabIndex`);
      assert.equal(/aria-busy|aria-pressed|disabled=/.test(element), false, `${name} gains no state attribute`);
    }
  });

  it('keeps params, labels, sr-only helpers and icons untouched', () => {
    const [topBack, , buildsOn, external, japanese, nextBack, nextStep] = LINKS;
    assert.ok(topBack.element.includes('to="/"'), 'the top back link stays on Today');
    assert.equal(count(page, /Back to Today/g), 2, 'both back links keep their label');
    assert.equal(count(page, /dashboard/g), 1, 'the dashboard label stays once');
    assert.ok(buildsOn.element.includes('params={{ conceptId: p.conceptId }}'), 'the prerequisite link keeps its params');
    assert.ok(page.includes('{p.mastery >= 80 ?'), 'the mastery icon choice stays');
    assert.ok(page.includes('<span className="sr-only">{p.mastery >= 80 ? \' (mastered)\' : \' (not mastered yet)\'}</span>'), 'the mastery sr-only suffix stays');
    assert.ok(external.element.includes('target="_blank"'), 'the external link still opens a new tab');
    assert.ok(external.element.includes('rel="noopener noreferrer"'), 'the external link keeps its rel');
    assert.ok(page.includes("item.kind === 'video' ? 'Watch the video' : 'Open the link'"), 'the material label stays');
    assert.ok(page.includes('<span className="sr-only"> (opens in a new tab)</span>'), 'the new-tab sr-only suffix stays');
    assert.ok(japanese.element.includes('to="/japanese"'), 'the Japanese link keeps its destination');
    assert.equal(count(page, /open the Japanese page/g), 1, 'the Japanese label stays once');
    assert.ok(nextBack.element.includes('to="/"'), 'the bottom back link stays on Today');
    assert.ok(nextStep.element.includes('params={{ conceptId: lesson.next.conceptId }}'), 'the next-step link keeps its params');
    assert.ok(page.includes('Next: {lesson.next.name}'), 'the next-step label stays');
  });

  it('keeps the three buttons and learner select already focused unchanged', () => {
    assert.equal(
      count(page, /focus-visible:ring-2 focus-visible:ring-primary/g),
      3,
      'the learner select, the solution toggle and the quick quiz keep their focus ring',
    );
    assert.ok(page.includes("font-medium underline focus-visible:outline-2 focus-visible:outline-primary"), 'Try again keeps its focus pair');
    assert.ok(page.includes("{shownSolutions.has(item.id) ? 'Hide the solution' : 'Show the solution'}"), 'the solution toggle stays');
    assert.ok(page.includes('Take the quick quiz'), 'the quick quiz label stays');
    assert.ok(page.includes("selfReport('got-it')"), "I've got it keeps its handler");
    assert.ok(page.includes("selfReport('started')"), 'Still learning keeps its handler');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 26, 'twelve existing plus seven new focus pairs');
    assert.equal(count(page, /<Link/g), 6, 'the four text links, the prerequisite link and the next-step link stay');
    assert.equal(count(page, /<a\s/g), 1, 'the external material link stays the only anchor');
    assert.equal(count(page, /<button/g), 5, 'try again, both self-report buttons, solution and quiz stay');
    assert.equal(count(page, /type="button"/g), 5, 'all five buttons stay plain buttons');
    assert.equal(count(page, /type="submit"/g), 0, 'the lesson page has no submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'both self-report buttons report busy');
    assert.equal(count(page, /aria-live/g), 2, 'the result notice and the busy line stay live');
    assert.equal(count(page, /disabled=/g), 2, 'both self-report buttons stay guarded');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained lesson focus styles`);
    }
  });
});

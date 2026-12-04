/**
 * Keyboard focus is visible on the seven remaining text links of the Today
 * study card (`src/components/StudyToday.tsx`).
 *
 * Two links in the same file already carry a focus style — **Continue your
 * last lesson** and the **Most reviewed this week** chips — while the seven
 * links locked here (`See snoozed reviews`, `Add your first concept`, `full
 * learning path`, `Open the lesson page`, `Why these? See the full learning
 * path`, `Review/Learn {step.name}`, and `open the Japanese page`) relied on
 * the browser outline only. `src/styles.css` has no global `:focus-visible`
 * rule, so a keyboard user tabbing through the card saw no indicator.
 * This file locks each exact class string now ending with the two focus
 * classes (old classes kept and not reordered), the untouched `to`/`params`,
 * labels, `sr-only` helpers and icons, both already-focused links, the
 * file-wide counts, and that no server function, RPC schema or migration was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'components', 'StudyToday.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag of the `<Link>` whose opening tag contains `anchor`. */
const linkAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<Link', anchorIdx);
  assert.ok(open >= 0, `the anchor has a link opening tag`);
  const close = page.indexOf('>', open);
  assert.ok(close > open, `the anchor's link opening tag is closed`);
  return page.slice(open, close + 1);
};

const LINKS: Array<{ name: string; element: string; className: string; to: string }> = [
  {
    name: 'See snoozed reviews',
    element: linkAt('to="/gaps"'),
    className: `font-medium text-primary underline underline-offset-2 ${FOCUS_PAIR}`,
    to: 'to="/gaps"',
  },
  {
    name: 'Add your first concept',
    element: linkAt('to="/admin/concepts"'),
    className: `font-medium text-primary underline ${FOCUS_PAIR}`,
    to: 'to="/admin/concepts"',
  },
  {
    name: 'full learning path',
    element: linkAt('for what comes later'),
    className: `font-medium text-primary underline ${FOCUS_PAIR}`,
    to: 'to="/recommendations"',
  },
  {
    name: 'Open the lesson page',
    element: linkAt('Open the lesson page'),
    className: `mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline ${FOCUS_PAIR}`,
    to: 'to="/learn/$conceptId"',
  },
  {
    name: 'Why these? See the full learning path',
    element: linkAt('Why these? See the full learning path'),
    className: `mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline ${FOCUS_PAIR}`,
    to: 'to="/recommendations"',
  },
  {
    name: 'Review/Learn {step.name}',
    element: linkAt("step.kind === 'review' ? 'Review' : 'Learn'"),
    className: `font-medium text-foreground underline-offset-2 hover:text-primary hover:underline ${FOCUS_PAIR}`,
    to: 'to="/learn/$conceptId"',
  },
  {
    name: 'open the Japanese page',
    element: linkAt('to="/japanese"'),
    className: `font-medium text-primary underline ${FOCUS_PAIR}`,
    to: 'to="/japanese"',
  },
];

describe('/learn Today card: the seven remaining links show keyboard focus', () => {
  it('each ends its exact class string with the focus pair', () => {
    for (const { name, element, className } of LINKS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /className=/g), 1, `${name} has one class attribute`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
    // Three links share the same plain link classes.
    assert.equal(
      count(page, new RegExp(`className="font-medium text-primary underline ${FOCUS_PAIR}"`, 'g')),
      3,
      'the three plain links each carry the focus pair once',
    );
    assert.equal(count(page, new RegExp(`className="[^"]*${FOCUS_PAIR}"`, 'g')), 7, 'seven link classes end with the focus pair');
  });

  it('keeps each destination and adds no attributes to the links', () => {
    for (const { name, element, to } of LINKS) {
      assert.ok(element.includes(to), `${name} keeps its destination`);
      assert.equal(/tabIndex|tabindex/.test(element), false, `${name} gains no tabIndex`);
      assert.equal(/aria-busy|aria-pressed|disabled=/.test(element), false, `${name} gains no state attribute`);
    }
  });

  it('keeps the params, labels and sr-only helpers untouched', () => {
    const [, , , lessonPage, whyThese, reviewStep, japanese] = LINKS;
    assert.ok(lessonPage.element.includes('params={{ conceptId: rec.concept.conceptId }}'), 'the lesson-page link keeps its params');
    assert.ok(
      page.includes('`Open the lesson (${current.lessonMinutes[rec.concept.conceptId]} min)`'),
      'the lesson-page minutes label stays',
    );
    assert.ok(page.includes("'Open the lesson page'"), 'the lesson-page fallback label stays');
    assert.ok(page.includes('<span className="sr-only">: {rec.concept.name}</span>'), 'the lesson-page sr-only suffix stays');
    assert.ok(whyThese.element.includes('to="/recommendations"'), 'the why-these link stays on recommendations');
    assert.equal(count(page, /Why these\? See the full learning path/g), 1, 'the why-these label stays once');
    assert.ok(reviewStep.element.includes('params={{ conceptId: step.conceptId }}'), 'the session-step link keeps its params');
    assert.ok(page.includes("step.kind === 'review' ? 'Review' : 'Learn'"), 'the session-step label stays');
    assert.ok(japanese.element.includes('to="/japanese"'), 'the Japanese link keeps its destination');
    assert.equal(count(page, /open the Japanese page/g), 1, 'the Japanese label stays once');
    assert.equal(count(page, /See snoozed reviews/g), 1, 'the snoozed-reviews label stays once');
    assert.equal(count(page, /Add your first concept/g), 1, 'the add-a-concept label stays once');
    assert.equal(count(page, /full learning path/g), 2, 'both learning-path labels stay');
  });

  it('keeps the two already-focused links unchanged', () => {
    assert.ok(
      page.includes(
        'className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'Continue your last lesson keeps its ring',
    );
    assert.ok(
      page.includes(
        'className="inline-flex min-h-10 items-center gap-1 bg-primary/10 px-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"',
      ),
      'the Most reviewed this week chip keeps its ring',
    );
    assert.ok(page.includes('Continue your last lesson'), 'the first old link label stays');
    assert.ok(page.includes('Most reviewed this week'), 'the second old link label stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 37, '23 existing plus seven new focus pairs');
    assert.equal(count(page, /<Link/g), 9, 'the four text links, both lesson links, the chip and the two focused links stay');
    assert.equal(count(page, /aria-valuetext/g), 1, 'the mastered progress keeps its value text');
    assert.equal(count(page, /role="progressbar"/g), 1, 'the mastered progress stays a progress bar');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn/.test(page), false, 'the component adds no server function');
    assert.equal(/graphCall/.test(page), false, 'the component adds no RPC call');
    assert.equal(/rpc-schemas/.test(page), false, 'the component adds no RPC schema import');
    assert.equal(/from '@\/lib\/migrations'|CREATE TABLE|ALTER TABLE/i.test(page), false, 'the component adds no migration');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained Today-card focus styles`);
    }
  });
});

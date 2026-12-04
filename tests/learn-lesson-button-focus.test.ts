/**
 * Keyboard focus is visible on the three remaining buttons of the lesson page
 * `/learn/$conceptId` (`src/routes/learn.$conceptId.tsx`).
 *
 * **Try again** (lesson-load error banner), **I've got it** and **Still
 * learning** (no-quiz self-report block) are literal-class buttons with no
 * `:focus-visible` style — and `src/styles.css` has no global rule — so a
 * keyboard user tabbing to them saw no focus indicator. The two other page
 * buttons (the solution toggle and the quick quiz) already carry
 * `focus-visible:ring-2 focus-visible:ring-primary`.
 * This file locks each of the three exact class strings now ending with the two
 * focus classes (old classes kept and not reordered), their existing
 * `type="button"` staying the first attribute, and the untouched handlers,
 * `disabled`/`aria-busy` wiring, labels, self-report block, error banner and
 * both already-focused buttons — plus the file-wide counts and that no server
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

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, `the anchor has a button opening tag`);
  const classAt = page.indexOf('className=', open);
  assert.ok(classAt > open, `the anchor's button has a class`);
  const classQuoteEnd = page.indexOf('"', classAt + 'className="'.length);
  const close = page.indexOf('>', classQuoteEnd);
  return page.slice(open, close + 1);
};

const BUTTONS: Array<{ name: string; element: string; className: string; type: string }> = [
  {
    name: 'Try again',
    element: buttonAt('onClick={() => void load()}'),
    className: `font-medium underline ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: "I've got it",
    element: buttonAt("selfReport('got-it')"),
    className: `inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'Still learning',
    element: buttonAt("selfReport('started')"),
    className: `inline-flex min-h-9 items-center rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-primary/10 disabled:opacity-60 ${FOCUS_PAIR}`,
    type: 'button',
  },
];

describe('/learn lesson: the three remaining buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
      assert.equal(count(page, new RegExp(className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, `${name} class appears once`);
    }
  });

  it('each declares type="button" first, before the handler and class', () => {
    for (const { name, element, type } of BUTTONS) {
      assert.match(element, new RegExp(`^<button\\s+type="${type}"`), `${name} starts with its type`);
      const typeAt = element.indexOf(`type="${type}"`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
      const handlerAt = element.indexOf('onClick=');
      assert.ok(handlerAt > 0, `${name} keeps its handler`);
      assert.ok(typeAt < handlerAt, `${name} puts type before its handler`);
    }
  });

  it('keeps each handler and label untouched', () => {
    const [tryAgain, gotIt, stillLearning] = BUTTONS;
    assert.ok(tryAgain.element.includes('onClick={() => void load()}'), 'Try again keeps its reload handler');
    assert.equal(count(page, /Try again/g), 1, 'Try again keeps its label once');
    assert.ok(gotIt.element.includes("onClick={() => void selfReport('got-it')}"), "I've got it keeps its handler");
    assert.ok(stillLearning.element.includes("onClick={() => void selfReport('started')}"), 'Still learning keeps its handler');
    assert.equal(count(page, /I&apos;ve got it/g), 1, "I've got it keeps its label once");
    assert.equal(count(page, /Still learning/g), 1, 'Still learning keeps its label once');
  });

  it('keeps the self-report busy wiring in order', () => {
    const [, gotIt, stillLearning] = BUTTONS;
    for (const [name, element] of [
      ["I've got it", gotIt.element],
      ['Still learning', stillLearning.element],
    ] as const) {
      assert.ok(element.includes('disabled={busy}'), `${name} keeps its busy guard`);
      assert.ok(element.includes('aria-busy={busy}'), `${name} keeps its busy marker`);
      assert.ok(
        element.indexOf('disabled={busy}') < element.indexOf('aria-busy={busy}'),
        `${name} keeps disabled before aria-busy`,
      );
      assert.ok(
        element.indexOf('aria-busy={busy}') < element.indexOf('className='),
        `${name} keeps aria-busy before its class`,
      );
    }
  });

  it('adds no other attribute to the three buttons', () => {
    const [tryAgain] = BUTTONS;
    assert.equal(tryAgain.element.includes('aria-busy='), false, 'Try again gains no busy marker');
    assert.equal(count(page, /type="submit"/g), 0, 'no button turns into a submit');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });
});

describe('/learn lesson: the surrounding structure stays locked', () => {
  it('keeps the error banner and the self-report block', () => {
    assert.ok(
      page.includes('<p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">'),
      'the lesson-load error banner stays',
    );
    assert.ok(page.includes('{error}{\' \'}'), 'the error text stays before Try again');
    assert.ok(page.includes('<div className="mt-3 flex flex-wrap gap-2">'), 'the self-report container stays');
    assert.ok(
      page.includes('This concept has no quiz yet, so you decide when you know it (shown as self-reported).'),
      'the no-quiz copy stays',
    );
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the self-report busy status stays',
    );
    assert.ok(page.includes("{busy ? 'Saving…' : ''}"), 'the self-report busy copy stays');
  });

  it('keeps the already-focused controls unchanged', () => {
    assert.equal(
      count(page, /focus-visible:ring-2 focus-visible:ring-primary/g),
      3,
      'the learner select, the solution toggle and the quick quiz keep their focus ring',
    );
    assert.ok(page.includes("{shownSolutions.has(item.id) ? 'Hide the solution' : 'Show the solution'}"), 'the solution toggle stays');
    assert.ok(page.includes('Take the quick quiz'), 'the quick quiz label stays');
  });

  it('adds no tabIndex to the three buttons', () => {
    for (const { name, element } of BUTTONS) {
      assert.equal(/tabIndex|tabindex/.test(element), false, `${name} gains no tabIndex`);
    }
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 26, 'six existing plus the three focus pairs and the seven link pairs');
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

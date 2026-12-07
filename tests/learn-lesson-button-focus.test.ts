/**
 * Keyboard focus is visible on the three remaining lesson buttons
 * (`/learn/$conceptId`, `src/routes/learn.$conceptId.tsx`).
 *
 * **Try again** in the lesson-load error banner, **I've got it** and
 * **Still learning** in the self-report block were literal-class buttons with
 * no `:focus-visible` style — `src/styles.css` has no global rule — so a
 * keyboard user tabbing to them saw no focus indicator. The other two buttons
 * on the page (**Show the solution** / **Hide the solution** and **Take the
 * quick quiz**) already ended with `focus-visible:ring-2
 * focus-visible:ring-primary`. This file locks each exact class string now
 * ending with the two outline classes (old classes kept and not reordered),
 * `type="button"` staying the first attribute before the handler and class,
 * and the untouched handlers, `disabled`/`aria-busy`, labels, self-report
 * block, error banner and the two already-focused buttons — plus the
 * file-wide counts and that no server function, RPC schema or migration was
 * added.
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
const OLD_FOCUS_PAIR = 'focus-visible:ring-2 focus-visible:ring-primary';

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a button opening tag');
  assert.equal(page.slice(open, anchorIdx).includes('</button>'), false, 'the anchor is inside its button');
  const classAt = page.indexOf('className="', open);
  assert.ok(classAt > open, 'the button has a literal class');
  const classQuoteEnd = page.indexOf('"', classAt + 'className="'.length);
  const close = page.indexOf('>', classQuoteEnd);
  return page.slice(open, close + 1);
};

const TRY_AGAIN = buttonAt('onClick={() => void load()}');
const GOT_IT = buttonAt("onClick={() => void selfReport('got-it')}");
const STILL_LEARNING = buttonAt("onClick={() => void selfReport('started')}");

const BUTTONS: Array<{ name: string; element: string; className: string }> = [
  {
    name: 'Try again',
    element: TRY_AGAIN,
    className: `font-medium underline ${FOCUS_PAIR}`,
  },
  {
    name: "I've got it",
    element: GOT_IT,
    className: `inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 ${FOCUS_PAIR}`,
  },
  {
    name: 'Still learning',
    element: STILL_LEARNING,
    className: `inline-flex min-h-9 items-center rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-primary/10 disabled:opacity-60 ${FOCUS_PAIR}`,
  },
];

describe('lesson page: the three remaining buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
    assert.equal(count(page, new RegExp(FOCUS_PAIR.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 3, 'each of the three buttons carries the pair once');
  });

  it('each declares type="button" first, before the handler and class', () => {
    for (const { name, element } of BUTTONS) {
      assert.match(element, /^<button\s+type="button"/, `${name} starts with type="button"`);
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt < element.indexOf('onClick='), `${name} puts type before its handler`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
      assert.equal(count(element, /type="button"/g), 1, `${name} declares one type`);
    }
  });

  it('keeps each handler, busy wiring and label untouched', () => {
    assert.ok(TRY_AGAIN.includes('onClick={() => void load()}'), 'Try again keeps its handler');
    assert.equal(TRY_AGAIN.includes('disabled='), false, 'Try again gains no disabled');
    assert.equal(TRY_AGAIN.includes('aria-busy='), false, 'Try again gains no busy marker');

    assert.ok(GOT_IT.includes("onClick={() => void selfReport('got-it')}"), 'I\'ve got it keeps its handler');
    assert.ok(GOT_IT.includes('disabled={busy}'), 'I\'ve got it stays driven by busy');
    assert.ok(GOT_IT.includes('aria-busy={busy}'), 'I\'ve got it keeps its busy marker');
    assert.ok(
      GOT_IT.indexOf('disabled={busy}') < GOT_IT.indexOf('aria-busy={busy}'),
      'I\'ve got it keeps disabled before aria-busy',
    );

    assert.ok(STILL_LEARNING.includes("onClick={() => void selfReport('started')}"), 'Still learning keeps its handler');
    assert.ok(STILL_LEARNING.includes('disabled={busy}'), 'Still learning stays driven by busy');
    assert.ok(STILL_LEARNING.includes('aria-busy={busy}'), 'Still learning keeps its busy marker');
    assert.ok(
      STILL_LEARNING.indexOf('disabled={busy}') < STILL_LEARNING.indexOf('aria-busy={busy}'),
      'Still learning keeps disabled before aria-busy',
    );

    assert.equal(count(page, /Try again/g), 1, 'the Try again label stays once');
    assert.equal(count(page, /I&apos;ve got it/g), 1, 'the I\'ve got it label stays once');
    assert.equal(count(page, /Still learning/g), 1, 'the Still learning label stays once');
  });
});

describe('lesson page: the self-report block and error banner stay locked', () => {
  it('keeps the error banner and its retry wiring', () => {
    assert.ok(page.includes('<p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">'), 'the error banner stays');
    assert.ok(page.includes('{error}{\' \'}'), 'the banner keeps the error text');
    assert.ok(page.includes('Loading the lesson…'), 'the loading line stays');
  });

  it('keeps the self-report buttons, its status line and the no-quiz copy', () => {
    assert.ok(
      page.includes('This concept has no quiz yet, so you decide when you know it (shown as self-reported).'),
      'the no-quiz copy stays',
    );
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy status line stays',
    );
    assert.ok(page.includes("{busy ? 'Saving…' : ''}"), 'the status copy stays');
    assert.ok(page.includes('data-testid="lesson"'), 'the lesson article stays');
  });

  it('leaves the two already-focused buttons exactly as they were', () => {
    assert.ok(
      page.includes(
        `className="text-sm font-medium text-primary underline-offset-2 hover:underline focus:outline-none ${OLD_FOCUS_PAIR}"`,
      ),
      'the Show/Hide the solution button keeps its ring focus pair',
    );
    assert.ok(
      page.includes(
        `className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 focus:outline-none ${OLD_FOCUS_PAIR}"`,
      ),
      'the Take the quick quiz button keeps its ring focus pair',
    );
    assert.equal(count(page, new RegExp(OLD_FOCUS_PAIR.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 3, 'the two old button ring pairs and the learner select stay');
  });
});

describe('lesson page: the file-wide contract', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 12, 'six old focus classes plus the three new focus pairs');
    assert.equal(count(page, /<button/g), 5, 'five literal buttons');
    assert.equal(count(page, /type="button"/g), 5, 'every button stays a plain button');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'both self-report buttons report busy');
    assert.equal(count(page, /aria-live/g), 2, 'the result notice and the busy line stay polite');
    assert.equal(count(page, /disabled=/g), 2, 'both self-report buttons stay guarded');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('adds no focus handler, new name or new state', () => {
    for (const { name, element } of BUTTONS) {
      assert.equal(element.includes('aria-label'), false, `${name} needs no extra label`);
      assert.equal(element.includes('aria-labelledby'), false, `${name} needs no extra name`);
      assert.equal(element.includes('aria-pressed'), false, `${name} stays a plain button`);
    }
    assert.equal(count(page, /aria-label=/g), 2, 'the two existing section/nav labels stay');
    assert.equal(count(page, /onFocus=/g), 0, 'no focus handler is introduced');
    assert.equal(count(page, /onBlur=/g), 0, 'no blur handler is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained lesson focus styles`);
    }
  });
});

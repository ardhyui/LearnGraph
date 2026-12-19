/**
 * Keyboard focus is visible on the five buttons of "Ask an AI tutor"
 * (`src/components/TutorContext.tsx`), used on `/learn/$conceptId`.
 *
 * **Prepare the context**, **Copy context for AI tutor**, **Ask Claude** and the
 * two rating buttons (**Answer {i + 1}** and **About the same**) are literal-class
 * buttons with no `:focus-visible` style — and `src/styles.css` has no global
 * rule — so a keyboard user tabbing to them saw no focus indicator. This file
 * locks the exact class string of each now ending with the two focus classes
 * (old classes kept and not reordered), their correct existing `type` staying
 * the first attribute, and the untouched handlers, `disabled`/`aria-busy`
 * wiring, icons, labels, form, three inputs, brief block, rating group, live
 * regions and alerts — plus the file-wide counts and that no server function,
 * RPC schema or migration was added. The rating thank-you paragraph's
 * `tabIndex={-1}` (moved focus after rating) is locked separately in
 * tests/tutor-context-rate-focus.test.ts.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'TutorContext.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const tutor = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag of the button whose opening tag contains `anchor`. */
const buttonAt = (anchor: string) => {
  const anchorIdx = tutor.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = tutor.lastIndexOf('<button', anchorIdx);
  assert.ok(open >= 0, `the anchor has a button opening tag`);
  assert.equal(tutor.slice(open, anchorIdx).includes('</button>'), false, `the anchor is inside its button`);
  const classAt = tutor.indexOf('className=', open);
  assert.ok(classAt > open, `the anchor's button has a class`);
  const classQuoteEnd = tutor.indexOf('"', classAt + 'className="'.length);
  const close = tutor.indexOf('>', classQuoteEnd);
  return tutor.slice(open, close + 1);
};

const RATING_CLASS = `rounded-lg border border-border px-2 py-1 font-medium hover:bg-primary/10 ${FOCUS_PAIR}`;

const BUTTONS: Array<{ name: string; element: string; className: string; type: string }> = [
  {
    name: 'Prepare the context',
    element: buttonAt('Prepare the context'),
    className: `inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-primary/10 disabled:opacity-60 ${FOCUS_PAIR}`,
    type: 'submit',
  },
  {
    name: 'Copy context for AI tutor',
    element: buttonAt('onClick={() => void copy()}'),
    className: `inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'Ask Claude',
    element: buttonAt('onClick={() => void ask()}'),
    className: `inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'Answer {i + 1}',
    element: buttonAt('onClick={() => void rate(a.kind)}'),
    className: RATING_CLASS,
    type: 'button',
  },
  {
    name: 'About the same',
    element: buttonAt("onClick={() => void rate('same')}"),
    className: RATING_CLASS,
    type: 'button',
  },
];

describe('TutorContext: the five panel buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
    assert.equal(count(tutor, new RegExp(RATING_CLASS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 2, 'both rating buttons share the locked class');
  });

  it('each declares its existing type first, before the handler and class', () => {
    for (const { name, element, type } of BUTTONS) {
      assert.match(element, new RegExp(`^<button\\s+(?:key=\\{i\\}\\s+)?type="${type}"`), `${name} starts with its type`);
      const typeAt = element.indexOf(`type="${type}"`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
      const handlerAt = element.indexOf('onClick=');
      if (handlerAt > 0) assert.ok(typeAt < handlerAt, `${name} puts type before its handler`);
    }
  });

  it('keeps each handler, icon, label and busy wiring untouched', () => {
    const [prepare, copy, ask, answer, same] = BUTTONS;
    assert.ok(prepare.element.includes('disabled={busy}'), 'Prepare keeps its busy guard');
    assert.ok(prepare.element.includes('aria-busy={busy}'), 'Prepare keeps its busy marker');
    assert.ok(
      tutor.includes('{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'),
      'Prepare keeps its spinner',
    );
    assert.equal(count(tutor, /Prepare the context/g), 1, 'the label is rendered once');

    assert.ok(copy.element.includes('onClick={() => void copy()}'), 'Copy keeps its handler');
    assert.ok(
      tutor.includes('{copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}'),
      'Copy keeps its conditional icon',
    );
    assert.ok(tutor.includes('Copy context for AI tutor'), 'Copy keeps its label');

    assert.ok(ask.element.includes('onClick={() => void ask()}'), 'Ask Claude keeps its handler');
    assert.ok(ask.element.includes('disabled={asking}'), 'Ask Claude stays driven by asking');
    assert.ok(ask.element.includes('aria-busy={asking}'), 'Ask Claude keeps its busy marker');
    assert.ok(
      tutor.includes('{asking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'),
      'Ask Claude keeps its spinner',
    );
    assert.equal(count(tutor, /Ask Claude/g), 1, 'the label stays once');

    assert.ok(answer.element.includes('onClick={() => void rate(a.kind)}'), 'Answer keeps its handler');
    assert.ok(tutor.includes('Answer {i + 1}'), 'Answer keeps its label');
    assert.ok(same.element.includes("onClick={() => void rate('same')}"), 'About the same keeps its handler');
    assert.ok(tutor.includes('About the same'), 'About the same keeps its label');
  });

  it('keeps the busy markers after the handler and before the class where they already were', () => {
    const [prepare, copy, ask] = BUTTONS;
    assert.ok(prepare.element.indexOf('disabled={busy}') < prepare.element.indexOf('aria-busy={busy}'), 'Prepare disabled before aria-busy');
    assert.ok(prepare.element.indexOf('aria-busy={busy}') < prepare.element.indexOf('className='), 'Prepare aria-busy before class');
    assert.ok(ask.element.indexOf('onClick=') < ask.element.indexOf('disabled={asking}'), 'Ask handler before disabled');
    assert.ok(ask.element.indexOf('disabled={asking}') < ask.element.indexOf('aria-busy={asking}'), 'Ask disabled before aria-busy');
    assert.ok(ask.element.indexOf('aria-busy={asking}') < ask.element.indexOf('className='), 'Ask aria-busy before class');
    assert.equal(copy.element.includes('aria-busy='), false, 'Copy gains no busy marker');
    assert.equal(copy.element.includes('disabled='), false, 'Copy gains no disabled');
  });
});

describe('TutorContext: the surrounding structure stays locked', () => {
  it('keeps the form, the three inputs and the brief block', () => {
    assert.ok(
      tutor.includes('<form onSubmit={prepare} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the question form stays',
    );
    assert.ok(tutor.includes('htmlFor={ids.query}'), 'the question label stays bound');
    assert.ok(tutor.includes('htmlFor={ids.text}'), 'the brief label stays bound');
    assert.ok(tutor.includes('htmlFor={ids.key}'), 'the key label stays bound');
    assert.ok(tutor.includes('ref={textRef}'), 'the brief still takes programmatic focus');
    assert.ok(tutor.includes('readOnly'), 'the brief stays read-only');
  });

  it('keeps the rating group, four live regions, two alerts and the two checkboxes', () => {
    assert.ok(tutor.includes('role="group" aria-label="Which answer helped more?"'), 'the rating group keeps its name');
    assert.equal(count(tutor, /aria-live=/g), 4, 'the four live regions stay');
    assert.equal(count(tutor, /role="status"/g), 4, 'the four status roles stay');
    assert.equal(count(tutor, /role="alert"/g), 2, 'the form and chat errors stay');
    assert.equal(count(tutor, /className="sr-only"/g), 2, 'the two hidden statuses stay');
    assert.ok(tutor.includes('Remember the key in this browser'), 'the remember checkbox stays');
    assert.ok(tutor.includes('Compare with an answer that doesn’t know me'), 'the compare checkbox stays');
    assert.ok(tutor.includes('data-testid="tutor-context"'), 'the section keeps its test id');
    assert.ok(tutor.includes('data-testid="tutor-answer"'), 'the answers keep their test id');
  });

  it('adds no focus handler or pressed state to the buttons', () => {
    for (const { name, element } of BUTTONS) {
      assert.doesNotMatch(element, /tabIndex|tabindex/, `${name} gains no tabindex`);
    }
    assert.equal(count(tutor, /tabIndex={-1}/g), 1, 'only the thank-you paragraph takes programmatic focus');
    assert.equal(count(tutor, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(tutor, /focus-visible/g), 16, 'two in each of the three inputs plus the five focus pairs');
    assert.equal(count(tutor, /<button/g), 5, 'five literal buttons');
    assert.equal(count(tutor, /type="button"/g), 4, 'copy, ask and both rating buttons stay plain buttons');
    assert.equal(count(tutor, /type="submit"/g), 1, 'Prepare stays a submit button');
    assert.equal(count(tutor, /aria-busy=/g), 2, 'Prepare and Ask Claude report busy');
    assert.equal(count(tutor, /disabled=/g), 2, 'Prepare and Ask Claude stay guarded');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tutor), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained panel focus styles`);
    }
  });
});

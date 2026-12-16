/**
 * Keyboard focus is visible on the three per-draft decision buttons of
 * "Draft questions with Claude" (`src/components/AiQuestionDrafts.tsx`).
 *
 * The panel's trigger **Draft 4 questions** composes the shared `btn` class and
 * therefore already gets its `focus:ring`, but **Approve**, **Edit first** and
 * **Discard** inside `drafts.map` are literal-class buttons with no
 * `:focus-visible` style — and `src/styles.css` has no global rule — so a
 * keyboard user tabbing to them saw no focus indicator. This file locks the
 * exact class string now ending with the two focus classes, `type="button"`
 * staying the first attribute before the handler and class, and the untouched
 * handlers, `disabled`/`aria-busy` wiring, icons and labels, the trigger's
 * unchanged `btn` class, the file-wide counts, and that no server function, RPC
 * schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'AiQuestionDrafts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag of the button whose visible label is `label`. */
const buttonOf = (label: string) => {
  assert.equal(page.split(label).length - 1, 1, `the "${label}" label appears once`);
  const labelIdx = page.indexOf(label);
  const open = page.lastIndexOf('<button', labelIdx);
  assert.ok(open >= 0, `the "${label}" button has an opening tag`);
  const close = page.indexOf('>', labelIdx);
  return page.slice(open, close + 1);
};

const BUTTONS: Array<{ name: string; element: string; className: string; icon: string; handler: string }> = [
  {
    name: 'Approve',
    element: buttonOf('Approve'),
    className: `inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 ${FOCUS_PAIR}`,
    icon: 'Check',
    handler: "onClick={() => void decide(d, 'approved')}",
  },
  {
    name: 'Edit first',
    element: buttonOf('Edit first'),
    className: `inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-primary/10 ${FOCUS_PAIR}`,
    icon: 'Pencil',
    handler: 'onClick={(e) => edit(d, e.currentTarget)}',
  },
  {
    name: 'Discard',
    element: buttonOf('Discard'),
    className: `inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-red-500/10 hover:text-red-700 ${FOCUS_PAIR}`,
    icon: 'X',
    handler: "onClick={() => void decide(d, 'discarded')}",
  },
];

describe('AiQuestionDrafts: the per-draft decision buttons show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each declares type="button" as the first attribute, before the handler and class', () => {
    for (const { name, element } of BUTTONS) {
      assert.match(element, /^<button\s+type="button"/, `${name} starts with its button type`);
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt < element.indexOf('onClick='), `${name} puts type before its handler`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
    }
  });

  it('keeps each handler, icon and label untouched', () => {
    for (const { name, element, icon, handler } of BUTTONS) {
      assert.ok(element.includes(handler), `${name} keeps its handler`);
      const iconTag = `<${icon} className="h-3.5 w-3.5" aria-hidden="true" />`;
      const iconAt = element.indexOf(iconTag);
      assert.ok(iconAt > 0, `${name} keeps its icon`);
      assert.ok(iconAt < element.indexOf(name), `${name} keeps its icon before the label`);
      assert.equal(count(element, new RegExp(`> ${name}\\n`)), 1, `${name} keeps its label once`);
    }
  });

  it('Approve and Discard keep their disabled and aria-busy wiring; Edit first gains neither', () => {
    const [approve, editFirst, discard] = BUTTONS;
    for (const { name, element } of [approve, discard]) {
      assert.ok(element.includes('disabled={deciding !== null}'), `${name} is disabled while deciding`);
      assert.ok(element.includes('aria-busy={deciding === d}'), `${name} is busy only for its own draft`);
      const classAt = element.indexOf('className=');
      assert.ok(classAt < element.indexOf('disabled='), `${name} keeps the class before disabled`);
      assert.ok(element.indexOf('disabled=') < element.indexOf('aria-busy='), `${name} keeps disabled before aria-busy`);
    }
    assert.equal(editFirst.element.includes('disabled='), false, 'Edit first gains no disabled');
    assert.equal(editFirst.element.includes('aria-busy='), false, 'Edit first gains no aria-busy');
  });

  it('the Draft 4 questions trigger keeps the shared btn class without an explicit focus pair', () => {
    const trigger = buttonOf('Draft 4 questions');
    assert.ok(
      trigger.includes('className="btn btn-primary flex items-center justify-center gap-2 disabled:opacity-60"'),
      'the trigger keeps its btn classes',
    );
    assert.equal(count(trigger, /focus-visible/g), 0, 'the trigger relies on the shared btn focus ring');
  });
});

describe('AiQuestionDrafts: the panel structure stays locked', () => {
  it('keeps the live statuses, error alert and counts', () => {
    assert.ok(page.includes('{busy ? \'Drafting questions…\' : \'\'}'), 'the drafting status stays');
    assert.ok(page.includes('{deciding ? \'Saving your decision…\' : \'\'}'), 'the deciding status stays');
    assert.ok(
      page.includes('<div ref={draftsRegionRef} tabIndex={-1} className="mt-3 space-y-2 focus:outline-none" aria-live="polite">'),
      'the drafts container stays live',
    );
    assert.ok(
      page.includes('<p id="ai-drafts-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error alert stays',
    );
  });

  it('keeps only the drafts-region focus handoff and no pressed state or new control', () => {
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the drafts container is focusable');
    assert.equal(count(page, /\.focus\(/g), 2, 'only drafting and deciding move focus to the drafts region');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 8, 'two in the API key input plus the three focus pairs');
    assert.equal(count(page, /<button/g), 4, 'the trigger and three decision buttons stay');
    assert.equal(count(page, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(page, /aria-busy=/g), 3, 'the trigger, Approve and Discard report busy');
    assert.equal(count(page, /aria-live=/g), 3, 'the drafts container and both statuses are live');
    assert.equal(count(page, /disabled=/g), 3, 'the trigger, Approve and Discard stay guarded');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

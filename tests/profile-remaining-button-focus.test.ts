/**
 * Keyboard focus and explicit button types on the four remaining `/profile`
 * buttons.
 *
 * PR #227 covered the assessment flow, leaving four openers without a
 * `:focus-visible` class (and one without `type`): the category accordion
 * header, the inline Quick quiz/Full quiz link, and the two topic-consent
 * buttons. `src/styles.css` has no global focus rule, so keyboard users could
 * not see where focus was on these controls either.
 *
 * This file locks `type="button"` as the first attribute, the focus pair at the
 * end of every literal class, the preserved handlers/aria/disabled/icons/labels,
 * the page-wide counts, and that no server function, RPC schema or migration
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const once = (text: string, literal: string, label: string) => {
  const found = text.split(literal).length - 1;
  assert.equal(found, 1, `${label} appears ${found} times`);
};

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** One `<button ...>` opening tag, brace-aware so `onClick={() => ...}` is not cut. */
function tagAt(text: string, start: number): string {
  let i = start + '<button'.length;
  let depth = 0;
  while (i < text.length) {
    const char = text[i];
    if (char === '{') depth++;
    else if (char === '}') depth--;
    else if (char === '>' && depth === 0 && text[i - 1] !== '=') {
      i++;
      break;
    }
    i++;
  }
  return text.slice(start, i);
}

/** Every `<button ...>` opening tag on the page. */
function buttonTags(text: string): string[] {
  const tags: string[] = [];
  let from = 0;
  for (;;) {
    const start = text.indexOf('<button', from);
    if (start < 0) return tags;
    const tag = tagAt(text, start);
    tags.push(tag);
    from = start + tag.length;
  }
}

const tags = buttonTags(page);
const flat = tags.map((tag) => tag.replace(/\s+/g, ' '));
const tagOf = (needle: string) => {
  const matches = flat.filter((tag) => tag.includes(needle));
  assert.equal(matches.length, 1, `one button opening contains ${needle}`);
  return matches[0]!;
};

/** The four buttons polished by this change (unique needle -> handler). */
const REMAINING = [
  ['toggleCategory(category.id)', 'toggleCategory(category.id)'],
  ['startAssessment(domain.id)', 'startAssessment(domain.id)'],
  ['setMoreTopicsConsent(!moreTopicsConsent)', 'setMoreTopicsConsent(!moreTopicsConsent)'],
  ['removeMoreTopicAnswers()', 'removeMoreTopicAnswers()'],
] as const;

describe('/profile remaining buttons: type="button" comes first', () => {
  it('renders twenty button openings, all twenty typed', () => {
    assert.equal(tags.length, 20);
    assert.equal(count(page, /type="button"/g), 23);
    assert.equal(count(page, /type="submit"/g), 0);
  });

  it('starts each of the four buttons with type="button"', () => {
    for (const [needle] of REMAINING) {
      assert.match(tagOf(needle), /^<button type="button" /, `${needle} keeps type first`);
    }
  });
});

describe('/profile remaining buttons: every class ends in the focus pair', () => {
  it('adds exactly two focus utilities to each of the twenty buttons', () => {
    assert.equal(count(page, /focus-visible/g), 60, 'one summary with three + twenty buttons with two + three motion buttons + the setup link with two + three sliders with three');
    assert.equal(count(page, new RegExp(FOCUS_PAIR, 'g')), 24, 'one pair per button or motion button, plus the setup link');
  });

  it('ends each of the four literal classes with the pair before the closing quote', () => {
    for (const [index, [needle]] of REMAINING.entries()) {
      assert.match(
        tagOf(needle),
        /focus-visible:outline-2 focus-visible:outline-primary" ?\/?>$/,
        `remaining button ${index + 1} ends its class in the focus pair`,
      );
    }
  });

  it('keeps the exact category header class plus the pair', () => {
    once(
      page,
      'className="w-full p-5 flex items-center gap-4 text-left hover:bg-secondary/30 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      'the category header class',
    );
  });

  it('keeps the exact inline quiz link class plus the pair', () => {
    once(
      page,
      'className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-1 hover:bg-amber-500/30 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      'the inline quiz link class',
    );
  });

  it('keeps the exact topic consent classes plus the pair', () => {
    once(
      page,
      'className="inline-flex min-h-9 items-center rounded-lg border border-border bg-background px-3 py-1.5 font-medium text-foreground hover:bg-primary/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"',
      'the consent toggle class',
    );
    once(
      page,
      'className="inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium text-red-700 hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400 focus-visible:outline-2 focus-visible:outline-primary"',
      'the remove-answers class',
    );
  });
});

describe('/profile remaining buttons: handlers, state and labels are untouched', () => {
  it('keeps every click handler', () => {
    for (const [needle, handler] of REMAINING) {
      assert.ok(tagOf(needle).includes(handler), `${handler} stays on its button`);
    }
  });

  it('keeps the category accordion aria and chevron', () => {
    const category = tagOf('toggleCategory(category.id)');
    assert.ok(category.includes('aria-expanded={isExpanded}'));
    assert.ok(page.includes('<ChevronRight'));
    assert.ok(page.includes("isExpanded && 'rotate-90'"));
  });

  it('keeps the conditional quiz label and play icon', () => {
    const quiz = tagOf('startAssessment(domain.id)');
    assert.ok(quiz.includes('onClick={() => startAssessment(domain.id)}'));
    assert.ok(page.includes("<Play className=\"w-3 h-3\" aria-hidden=\"true\" />"));
    once(page, "{assessmentType === 'quick' ? 'Quick quiz' : 'Full quiz'}", 'the conditional quiz label');
  });

  it('keeps disabled and both consent labels', () => {
    for (const needle of ['setMoreTopicsConsent(!moreTopicsConsent)', 'removeMoreTopicAnswers()']) {
      assert.ok(tagOf(needle).includes('disabled={saving}'), `${needle} stays disabled while saving`);
    }
    once(page, "{moreTopicsConsent ? 'Hide these topics again' : 'I agree — show these optional topics'}", 'the consent toggle label');
    once(page, 'Remove my answers to these topics', 'the remove-answers label');
  });

  it('keeps the page-wide aria counts', () => {
    assert.equal(count(page, /aria-busy=/g), 6);
    assert.equal(count(page, /aria-pressed=/g), 7);
    assert.equal(count(page, /aria-expanded=/g), 1);
    assert.equal(count(page, /aria-live=/g), 3);
    assert.equal(count(page, /disabled=/g), 9);
  });
});

describe('/profile remaining buttons: no contract or data path changes', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained focus wiring`);
      assert.equal(other.includes('profile-remaining-button-focus'), false, `${file} gained wiring`);
    }
  });
});

/**
 * Keyboard focus is visible on the "Set up my learning plan" link of
 * `/profile` (`src/routes/profile.tsx`).
 *
 * The "No learner yet" empty state renders the page's only `<Link>` with a
 * literal class that relied on the browser's default outline — while
 * `src/styles.css` has no global `:focus-visible` rule — so a keyboard user
 * tabbing to it might not see where focus was. Every other control on the page
 * (twenty buttons, three motion buttons and the summary) already carries the
 * focus pair.
 *
 * This file locks the exact class string ending with the two focus classes
 * (old classes kept and not reordered, without `focus:outline-none`), exactly
 * one class attribute, the untouched target, label, heading, paragraph and
 * decorative icon, the empty-state card, the already-focused controls, the
 * file-wide counts, and that no server function, RPC schema or migration was
 * added.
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
const LINK_CLASS = `inline-flex min-h-10 items-center rounded-lg bg-amber-500 px-4 py-2 font-medium text-white hover:bg-amber-600 transition-colors ${FOCUS_PAIR}`;

const links = [...page.matchAll(/<Link\b[\s\S]*?<\/Link>/g)].map((match) => match[0]);
assert.equal(links.length, 1, 'the page renders exactly one router link');
const link = links[0]!;

describe('/profile setup link: the empty-state link shows keyboard focus', () => {
  it('ends its exact class string with the focus pair', () => {
    assert.ok(
      link.includes(`className="${LINK_CLASS}"`),
      'the link keeps its exact classes with the focus pair appended',
    );
    assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), 'the focus pair ends the classes');
    assert.equal(count(link, /focus-visible/g), 2, 'both focus classes appear once');
    assert.equal(count(link, /className=/g), 1, 'exactly one class attribute on the link');
    assert.equal(link.includes('focus:outline-none'), false, 'no outline reset is added');
  });

  it('keeps its target and label', () => {
    assert.ok(link.includes('to="/"'), 'the link still points at the dashboard');
    assert.match(link, />\s*Set up my learning plan\s*<\/Link>$/, 'the label stays inside the link');
  });
});

describe('/profile setup link: the empty-state card and its copy stay intact', () => {
  it('keeps the card, heading, paragraph and decorative icon', () => {
    assert.ok(page.includes('{/* No learner yet: the dashboard\'s setup step creates one. */}'));
    assert.ok(page.includes('{hasNoUsers && ('));
    once(
      page,
      '<div className="mb-6 p-6 glass-card bg-amber-500/10 border-amber-500/30">',
      'the empty-state card',
    );
    once(
      page,
      '              No learner yet\n            </h2>',
      'the empty-state heading',
    );
    once(
      page,
      'Set up your learning plan first — it takes less than a minute.',
      'the empty-state paragraph',
    );
    once(
      page,
      '<AlertCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
      'the decorative alert icon',
    );
  });

  it('leaves every already-focused control untouched', () => {
    assert.equal(count(page, /<button/g), 20, 'the twenty buttons stay');
    assert.equal(count(page, /<motion\.button/g), 3, 'the three motion buttons stay');
    assert.equal(count(page, /type="button"/g), 23, 'the existing button types stay');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    once(
      page,
      '<summary className="cursor-pointer p-5 font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">',
      'the already-focused summary',
    );
  });
});

describe('/profile setup link: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(
      count(page, /focus-visible/g),
      51,
      '49 old focus classes plus the two new ones on the link',
    );
    assert.equal(
      count(page, new RegExp(FOCUS_PAIR, 'g')),
      24,
      'twenty buttons + three motion buttons + the setup link',
    );
    assert.equal(count(page, /<Link/g), 1, 'the setup link stays the only router link');
    assert.equal(count(page, /<a\b/g), 0, 'no raw anchor is introduced');
    assert.equal(count(page, /aria-busy/g), 6, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 3, 'the live regions stay');
    assert.equal(count(page, /aria-pressed/g), 7, 'the pressed toggles stay');
    assert.equal(count(page, /disabled=/g), 9, 'the disabled guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

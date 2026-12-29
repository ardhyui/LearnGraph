/**
 * Keyboard focus is visible on the `/gaps` link of the Educational Psychology
 * page (`src/routes/edu-psychology.tsx`).
 *
 * The page renders one literal anchor besides its two buttons:
 * `<a href="/gaps">` inside the "Visit … to see the dashboard" paragraph. It
 * carried only `underline font-medium hover:text-green-800
 * dark:hover:text-green-200` — no `:focus-visible` — and `src/styles.css` has
 * no global rule, so a keyboard user tabbing to it saw only the browser
 * outline instead of the app focus ring.
 *
 * This file locks the exact anchor class ending in the focus pair (old classes
 * kept and not reordered), its href, label and paragraph, the two buttons that
 * already had focus pairs, the file-wide counts, and that no server function,
 * RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'edu-psychology.tsx');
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
const LINK_CLASS = `underline font-medium hover:text-green-800 dark:hover:text-green-200 ${FOCUS_PAIR}`;
const LINK_OPEN = `<a href="/gaps" className="${LINK_CLASS}">`;

describe('EduPsychology: the /gaps link shows keyboard focus', () => {
  it('keeps its exact classes ending with the focus pair exactly once', () => {
    once(page, LINK_OPEN, 'the /gaps anchor');
    assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), 'the link class ends with the focus pair');
    assert.equal(count(LINK_OPEN, /focus-visible/g), 2, 'the link has both focus classes');
    assert.equal(count(page, /focus-visible/g), 6, 'the two button pairs plus the link pair');
  });

  it('keeps its href, label and surrounding paragraph', () => {
    assert.ok(page.includes('href="/gaps"'), 'the link still points at /gaps');
    assert.ok(page.includes('>/gaps</a> to see the dashboard'), 'the link label and copy stay');
    assert.ok(
      page.includes('Visit <a href="/gaps"'),
      'the link stays inline in the "Visit …" paragraph',
    );
    assert.equal(LINK_OPEN.includes('focus:outline-none'), false, 'the link gains no outline reset');
  });

  it('keeps the two already-focused buttons untouched', () => {
    assert.ok(
      page.includes(
        'className="w-full flex items-center justify-between p-6 hover:bg-muted/50 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the accordion button keeps its focus pair',
    );
    assert.ok(
      page.includes(
        'className={`text-left p-4 rounded-xl border-2 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-primary ${',
      ),
      'the category button keeps its focus pair',
    );
    assert.equal(count(page, /<button/g), 2, 'the two buttons stay');
    assert.equal(count(page, /type="button"/g), 2, 'both buttons stay plain buttons');
    assert.equal(count(page, /aria-expanded/g), 2, 'both expanded states stay');
    assert.equal(count(page, /aria-controls/g), 2, 'both controlled panels stay');
  });

  it('adds no other attribute or state', () => {
    assert.equal(count(page, /<a /g), 1, 'the page keeps one anchor');
    assert.equal(count(page, /aria-busy/g), 0, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 0, 'no live region is added');
    // Only the three chart svgs carry a label (2026-12-25); nothing else does.
    assert.equal(count(page, /aria-label=/g), 3, 'the three chart svg labels stay');
    assert.equal(count(page, /tabIndex/g), 0, 'no tab order change is added');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is added');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(
        other.includes(FOCUS_PAIR),
        false,
        `${file} gained educational-psychology focus styles`,
      );
    }
  });
});

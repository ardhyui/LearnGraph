/**
 * Keyboard focus is visible on the two remaining text links
 * (`src/routes/admin/content.tsx` and `src/routes/data-entry.tsx`).
 *
 * A 2026-12-07 audit of every `<Link>` under `src/` found that all other
 * links already carry the `focus-visible:outline-2 focus-visible:outline-primary`
 * pair or the shared `btn` class (`src/styles.css` gives it `focus:ring`), so
 * only these two still relied on the browser outline: **Open the lesson page**
 * (admin Lesson Content) and **View in Graph** (data entry prerequisite card).
 * `src/styles.css` has no global `:focus-visible` rule, so a keyboard user
 * tabbing to them saw no indicator.
 * This file locks each exact class string now ending with the focus pair
 * (old classes kept and not reordered), the untouched `to`/`params`/labels,
 * the absence of extra attributes, the file-wide counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const CONTENT_FILE = join(ROOT, 'src', 'routes', 'admin', 'content.tsx');
const DATA_ENTRY_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const content = source(CONTENT_FILE);
const dataEntry = source(DATA_ENTRY_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag of the `<Link>` carrying `anchor`. */
const linkAt = (page: string, anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<Link', anchorIdx);
  assert.ok(open >= 0, `the anchor has a Link opening tag`);
  const close = page.indexOf('>', open);
  assert.ok(close > open, `the anchor's Link opening tag is closed`);
  return page.slice(open, close + 1);
};

const LESSON_LINK = linkAt(content, 'Open the lesson page');
const GRAPH_LINK = linkAt(dataEntry, 'View in Graph');

describe('the two remaining text links show keyboard focus', () => {
  it('Open the lesson page ends its exact class string with the focus pair once', () => {
    assert.match(LESSON_LINK, /^<Link\b/, 'the lesson link stays a Link');
    assert.ok(
      LESSON_LINK.includes(
        `className="text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}"`,
      ),
      'the lesson link keeps its classes and ends with the focus pair',
    );
    assert.equal(
      count(content, new RegExp(`className="text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}"`, 'g')),
      1,
      'the lesson link class appears once',
    );
    assert.equal(count(LESSON_LINK, /focus-visible/g), 2, 'the lesson link has both focus classes');
  });

  it('View in Graph ends its exact class string with the focus pair once', () => {
    assert.match(GRAPH_LINK, /^<Link\b/, 'the graph link stays a Link');
    assert.ok(
      GRAPH_LINK.includes(`className="text-sm text-amber-500 hover:underline ${FOCUS_PAIR}"`),
      'the graph link keeps its classes and ends with the focus pair',
    );
    assert.equal(
      count(dataEntry, new RegExp(`className="text-sm text-amber-500 hover:underline ${FOCUS_PAIR}"`, 'g')),
      1,
      'the graph link class appears once',
    );
    assert.equal(count(GRAPH_LINK, /focus-visible/g), 2, 'the graph link has both focus classes');
  });
});

describe('the two links keep their destination, label and markup', () => {
  it('keeps the lesson destination, params and visible label', () => {
    assert.ok(LESSON_LINK.includes('to="/learn/$conceptId"'), 'the lesson route stays');
    assert.ok(
      LESSON_LINK.includes('params={{ conceptId: concept.conceptId }}'),
      'the lesson params stay',
    );
    assert.equal(count(content, /Open the lesson page/g), 1, 'the lesson label stays once');
    assert.ok(content.includes('{concept && ('), 'the conditional lesson link stays');
  });

  it('keeps the graph destination and visible label', () => {
    assert.ok(GRAPH_LINK.includes('to="/graph"'), 'the graph route stays');
    assert.equal(count(dataEntry, />View in Graph<\/Link>/g), 1, 'the graph label stays once');
  });

  it('adds no state or accessibility attributes to either link', () => {
    for (const [name, element] of [
      ['Open the lesson page', LESSON_LINK],
      ['View in Graph', GRAPH_LINK],
    ] as const) {
      assert.doesNotMatch(element, /tabIndex|tabindex/, `${name} gains no tabIndex`);
      assert.doesNotMatch(element, /aria-|role=/, `${name} gains no ARIA attribute`);
      assert.doesNotMatch(element, /disabled=|onClick=/, `${name} gains no interaction attribute`);
      assert.equal(count(element, /className=/g), 1, `${name} has one class attribute`);
    }
  });
});

describe('the surrounding pages stay locked', () => {
  it('admin Lesson Content has no other links and keeps its focus count', () => {
    assert.equal(count(content, /<Link/g), 1, 'the lesson page link is the only Link');
    assert.equal(count(content, /focus-visible/g), 8, 'six existing plus the new focus pair');
    assert.equal(count(content, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(content, /aria-label=/g), 3, 'the list label and both row buttons stay');
  });

  it('data entry has no other links and keeps its focus count', () => {
    assert.equal(count(dataEntry, /<Link/g), 1, 'the graph link is the only Link');
    assert.equal(count(dataEntry, /focus-visible/g), 44, 'thirty existing plus the new focus pair and the mastery focus line');
    assert.equal(count(dataEntry, /<button/g), 10, 'the ten buttons stay');
    assert.equal(count(dataEntry, /type="submit"/g), 4, 'the four submits stay');
  });
});

describe('no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    for (const [name, page] of [
      ['admin/content.tsx', content],
      ['data-entry.tsx', dataEntry],
    ] as const) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
        false,
        `${name} adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

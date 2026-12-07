/**
 * Keyboard focus is visible on the last two literal-class text links of the
 * app: **Open the lesson page** in `src/routes/admin/content.tsx` and **View in
 * Graph** in `src/routes/data-entry.tsx`.
 *
 * An audit of every `<Link>` in `src/**\/*.tsx` (2026-12-07) found that all
 * other links either end with the focus pair
 * `focus-visible:outline-2 focus-visible:outline-primary` or use the shared
 * `btn` class (`src/styles.css` gives it a `focus:ring`). These two links only
 * had `hover:underline`, so a keyboard user tabbing to them saw no focus
 * indicator. This file locks the exact class strings now ending with the focus
 * pair, the untouched `to`/`params`/visible text, the single `<Link>` in each
 * file, the file-wide `focus-visible` counts, and that no new control, data
 * path or migration was added.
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

/** The opening tag of the link whose visible label is `label`. */
const linkOf = (text: string, label: string) => {
  const labelIdx = text.indexOf(label);
  assert.ok(labelIdx > 0, `the "${label}" link is rendered`);
  const open = text.lastIndexOf('<Link', labelIdx);
  assert.ok(open > 0, `the "${label}" link has an opening tag`);
  assert.equal(
    text.slice(open, labelIdx).includes('</Link>'),
    false,
    `the "${label}" label is inside its link`,
  );
  const openEnd = text.indexOf('>', open) + 1;
  return text.slice(open, openEnd);
};

const LESSON_LINK = linkOf(content, 'Open the lesson page');
const GRAPH_LINK = linkOf(dataEntry, 'View in Graph');

describe('remaining text links: both show keyboard focus', () => {
  it('the lesson link keeps its route, params, text and ends with the focus pair', () => {
    assert.ok(LESSON_LINK.includes('to="/learn/$conceptId"'), 'the lesson route stays');
    assert.ok(
      LESSON_LINK.includes('params={{ conceptId: concept.conceptId }}'),
      'the lesson params stay',
    );
    assert.ok(
      LESSON_LINK.includes(
        `className="text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}"`,
      ),
      'the lesson link keeps its classes and ends with the focus pair',
    );
    assert.equal(count(LESSON_LINK, /focus-visible/g), 2, 'the lesson link has both focus classes');
    assert.ok(content.includes('Open the lesson page'), 'the lesson link text stays');
  });

  it('the graph link keeps its route, text and ends with the focus pair', () => {
    assert.ok(GRAPH_LINK.includes('to="/graph"'), 'the graph route stays');
    assert.ok(
      GRAPH_LINK.includes(`className="text-sm text-amber-500 hover:underline ${FOCUS_PAIR}"`),
      'the graph link keeps its classes and ends with the focus pair',
    );
    assert.equal(count(GRAPH_LINK, /focus-visible/g), 2, 'the graph link has both focus classes');
    assert.equal(count(dataEntry, /View in Graph/g), 1, 'the graph link text stays once');
  });

  it('adds no replacement name, role or focus handler to either link', () => {
    for (const [name, tag] of [
      ['Open the lesson page', LESSON_LINK],
      ['View in Graph', GRAPH_LINK],
    ] as const) {
      assert.doesNotMatch(tag, /tabIndex|tabindex/, `${name} gains no tabIndex`);
      assert.doesNotMatch(tag, /\.focus\(/, `${name} gains no focus call`);
      assert.doesNotMatch(tag, /aria-pressed/, `${name} gains no pressed toggle`);
      assert.doesNotMatch(tag, /onClick=/, `${name} gains no handler`);
    }
  });
});

describe('remaining text links: the surrounding files stay locked', () => {
  it('each file still holds exactly one link', () => {
    assert.equal(count(content, /<Link/g), 1, 'admin/content.tsx keeps its single lesson link');
    assert.equal(count(dataEntry, /<Link/g), 1, 'data-entry.tsx keeps its single graph link');
  });

  it('matches the file-wide focus counts', () => {
    assert.equal(count(content, /focus-visible/g), 8, 'the field constant, two button pairs and the lesson link');
    assert.equal(count(dataEntry, /focus-visible/g), 32, 'ten buttons, five motion buttons and the graph link');
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const [name, text] of [
      ['admin/content.tsx', content],
      ['data-entry.tsx', dataEntry],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(text), false, `${name} gains no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

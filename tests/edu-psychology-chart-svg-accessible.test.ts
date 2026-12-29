/**
 * /edu-psychology: the three chart svgs are announced as images.
 *
 * The ZPD diagram, the forgetting curve chart and the concept graph example
 * carry their meaning as graphics, but their `<svg>` tags had no
 * `role="img"`/`aria-label`, so a screen reader announced their internal text
 * nodes in a random order or skipped the charts entirely. `src/routes/gaps.tsx`
 * already uses the `role="img" aria-label="..."` pattern on its chart. This
 * file locks the three accessible names plus the untouched `viewBox`,
 * `className` and inner content, and that no server function, RPC schema or
 * migration was added.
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

// The opening tag of every svg on the page, up to its closing bracket.
const svgOpeningTags = [...page.matchAll(/<svg\b[^>]*>/g)].map((match) => match[0]);

const ZPD_TAG = [
  '<svg',
  '        viewBox="0 0 400 400"',
  '        className="w-full h-auto"',
  '        role="img"',
  '        aria-label="Three nested circles: Mastered (too easy) at the center, the Zone of Proximal Development (optimal learning) around it, and the Too Hard zone (frustration) on the outside; an arrow points into the middle zone labeled Learn here."',
  '      >',
].join('\n');

const CURVE_TAG = [
  '<svg',
  '        viewBox="0 0 500 250"',
  '        className="w-full h-auto"',
  '        role="img"',
  '        aria-label="Chart of retention over time: without review the retention curve drops fast, but review sessions from spaced repetition lift it back up so it stays high."',
  '      >',
].join('\n');

const GRAPH_TAG = [
  '<svg',
  '                viewBox="0 0 300 250"',
  '                className="w-full max-w-sm"',
  '                role="img"',
  '                aria-label="Concept graph example: Numbers is a prerequisite for Arithmetic and Variables, which are both prerequisites for Algebra."',
  '              >',
].join('\n');

describe('edu-psychology: the three chart svgs are accessible images', () => {
  it('marks every chart svg with role="img" and an aria-label', () => {
    assert.equal(svgOpeningTags.length, 3, 'the page renders exactly three svgs');
    for (const tag of svgOpeningTags) {
      assert.ok(tag.includes('role="img"'), `the svg opening tag gains role="img": ${tag}`);
      assert.ok(tag.includes('aria-label='), `the svg opening tag gains an aria-label: ${tag}`);
      assert.ok(tag.includes('viewBox='), 'the svg keeps its viewBox');
    }
    assert.equal(count(page, /role="img"/g), 3, 'exactly the three chart roles');
    assert.equal(count(page, /role=/g), 3, 'no role is added outside the chart svgs');
    assert.equal(count(page, /aria-label=/g), 3, 'no label is added outside the chart svgs');
  });

  it('keeps the exact opening tags with their viewBox and className', () => {
    assert.ok(page.includes(ZPD_TAG), 'the ZPD diagram opening tag stays exact');
    assert.ok(page.includes(CURVE_TAG), 'the forgetting curve opening tag stays exact');
    assert.ok(page.includes(GRAPH_TAG), 'the concept graph opening tag stays exact');
  });

  it('keeps the chart internals, components and aria-hidden count untouched', () => {
    for (const literal of [
      'function ZPDDiagram()',
      'function ForgettingCurve()',
      'Too Hard Zone',
      'Zone of Proximal Development',
      'Retention %',
      'Without review',
      'With spaced repetition',
      'Arrow = "is prerequisite for"',
    ]) {
      assert.ok(page.includes(literal), `${literal} stays`);
    }
    // The charts stay announced: no aria-hidden is added to them.
    assert.equal(svgOpeningTags.filter((tag) => tag.includes('aria-hidden')).length, 0, 'no chart svg is hidden');
    assert.equal(count(page, /aria-hidden="true"/g), 10, 'the ten decorative elements stay hidden');
    // No state, handler or focus change joins the labels.
    assert.equal(count(page, /aria-live/g), 0, 'no live region is added');
    assert.equal(count(page, /tabIndex/g), 0, 'no tab order change is added');
    assert.equal(count(page, /\.focus\(/g), 0, 'no focus change is added');
    assert.equal(count(page, /aria-busy/g), 0, 'no busy state is added');
  });
});

describe('edu-psychology: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('role="img"'), false, `${file} gained chart wiring`);
      assert.equal(other.includes('edu-psychology'), false, `${file} gained page markup`);
    }
  });
});

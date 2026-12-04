/**
 * Keyboard focus is visible on the Table of Contents links of `/about`.
 *
 * The TOC anchor is the only focusable element the About page renders (no
 * `<Link>`, no `<button>`; every icon is already `aria-hidden`), and its
 * literal template class relied on the browser's default outline — while
 * `src/styles.css` has no global `:focus-visible` rule, so a keyboard user
 * tabbing down the 15 entries saw no focus indicator.
 *
 * This file locks the exact class string ending with the two focus classes
 * (old classes kept and not reordered, without `focus:outline-none`), exactly
 * one class attribute on the anchor, the untouched `href={`#${section.id}`}`
 * target, `{section.label}` copy and decorative `ChevronRight` icon, the
 * nav/ul/li structure around the link, the 15 `sections` entries, the
 * file-wide counts, and that no server function, RPC schema or migration was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'about.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');

const page = source(PAGE_FILE);
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const LINK_CLASS = `text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 ${FOCUS_PAIR}`;

// The TableOfContents component, from its comment to the next component.
const start = page.indexOf('// Table of Contents');
const end = page.indexOf('function AboutPage()');
assert.ok(start > 0 && end > start, 'the About page has a TableOfContents block');
const toc = page.slice(start, end);

// The anchor, from its opening tag to the closing </a>.
const anchorOpen = toc.indexOf('<a');
assert.ok(anchorOpen > 0, 'the TOC anchor is rendered');
const anchorTag = toc.slice(anchorOpen, toc.indexOf('>', anchorOpen) + 1);
const anchor = toc.slice(anchorOpen, toc.indexOf('</a>', anchorOpen) + '</a>'.length);

describe('about table of contents: each link shows keyboard focus', () => {
  it('the anchor ends its exact class string with the focus pair', () => {
    assert.ok(
      anchor.includes(`className="${LINK_CLASS}"`),
      'the anchor keeps its exact classes with the focus pair appended',
    );
    assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), 'the focus pair ends the classes');
    assert.equal(count(anchor, /focus-visible/g), 2, 'both focus classes appear once');
    assert.equal(count(anchorTag, /className=/g), 1, 'exactly one class attribute on the anchor tag');
    assert.equal(anchorTag.includes('focus:outline-none'), false, 'no outline reset is added');
  });

  it('keeps the link contract: href target, label and decorative icon', () => {
    assert.ok(anchor.includes('href={`#${section.id}`}'), 'the anchor still jumps within the page');
    assert.ok(anchor.includes('<ChevronRight className="w-3 h-3" aria-hidden="true" />'), 'the chevron stays decorative');
    assert.ok(anchor.includes('{section.label}'), 'the label stays driven by the sections list');
  });

  it('keeps the surrounding nav, list and row structure', () => {
    assert.ok(
      toc.includes('<nav aria-labelledby="about-toc-title" className="mb-16 p-6 rounded-xl border border-border/50 bg-card/50">'),
      'the nav landmark stays',
    );
    assert.ok(
      toc.includes('<ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">'),
      'the grid list stays',
    );
    assert.match(toc, /\{sections\.map\(\(section\) => \(\s*<li key=\{section\.id\}>/);
    assert.equal((toc.match(/<li\b/g) ?? []).length, 1, 'one template row');
    // The anchor sits directly inside the <li>, with nothing in between.
    const liOpen = toc.indexOf('<li key={section.id}>');
    assert.ok(
      anchorOpen > liOpen &&
        toc.slice(liOpen + '<li key={section.id}>'.length, anchorOpen).trim() === '',
      'the anchor stays the <li> content',
    );
  });

  it('keeps the 15 sections entries feeding the links', () => {
    const pairs = [...toc.matchAll(/\{ id: '([\w-]+)', label: '([^']+)' \},/g)];
    assert.equal(pairs.length, 15, 'one entry per section');
    assert.ok(
      toc.includes("{ id: 'what-is', label: 'The Vision' },") &&
        toc.includes("{ id: 'bottom-line', label: 'The Bottom Line' },"),
      'the first and last entries stay',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 2, 'only the anchor carries the focus pair');
    assert.equal(count(page, /<a\b/g), 1, 'the TOC anchor stays the only raw <a>');
    assert.equal(count(page, /<Link/g), 0, 'no router link is introduced');
    assert.equal(count(page, /<button/g), 0, 'no button is introduced');
  });

  it('adds no new element, state or data path', () => {
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(page, /aria-live/g), 0, 'no live region is introduced');
    // Note: the page body documents `graphCall` in its API table, so this
    // guard is scoped to the TableOfContents block itself.
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(toc), false, 'the TOC adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('about-toc'), false, `${file} gained table of contents markup`);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained TOC focus styles`);
    }
  });
});

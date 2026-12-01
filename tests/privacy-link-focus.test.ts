/**
 * Keyboard focus is visible on the seven links of the public `/privacy` page
 * ("How your data is handled", read before sign-up).
 *
 * The page's focusable elements are exactly seven links: the back link
 * `← LearnGraph` (`<Link to="/">`) and the six table-of-contents jumps
 * (`<a href="#privacy-…">`). All seven carried the literal class
 * `text-sm font-medium text-primary hover:underline` with no `:focus-visible`
 * classes and no shared `btn` class, and `src/styles.css` has no global
 * `:focus-visible` rule, so a keyboard user tabbing through the page saw no
 * focus indicator at all. This guard locks, statically, that each of the
 * seven links ends its literal class list with the focus pair exactly once
 * (old classes kept and not reordered), that `to`/`href` and the labels stay
 * intact, that the nav/list structure and the shared `Section` template stay
 * untouched, plus the file-wide counts and that no server function, RPC
 * schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'privacy.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');

const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The table of contents block, from its opening nav tag to its closing tag. */
const TOC_START = '<nav aria-labelledby="privacy-toc-title"';
const tocStart = page.indexOf(TOC_START);
assert.ok(tocStart > 0, 'the privacy page has a table of contents nav');
const tocEnd = page.indexOf('</nav>', tocStart) + '</nav>'.length;
const toc = page.slice(tocStart, tocEnd);

/** The back link, from its opening tag to its closing `</Link>`. */
const backStart = page.indexOf('<Link to="/"');
assert.ok(backStart > 0, 'the back link is rendered');
const backEnd = page.indexOf('</Link>', backStart) + '</Link>'.length;
const BACK = page.slice(backStart, backEnd);

// The six sections, in the order they appear on the page.
const SECTIONS: [string, string][] = [
  ['privacy-what-is-stored', 'What is stored'],
  ['privacy-who-can-see-it', 'Who can see it'],
  ['privacy-cookies-and-tracking', 'Cookies and tracking'],
  ['privacy-ai-services', 'AI services'],
  ['privacy-personal-topics', 'Personal topics'],
  ['privacy-deleting-your-data', 'Deleting your data'],
];

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const LINK_CLASS = `text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}`;

describe('privacy page: the back link shows keyboard focus', () => {
  it('keeps the exact class string with the focus pair at the end', () => {
    assert.ok(BACK.includes(`className="${LINK_CLASS}"`), 'the back link keeps the focus pair appended');
    assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), 'the focus classes end the class string');
    assert.equal(count(BACK, /focus-visible/g), 2, 'the focus pair appears exactly once');
  });

  it('keeps to="/" before the class, and the label', () => {
    assert.ok(BACK.indexOf('to="/"') < BACK.indexOf('className='), 'to stays before the class');
    assert.ok(BACK.includes('← LearnGraph'), 'the label stays');
  });
});

describe('privacy page: the six table-of-contents links show keyboard focus', () => {
  it('ends every entry class with the focus pair, href first', () => {
    for (const [id] of SECTIONS) {
      const open = toc.indexOf(`href="#${id}"`);
      assert.ok(open > 0, `${id} keeps its jump link`);
      const entry = toc.slice(open, toc.indexOf('</a>', open) + '</a>'.length);
      assert.ok(
        entry.startsWith(`href="#${id}" className="${LINK_CLASS}">`),
        `${id} keeps the exact class with the focus pair appended`,
      );
      assert.equal(count(entry, /focus-visible/g), 2, `${id} carries the focus pair exactly once`);
    }
  });

  it('keeps the labels of the six entries', () => {
    for (const [, label] of SECTIONS) {
      assert.ok(toc.includes(`${label}\n            </a>`), `${label} keeps its label`);
    }
    assert.equal(count(toc, /<a /g), 6, 'the toc keeps exactly six anchor links');
    assert.equal(count(toc, /<li>/g), 6, 'the toc keeps its six list rows');
  });
});

describe('privacy page: the structure and counts stay locked', () => {
  it('keeps the nav card, the grid and the Section template untouched', () => {
    assert.ok(
      toc.startsWith(
        '<nav aria-labelledby="privacy-toc-title" className="mt-6 p-4 rounded-xl border border-border/50 bg-card/50">',
      ),
      'the nav keeps the card classes and the heading reference',
    );
    assert.ok(toc.includes('<ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1">'), 'the grid stays');
    assert.ok(page.includes('<section id={id} className="mt-8 scroll-mt-4">'), 'the Section template stays');
    assert.ok(
      page.includes('<h2 id={`${id}-title`} className="text-lg font-semibold text-foreground">{title}</h2>'),
      'the Section heading template stays',
    );
  });

  it('has no focus class left without the pair, and the file counts stay', () => {
    assert.equal(count(page, /className="text-sm font-medium text-primary hover:underline"/g), 0, 'no old class list survives');
    assert.equal(count(page, new RegExp(`className="${LINK_CLASS}"`, 'g')), 7, 'the exact focus class appears on the seven links');
    assert.equal(count(page, /focus-visible/g), 14, 'the focus pair appears on exactly the seven links');
    assert.equal(count(page, /<a /g), 6, 'the file keeps exactly six anchors');
    assert.equal(count(page, /<Link/g), 1, 'the file keeps exactly one router link');
    assert.equal(count(page, /<nav/g), 1, 'the file keeps exactly one nav');
    assert.equal(count(page, /role=/g), 0, 'no role attribute appears');
    assert.equal(count(page, /aria-live/g), 0, 'no live region appears');
    assert.equal(count(page, /tabIndex/g), 0, 'no forced focus appears');
  });

  it('keeps the policy copy and the page head', () => {
    assert.ok(page.includes('How your data is handled'), 'the page title stays');
    assert.ok(page.includes('On this page'), 'the toc heading copy stays');
    assert.ok(page.includes('never the password itself'), 'the stored-data copy stays');
    assert.ok(page.includes('no advertising or analytics cookies and no third-party'), 'the cookie copy stays');
    assert.ok(page.includes('There is no single download of a whole workspace yet.'), 'the download copy stays');
    assert.ok(page.includes("pageHead('/privacy')"), 'the page head stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('privacy-'), false, `${file} gained privacy page markup`);
    }
  });
});

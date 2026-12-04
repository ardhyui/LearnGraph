/**
 * Keyboard focus is visible on the two links of the dashboard "About"
 * panel in `src/routes/index.tsx`.
 *
 * The shortcut cards (`.map` over `LEARNER_SHORTCUTS`) and the
 * `<summary>` **About LearnGraph & your data** already carry a focus ring
 * (`focus-visible:outline-none focus-visible:ring-2
 * focus-visible:ring-primary`), while the two links inside the collapsed
 * panel — **Learn what makes LearnGraph different** and the five
 * `MANAGE_LINKS` data links rendered from one template class — relied on
 * the browser outline only. `src/styles.css` has no global `:focus-visible`
 * rule, so a keyboard user tabbing through the panel saw no indicator.
 * This file locks each exact class string now ending with the two focus
 * classes (old classes kept and not reordered, no `focus:outline-none`
 * added), the untouched `to`/`title`/labels and `aria-hidden` icons, the
 * already-focused shortcut card and `<summary>`, the five-entry
 * `MANAGE_LINKS` data, the file-wide counts, and that no server function,
 * RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MANAGE_LINKS } from '../src/lib/dashboard.ts';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'index.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');
const DASHBOARD_FILE = join(ROOT, 'src', 'lib', 'dashboard.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The opening tag of the element containing `anchor`. */
const elementAt = (anchor: string, openTag: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf(openTag, anchorIdx);
  assert.ok(open >= 0, `the anchor has a ${openTag} opening tag`);
  const close = page.indexOf('>', open);
  assert.ok(close > open, `the anchor's ${openTag} opening tag is closed`);
  return page.slice(open, close + 1);
};

const ABOUT_LINK = elementAt('Learn what makes LearnGraph different', '<Link');
const MANAGE_LINK = elementAt('title={l.description}', '<Link');

const LINKS: Array<{ name: string; element: string; className: string }> = [
  {
    name: 'Learn what makes LearnGraph different',
    element: ABOUT_LINK,
    className: `inline-flex items-center gap-1 mt-2 text-sm font-medium text-primary hover:underline ${FOCUS_PAIR}`,
  },
  {
    name: 'Manage data (template for all five links)',
    element: MANAGE_LINK,
    className: `inline-flex items-center min-h-10 px-3 py-2 text-sm rounded-xl border border-border/60 bg-background/60 text-foreground hover:border-primary/40 hover:text-primary transition-colors ${FOCUS_PAIR}`,
  },
];

describe('/ dashboard: the two About-panel links show keyboard focus', () => {
  it('each ends its exact class string with the focus pair', () => {
    for (const { name, element, className } of LINKS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.ok(
        !className.includes('focus:outline-none'),
        `${name} adds no focus:outline-none`,
      );
      assert.equal(count(element, /className=/g), 1, `${name} has one class attribute`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
    assert.equal(
      count(page, new RegExp(`className="[^"]*${FOCUS_PAIR}"`, 'g')),
      2,
      'only the two About-panel link classes end with the focus pair',
    );
  });

  it('keeps destinations, title, label and adds no attributes to the links', () => {
    assert.ok(ABOUT_LINK.includes('to="/about"'), 'the About link keeps its destination');
    assert.ok(MANAGE_LINK.includes('to={l.href as any}'), 'the manage template keeps its href');
    assert.ok(MANAGE_LINK.includes('title={l.description}'), 'the manage template keeps its title');
    for (const { name, element } of LINKS) {
      assert.equal(/tabIndex|tabindex/.test(element), false, `${name} gains no tabIndex`);
      assert.equal(
        /aria-busy|aria-pressed|aria-label|disabled=|role=/.test(element),
        false,
        `${name} gains no state attribute`,
      );
    }
    assert.equal(
      count(page, /Learn what makes LearnGraph different/g),
      1,
      'the About link label stays once',
    );
    assert.ok(page.includes('{l.label}'), 'the manage template still renders each label');
  });

  it('keeps the About-panel structure and icons untouched', () => {
    assert.ok(page.includes('data-testid="dashboard-about"'), 'the collapsed details panel stays');
    assert.ok(
      page.includes('How it works, and where to edit learners and concepts'),
      'the summary sub-line stays',
    );
    assert.ok(
      page.includes(`<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />`),
      'the About link keeps its hidden arrow icon',
    );
    assert.ok(
      page.includes(
        '<ChevronDown\n                className="w-4 h-4 text-muted-foreground transition-transform group-open/about:rotate-180"\n                aria-hidden="true"\n              />',
      ),
      'the summary keeps its hidden chevron',
    );
    assert.ok(
      page.includes('<Info className="w-5 h-5 text-muted-foreground shrink-0" aria-hidden="true" />'),
      'the summary keeps its hidden info icon',
    );
    assert.ok(page.includes('<h2 id="manage-heading"'), 'the Manage data heading stays');
    assert.ok(
      page.includes('<ul className="flex flex-wrap gap-2" aria-labelledby="manage-heading">'),
      'the manage list keeps its labelling',
    );
    assert.ok(page.includes('<li key={l.href}>'), 'each manage link keeps its list key');
  });

  it('keeps the already-focused shortcut card and summary unchanged', () => {
    assert.equal(
      count(page, /focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/g),
      2,
      'the shortcut card and the summary keep their focus ring',
    );
    assert.equal(count(page, /LEARNER_SHORTCUTS\.map/g), 1, 'the shortcut cards stay data-driven');
    assert.ok(page.includes('to={card.href as any}'), 'the shortcut card keeps its href');
    assert.ok(page.includes('[&::-webkit-details-marker]:hidden'), 'the summary keeps its marker rule');
  });

  it('keeps MANAGE_LINKS as five data entries', () => {
    assert.equal(MANAGE_LINKS.length, 5, 'the manage list stays at five links');
    const dashboard = source(DASHBOARD_FILE);
    const manageBlock = dashboard.slice(
      dashboard.indexOf('export const MANAGE_LINKS'),
      dashboard.indexOf('];', dashboard.indexOf('export const MANAGE_LINKS')),
    );
    assert.equal(
      count(manageBlock, /\{ href: '/g),
      5,
      'dashboard.ts still declares five manage entries',
    );
    assert.equal(count(page, /MANAGE_LINKS\.map/g), 1, 'the page renders the list once');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 10, 'six existing plus four new focus classes');
    assert.equal(count(page, /<Link/g), 3, 'shortcut card, About link and manage template stay');
    assert.equal(count(page, /<summary/g), 1, 'the collapsed panel keeps one summary');
    assert.equal(count(page, /focus-visible:ring-2/g), 2, 'the two focus rings stay');
    assert.equal(count(page, /focus-visible:outline-none/g), 2, 'the two outline-none stay');
    assert.equal(count(page, /<button/g), 0, 'the dashboard page has no button');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained dashboard focus styles`);
    }
  });
});

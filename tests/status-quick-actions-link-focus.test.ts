/**
 * Keyboard focus is visible on the three Quick Actions links of `/status`
 * (`src/routes/status.tsx`).
 *
 * The Quick Actions block renders three raw `<a>` links (not `<Link>`) whose
 * literal classes relied on the browser's default outline — while
 * `src/styles.css` has no global `:focus-visible` rule — so a keyboard user
 * tabbing to them saw no focus indicator. The only button on the page
 * (**Refresh**, PR #230) already carried the focus pair.
 *
 * This file locks each exact class string ending with the two focus classes
 * (old classes kept and not reordered, without `focus:outline-none`), exactly
 * one class attribute per anchor, the untouched `href`, label and decorative
 * `aria-hidden` icon, the Quick Actions wrapper, the already-focused Refresh
 * button, the file-wide counts, and that no server function, RPC schema or
 * migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'status.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

const LINKS = [
  {
    label: 'Run Functional Tests',
    href: 'href="/tests"',
    icon: '<Activity size={16} aria-hidden="true" />',
    className: `flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors ${FOCUS_PAIR}`,
  },
  {
    label: 'View Gap Analysis',
    href: 'href="/gaps"',
    icon: '<AlertTriangle size={16} aria-hidden="true" />',
    className: `flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-colors ${FOCUS_PAIR}`,
  },
  {
    label: 'View Recommendations',
    href: 'href="/recommendations"',
    icon: '<Sparkles size={16} aria-hidden="true" />',
    className: `flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-colors ${FOCUS_PAIR}`,
  },
];

const anchors = [...page.matchAll(/<a\b[\s\S]*?<\/a>/g)].map((match) => match[0]);
assert.equal(anchors.length, 3, 'the page renders exactly the three Quick Actions links');

describe('/status quick actions: each link shows keyboard focus', () => {
  for (const link of LINKS) {
    it(`the ${link.label} link ends its exact class string with the focus pair`, () => {
      const anchor = anchors.find((value) => value.includes(link.label));
      assert.ok(anchor, `the ${link.label} link is rendered`);

      assert.ok(
        anchor.includes(`className="${link.className}"`),
        'the link keeps its exact classes with the focus pair appended',
      );
      assert.ok(link.className.endsWith(FOCUS_PAIR), 'the focus pair ends the classes');
      assert.equal(count(anchor, /focus-visible/g), 2, 'both focus classes appear once');
      assert.equal(count(anchor, /className=/g), 1, 'exactly one class attribute on the link');
      assert.equal(anchor.includes('focus:outline-none'), false, 'no outline reset is added');
    });

    it(`the ${link.label} link keeps its target, label and decorative icon`, () => {
      const anchor = anchors.find((value) => value.includes(link.label));
      assert.ok(anchor, `the ${link.label} link is rendered`);

      assert.ok(anchor.includes(link.href), 'the href target stays');
      assert.ok(anchor.includes(link.icon), 'the decorative icon keeps its size and hidden state');
      assert.match(anchor, new RegExp(`>\\s*${link.label}\\s*</a>$`), 'the label stays inside the link');
    });
  }
});

describe('/status quick actions: the block and the existing button stay intact', () => {
  it('keeps the Quick Actions wrapper and the three links in order', () => {
    assert.ok(page.includes('{/* Quick Actions */}'), 'the Quick Actions comment stays');
    assert.ok(
      page.includes('<div className="mt-8 flex flex-wrap gap-4">'),
      'the flex wrapper stays',
    );
    const order = LINKS.map((link) => page.indexOf(link.label));
    assert.ok(
      order.every((position, index) => position > 0 && (index === 0 || position > order[index - 1])),
      'the links keep their order',
    );
  });

  it('keeps the already-focused Refresh button untouched', () => {
    const buttonStart = page.indexOf('<button');
    assert.ok(buttonStart > 0, 'the Refresh button is rendered');
    const buttonEnd = page.indexOf('</button>', buttonStart) + '</button>'.length;
    const button = page.slice(buttonStart, buttonEnd);

    assert.ok(
      button.includes(
        'className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the Refresh classes and focus pair stay',
    );
    assert.ok(button.includes('type="button"'), 'the button stays a plain button');
    assert.ok(button.includes('onClick={fetchStatus}'), 'the handler still reuses fetchStatus');
    assert.ok(button.includes('disabled={loading}'), 'disabled follows loading');
    assert.ok(button.includes('aria-busy={loading}'), 'aria-busy is still driven by loading');
  });
});

describe('/status quick actions: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 8, 'one pair on the button and three links');
    assert.equal(count(page, /<a\b/g), 3, 'the three Quick Actions links stay raw anchors');
    assert.equal(count(page, /<Link/g), 0, 'no router link is introduced');
    assert.equal(count(page, /<button/g), 1, 'the single button stays');
    assert.equal(count(page, /type="button"/g), 1, 'the button stays a plain button');
    assert.equal(count(page, /aria-busy/g), 1, 'the single busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the single live region stays');
    assert.equal(count(page, /disabled=/g), 1, 'the single disabled guard stays');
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

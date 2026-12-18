/**
 * Closing the error banner on the four admin CRUD pages returns focus to the
 * page heading (`/admin/concepts`, `/admin/learners`, `/admin/states`,
 * `/admin/prerequisites`).
 *
 * Each page renders the same error banner inside an `AnimatePresence` with a
 * close button whose handler used to call `setError('')` directly. Clearing the
 * error removes the banner that holds focus from the DOM, so focus fell back to
 * `<body>` and a keyboard or screen-reader user lost their place right after
 * dismissing the message (WCAG 2.4.3). Following the pattern of PR #416 on
 * `/admin/psychometrics`, the page heading is now focusable
 * (`tabIndex={-1}`), the handler goes through one `dismissBanner()` helper, and
 * that helper moves focus back to the heading in a `requestAnimationFrame`
 * after the banner leaves.
 *
 * This file locks, per page: the ref/tabIndex on the `<h1>` before the
 * untouched class and text, the single helper and its focus call, the close
 * button routed through it with its label, icon and focus classes intact, the
 * untouched `role="alert"` banner, the file-wide counts, and that no data path
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const PAGES = [
  {
    name: 'concepts',
    heading: 'Concepts',
    reactImport: "import { useState, useMemo, useId, useRef } from 'react';",
    roles: 3,
    ariaLive: 2,
    motionDivs: 8,
    headingRefs: 2,
    focusFrames: 5,
    tabIndexes: 2,
  },
  {
    name: 'learners',
    heading: 'Learners',
    reactImport: "import { useState, useId, useRef } from 'react';",
    roles: 19,
    ariaLive: 3,
    motionDivs: 7,
    headingRefs: 2,
    focusFrames: 5,
    tabIndexes: 2,
  },
  {
    name: 'states',
    heading: 'Knowledge States',
    reactImport: "import { useState, useMemo, useEffect, useCallback, useId, useRef } from 'react';",
    roles: 20,
    ariaLive: 2,
    motionDivs: 8,
    headingRefs: 2,
    focusFrames: 4,
    tabIndexes: 2,
  },
  {
    name: 'prerequisites',
    heading: 'Prerequisites',
    reactImport: "import { useState, useId, useRef } from 'react';",
    roles: 18,
    ariaLive: 2,
    motionDivs: 8,
    headingRefs: 2,
    focusFrames: 4,
    tabIndexes: 2,
  },
] as const;

const pageOf = (name: string) =>
  source(join(ROOT, 'src', 'routes', 'admin', `${name}.tsx`));

const HELPER = `function dismissBanner() {
    setError('');
    requestAnimationFrame(() => bannerHeadingRef.current?.focus());
  }`;

/** The whole `<h1>...</h1>` heading that names the page. */
const headingOf = (page: string) => {
  const open = page.indexOf('<h1');
  assert.ok(open >= 0, 'the page renders a heading');
  const close = page.indexOf('</h1>', open);
  assert.ok(close > open, 'the heading is closed');
  return page.slice(open, close + '</h1>'.length);
};

/** The whole error banner close button. */
const closeButtonOf = (page: string) => {
  const anchor = 'aria-label="Dismiss error message"';
  assert.equal(page.split(anchor).length - 1, 1, 'exactly one dismiss button');
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, 'the dismiss button has an opening tag');
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, 'the dismiss button is closed');
  return page.slice(open, close + '</button>'.length);
};

describe('admin CRUD error banner: closing it moves focus to the heading', () => {
  for (const spec of PAGES) {
    const page = pageOf(spec.name);
    const heading = headingOf(page);
    const close = closeButtonOf(page);

    it(`${spec.name}: the page heading is programmatically focusable`, () => {
      assert.ok(heading.includes('ref={bannerHeadingRef}'), 'the heading carries the ref');
      assert.ok(heading.includes('tabIndex={-1}'), 'the heading is focusable');
      assert.ok(
        heading.indexOf('ref={bannerHeadingRef}') < heading.indexOf('tabIndex={-1}') &&
          heading.indexOf('tabIndex={-1}') < heading.indexOf('className='),
        'ref and tabIndex come before the untouched class',
      );
      assert.ok(heading.includes(`>${spec.heading}</h1>`), 'the heading text stays');
      assert.ok(
        heading.includes('className="text-3xl font-bold text-foreground"'),
        'the heading class stays literal and unchanged',
      );
    });

    it(`${spec.name}: declares one heading ref next to the existing ids`, () => {
      assert.equal(count(page, /const bannerHeadingRef = useRef<HTMLHeadingElement>\(null\);/g), 1);
      assert.equal(count(page, /useRef<HTMLHeadingElement>/g), spec.headingRefs);
      assert.ok(page.includes(spec.reactImport), 'useRef joins the existing React import');
    });

    it(`${spec.name}: adds one dismissBanner helper that clears then refocuses`, () => {
      assert.equal(count(page, /function dismissBanner\(\)/g), 1);
      assert.ok(page.includes(HELPER), 'the helper clears the error then refocuses the heading');
      assert.equal(count(page, /requestAnimationFrame/g), spec.focusFrames, 'focus moves after the banner leaves');
      assert.equal(count(page, /bannerHeadingRef\.current\?\.focus\(\)/g), 1, 'the heading takes focus');
      assert.ok(
        page.indexOf("setError('');") < page.indexOf('requestAnimationFrame('),
        'the state clears before focus moves',
      );
    });

    it(`${spec.name}: routes the close button through the helper`, () => {
      assert.ok(close.includes('onClick={() => dismissBanner()}'), 'the close uses the helper');
      assert.equal(close.includes("onClick={() => setError('')}"), false, 'no inline state clear');
      assert.ok(close.includes('type="button"'), 'the close stays a plain button');
      assert.ok(close.includes('aria-label="Dismiss error message"'), 'the close keeps its name');
      assert.ok(close.includes('<X className="w-4 h-4" aria-hidden="true" />'), 'the close keeps its hidden icon');
      assert.equal(count(close, /focus-visible/g), 2, 'the close keeps its focus pair');
    });

    it(`${spec.name}: the banner and the file-wide counts stay`, () => {
      assert.equal(count(page, /role="alert"/g), 1, 'the error banner stays an alert');
      assert.equal(count(page, /role=/g), spec.roles, 'no extra role is added');
      assert.equal(count(page, /aria-live/g), spec.ariaLive, 'no extra live region is added');
      assert.equal(count(page, /<motion\.div/g), spec.motionDivs, 'the motion.div nodes stay');
      assert.equal(count(page, /tabIndex=\{-1\}/g), spec.tabIndexes, 'the banner (and, on two pages, the form heading) is focusable');
      assert.equal(count(page, /dismissBanner\(/g), 2, 'the helper is defined and called once');
      assert.equal(count(page, /onClick=\{\(\) => setError\(''\)\}/g), 0, 'no inline error clear');
    });
  }
});

describe('admin CRUD error banner dismiss: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    for (const spec of PAGES) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(pageOf(spec.name)),
        false,
        `${spec.name}: the page adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('banner-dismiss-focus'), false, `${file} gained dismiss focus wiring`);
    }
  });
});

/**
 * Closing a banner on admin → Psychometrics returns focus to the page heading.
 *
 * Both close buttons (error and success) used to call `setError('')` /
 * `setSuccess('')` directly. The banner that held focus was then removed from
 * the DOM and focus fell back to `<body>`, so a keyboard or screen-reader user
 * lost their place right after dismissing the message (WCAG 2.4.3). The page
 * heading is now focusable (`tabIndex={-1}`), the two handlers go through one
 * `dismissBanner(kind)` helper, and that helper moves focus back to the heading
 * in a `requestAnimationFrame` after the banner leaves.
 *
 * This file locks the ref/tabIndex on the `<h1>`, the single helper and its
 * focus call, the correct kind per close button with their labels, icons and
 * focus classes intact, both banner roles unchanged, the file-wide counts, and
 * that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HELPER = `function dismissBanner(kind: 'error' | 'success') {
    if (kind === 'error') setError('');
    else setSuccess('');
    requestAnimationFrame(() => bannerHeadingRef.current?.focus());
  }`;

/** The whole `<h1>...</h1>` heading that names the page. */
const headingOpen = page.indexOf('<h1');
const headingClose = page.indexOf('</h1>', headingOpen);
const heading = page.slice(headingOpen, headingClose + '</h1>'.length);

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return page.slice(open, close + '</button>'.length);
};

const ERROR_CLOSE = buttonAt("onClick={() => dismissBanner('error')}");
const SUCCESS_CLOSE = buttonAt("onClick={() => dismissBanner('success')}");

describe('/admin/psychometrics: closing a banner moves focus to the heading', () => {
  it('makes the page heading programmatically focusable without changing its text', () => {
    assert.ok(heading.includes('ref={bannerHeadingRef}'), 'the heading carries the ref');
    assert.ok(heading.includes('tabIndex={-1}'), 'the heading is focusable');
    assert.ok(
      heading.indexOf('ref={bannerHeadingRef}') < heading.indexOf('tabIndex={-1}') &&
        heading.indexOf('tabIndex={-1}') < heading.indexOf('className='),
      'ref and tabIndex come before the untouched class',
    );
    assert.ok(heading.includes('Psychometric Profiles'), 'the heading text stays');
    assert.ok(
      heading.includes('className="text-3xl font-bold text-foreground"'),
      'the heading class stays literal and unchanged',
    );
  });

  it('declares one ref that points at a heading element', () => {
    assert.equal(count(page, /const bannerHeadingRef = useRef<HTMLHeadingElement>\(null\);/g), 1);
    assert.equal(count(page, /useRef<HTMLHeadingElement>/g), 1);
    assert.ok(page.includes("import { useState, useEffect, useCallback, useId, useRef } from 'react';"), 'useRef joins the existing React import');
  });

  it('adds one dismissBanner helper that clears the right message and refocuses', () => {
    assert.equal(count(page, /function dismissBanner\(kind: 'error' \| 'success'\)/g), 1);
    assert.ok(page.includes(HELPER), 'the helper clears one message then refocuses the heading');
    assert.equal(count(page, /requestAnimationFrame/g), 1, 'focus moves after the banner leaves');
    assert.equal(count(page, /bannerHeadingRef\.current\?\.focus\(\)/g), 1, 'the heading takes focus');
    assert.ok(
      page.indexOf("if (kind === 'error') setError('');") < page.indexOf('requestAnimationFrame('),
      'the state clears before focus moves',
    );
  });

  it('routes both close buttons through the helper with the right kind', () => {
    for (const [name, element, kind] of [
      ['error', ERROR_CLOSE, 'error'],
      ['success', SUCCESS_CLOSE, 'success'],
    ] as const) {
      assert.ok(element.includes(`onClick={() => dismissBanner('${kind}')}`), `${name} close uses the helper`);
      assert.equal(element.includes("setError('')") || element.includes("setSuccess('')"), false, `${name} no longer clears state inline`);
      assert.ok(element.includes('type="button"'), `${name} stays a plain button`);
      assert.ok(element.includes(`aria-label="Dismiss ${name} message"`), `${name} keeps its name`);
      assert.ok(element.includes('<X className="w-4 h-4" aria-hidden="true" />'), `${name} keeps its hidden icon`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} keeps its focus pair`);
    }
    assert.equal(count(page, /onClick=\{\(\) => setError\(''\)\}/g), 0, 'no inline error clear');
    assert.equal(count(page, /onClick=\{\(\) => setSuccess\(''\)\}/g), 0, 'no inline success clear');
    assert.equal(count(page, /dismissBanner\('(?:error|success)'\)/g), 2, 'the helper is called by the two close buttons');
  });
});

describe('/admin/psychometrics banner dismiss: the banners stay live regions', () => {
  it('keeps both roles and the single polite status line', () => {
    assert.equal(count(page, /role="alert"/g), 1, 'the error banner stays an alert');
    assert.equal(count(page, /role="status"/g), 2, 'the success banner and the sr-only line stay statuses');
    assert.equal(count(page, /role=/g), 4, 'only the banner roles and the score progressbar carry a role');
    assert.equal(count(page, /aria-live/g), 1, 'no extra live region is added');
  });

  it('adds no other focus or live-region wiring', () => {
    assert.equal(count(page, /tabIndex=/g), 1, 'only the heading is focusable');
    assert.equal(count(page, /aria-atomic/g), 0);
    assert.equal(count(page, /aria-describedby/g), 1, 'the score slider keeps its existing description');
    assert.equal(count(page, /aria-labelledby/g), 0);
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1);
    assert.equal(count(page, /aria-label="Dismiss error message"/g), 1);
    assert.equal(count(page, /aria-label="Dismiss success message"/g), 1);
    assert.equal(count(page, /<motion\.div/g), 12, 'the twelve motion.div nodes stay');
  });
});

describe('/admin/psychometrics banner dismiss: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('banner-dismiss-focus'), false, `${file} gained dismiss focus wiring`);
    }
  });
});

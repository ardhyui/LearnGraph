/**
 * Psychometrics save/compute errors are announced (`/admin/psychometrics`).
 *
 * The page renders the same error banner as the four admin CRUD pages fixed in
 * PR #413: a `<motion.div>` inside an `AnimatePresence` with the `AlertCircle`
 * icon, the error text and a close button. It was the one CRUD-shaped page left
 * without `role="alert"`, so a failed Compute Profiles or Save Scores was
 * visible only and a screen reader got no announcement (WCAG 4.1.3). The banner
 * now carries `role="alert"` as its first attribute; the role is implicitly
 * assertive, so nothing else is added.
 *
 * This file locks: exactly one error banner whose opening tag starts with
 * `role="alert"` before `initial`, the untouched icon, error text, close button
 * (label, handler, focus classes) and animation/class attributes, the file-wide
 * counts, and that no data path was added.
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
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const page = source(PAGE_FILE);

/** The whole error banner, from its `<motion.div` to its closing tag. */
const bannerOf = (text: string) => {
  const marker = text.indexOf('{/* Error Message */}');
  assert.ok(marker > 0, 'the error message block is rendered');
  const open = text.indexOf('<motion.div', marker);
  assert.ok(open > marker, 'the error banner is a motion.div');
  const tagEnd = text.indexOf('>', open) + 1;
  const close = text.indexOf('</motion.div>', tagEnd) + '</motion.div>'.length;
  assert.ok(close > tagEnd, 'the error banner is closed');
  return { tag: text.slice(open, tagEnd), block: text.slice(open, close) };
};

const { tag, block } = bannerOf(page);

describe('/admin/psychometrics: the error banner is a live alert', () => {
  it('role="alert" is the first attribute, before initial', () => {
    assert.ok(
      /^<motion\.div\s+role="alert"\s+initial=\{\{/.test(tag),
      'role="alert" leads the banner tag',
    );
    assert.ok(
      tag.indexOf('role="alert"') < tag.indexOf('initial={{ opacity: 0, y: -10 }}'),
      'the role comes before the animation',
    );
  });

  it('exactly one banner carries the alert role', () => {
    assert.equal(count(page, /role="alert"/g), 1, 'one alert');
    assert.equal(countLiteral(block, 'role="alert"'), 1, 'one role in the banner');
    assert.equal(count(page, /<motion\.div/g), 12, 'the twelve motion.div nodes stay');
    assert.equal(count(page, /role=/g), 4, 'the status line, the error alert, the success status and the score progressbar');
  });

  it('the banner adds no other live-region wiring', () => {
    assert.equal(tag.includes('aria-live'), false, 'no aria-live');
    assert.equal(tag.includes('aria-atomic'), false, 'no aria-atomic');
    assert.equal(tag.includes('aria-labelledby'), false, 'no aria-labelledby');
    assert.equal(tag.includes('aria-describedby'), false, 'no aria-describedby');
    assert.equal(tag.includes('tabIndex'), false, 'no tabIndex');
  });

  it('the icon, text, close button and classes stay', () => {
    assert.ok(
      block.includes('<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />'),
      'the decorative alert icon stays',
    );
    assert.ok(block.includes('<span className="text-destructive">{error}</span>'), 'the error text stays');
    assert.ok(block.includes('aria-label="Dismiss error message"'), 'the close button keeps its name');
    assert.ok(block.includes("onClick={() => dismissBanner('error')}"), 'the close handler stays');
    assert.ok(
      block.includes(
        'className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the close button keeps its focus classes',
    );
    assert.ok(
      block.includes('initial={{ opacity: 0, y: -10 }}') &&
        block.includes('animate={{ opacity: 1, y: 0 }}') &&
        block.includes('exit={{ opacity: 0, y: -10 }}'),
      'the animation props stay',
    );
    assert.ok(
      block.includes(
        'className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-3"',
      ),
      'the banner classes stay',
    );
  });

  it('the success banner is a status, never an alert', () => {
    const successMarker = page.indexOf('{/* Success Message */}');
    assert.ok(successMarker > 0, 'the success block is rendered');
    const successOpen = page.indexOf('<motion.div', successMarker);
    const successTag = page.slice(successOpen, page.indexOf('>', successOpen) + 1);
    assert.ok(/^<motion\.div\s+role="status"\s+initial=\{\{/.test(successTag), 'role="status" leads the success banner');
    assert.equal(successTag.includes('role="alert"'), false, 'the success banner is not an alert');
    assert.ok(successTag.includes('initial={{ opacity: 0, y: -10 }}'), 'the success animation stays');
  });

  it('the file-wide counts stay', () => {
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /aria-label="Dismiss error message"/g), 1, 'one dismiss error button');
    assert.equal(count(page, /aria-label="Dismiss success message"/g), 1, 'one dismiss success button');
  });
});

describe('/admin/psychometrics error banner: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('psychometrics-error-banner'), false, `${file} gained the banner role`);
    }
  });
});

/**
 * Psychometrics save/compute successes are announced (`/admin/psychometrics`).
 *
 * The page renders a green `<motion.div>` inside an `AnimatePresence` with the
 * `CheckCircle2` icon, the success text and a close button. The matching error
 * banner learned `role="alert"` in PR #414, but the success banner had no live
 * region, so a finished Compute Profiles or Save Scores was visible only and a
 * screen reader got no announcement (WCAG 4.1.3). The banner now carries
 * `role="status"` as its first attribute; the role is implicitly polite, so
 * nothing else is added.
 *
 * This file locks: exactly one success banner whose opening tag starts with
 * `role="status"` before `initial`, the untouched icon, success text, close
 * button (label, handler, focus classes) and animation/class attributes, the
 * error banner staying an alert, the file-wide counts, and that no data path
 * was added.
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

/** The whole success banner, from its `<motion.div` to its closing tag. */
const bannerOf = (text: string) => {
  const marker = text.indexOf('{/* Success Message */}');
  assert.ok(marker > 0, 'the success message block is rendered');
  const open = text.indexOf('<motion.div', marker);
  assert.ok(open > marker, 'the success banner is a motion.div');
  const tagEnd = text.indexOf('>', open) + 1;
  const close = text.indexOf('</motion.div>', tagEnd) + '</motion.div>'.length;
  assert.ok(close > tagEnd, 'the success banner is closed');
  return { tag: text.slice(open, tagEnd), block: text.slice(open, close) };
};

const { tag, block } = bannerOf(page);

describe('/admin/psychometrics: the success banner is a live status', () => {
  it('role="status" is the first attribute, before initial', () => {
    assert.ok(
      /^<motion\.div\s+role="status"\s+initial=\{\{/.test(tag),
      'role="status" leads the banner tag',
    );
    assert.ok(
      tag.indexOf('role="status"') < tag.indexOf('initial={{ opacity: 0, y: -10 }}'),
      'the role comes before the animation',
    );
  });

  it('exactly one banner carries the status role', () => {
    assert.equal(count(page, /role="status"/g), 2, 'the sr-only line and the success banner');
    assert.equal(countLiteral(block, 'role="status"'), 1, 'one role in the banner');
    assert.equal(count(page, /<motion\.div/g), 12, 'the twelve motion.div nodes stay');
    assert.equal(count(page, /role=/g), 4, 'the success status, the error alert, the sr-only status and the score progressbar');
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
      block.includes('<CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />'),
      'the decorative success icon stays',
    );
    assert.ok(
      block.includes('<span className="text-emerald-600 dark:text-emerald-400">{success}</span>'),
      'the success text stays',
    );
    assert.ok(block.includes('aria-label="Dismiss success message"'), 'the close button keeps its name');
    assert.ok(block.includes("onClick={() => dismissBanner('success')}"), 'the close handler stays');
    assert.ok(
      block.includes(
        'className="ml-auto text-emerald-500/70 hover:text-emerald-500 focus-visible:outline-2 focus-visible:outline-primary"',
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
        'className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3"',
      ),
      'the banner classes stay',
    );
  });

  it('the error banner stays an alert, without the status role', () => {
    const errorMarker = page.indexOf('{/* Error Message */}');
    assert.ok(errorMarker > 0, 'the error block is rendered');
    const errorOpen = page.indexOf('<motion.div', errorMarker);
    const errorTag = page.slice(errorOpen, page.indexOf('>', errorOpen) + 1);
    assert.ok(/^<motion\.div\s+role="alert"\s+initial=\{\{/.test(errorTag), 'role="alert" leads the error banner');
    assert.equal(errorTag.includes('role="status"'), false, 'the error banner is not a status');
  });

  it('the file-wide counts stay', () => {
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /aria-label="Dismiss error message"/g), 1, 'one dismiss error button');
    assert.equal(count(page, /aria-label="Dismiss success message"/g), 1, 'one dismiss success button');
  });
});

describe('/admin/psychometrics success banner: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('psychometrics-success-banner'), false, `${file} gained the banner role`);
    }
  });
});

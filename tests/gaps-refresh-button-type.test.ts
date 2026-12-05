/**
 * The `/gaps` Refresh button declares `type="button"`.
 *
 * The learner-card `<motion.button>` **Refresh** (~432) in `src/routes/gaps.tsx`
 * was the last non-Michi button across the app routes and components without a
 * `type`. Today it
 * works because it is not inside a `<form>`, but if it were ever wrapped in one
 * it would become a submit button — and it is inconsistent with the per-review
 * button next to it. This file locks `type="button"` as the first attribute,
 * before the motion props, handler, `disabled`/`aria-busy` and class, and keeps
 * the behaviour, icon, label, class and surrounding controls untouched — plus
 * the file-wide counts and that no server function, RPC schema or migration was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'gaps.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The opening tag of the Refresh `<motion.button>` (anchored on its handler). */
const refreshAt = page.indexOf('onClick={() => fetchGapData(selectedLearnerId)}');
assert.ok(refreshAt > 0, 'the Refresh handler is rendered');
const refreshOpen = page.lastIndexOf('<motion.button', refreshAt);
assert.ok(refreshOpen > 0, 'the Refresh handler has a motion button opening tag');
const refreshClose = page.indexOf('>', page.indexOf('className=', refreshOpen));
const REFRESH = page.slice(refreshOpen, refreshClose + 1);

const ATTRS = [
  'type="button"',
  'whileHover={{ scale: 1.02 }}',
  'whileTap={{ scale: 0.98 }}',
  'onClick={() => fetchGapData(selectedLearnerId)}',
  'disabled={loading}',
  'aria-busy={loading}',
  'className=',
] as const;

describe('/gaps: the Refresh motion button carries type="button"', () => {
  it('starts the opening tag with type="button" before every other attribute', () => {
    assert.match(REFRESH, /^<motion\.button\s+type="button"/, 'type is the first attribute');
    const positions = ATTRS.map((attr) => REFRESH.indexOf(attr));
    for (const [index, attr] of ATTRS.entries()) {
      assert.ok(positions[index] > 0, `${attr} is present`);
      if (index > 0) assert.ok(positions[index - 1] < positions[index], `${ATTRS[index - 1]} comes before ${attr}`);
    }
  });

  it('keeps the exact class, icon, label and busy wiring', () => {
    assert.ok(REFRESH.includes('className="btn btn-primary flex items-center gap-2"'), 'the button class stays');
    assert.ok(
      page.includes(
        "<RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />",
      ),
      'the spinning RefreshCw icon stays',
    );
    assert.ok(page.includes('\n                Refresh\n'), 'the Refresh label stays once');
    assert.equal(count(page, /\n\s+Refresh\n/g), 1, 'the label is rendered once');
    assert.ok(REFRESH.includes('disabled={loading}'), 'the loading guard stays');
    assert.ok(REFRESH.includes('aria-busy={loading}'), 'the busy marker stays');
  });

  it('leaves the per-review button as a plain type="button"', () => {
    const reviewAt = page.indexOf('onClick={() => reviewNow(item)}');
    assert.ok(reviewAt > 0, 'the per-review handler stays');
    const reviewOpen = page.lastIndexOf('<button', reviewAt);
    const reviewTag = page.slice(reviewOpen, page.indexOf('>', page.indexOf('className=', reviewOpen)) + 1);
    assert.match(reviewTag, /^<button\s+type="button"/, 'the per-review button keeps type first');
    assert.ok(reviewTag.includes('aria-label={`Review it now:'), 'the per-review accessible name stays');
  });

  it('adds no new label, role, state or handler to the Refresh button', () => {
    assert.equal(refreshTag(REFRESH).includes('aria-label='), false, 'Refresh gains no aria-label');
    assert.equal(refreshTag(REFRESH).includes('aria-labelledby='), false, 'Refresh gains no aria-labelledby');
    assert.equal(refreshTag(REFRESH).includes('role='), false, 'Refresh gains no role');
    assert.equal(refreshTag(REFRESH).includes('tabIndex'), false, 'Refresh gains no tabIndex');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /type="button"/g), 2, 'the per-review button and Refresh carry a type');
    assert.equal(count(page, /<button/g), 1, 'the one plain button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the one Refresh motion button stays');
    assert.equal(count(page, /type="submit"/g), 0, 'the page has no submit button');
    assert.equal(count(page, /focus-visible/g), 28, 'the focus pairs stay');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-label=/g), 4, 'the four existing labels stay');
    assert.equal(count(page, /disabled=/g), 2, 'the Refresh and per-review guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('type="button"'), false, `${file} gained a button type`);
    }
  });
});

/** The opening tag without its angle brackets, for attribute checks. */
function refreshTag(tag: string) {
  return tag.slice(1, -1);
}

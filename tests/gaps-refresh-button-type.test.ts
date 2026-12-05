/**
 * The Refresh button on `/gaps` is explicitly a plain button.
 *
 * The audit for this cycle (after PR #311) found the `<motion.button>` that
 * refreshes the gap data was the only non-Michi button under `src`
 * without a `type` attribute: every other button already carried
 * `type="button"` or `type="submit"`. Without `type`, a button is a submit
 * button by default, so it would submit the surrounding form if the toolbar
 * were ever wrapped in one. This file locks `type="button"` as the first
 * attribute before the motion props, handler, busy guard and class, keeps the
 * per-review button's type, the exact classes, icon, label and behaviour
 * untouched, the file-wide counts, and confirms no server function, RPC schema
 * or migration was added.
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

/** The opening tag that starts at `open` (skips `=>` arrows inside attributes). */
const openingTag = (open: number) => {
  let i = open;
  while ((i = page.indexOf('>', i)) !== -1) {
    if (page[i - 1] !== '=') return page.slice(open, i + 1);
    i += 1;
  }
  throw new Error('unterminated opening tag');
};

const motionOpen = page.indexOf('<motion.button');
assert.ok(motionOpen > 0, 'the Refresh motion button is rendered');
const refreshTag = openingTag(motionOpen);

const plainOpen = page.indexOf('<button');
assert.ok(plainOpen > 0, 'the per-review plain button is rendered');
const reviewTag = openingTag(plainOpen);

describe('/gaps: the Refresh button declares type="button"', () => {
  it('starts the motion button with type="button"', () => {
    assert.match(refreshTag, /^<motion\.button\s+type="button"/, 'type is the first attribute');
  });

  it('puts type before the motion props, handler, busy guard and class', () => {
    const typeAt = refreshTag.indexOf('type="button"');
    for (const attribute of [
      'whileHover={{ scale: 1.02 }}',
      'whileTap={{ scale: 0.98 }}',
      'onClick={() => fetchGapData(selectedLearnerId)}',
      'disabled={loading}',
      'aria-busy={loading}',
      'className="btn btn-primary flex items-center gap-2"',
    ]) {
      const at = refreshTag.indexOf(attribute);
      assert.ok(at > typeAt, `type comes before ${attribute.split('=')[0]}`);
    }
  });

  it('keeps the handler, busy guard, class, icon and label untouched', () => {
    assert.ok(refreshTag.includes('whileHover={{ scale: 1.02 }}'), 'hover motion stays');
    assert.ok(refreshTag.includes('whileTap={{ scale: 0.98 }}'), 'tap motion stays');
    assert.ok(refreshTag.includes('onClick={() => fetchGapData(selectedLearnerId)}'), 'handler stays');
    assert.ok(refreshTag.includes('disabled={loading}'), 'disabled stays driven by loading');
    assert.ok(refreshTag.includes('aria-busy={loading}'), 'busy marker stays driven by loading');
    assert.ok(refreshTag.includes('className="btn btn-primary flex items-center gap-2"'), 'classes stay');
    assert.ok(
      page.includes(
        "<RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />",
      ),
      'the spinning refresh icon stays hidden',
    );
    assert.ok(page.includes('\n                Refresh\n              </motion.button>'), 'the Refresh label stays');
  });

  it('keeps the per-review button a plain button', () => {
    assert.match(reviewTag, /^<button\s+type="button"/, 'the per-review button keeps its type');
    assert.ok(reviewTag.includes('onClick={() => reviewNow(item)}'), 'the per-review handler stays');
    assert.ok(reviewTag.includes('disabled={!!unsnoozing}'), 'the per-review disabled guard stays');
    assert.ok(reviewTag.includes('aria-label={`Review it now: ${conceptLabel(item.conceptId, item.conceptName)}`}'), 'the per-review label stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /type="button"/g), 2, 'both buttons carry type="button"');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /<button/g), 1, 'the one plain button stays');
    assert.equal(count(page, /<motion\.button/g), 1, 'the one motion button stays');
    assert.equal(count(page, /focus-visible/g), 28, 'the focus pairs stay');
    assert.equal(count(page, /aria-busy/g), 1, 'the Refresh busy marker stays');
    assert.equal(count(page, /aria-label=/g), 4, 'the existing accessible names stay');
    assert.equal(count(page, /disabled=/g), 2, 'both disabled guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('fetchGapData(selectedLearnerId)'), false, `${file} gained the handler`);
    }
  });
});

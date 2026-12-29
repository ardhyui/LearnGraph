/**
 * The mastery bar on the Knowledge Graph panel is exposed as a progressbar.
 *
 * `src/routes/graph.tsx` renders the selected concept's mastery as a visual
 * track (`bg-secondary rounded-full h-3 overflow-hidden`) with a coloured fill
 * `motion.div` (`animate={{ width: ... }}`) and a `{mastery}%` label below it.
 * The track was a plain `<div>`, so screen readers ignored it (WCAG 4.1.2/1.3.1)
 * even though `/profile` and `/admin/states` already use `role="progressbar"`
 * with `aria-valuemin`/`aria-valuemax`/`aria-valuenow` (+ `aria-valuetext`).
 * This file locks `role="progressbar"` plus `aria-valuemin={0}`,
 * `aria-valuemax={100}`, `aria-valuenow={selectedConcept.mastery}`,
 * `aria-label="Learner progress"` and
 * `aria-valuetext={`${selectedConcept.mastery} out of 100`}` on the track, the
 * untouched fill div (no role), the file-wide count of 1, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'graph.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const page = source(PAGE_FILE);

const TRACK_OPEN =
  '<div\n                            role="progressbar"\n                            aria-label="Learner progress"\n                            aria-valuemin={0}\n                            aria-valuemax={100}\n                            aria-valuenow={selectedConcept.mastery}\n                            aria-valuetext={`${selectedConcept.mastery} out of 100`}\n                            className="bg-secondary rounded-full h-3 overflow-hidden"\n                          >';

describe('/graph: the mastery bar is a progressbar', () => {
  it('marks the track with role="progressbar"', () => {
    assert.equal(count(page, /role="progressbar"/g), 1, 'one track is a progressbar');
  });

  it('gives the track valuemin 0, valuemax 100 and valuenow from mastery', () => {
    assert.equal(count(page, /aria-valuemin=\{0\}/g), 1, 'one valuemin marker');
    assert.equal(count(page, /aria-valuemax=\{100\}/g), 1, 'one valuemax marker');
    assert.equal(count(page, /aria-valuenow=\{selectedConcept\.mastery\}/g), 1, 'one valuenow marker');
  });

  it('gives the track a label and a valuetext', () => {
    assert.ok(page.includes('aria-label="Learner progress"'), 'the progress label is present');
    assert.equal(count(page, /aria-valuetext=\{`\$\{selectedConcept\.mastery\} out of 100`\}/g), 1, 'one valuetext marker');
  });

  it('keeps the track markup in the locked order', () => {
    assert.ok(page.includes(TRACK_OPEN), 'the track keeps its ARIA attributes and className');
  });

  it('keeps the fill div free of a role', () => {
    const trackStart = page.indexOf('role="progressbar"');
    assert.ok(trackStart > 0, 'the track is rendered');
    const fillStart = page.indexOf('motion.div', trackStart);
    assert.ok(fillStart > trackStart, 'the fill div follows the track');
    const fillEnd = page.indexOf('/>', fillStart) + '/>'.length;
    const fill = page.slice(fillStart, fillEnd);
    assert.equal(fill.includes('role='), false, 'the fill div carries no role');
  });
});

describe('/graph: file-wide counts and no new data path', () => {
  it('matches the expected counts', () => {
    assert.equal(count(page, /role="progressbar"/g), 1, 'one progressbar');
    assert.equal(count(page, /aria-valuenow=/g), 1, 'one valuenow attribute');
    assert.equal(count(page, /aria-valuetext=/g), 1, 'one valuetext attribute');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('Learner progress'), false, `${file} gained progressbar wiring`);
    }
  });
});
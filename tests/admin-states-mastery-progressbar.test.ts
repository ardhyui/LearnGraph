/**
 * The mastery bar on `/admin/states` is exposed as a progressbar.
 *
 * `src/routes/admin/states.tsx` renders the mastery column as a visual track
 * (`w-24 h-2 bg-muted rounded-full overflow-hidden`) with a coloured fill div
 * (`style={{ width: ... }}`) and a `{state.mastery}%` label beside it. The
 * track was a plain `<div>`, so screen readers ignored it (WCAG 4.1.2/1.3.1)
 * even though `/profile` and `StudyToday` already use `role="progressbar"`
 * with `aria-valuemin`/`aria-valuemax`/`aria-valuenow` (+ `aria-valuetext`).
 * This file locks `role="progressbar"` plus `aria-valuemin={0}`,
 * `aria-valuemax={100}`, `aria-valuenow={state.mastery}`,
 * `aria-label="Mastery"` and `aria-valuetext={`${state.mastery} out of 100`}`
 * on the track, the untouched fill div (no role), the file-wide count of 1,
 * and that no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'states.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const page = source(PAGE_FILE);

const TRACK_OPEN =
  '<div className="w-24 h-2 bg-muted rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.mastery} aria-label="Mastery" aria-valuetext={`${state.mastery} out of 100`}>';

describe('/admin/states: the mastery bar is a progressbar', () => {
  it('marks the track with role="progressbar"', () => {
    assert.equal(count(page, /role="progressbar"/g), 1, 'one track is a progressbar');
  });

  it('gives the track valuemin 0, valuemax 100 and valuenow from mastery', () => {
    assert.equal(count(page, /aria-valuemin=\{0\}/g), 1, 'one valuemin marker');
    assert.equal(count(page, /aria-valuemax=\{100\}/g), 1, 'one valuemax marker');
    assert.equal(count(page, /aria-valuenow=\{state\.mastery\}/g), 1, 'one valuenow marker');
  });

  it('gives the track a label and a valuetext', () => {
    assert.ok(page.includes('aria-label="Mastery"'), 'the Mastery label is present');
    assert.equal(count(page, /aria-valuetext=\{`\$\{state\.mastery\} out of 100`\}/g), 1, 'one valuetext marker');
  });

  it('keeps the track markup in the locked order', () => {
    assert.ok(page.includes(TRACK_OPEN), 'the track keeps its className followed by the ARIA attributes');
  });

  it('keeps the fill div free of a role', () => {
    const trackStart = page.indexOf(TRACK_OPEN);
    assert.ok(trackStart > 0, 'the track is rendered');
    const fillStart = page.indexOf('<div', trackStart + TRACK_OPEN.length);
    assert.ok(fillStart > trackStart, 'the fill div follows the track');
    const fillEnd = page.indexOf('/>', fillStart) + '/>'.length;
    const fill = page.slice(fillStart, fillEnd);
    assert.equal(fill.includes('role='), false, 'the fill div carries no role');
    assert.ok(fill.includes('style={{ width: `${state.mastery}%` }}'), 'the fill width stays');
  });
});

describe('/admin/states: file-wide counts and no new data path', () => {
  it('matches the expected counts', () => {
    assert.equal(count(page, /role="progressbar"/g), 1, 'one progressbar');
    assert.equal(count(page, /aria-valuenow=/g), 1, 'one valuenow attribute');
    assert.equal(count(page, /aria-valuetext=/g), 1, 'one valuetext attribute');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('w-24 h-2 bg-muted rounded-full overflow-hidden'), false, `${file} gained progressbar wiring`);
    }
  });
});
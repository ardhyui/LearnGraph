/**
 * The score bar of `/admin/psychometrics` is exposed as a progressbar.
 *
 * `src/routes/admin/psychometrics.tsx` renders the "Scores: X / Y domains"
 * card of the Score Progress panel with a visual track
 * (`w-48 h-2 bg-muted rounded-full mt-2`) holding a gradient fill div
 * (`style={{ width: ... }}`). The track was a plain `<div>`, so screen
 * readers ignored it (WCAG 4.1.2/1.3.1) even though `/profile`,
 * `/admin/states` and the Knowledge Graph panel already use
 * `role="progressbar"` with `aria-valuemin`/`aria-valuemax`/`aria-valuenow`
 * (+ `aria-label`/`aria-valuetext`). This file locks `role="progressbar"`
 * plus `aria-valuemin={0}`, `aria-valuemax={100}`,
 * `aria-valuenow={(psychometricData.scoreCount / psychometricData.totalDomains) * 100}`,
 * `aria-label="Scores"` and
 * `aria-valuetext={`${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains`}`
 * on the track, the untouched fill div (no role) and gradient, the visible
 * "Scores:" copy, the file-wide count of 1, and that no server function, RPC
 * schema or migration was added.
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

const page = source(PAGE_FILE);

const TRACK_OPEN =
  '<div className="w-48 h-2 bg-muted rounded-full mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={(psychometricData.scoreCount / psychometricData.totalDomains) * 100} aria-label="Scores" aria-valuetext={`${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains`}>';

describe('/admin/psychometrics: the score bar is a progressbar', () => {
  it('marks the track with role="progressbar"', () => {
    assert.equal(count(page, /role="progressbar"/g), 1, 'one track is a progressbar');
  });

  it('gives the track valuemin 0, valuemax 100 and valuenow from the score ratio', () => {
    assert.equal(count(page, /aria-valuemin=\{0\}/g), 1, 'one valuemin marker');
    assert.equal(count(page, /aria-valuemax=\{100\}/g), 1, 'one valuemax marker');
    assert.equal(
      count(page, /aria-valuenow=\{\(psychometricData\.scoreCount \/ psychometricData\.totalDomains\) \* 100\}/g),
      1,
      'one valuenow marker driven by the score ratio',
    );
  });

  it('gives the track a label and a valuetext', () => {
    assert.equal(count(page, /aria-label="Scores"/g), 1, 'one Scores label');
    assert.equal(
      count(page, /aria-valuetext=\{`\$\{psychometricData\.scoreCount\} of \$\{psychometricData\.totalDomains\} domains`\}/g),
      1,
      'one valuetext marker',
    );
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
    assert.ok(
      fill.includes('className="h-full bg-gradient-to-r from-pink-500 to-purple-500 rounded-full transition-all"'),
      'the fill gradient stays',
    );
    assert.ok(
      fill.includes('style={{ width: `${(psychometricData.scoreCount / psychometricData.totalDomains) * 100}%` }}'),
      'the fill width stays',
    );
  });

  it('keeps the visible copy around the track', () => {
    assert.ok(
      page.includes('Scores: {psychometricData.scoreCount} / {psychometricData.totalDomains} domains'),
      'the visible Scores copy stays',
    );
  });
});

describe('/admin/psychometrics: file-wide counts and no new data path', () => {
  it('matches the expected counts', () => {
    assert.equal(count(page, /role="progressbar"/g), 1, 'one progressbar');
    assert.equal(count(page, /aria-valuenow=/g), 1, 'one valuenow attribute');
    assert.equal(count(page, /aria-valuetext=/g), 1, 'one valuetext attribute');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('w-48 h-2 bg-muted rounded-full mt-2'), false, `${file} gained progressbar wiring`);
    }
  });
});

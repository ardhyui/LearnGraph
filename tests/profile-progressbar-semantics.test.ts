/**
 * The four visual progress bars on `/profile` are exposed as progressbars.
 *
 * `src/routes/profile.tsx` renders four track bars (`bg-secondary
 * rounded-full overflow-hidden`) that are plain `<div>`s: the assessment
 * progress bar (~1097), the topics-completed summary bar (~1292), the batch
 * progress bar (~1432) and the read-only domain score bar (~1918). Screen
 * readers ignored them (WCAG 4.1.2/1.3.1) even though `LearningOverview`
 * and `StudyToday` already use `role="progressbar"` with
 * `aria-valuemin`/`aria-valuemax`/`aria-valuenow`. This file locks
 * `role="progressbar"` plus `aria-valuemin={0}`, `aria-valuemax={100}`,
 * `aria-valuenow`, `aria-label` and `aria-valuetext` on all four tracks, the
 * untouched `motion.div` fills (no role), the file-wide count of 4, and that
 * no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const page = source(PAGE_FILE);

describe('/profile: the four visual progress bars are progressbars', () => {
  it('marks all four tracks with role="progressbar"', () => {
    assert.equal(count(page, /role="progressbar"/g), 4, 'four tracks are progressbars');
  });

  it('gives each track a valuemin of 0 and a valuemax of 100', () => {
    assert.equal(count(page, /aria-valuemin=\{0\}/g), 4, 'four valuemin markers');
    assert.equal(count(page, /aria-valuemax=\{100\}/g), 4, 'four valuemax markers');
  });

  it('gives each track a valuenow and a valuetext', () => {
    assert.equal(count(page, /aria-valuenow=/g), 4, 'four valuenow markers');
    assert.equal(count(page, /aria-valuetext=/g), 4, 'four valuetext markers');
  });

  it('gives each track a descriptive label', () => {
    for (const label of ['Assessment progress', 'Topics completed', 'Batch progress', 'Domain score']) {
      assert.ok(page.includes(`aria-label="${label}"`), `${label} label is present`);
    }
  });

});

describe('/profile: file-wide counts and no new data path', () => {
  it('matches the expected counts', () => {
    assert.equal(count(page, /role="progressbar"/g), 4, 'four progressbars');
    assert.equal(count(page, /aria-valuenow=/g), 4, 'four valuenow attributes');
    assert.equal(count(page, /aria-label="Assessment progress"/g), 1, 'assessment label once');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('role="progressbar"'), false, `${file} gained progressbar wiring`);
    }
  });
});
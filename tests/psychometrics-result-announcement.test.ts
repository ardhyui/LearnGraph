/**
 * Finishing the psychometric score save is announced (/admin/psychometrics).
 *
 * The polite status line in the **Score Progress** card used to go quiet
 * after "Computing profiles…"/"Saving scores…": a screen reader user heard
 * the busy phase and then silence, and never learned that saving finished or
 * how many domains are scored (WCAG 4.1.3 Status Messages). The count was
 * only visible in the **Scores: X / Y domains** card, never announced.
 *
 * This file locks the status expression: the busy branches keep their copy,
 * the idle branch announces `${scoreCount} of ${totalDomains} domains scored`
 * from `psychometricData`, guarded by `!error` (because `psychometricData`
 * is not reset on the catch path), and the line still clears when there is
 * no data or a save/compute is still running, so the region never announces
 * something that is not on screen. The line keeps `role="status"`,
 * `aria-live="polite"` and `sr-only`, remains the card's only polite live
 * region, and no state, handler, live region, focus move, server function,
 * RPC schema or migration is added.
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

/** The Score Progress card, from its `<motion.div` to its `</motion.div>`. */
const scoreAnchor = page.indexOf('Scores: {psychometricData.scoreCount}');
assert.ok(scoreAnchor > 0, 'the Score Progress card is rendered');
const cardStart = page.lastIndexOf('<motion.div', scoreAnchor);
const cardEnd = page.indexOf('</motion.div>', scoreAnchor) + '</motion.div>'.length;
const card = page.slice(cardStart, cardEnd);
assert.ok(card.includes('Compute Profiles') && card.includes('Save Scores'), 'the card holds both buttons');

/** The polite status line inside the card, whitespace-flattened. */
const statusStart = card.indexOf('<p role="status" aria-live="polite"');
assert.ok(statusStart > 0, 'the polite status line is present');
const statusEnd = card.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = card.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/admin/psychometrics: the status line announces the finished result', () => {
  it('keeps the sr-only polite status line', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
    assert.equal(count(page, /aria-live="polite"/g), 1, 'one polite live region on the page');
    assert.equal(count(page, /aria-live/g), 1, 'no other live region appears');
  });

  it('keeps the busy branches and announces the count when saving finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{computing ? 'Computing profiles…' : savingScores ? 'Saving scores…' : psychometricData && !error ? `${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains scored` : ''}",
      ),
      'the busy copy stays, then the count is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Computing profiles…/g), 1, 'the computing copy appears once');
    assert.equal(count(page, /Saving scores…/g), 1, 'the saving copy appears once');
  });

  it('takes the count from psychometricData with the !error guard', () => {
    assert.ok(
      statusFlat.includes('psychometricData && !error ?'),
      'the result is only announced when data exists and there is no error',
    );
    assert.ok(
      statusFlat.includes('`${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains scored`'),
      'the announcement uses scoreCount and totalDomains',
    );
  });

  it('stays silent while computing/saving or before any data arrives', () => {
    assert.ok(statusFlat.includes('computing ?'), 'the computing branch takes over while computing');
    assert.ok(statusFlat.includes('savingScores ?'), 'the saving branch takes over while saving');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/admin/psychometrics: the announcement adds no new wiring', () => {
  it('adds no state, handler, live region or focus move', () => {
    assert.equal(count(page, /useState[<(]/g), 10, 'the ten existing states stay');
    assert.equal(count(page, /useCallback\(/g), 1, 'the one existing callback stays');
    assert.equal(count(page, /useRef</g), 1, 'the typed ref stays');
    assert.equal(count(page, /\.focus\(/g), 1, 'the one existing focus move stays');
  });

  it('keeps the flow, the two buttons and the progress copy untouched', () => {
    assert.ok(page.includes('async function handleComputeProfiles() {'), 'the compute flow stays');
    assert.ok(page.includes('async function handleSaveScores() {'), 'the save flow stays');
    assert.ok(page.includes('setSaving(true);'), 'saving still starts');
    assert.ok(page.includes('setSaving(false);'), 'saving still clears');
    assert.ok(page.includes("Scores: {psychometricData.scoreCount} / {psychometricData.totalDomains} domains"), 'the progress copy stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('domains scored'), false, `${file} gained the announcement copy`);
      assert.equal(
        other.includes('psychometrics-result-announcement'),
        false,
        `${file} gained announcement wiring`,
      );
    }
  });
});
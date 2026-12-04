/**
 * The Today panel's "Concepts mastered" bar announces the mastered counts, not
 * a bare percentage.
 *
 * `StudyToday` renders one `role="progressbar"` bar. Screen readers only heard
 * the raw percentage (`aria-valuenow`), even though the line right above the bar
 * already says "3 of 10 concepts mastered". The bar now carries
 * `aria-valuetext` built from the same `masteredLine` helper the profile bars
 * use, so the announced text cannot drift from the visible count.
 *
 * The panel is locked statically: exactly one progress bar with the exact
 * `aria-valuetext` expression after `aria-valuenow` and before the class, all
 * old attributes/classes/widths intact, the visible line still literal with its
 * smoke test id, `masteredLine` used only for the value text, and no new read,
 * RPC or migration.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'StudyToday.tsx');
const HELPER_FILE = join(ROOT, 'src', 'lib', 'profile.ts');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');
const SMOKE_FILE = join(ROOT, 'scripts', 'smoke.mjs');

const source = (file: string) => readFileSync(file, 'utf8');

const component = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const VALUETEXT = "aria-valuetext={progress ? masteredLine(progress) : 'Progress'}";

/** The opening `<div …>` tag of the progress bar, found by its aria-label. */
const barOpenTag = () => {
  const label = 'aria-label="Concepts mastered"';
  const at = component.indexOf(label);
  assert.ok(at > 0, `${label} exists`);
  const open = component.lastIndexOf('<div', at);
  return component.slice(open, component.indexOf('>', at) + 1);
};

const bar = barOpenTag();

describe('today progress bar: one valued bar', () => {
  it('keeps exactly one progress bar and one valuetext', () => {
    assert.equal(count(component, /role="progressbar"/g), 1);
    assert.equal(count(component, /aria-valuetext=/g), 1);
  });

  it('announces the mastered count from the shared helper', () => {
    assert.match(bar, /role="progressbar"/);
    assert.ok(bar.includes(VALUETEXT));
  });

  it('places the valuetext after valuenow and before the class', () => {
    const valuenow = bar.indexOf('aria-valuenow={progress?.percentMastered ?? 0}');
    const valuetext = bar.indexOf(VALUETEXT);
    const className = bar.indexOf('className="mt-3 h-2 overflow-hidden rounded-full bg-primary/10"');
    assert.ok(valuenow > 0, 'aria-valuenow stays');
    assert.ok(valuetext > valuenow, 'valuetext follows valuenow');
    assert.ok(className > valuetext, 'class stays last');
  });
});

describe('today progress bar: existing contract unchanged', () => {
  it('keeps the bar’s label, range, value, class and width', () => {
    for (const attribute of [
      'aria-label="Concepts mastered"',
      'aria-valuemin={0}',
      'aria-valuemax={100}',
      'aria-valuenow={progress?.percentMastered ?? 0}',
      'className="mt-3 h-2 overflow-hidden rounded-full bg-primary/10"',
    ]) {
      assert.ok(bar.includes(attribute), attribute);
    }
    assert.ok(
      component.includes('style={{ width: `${progress?.percentMastered ?? 0}%` }}'),
      'the inner width still follows the percent',
    );
  });

  it('keeps the visible mastered line, the placeholder and the sub-line', () => {
    assert.ok(
      component.includes(
        '<span data-testid="mastered-count">{progress.mastered}</span> of {progress.total} concepts mastered',
      ),
      'the visible count stays a literal the smoke test can read',
    );
    assert.ok(component.includes("'Progress'"), 'the empty placeholder stays');
    assert.ok(
      component.includes('{progress.learning} in progress · {progress.notStarted} not started'),
      'the in-progress sub-line stays',
    );
  });
});

describe('today progress bar: shared helper', () => {
  it('imports masteredLine from lib/profile exactly once', () => {
    assert.equal(count(component, /import \{ masteredLine \} from '@\/lib\/profile';/g), 1);
    assert.ok(source(HELPER_FILE).includes('export function masteredLine'));
  });

  it('uses the helper only for the aria-valuetext', () => {
    assert.equal(count(component, /masteredLine\(/g), 1, 'one call, on the bar');
  });
});

describe('today progress bar: no new data path', () => {
  it('adds no RPC schema or migration markup', () => {
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-valuetext'), false, `${file} gained bar markup`);
    }
  });

  it('keeps the smoke check that compares announced and visible counts', () => {
    const smoke = source(SMOKE_FILE);
    assert.ok(smoke.includes("today.getByRole('progressbar').getAttribute('aria-valuetext')"));
    assert.ok(smoke.includes('/^\\d+ of \\d+ concepts? mastered$/.test(masteredProgressText)'));
    assert.ok(
      smoke.includes('dashboard: the mastered progress bar announces the count to screen readers'),
    );
  });
});

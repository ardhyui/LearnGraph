/**
 * Finishing the "My learning" reload is announced (`LearningOverview`).
 *
 * The polite status line at the bottom of the card used to go quiet after
 * "Retrying…": a screen reader user heard the busy phase and then silence, and
 * never learned that the reload finished or how many concepts were mastered and
 * how many reviews were due (WCAG 4.1.3 Status Messages). The counts were only
 * visible in the card, never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces the mastered/total concepts and the reviews due (from
 * `data.progress.mastered`, `data.progress.total` and `data.reviewsDue`), and the
 * line still clears when there is no result (`data`) or the load failed
 * (`error`), so the region never announces something that is not on screen.
 * The line keeps `role="status"`, `aria-live="polite"` and `sr-only`, and no
 * state, handler, live region, focus move, server function, RPC schema or
 * migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'LearningOverview.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const component = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const STATUS_OPEN = '<p role="status" aria-live="polite" className="sr-only">';
const statusStart = component.lastIndexOf(STATUS_OPEN);
assert.ok(statusStart > 0, 'the sr-only polite status line is rendered');
const statusEnd = component.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = component.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('LearningOverview: the status line announces the finished result', () => {
  it('keeps the one sr-only polite status line at the end of the section', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
  });

  it('keeps the busy branch and announces the counts when the load finishes', () => {
    assert.ok(
      statusFlat.includes(
        "{retrying ? 'Retrying…' : data && !error ? `${data.progress.mastered} of ${data.progress.total} concepts mastered, ${data.reviewsDue} reviews due` : ''}",
      ),
      'the busy copy stays, then the counts are announced, otherwise the line clears',
    );
    assert.equal(count(component, /Retrying…/g), 1, 'the retry copy appears once');
  });

  it('takes the counts from data.progress and data.reviewsDue', () => {
    assert.ok(statusFlat.includes('`${data.progress.mastered} of '), 'the announcement starts with the mastered count');
    assert.ok(statusFlat.includes('${data.progress.total} concepts mastered'), 'the announcement includes the total count');
    assert.ok(statusFlat.includes('${data.reviewsDue} reviews due`'), 'the announcement ends with the reviews due');
  });

  it('stays silent without a result or when the load failed', () => {
    assert.ok(statusFlat.includes('data && !error'), 'the counts are only announced for a result that is not an error');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('LearningOverview: counts and wiring stay locked', () => {
  it('keeps the role and live-region counts', () => {
    assert.equal(count(component, /role="status"/g), 3, 'the three status lines stay');
    assert.equal(count(component, /aria-live="polite"/g), 2, 'the two polite live regions stay');
    assert.equal(count(component, /className="sr-only"/g), 1, 'one exact sr-only class');
  });

  it('adds no state, handler, focus move or data path', () => {
    assert.equal(count(component, /useState/g), 6, 'import plus five useState calls');
    assert.equal(count(component, /useRef/g), 6, 'import plus five useRef calls');
    assert.equal(count(component, /\.focus\(/g), 3, 'three focus calls');
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(component), false, 'no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('Retrying…'), false, `${file} gained the status copy`);
    }
  });
});
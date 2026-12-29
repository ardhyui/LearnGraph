/**
 * Keyboard focus moves after retrying the "My learning" card
 * (`src/components/LearningOverview.tsx`, My Profile).
 *
 * The **Try again** button inside the error alert used to disappear from the
 * DOM together with the error paragraph when `retry()` succeeded, so focus
 * fell back to `<body>` (WCAG 2.4.3). Now `load()` reports whether it
 * succeeded and `retry()` moves focus to the card heading (`headingRef`) on
 * success, or to the still-present error paragraph (`errorRef`) on failure so
 * the error stays announced. This file locks those refs, the boolean `load`,
 * the `retry` focus branches, the exact heading/alert markup, the untouched
 * Try again button and surrounding card, the file-wide counts, and that no
 * server function, RPC schema or migration was added.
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

const retryStart = component.indexOf('const retry = async () => {');
assert.ok(retryStart > 0, 'the retry handler is present');
const retryEnd = component.indexOf('useEffect(() => {', retryStart);
assert.ok(retryEnd > retryStart, 'the retry handler ends before the reload effect');
const RETRY = component.slice(retryStart, retryEnd);

const loadStart = component.indexOf('const load = useCallback(async () => {');
assert.ok(loadStart > 0, 'the load callback is present');
const LOAD = component.slice(loadStart, retryStart);

const closeStart = component.indexOf('const closeEditor = () => {');
const closeEnd = component.indexOf('const saved = async', closeStart);
assert.ok(closeStart > 0 && closeEnd > closeStart, 'the editor closer is present');
const CLOSE_EDITOR = component.slice(closeStart, closeEnd);

const savedStart = closeEnd;
const savedEnd = component.indexOf('const current =', savedStart);
assert.ok(savedEnd > savedStart, 'the saved handler is present');
const SAVED = component.slice(savedStart, savedEnd);

describe('LearningOverview: retry moves focus after the reload', () => {
  it('declares headingRef and errorRef right after changeRef', () => {
    assert.ok(
      component.includes(
        'const changeRef = useRef<HTMLButtonElement>(null);\n  const headingRef = useRef<HTMLHeadingElement>(null);\n  const errorRef = useRef<HTMLParagraphElement>(null);',
      ),
      'both focus refs follow changeRef',
    );
  });

  it('makes load return true only on success and false on every other path', () => {
    assert.equal(LOAD.includes('setData({'), true, 'load still stores the data');
    assert.ok(LOAD.includes('if (!db || !isReady) return false;'), 'the initial guard returns false');
    assert.equal(count(LOAD, /if \(seq !== requestSeq\.current\) return false;/g), 2, 'both stale-request guards return false');
    assert.ok(LOAD.includes('return true;'), 'success is reported');
    assert.ok(LOAD.indexOf('setData({') < LOAD.indexOf('return true;'), 'true comes after storing the data');
    assert.ok(LOAD.includes('return false;'), 'the catch path reports failure');
    assert.ok(
      LOAD.indexOf("setError('Could not load your progress.');") < LOAD.lastIndexOf('return false;'),
      'the failure return follows the error copy',
    );
  });

  it('moves focus to the heading on success and to the error on failure', () => {
    assert.ok(RETRY.includes('ok = await load();'), 'retry keeps the load result');
    assert.ok(RETRY.includes('finally'), 'cleanup still runs in finally');
    assert.ok(RETRY.includes('setRetrying(false);'), 'the busy flag still clears');
    assert.ok(RETRY.includes('if (ok) {'), 'success is branched on');
    assert.ok(
      RETRY.includes('requestAnimationFrame(() => headingRef.current?.focus());'),
      'success focuses the card heading',
    );
    assert.ok(
      RETRY.includes('} else {\n      requestAnimationFrame(() => errorRef.current?.focus());\n    }'),
      'failure focuses the error paragraph',
    );
    assert.ok(
      RETRY.indexOf('setRetrying(false);') < RETRY.indexOf('requestAnimationFrame'),
      'focus moves after the busy flag clears',
    );
  });

  it('adds no animation frame to load or saved and keeps closeEditor focus', () => {
    assert.equal(LOAD.includes('requestAnimationFrame'), false, 'load schedules no focus');
    assert.equal(SAVED.includes('requestAnimationFrame'), false, 'saved schedules no focus itself');
    assert.ok(CLOSE_EDITOR.includes('requestAnimationFrame(() => changeRef.current?.focus());'), 'closeEditor keeps its focus return');
  });
});

describe('LearningOverview: heading and error paragraph take programmatic focus', () => {
  it('makes the card heading focusable with its exact markup', () => {
    assert.ok(
      component.includes(
        '<h2 id="my-learning-heading" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-foreground focus:outline-none">',
      ),
      'the heading keeps its id and text classes and gains the ref, tabIndex and outline reset',
    );
    assert.ok(component.includes('My learning'), 'the heading text stays');
  });

  it('makes the error paragraph focusable with its exact markup', () => {
    assert.ok(
      component.includes(
        '<p ref={errorRef} role="alert" tabIndex={-1} className="mt-4 text-sm text-red-600 dark:text-red-400 focus:outline-none">',
      ),
      'the alert keeps its role and colors and gains the ref, tabIndex and outline reset',
    );
  });

  it('keeps the Try again button untouched', () => {
    const labelIdx = component.indexOf('Try again');
    const open = component.lastIndexOf('<button', labelIdx);
    const close = component.indexOf('</button>', labelIdx) + '</button>'.length;
    const RETRY_BUTTON = component.slice(open, close);
    assert.match(RETRY_BUTTON, /^<button\s+type="button"/, 'the button keeps type first');
    assert.ok(RETRY_BUTTON.includes('onClick={() => void retry()}'), 'the handler stays');
    assert.ok(RETRY_BUTTON.includes('disabled={retrying}'), 'disabled stays');
    assert.ok(RETRY_BUTTON.includes('aria-busy={retrying}'), 'aria-busy stays');
    assert.ok(
      RETRY_BUTTON.includes('className="font-medium underline focus-visible:outline-2 focus-visible:outline-primary"'),
      'the classes stay',
    );
  });
});

describe('LearningOverview: surrounding card and flows stay locked', () => {
  it('keeps the reload effect, notice, loading line and alert', () => {
    assert.ok(component.includes('useEffect(() => {\n    void load();\n  }, [load]);'), 'the reload effect still calls load');
    assert.ok(component.includes("setError('Could not load your progress.');"), 'the error copy stays');
    assert.ok(component.includes('Loading your progress…'), 'the loading line stays');
    assert.ok(component.includes("{retrying ? 'Retrying…' : data && !error ? `${data.progress.mastered} of ${data.progress.total} concepts mastered, ${data.reviewsDue} reviews due` : ''}"), 'the retry status copy stays');
    assert.ok(component.includes('<DownloadMyData learnerId={learnerId} />'), 'downloads stay');
    assert.ok(component.includes('<FocusEditor'), 'the subject editor stays');
  });

  it('adds no new roles, buttons, live regions or labels', () => {
    assert.equal(count(component, /role="alert"/g), 1, 'one alert');
    assert.equal(count(component, /aria-live/g), 2, 'two live regions');
    assert.equal(count(component, /aria-busy=/g), 1, 'only Try again reports busy');
    assert.equal(count(component, /aria-label=/g), 3, 'the three existing labels stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(component, /useRef/g), 6, 'import plus five refs');
    assert.equal(count(component, /headingRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(component, /errorRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(component, /requestAnimationFrame/g), 3, 'two retry branches and closeEditor');
    assert.equal(count(component, /\.focus\(/g), 3, 'heading, error and change focus calls');
    assert.equal(count(component, /tabIndex=\{-1\}/g), 2, 'heading and error paragraph');
    assert.equal(count(component, /focus:outline-none/g), 4, 'two old controls plus heading and error');
    assert.equal(count(component, /focus-visible/g), 7, 'existing focus styles stay');
    assert.equal(count(component, /<h2/g), 1, 'one heading');
    assert.equal(count(component, /<button/g), 2, 'two buttons');
    assert.equal(count(component, /type="button"/g), 2, 'both plain buttons');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(component), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('headingRef'), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('errorRef'), false, `${file} gained focus wiring`);
    }
  });
});

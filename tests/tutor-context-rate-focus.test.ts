/**
 * Keyboard focus moves to the thank-you line after rating an answer
 * (`src/components/TutorContext.tsx`, "Ask an AI tutor" on `/learn/$conceptId`).
 *
 * The rating buttons (**Answer {i + 1}** and **About the same**) vanish from
 * the DOM when `rate` succeeds — `setRated(...)` swaps the whole rating group
 * for a thank-you paragraph — so the focused button was removed and focus fell
 * back to `<body>` (WCAG 2.4.3), and the paragraph could not receive focus at
 * all (no ref/`tabIndex`). Now the paragraph is programmatically focusable and
 * `rate` moves focus to it on success (one `requestAnimationFrame` after the
 * state swap, before the `catch`), while the failure path moves no focus. This
 * file locks the ref declaration after `textRef`, the success-only focus
 * scheduling, the exact paragraph markup, the untouched rating buttons, group
 * and message template, the panel structure, the file-wide counts, and that no
 * server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'TutorContext.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const tutor = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const askStart = tutor.indexOf('const ask = async () => {');
assert.ok(askStart > 0, 'the ask handler is present');
const rateStart = tutor.indexOf("const rate = async (preferred: 'context' | 'plain' | 'same') => {");
assert.ok(rateStart > askStart, 'the rate handler follows ask');
const prepareStart = tutor.indexOf('const prepare = async', rateStart);
assert.ok(prepareStart > rateStart, 'the rate handler ends before prepare');
const copyStart = tutor.indexOf('const copy = async', prepareStart);
assert.ok(copyStart > prepareStart, 'the prepare handler ends before copy');

const ASK = tutor.slice(askStart, rateStart);
const RATE = tutor.slice(rateStart, prepareStart);
const PREPARE = tutor.slice(prepareStart, copyStart);
const COPY = tutor.slice(copyStart, tutor.indexOf('return (', copyStart));
assert.ok(COPY.length > 0, 'the copy handler ends before the render');

const FOCUS_FRAME = 'requestAnimationFrame(() => ratedRef.current?.focus());';

/** The opening tag of the element whose content starts at `anchor`. */
const openingTagBefore = (anchor: string, tag: string) => {
  const anchorIdx = tutor.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = tutor.lastIndexOf(`<${tag}`, anchorIdx);
  assert.ok(open >= 0, `the anchor has a <${tag}> opening tag`);
  assert.equal(tutor.slice(open, anchorIdx).includes(`</${tag}>`), false, `the anchor is inside its <${tag}>`);
  const close = tutor.indexOf('>', open);
  return tutor.slice(open, close + 1);
};

const RATED_PARAGRAPH = openingTagBefore('{rated}', 'p');
const RATED_CLASS = 'text-xs text-emerald-700 dark:text-emerald-400 focus:outline-none';

describe('TutorContext: rating moves focus to the thank-you line', () => {
  it('declares ratedRef right after textRef', () => {
    assert.ok(
      tutor.includes(
        'const textRef = useRef<HTMLTextAreaElement>(null);\n  const ratedRef = useRef<HTMLParagraphElement>(null);',
      ),
      'ratedRef follows the textRef declaration',
    );
  });

  it('schedules exactly one frame to ratedRef after setRated closes and before the catch', () => {
    assert.equal(count(RATE, /requestAnimationFrame/g), 1, 'rate schedules focus exactly once');
    assert.ok(RATE.includes(FOCUS_FRAME), 'the frame focuses ratedRef');
    assert.ok(
      RATE.includes(`      );\n      ${FOCUS_FRAME}\n    } catch (err) {`),
      'the frame sits after the closed setRated call and immediately before the catch',
    );
    const setRatedAt = RATE.indexOf('setRated(');
    const frameAt = RATE.indexOf(FOCUS_FRAME);
    const catchAt = RATE.indexOf('} catch (err) {');
    assert.ok(setRatedAt > 0, 'setRated is present');
    assert.ok(setRatedAt < frameAt, 'the frame follows setRated');
    assert.ok(frameAt < catchAt, 'the frame precedes the catch');
  });

  it('moves no focus on the failure path', () => {
    const CATCH = RATE.slice(RATE.indexOf('} catch (err) {'));
    assert.equal(count(CATCH, /requestAnimationFrame|\.focus\(\)/g), 0, 'the catch path schedules and calls no focus');
    assert.ok(
      CATCH.includes("setChatError(err instanceof Error ? err.message : 'Could not save your rating.');"),
      'the failure path still reports the error',
    );
  });

  it('keeps the rating request, message template and handlers untouched', () => {
    assert.ok(
      RATE.includes('await rateTutorComparison({ data: { learnerId, conceptId, preferred } });'),
      'the rating request stays',
    );
    assert.ok(
      RATE.includes("? 'Thanks — noted that both helped about the same.'"),
      'the same-branch copy stays',
    );
    assert.ok(
      RATE.includes('`Thanks — you preferred the answer that ${preferred === \'context\' ? \'knew\' : \'did not know\'} your progress.`'),
      'the preference copy stays',
    );
    assert.equal(count(RATE, /if \(/g), 0, 'no guard was added to rate');
    assert.equal(count(RATE, /useState|useRef/g), 0, 'rate adds no state or ref');
    assert.ok(tutor.includes('onClick={() => void rate(a.kind)}'), 'the Answer button keeps its handler');
    assert.ok(tutor.includes("onClick={() => void rate('same')}"), 'About the same keeps its handler');
  });

  it('adds no frame to ask or copy and keeps prepare focusing the brief', () => {
    assert.equal(ASK.includes('requestAnimationFrame'), false, 'ask schedules no focus');
    assert.equal(COPY.includes('requestAnimationFrame'), false, 'copy schedules no focus');
    assert.equal(count(PREPARE, /requestAnimationFrame/g), 1, 'prepare still schedules exactly one frame');
    assert.ok(
      PREPARE.includes('requestAnimationFrame(() => textRef.current?.focus());'),
      'prepare still focuses the brief',
    );
    assert.equal(count(tutor, /requestAnimationFrame/g), 2, 'only prepare and rate schedule focus');
  });
});

describe('TutorContext: the thank-you paragraph takes programmatic focus', () => {
  it('carries ref first, role, tabIndex and the outline reset at the end of its classes', () => {
    assert.ok(RATED_PARAGRAPH.startsWith('<p\n'), 'the paragraph opening tag is attribute-only');
    assert.ok(RATED_PARAGRAPH.includes('ref={ratedRef}'), 'the paragraph takes the rated ref');
    assert.ok(RATED_PARAGRAPH.includes('role="status"'), 'the paragraph stays a status');
    assert.ok(RATED_PARAGRAPH.includes('tabIndex={-1}'), 'the paragraph is programmatically focusable');
    assert.ok(
      RATED_PARAGRAPH.includes(`className="${RATED_CLASS}"`),
      'the paragraph keeps its classes and ends with the outline reset',
    );
    assert.ok(RATED_CLASS.endsWith('focus:outline-none'), 'the focus class is last');
    const refAt = RATED_PARAGRAPH.indexOf('ref={ratedRef}');
    const roleAt = RATED_PARAGRAPH.indexOf('role="status"');
    const tabAt = RATED_PARAGRAPH.indexOf('tabIndex={-1}');
    const classAt = RATED_PARAGRAPH.indexOf('className=');
    assert.ok(refAt < roleAt, 'ref comes before role');
    assert.ok(roleAt < tabAt, 'role comes before tabIndex');
    assert.ok(tabAt < classAt, 'tabIndex comes before the class');
  });

  it('keeps the rating group, its buttons and the answer block around the swap', () => {
    assert.ok(
      tutor.includes('role="group" aria-label="Which answer helped more?"'),
      'the rating group keeps its name',
    );
    assert.equal(count(tutor, /Which helped more\?/g), 1, 'the group prompt stays once');
    const RATING_CLASS =
      'rounded-lg border border-border px-2 py-1 font-medium hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary';
    assert.equal(count(tutor, new RegExp(RATING_CLASS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 2, 'both rating buttons keep their exact classes');
    assert.ok(tutor.includes('Answer {i + 1}'), 'the Answer label stays');
    assert.ok(tutor.includes('About the same'), 'the About the same label stays');
    assert.ok(
      tutor.includes('chat.answers.length > 1 &&\n              (rated ? ('),
      'the swap still replaces the group with the paragraph',
    );
    assert.ok(
      tutor.includes('<div className="mt-3 space-y-3" aria-live="polite">'),
      'the answer block stays a polite live region',
    );
    assert.ok(tutor.includes('data-testid="tutor-answer"'), 'the answers keep their test id');
  });
});

describe('TutorContext: the surrounding panel and file-wide counts stay locked', () => {
  it('keeps the section shell, live regions and alerts', () => {
    assert.ok(
      tutor.includes(
        '<section aria-labelledby={ids.heading} className="glass-card mt-6 p-4 sm:p-5" data-testid="tutor-context">',
      ),
      'the section shell stays',
    );
    assert.ok(tutor.includes('data-testid="tutor-chat"'), 'the chat block keeps its test id');
    assert.equal(count(tutor, /aria-live=/g), 4, 'the four live regions stay');
    assert.equal(count(tutor, /role="status"/g), 4, 'the four status roles stay');
    assert.equal(count(tutor, /role="alert"/g), 2, 'the form and chat errors stay');
    assert.equal(count(tutor, /className="sr-only"/g), 2, 'the two hidden statuses stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(tutor, /requestAnimationFrame/g), 2, 'prepare and rate each schedule one frame');
    assert.equal(count(tutor, /useRef/g), 3, 'textRef, ratedRef and one more stay');
    assert.equal(count(tutor, /ratedRef/g), 3, 'declaration, frame and paragraph attribute');
    assert.equal(count(tutor, /textRef/g), 4, 'declaration, frame, select and textarea attribute');
    assert.equal(count(tutor, /tabIndex={-1}/g), 1, 'only the thank-you paragraph is tabbable-out-of-flow');
    assert.equal(count(tutor, /focus:outline-none/g), 4, 'the three inputs plus the thank-you paragraph');
    assert.equal(count(tutor, /<button/g), 5, 'five literal buttons');
    assert.equal(count(tutor, /focus-visible/g), 16, 'the focus pairs and rings stay');
    assert.equal(count(tutor, /aria-busy=/g), 2, 'Prepare and Ask Claude report busy');
    assert.equal(count(tutor, /type="button"/g), 4, 'copy, ask and both rating buttons stay plain buttons');
    assert.equal(count(tutor, /type="submit"/g), 1, 'Prepare stays a submit button');
    assert.equal(count(tutor, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tutor), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_FRAME), false, `${file} gained the rating focus wiring`);
    }
  });
});

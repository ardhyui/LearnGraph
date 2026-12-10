/**
 * The psychometric score draft can be cleared in one click (`/data-entry`).
 *
 * After the per-domain score inputs gained labels, an admin who had typed
 * several of the up to 39 scores could only empty them one by one. The
 * summary line above the **Add Learner** submit now pairs the unchanged
 * "N score(s) set" count with a small **Clear scores** button that resets the
 * in-form draft (`setPsychometricScores({})`). It never writes to the server:
 * it only clears the draft before the form is submitted.
 *
 * This file locks the button's `type` first, its exact handler, label and
 * class (ending with the focus pair), its placement inside the
 * `> 0` score condition next to the unchanged count text, the untouched score
 * inputs, the file-wide counts and the absence of a new data path, live
 * region or confirmation step.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const CLEAR_CLASS = `rounded px-1.5 py-0.5 font-medium text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_PAIR}`;
const CONDITION = '{Object.keys(psychometricScores).length > 0 && (';
const CLEAR_HANDLER = 'onClick={() => setPsychometricScores({})}';

/** The whole `<button>...</button>` element around the Clear scores handler. */
const buttonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return page.slice(open, close + '</button>'.length);
};

const CLEAR = buttonAt(CLEAR_HANDLER);

describe('/data-entry: Clear scores empties the psychometric draft', () => {
  it('declares type="button" as the first attribute before handler and class', () => {
    assert.match(CLEAR, /^<button\s+type="button"/, 'the button starts with type="button"');
    const typeAt = CLEAR.indexOf('type="button"');
    assert.ok(typeAt < CLEAR.indexOf('onClick='), 'type comes before the handler');
    assert.ok(typeAt < CLEAR.indexOf('className='), 'type comes before the class');
    assert.equal(count(CLEAR, /type=/g), 1, 'only one type attribute');
  });

  it('calls only setPsychometricScores({}) with the exact literal class', () => {
    assert.equal(CLEAR.includes(CLEAR_HANDLER), true, 'the handler resets the draft');
    assert.equal(CLEAR.includes(`className="${CLEAR_CLASS}"`), true, 'the exact classes stay');
    assert.ok(CLEAR_CLASS.endsWith(FOCUS_PAIR), 'the focus pair ends the class');
    assert.equal(count(CLEAR, /focus-visible/g), 2, 'both focus classes are present');
    assert.equal(count(CLEAR, /onClick=/g), 1, 'one handler only');
  });

  it('keeps the Clear scores label exactly once', () => {
    assert.equal(count(CLEAR, />\s*Clear scores\s*</g), 1, 'the visible label appears once');
    assert.equal(count(page, /Clear scores/g), 1, 'the label is not duplicated on the page');
  });
});

describe('/data-entry: the button sits next to the unchanged count', () => {
  it('is rendered only when at least one score is set', () => {
    const conditionAt = page.indexOf(CONDITION);
    const buttonAt = page.indexOf(CLEAR_HANDLER);
    assert.ok(conditionAt >= 0, 'the score condition stays');
    assert.ok(buttonAt > conditionAt, 'the button is inside the score condition');
    const blockEnd = page.indexOf(')}', buttonAt);
    assert.ok(blockEnd > buttonAt, 'the condition closes after the button');
    assert.equal(page.slice(conditionAt, buttonAt).includes(CONDITION), true, 'the condition opens before the summary');
  });

  it('keeps the count text and wraps count plus button in one flex row', () => {
    const conditionAt = page.indexOf(CONDITION);
    const block = page.slice(conditionAt, page.indexOf(')}', page.indexOf(CLEAR_HANDLER)) + 2);
    assert.ok(block.includes('<div className="mt-2 flex flex-wrap items-center gap-2 text-xs">'), 'one flex row wraps the summary');
    assert.ok(block.includes('<span className="text-emerald-500">'), 'the count keeps its colour class on a span');
    assert.equal(count(page, /\{Object\.keys\(psychometricScores\)\.length\} score\(s\) set/g), 1, 'the count text stays once');
    assert.ok(block.includes('{Object.keys(psychometricScores).length} score(s) set'), 'the count text is unchanged');
  });

  it('adds no confirmation, busy or extra labelling to the button', () => {
    for (const attr of ['aria-busy', 'aria-label', 'aria-live', 'role=', 'disabled=', 'title=']) {
      assert.equal(CLEAR.includes(attr), false, `the button has no ${attr}`);
    }
    assert.equal(/window\.confirm|confirm\(/.test(CLEAR), false, 'no confirmation step is added');
    assert.equal(count(page, /aria-busy=/g), 4, 'no busy state is added to the page');
    assert.equal(count(page, /aria-live/g), 5, 'no live region is added');
  });
});

describe('/data-entry: score inputs and the rest of the form stay', () => {
  it('keeps the per-domain inputs untouched', () => {
    assert.ok(page.includes('id={`data-entry-psychometric-${domain.id}`}'), 'the input id stays');
    assert.ok(page.includes('htmlFor={`data-entry-psychometric-${domain.id}`}'), 'the label pairing stays');
    assert.ok(page.includes("value={psychometricScores[domain.id]?.score ?? ''}"), 'the value binding stays');
    assert.ok(page.includes('updatePsychometricScore(domain.id, parseInt(val) || 0);'), 'typed scores still update');
    assert.ok(page.includes('delete newScores[domain.id];'), 'emptying a field still deletes just that score');
    assert.equal(count(page, /htmlFor=/g), 27, 'label pairings are unchanged');
    assert.equal(count(page, /\bid=/g), 38, 'the input ids, their descriptions, the accordion panel id, the mastery scale hints and the prerequisite hint paragraphs');
  });

  it('keeps the category accordion and the Add Learner submit', () => {
    assert.ok(page.includes('onClick={() => toggleCategory(category)}'), 'the category header still toggles');
    assert.ok(page.includes('aria-expanded={expandedCategories.includes(category)}'), 'expansion is still announced');
    assert.ok(page.includes('<AnimatePresence>'), 'the collapse animation stays');
    assert.ok(page.includes('<form onSubmit={handleAddLearner}'), 'the learner form still submits');
    assert.ok(page.includes('{learnerInputMode === \'json\' ? \'Submit JSON\' : \'Add Learner\'}'), 'the learner submit label stays');
  });
});

describe('/data-entry: file-wide button counts and no new data path', () => {
  it('accounts for the one new button', () => {
    assert.equal(count(page, /focus-visible/g), 44, '28 before plus the two focus classes, the graph link pair and the mastery focus line');
    assert.equal(count(page, /<button/g), 10, 'the nine buttons plus Clear scores');
    assert.equal(count(page, /type="button"/g), 11, 'ten before plus Clear scores');
    assert.equal(count(page, /type="submit"/g), 4, 'the four submits stay');
    assert.equal(count(page, /<motion\.button/g), 5, 'the five motion buttons stay');
    assert.equal(count(page, /disabled=/g), 4, 'the four submit guards stay');
  });

  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('Clear scores'), false, `${file} gained the draft reset`);
    }
  });
});

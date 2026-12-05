/**
 * A draft-only **Clear scores** shortcut empties the psychometric score draft
 * on `/data-entry` (`src/routes/data-entry.tsx`).
 *
 * After the per-domain labels of PR #308, an admin who filled several of the 39
 * score inputs had to empty every field one by one before **Add Learner**. The
 * summary row above the submit now shows the unchanged count and one plain
 * button that calls `setPsychometricScores({})`, so only the unsaved draft is
 * cleared; stored data and the submit payload path stay untouched.
 *
 * This file locks the button's type-first order, its exact handler, label and
 * literal class with the focus pair at the end, that it renders only while at
 * least one score is set, the unchanged count text and state, and that no
 * confirmation, busy/announcement, server function, RPC schema or migration is
 * added.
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
const CONDITION = '{Object.keys(psychometricScores).length > 0 && (';
const CLEAR_CLASS =
  'rounded px-1.5 py-0.5 font-medium text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary';

const conditionAt = page.indexOf(CONDITION);
assert.ok(conditionAt > 0, 'the score summary is guarded by the score count');

/** The summary block from its condition to the matching `)}` after `</div>`. */
const blockStart = conditionAt;
const blockDivEnd = page.indexOf('</div>', blockStart);
const blockEnd = page.indexOf(')}', blockDivEnd) + ')}'.length;
const block = page.slice(blockStart, blockEnd);

const buttonStart = block.indexOf('<button');
assert.ok(buttonStart > 0, 'the summary renders a button');
const buttonEnd = block.indexOf('</button>', buttonStart);
assert.ok(buttonEnd > buttonStart, 'the summary button is closed');
const button = block.slice(buttonStart, buttonEnd + '</button>'.length);

describe('/data-entry: Clear scores empties only the psychometric draft', () => {
  it('declares type first and calls only setPsychometricScores({})', () => {
    assert.match(button, /^<button\s+type="button"/, 'the button starts with type="button"');
    assert.ok(button.includes('onClick={() => setPsychometricScores({})}'), 'the handler clears the draft state');
    assert.equal(count(button, /onClick=/g), 1, 'one synchronous handler');
    assert.equal(count(page, /setPsychometricScores\(\{\}\)/g), 2, 'the draft clears on the button and after a successful submit');
  });

  it('keeps the exact label and literal classes ending with the focus pair', () => {
    assert.ok(button.includes('\n                                Clear scores\n'), 'the label is exactly Clear scores');
    assert.equal(count(page, /Clear scores/g), 1, 'the label appears once');
    assert.ok(button.includes(`className="${CLEAR_CLASS}"`), 'the literal class string is exact');
    assert.ok(CLEAR_CLASS.endsWith(FOCUS_PAIR), 'the focus pair ends the class string');
    assert.equal(count(button, /focus-visible/g), 2, 'both focus classes are present');
    assert.ok(button.indexOf('className=') > button.indexOf('onClick='), 'the handler precedes the class');
  });

  it('renders only while at least one score is set', () => {
    assert.ok(block.startsWith(CONDITION), 'the block still uses the score-count condition');
    assert.equal(page.split(CONDITION).length - 1, 1, 'one summary block');
    assert.equal(count(page, /<button\s+type="button"\s+onClick=\{\(\) => setPsychometricScores/g), 1, 'the button exists once, inside that block');
    assert.ok(block.includes(button), 'the button sits inside the guarded summary');
  });

  it('keeps the count text and the draft state', () => {
    assert.ok(
      block.includes('{Object.keys(psychometricScores).length} score(s) set'),
      'the visible count text is unchanged',
    );
    assert.ok(
      page.includes(
        'const [psychometricScores, setPsychometricScores] = useState<Record<string, { score: number; confidence: number }>>({})',
      ),
      'the draft state stays',
    );
  });

  it('adds no confirmation, busy or announcement wiring', () => {
    assert.equal(count(button, /confirm/i), 0, 'no window.confirm');
    assert.equal(count(page, /window\.confirm/g), 0, 'the page has no confirmation dialog');
    assert.equal(count(button, /aria-busy/g), 0, 'no aria-busy on the synchronous button');
    assert.equal(count(button, /aria-label=/g), 0, 'no aria-label replaces the visible text');
    assert.equal(count(button, /role=/g), 0, 'no role added');
    assert.equal(count(button, /disabled=/g), 0, 'no disabled guard added');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, 'no data path added');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('Clear scores'), false, `${file} gained the draft shortcut`);
      assert.equal(other.includes('setPsychometricScores({})'), false, `${file} gained the draft handler`);
    }
  });
});

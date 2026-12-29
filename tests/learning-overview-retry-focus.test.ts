/**
 * Keyboard focus is visible on the "Try again" button of the "My learning"
 * card (`src/components/LearningOverview.tsx`, My Profile).
 *
 * The button inside the `role="alert"` error banner is a literal-class button
 * with no `:focus-visible` style — and `src/styles.css` has no global rule —
 * so a keyboard user tabbing to it after a failed load saw no focus
 * indicator. The other focusable controls in the same file (the
 * "Change subjects" / "Choose subjects" toggle and the next-step link)
 * already use `focus-visible:ring-2 focus-visible:ring-primary`.
 *
 * This file locks the exact class string of the button now ending with the
 * two focus classes (old classes kept and not reordered), its `type="button"`
 * staying the first attribute before the handler, the `className` →
 * `disabled` → `aria-busy` attribute order, the untouched handler, label and
 * busy wiring, the error alert, notice and loading line, both already-focused
 * controls, the file-wide counts, and that no server function, RPC schema or
 * migration was added.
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

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The **Try again** button inside the error alert, from its label. */
const RETRY_LABEL = 'Try again';
const retryLabelIdx = component.indexOf(RETRY_LABEL);
assert.ok(retryLabelIdx > 0, 'the Try again button is rendered');
const buttonOpen = component.lastIndexOf('<button', retryLabelIdx);
const buttonClose = component.indexOf('</button>', retryLabelIdx) + '</button>'.length;
const RETRY = component.slice(buttonOpen, buttonClose);

/** The already-focused subject toggle, found from its conditional label. */
const CHANGE_LABEL = "{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}";
const changeLabelIdx = component.indexOf(CHANGE_LABEL);
assert.ok(changeLabelIdx > 0, 'the subject toggle is rendered');
const changeOpen = component.lastIndexOf('<button', changeLabelIdx);
const changeClose = component.indexOf('</button>', changeLabelIdx) + '</button>'.length;
const CHANGE = component.slice(changeOpen, changeClose);

const CHANGE_CLASS = 'inline-flex min-h-10 items-center gap-1 font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const NEXT_CLASS =
  'inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

describe('LearningOverview: the Try again button shows keyboard focus', () => {
  it('ends its exact class string with the focus pair exactly once', () => {
    assert.equal(
      RETRY.includes('className="font-medium underline focus-visible:outline-2 focus-visible:outline-primary"'),
      true,
      'the classes stay and end with the focus pair',
    );
    assert.equal(count(RETRY, /focus-visible/g), 2, 'the button has both focus classes');
    assert.equal(count(component, new RegExp(`font-medium underline ${FOCUS_PAIR.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g')), 1, 'the locked class appears once');
  });

  it('keeps type="button" first, before the handler and the class', () => {
    assert.match(RETRY, /^<button\s+type="button"/, 'the button starts with its type');
    const typeAt = RETRY.indexOf('type="button"');
    assert.ok(typeAt < RETRY.indexOf('onClick='), 'type sits before the handler');
    assert.ok(typeAt < RETRY.indexOf('className='), 'type sits before the class');
  });

  it('keeps the className → disabled → aria-busy order and the busy wiring', () => {
    assert.ok(RETRY.includes('onClick={() => void retry()}'), 'the handler stays the guarded retry');
    assert.ok(RETRY.includes('disabled={retrying}'), 'disabled stays driven by retrying');
    assert.ok(RETRY.includes('aria-busy={retrying}'), 'aria-busy stays driven by retrying');
    assert.ok(
      RETRY.indexOf('className=') < RETRY.indexOf('disabled={retrying}'),
      'disabled sits after the class',
    );
    assert.ok(
      RETRY.indexOf('disabled={retrying}') < RETRY.indexOf('aria-busy={retrying}'),
      'aria-busy sits right after disabled',
    );
    assert.ok(RETRY.includes(RETRY_LABEL), 'the label stays intact');
    assert.equal(count(RETRY, /aria-busy=/g), 1, 'no busy marker was added');
  });

  it('adds no type, tabIndex, live region or pressed state', () => {
    assert.equal(count(component, /type="submit"/g), 0, 'no submit type appears');
    assert.equal(count(component, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.doesNotMatch(RETRY, /tabIndex|tabindex/, 'the button gains no programmatic focus');
  });
});

describe('LearningOverview: the surrounding structure stays locked', () => {
  it('keeps the error alert, the loading line and the two status lines', () => {
    assert.ok(component.includes('<p ref={errorRef} role="alert"'), 'the error alert stays');
    assert.ok(component.includes("setError('Could not load your progress.');"), 'the error copy stays');
    assert.ok(component.includes('Loading your progress…'), 'the loading line stays');
    assert.equal(count(component, /role="status"/g), 3, 'the three status lines stay');
    assert.equal(count(component, /aria-live="polite"/g), 2, 'the two polite live regions stay');
    assert.equal(count(component, /role="alert"/g), 1, 'only the error alert stays');
    assert.ok(component.includes("{retrying ? 'Retrying…' : data && !error ? `${data.progress.mastered} of ${data.progress.total} concepts mastered, ${data.reviewsDue} reviews due` : ''}"), 'the retry status copy stays');
  });

  it('keeps the already-focused subject toggle untouched', () => {
    assert.ok(CHANGE.includes(`className="${CHANGE_CLASS}"`), 'the toggle keeps its exact focus classes');
    assert.equal(count(CHANGE, /focus-visible/g), 2, 'the toggle keeps both focus classes');
    assert.ok(CHANGE.includes('ref={changeRef}'), 'the toggle keeps its ref');
    assert.ok(CHANGE.includes('aria-expanded={editing}'), 'the toggle keeps its expanded state');
    assert.ok(CHANGE.includes('onClick={() => (editing ? closeEditor() : setEditing(true))}'), 'the toggle keeps its handler');
    assert.ok(component.includes(CHANGE_LABEL), 'the conditional labels stay');
  });

  it('keeps the already-focused next-step link untouched', () => {
    assert.ok(component.includes(`className="${NEXT_CLASS}"`), 'the next link keeps its exact focus classes');
    assert.equal(count(component, /focus-visible:ring-offset-2/g), 1, 'the link keeps its ring offset');
  });

  it('keeps the editor, downloads and test ids', () => {
    assert.ok(component.includes('<FocusEditor'), 'the subject editor stays');
    assert.ok(component.includes('<DownloadMyData learnerId={learnerId} />'), 'the downloads stay');
    assert.ok(component.includes('data-testid="my-learning"'), 'the section keeps its test id');
    assert.ok(component.includes('data-testid="profile-focus"'), 'the focus line keeps its test id');
    assert.ok(component.includes('data-testid="profile-mastered"'), 'the mastered line keeps its test id');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(component, /focus-visible/g), 7, 'the five old focus classes plus the new pair');
    assert.equal(count(component, /<button/g), 2, 'the subject toggle and Try again');
    assert.equal(count(component, /type="button"/g), 2, 'both buttons stay plain buttons');
    assert.equal(count(component, /aria-busy=/g), 1, 'only Try again reports busy');
    assert.equal(count(component, /disabled=/g), 1, 'only Try again stays guarded');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(component), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained focus styles`);
    }
  });
});

/**
 * The account-deletion explainer is tied to both confirmation inputs
 * (`DeleteAccount`).
 *
 * `src/components/DeleteAccount.tsx` already declared `hint: useId()` in its
 * `ids` object but never used it. The paragraph right under the **Your
 * account** heading — "Deleting your account removes your sign-in and
 * everything in this workspace: learners, concepts, progress, quiz results,
 * lessons and the activity log. This cannot be undone." — had no `id`, and
 * the two confirmation inputs (**Your password** and **Type DELETE to
 * confirm**) were named only by their labels. A screen-reader user tabbing
 * straight into either field heard the label but not what deleting the
 * account means (WCAG 1.3.1/3.3.2).
 *
 * This file locks the paragraph now carrying `id={ids.hint}` as its first
 * attribute, both inputs carrying `aria-describedby={ids.hint}` right after
 * their own `id` followed by the `aria-invalid` line marking them while the
 * error shows, the untouched copy, privacy link, labels, autocomplete,
 * values and handlers, the buttons and their busy/error wiring, the file-wide
 * counts, and that no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DELETE_FILE = join(ROOT, 'src', 'components', 'DeleteAccount.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const account = source(DELETE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HINT_OPEN = '<p id={ids.hint} className="mt-1 text-sm text-muted-foreground">';
const hintStart = account.indexOf(HINT_OPEN);
assert.ok(hintStart > 0, 'the account-deletion explainer is rendered');
const hintEnd = account.indexOf('</p>', hintStart) + '</p>'.length;
const hint = account.slice(hintStart, hintEnd);

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const DESCRIBED_BY = 'aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}';
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';
const PASSWORD_TAG =
  `<input\n              id={ids.password}\n              ref={passwordRef}\n              ${DESCRIBED_BY}\n              ${INVALID_LINE}\n              type="password"\n              autoComplete="current-password"\n              value={password}\n              onChange={(e) => setPassword(e.target.value)}\n              className="${INPUT_CLASS}"`;
const CONFIRM_TAG =
  `<input\n              id={ids.confirm}\n              ${DESCRIBED_BY}\n              ${INVALID_LINE}\n              value={confirmText}\n              onChange={(e) => setConfirmText(e.target.value)}\n              autoComplete="off"\n              className="${INPUT_CLASS}"`;

/** The opening `<section>` tag of the panel. */
const sectionTag = (() => {
  const open = account.indexOf('<section');
  assert.ok(open > 0, 'the panel section is rendered');
  return account.slice(open, account.indexOf('>', open) + 1);
})();

describe('DeleteAccount: the explainer paragraph describes both confirmation inputs', () => {
  it('gives the explainer paragraph the existing ids.hint id as its first attribute', () => {
    assert.ok(account.includes(HINT_OPEN), 'the paragraph starts with id={ids.hint} and keeps its classes');
    assert.equal(count(account, /ids\.hint/g), 5, 'the paragraph id plus two references with both branches');
    assert.equal(count(account, /hint: useId\(\)/g), 1, 'the existing ids.hint declaration stays');
    assert.match(hint, /^<p id=\{ids\.hint\} className="[^"]*">/, 'the id is the first attribute after <p');
    assert.equal(count(hint, / id=/g), 1, 'the paragraph has exactly one id');
  });

  it('keeps the explainer copy and privacy link untouched', () => {
    assert.ok(
      hint.includes('Deleting your account removes your sign-in and everything in this workspace: learners, concepts, progress,'),
      'the scope sentence stays',
    );
    assert.ok(
      hint.includes('quiz results, lessons and the activity log. This cannot be undone.'),
      'the warning sentence stays',
    );
    assert.ok(
      hint.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'the privacy link keeps its destination, label and classes',
    );
    assert.equal(count(hint, /How your data is handled/g), 1, 'the link label stays once');
  });

  it('ties both inputs to the explainer right after their own id', () => {
    assert.ok(account.includes(PASSWORD_TAG), 'the password input keeps aria-describedby after id');
    assert.ok(account.includes(CONFIRM_TAG), 'the confirm input keeps aria-describedby after id');

    for (const [name, tag] of [
      ['password', PASSWORD_TAG],
      ['confirm', CONFIRM_TAG],
    ]) {
      assert.equal(count(tag, /aria-describedby=\{error \?/g), 1, `the ${name} input points at the hint once`);
      assert.ok(tag.includes(DESCRIBED_BY), `the ${name} input keeps the conditional hint expression`);
      assert.ok(
        tag.indexOf('id={ids.') < tag.indexOf('aria-describedby='),
        `the ${name} input puts aria-describedby after its id`,
      );
    }
  });

  it('keeps both labels, autocomplete and values untouched', () => {
    assert.ok(account.includes('htmlFor={ids.password}'), 'the password label stays bound');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'the confirm label stays bound');
    assert.ok(PASSWORD_TAG.includes('autoComplete="current-password"'), 'the password autocomplete stays');
    assert.ok(PASSWORD_TAG.includes('value={password}'), 'the password value stays');
    assert.ok(PASSWORD_TAG.includes('onChange={(e) => setPassword(e.target.value)}'), 'the password handler stays');
    assert.ok(CONFIRM_TAG.includes('autoComplete="off"'), 'the confirm autocomplete stays');
    assert.ok(CONFIRM_TAG.includes('value={confirmText}'), 'the confirm value stays');
    assert.ok(CONFIRM_TAG.includes('onChange={(e) => setConfirmText(e.target.value)}'), 'the confirm handler stays');
    assert.equal(count(account, /<label /g), 2, 'the two labels stay');
  });
});

describe('DeleteAccount: buttons, error and status wiring stay locked', () => {
  it('keeps the three buttons and the submit busy marker', () => {
    assert.equal(count(account, /<button/g), 3, 'trigger, submit and cancel stay');
    assert.equal(count(account, /type="button"/g), 2, 'trigger and cancel stay plain buttons');
    assert.equal(count(account, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(account, /aria-busy=\{busy\}/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /disabled=\{busy\}/g), 2, 'the submit and the cancel stay guarded');
    assert.ok(account.includes("Delete my account and all data"), 'the submit label stays');
    assert.ok(account.includes('Keep my account'), 'the cancel label stays');
    assert.ok(account.includes('Delete my account…'), 'the closed-state trigger stays');
  });

  it('keeps the error line and busy status', () => {
    assert.ok(
      account.includes('<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">'),
      'the error line keeps its role and classes and now wears the association id',
    );
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy line stays a sr-only polite status',
    );
    assert.equal(count(account, /aria-live=/g), 1, 'the busy line stays the only live region');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line stays');
    // The alert is referenced from the inputs by id; the invalid line marks the fields.
    assert.equal(count(account, /aria-invalid=\{error \? true : undefined\}/g), 2, 'both inputs are marked invalid while the error shows');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is introduced');
  });

  it('keeps the section shell and the unused-id fix free of new hooks', () => {
    assert.ok(
      sectionTag.includes('aria-labelledby={ids.heading}'),
      'the section keeps its own labelledby',
    );
    assert.equal(count(account, /useId/g), 5, 'the import plus the four existing ids stay');
    assert.equal(count(account, /id=\{ids\./g), 4, 'heading, hint and both inputs');
    assert.equal(count(account, / id=/g), 5, 'four ids plus the static error id');
    assert.equal(count(account, /<form /g), 1, 'the single confirm form stays');
    assert.equal(count(account, /<input/g), 2, 'the two text fields stay');
    assert.equal(count(account, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });
});

describe('DeleteAccount: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('ids.hint'), false, `${file} gained the hint wiring`);
      assert.equal(other.includes('Deleting your account removes'), false, `${file} gained the explainer copy`);
    }
  });
});

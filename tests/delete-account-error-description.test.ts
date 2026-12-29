/**
 * The account-deletion error is tied to both confirmation inputs
 * (`DeleteAccount`).
 *
 * `src/components/DeleteAccount.tsx` renders a visible `role="alert"`
 * paragraph below the two confirmation fields. Before this change it had no
 * `id`, so when `submit` rejected (for example "Type DELETE to confirm.",
 * "Enter your password." or a server error) a screen-reader user who returned
 * to a field heard the label and the explainer but not the error sitting right
 * under it (WCAG 3.3.1/3.3.3). The paragraph now carries
 * `id="delete-account-error"`, and both inputs reference it conditionally
 * through `aria-describedby` — the hint is always announced, the error follows
 * while it is present.
 *
 * This file locks the error id as the paragraph's first attribute, the exact
 * conditional `aria-describedby` expression on both inputs right after their
 * own `id` followed by the `aria-invalid` line marking them while the error
 * shows, the untouched hint paragraph, labels, autocomplete, values and
 * handlers, the buttons and their busy wiring, the file-wide counts, and that
 * no server function, RPC schema or migration was added.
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

const ERROR_OPEN = '<p id="delete-account-error" role="alert" className="text-sm text-red-600 dark:text-red-400">';
const DESCRIBED_BY = 'aria-describedby={error ? `${ids.hint} delete-account-error` : ids.hint}';

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';
const PASSWORD_TAG =
  `<input\n              id={ids.password}\n              ref={passwordRef}\n              ${DESCRIBED_BY}\n              ${INVALID_LINE}\n              type="password"\n              autoComplete="current-password"\n              value={password}\n              onChange={(e) => setPassword(e.target.value)}\n              className="${INPUT_CLASS}"`;
const CONFIRM_TAG =
  `<input\n              id={ids.confirm}\n              ${DESCRIBED_BY}\n              ${INVALID_LINE}\n              value={confirmText}\n              onChange={(e) => setConfirmText(e.target.value)}\n              autoComplete="off"\n              className="${INPUT_CLASS}"`;

/** The error paragraph, from its opening `<p>` to its closing `</p>`. */
const errorStart = account.indexOf(ERROR_OPEN);
assert.ok(errorStart > 0, 'the account-deletion error line is rendered');
const errorEnd = account.indexOf('</p>', errorStart) + '</p>'.length;
const error = account.slice(errorStart, errorEnd);

describe('DeleteAccount: the error line describes both confirmation inputs while present', () => {
  it('gives the error paragraph the static id as its first attribute', () => {
    assert.match(error, /^<p id="delete-account-error" role="alert" className="[^"]*">/, 'the id comes first');
    assert.equal(count(error, / id="/g), 1, 'the paragraph has exactly one static id');
    assert.equal(count(account, /delete-account-error/g), 3, 'one id and two input references');
    assert.ok(error.includes('{error}'), 'the paragraph still renders the error text');
  });

  it('keeps the hint paragraph from the previous cycle untouched', () => {
    assert.ok(
      account.includes('<p id={ids.hint} className="mt-1 text-sm text-muted-foreground">'),
      'the explainer still carries ids.hint as its first attribute',
    );
    assert.ok(
      account.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'the privacy link keeps its destination and classes',
    );
    assert.equal(count(account, /ids\.hint/g), 5, 'the explainer id plus two conditional references (both branches each)');
  });

  it('ties both inputs to the explainer and the error right after their own id', () => {
    assert.ok(account.includes(PASSWORD_TAG), 'the password input keeps its id, describedby and attributes');
    assert.ok(account.includes(CONFIRM_TAG), 'the confirm input keeps its id, describedby and attributes');

    for (const [name, tag] of [
      ['password', PASSWORD_TAG],
      ['confirm', CONFIRM_TAG],
    ]) {
      assert.equal(count(tag, /aria-describedby=\{error \?/g), 1, `the ${name} input describes itself conditionally`);
      assert.ok(tag.includes(DESCRIBED_BY), `the ${name} input keeps the exact expression`);
      assert.ok(tag.indexOf('id={ids.') < tag.indexOf('aria-describedby='), `the ${name} input puts it after its id`);
    }
    assert.equal(
      count(account, /aria-describedby=\{error \? `\$\{ids\.hint\} delete-account-error` : ids\.hint\}/g),
      2,
      'both inputs share the same conditional expression',
    );
    assert.equal(count(account, /undefined/g), 2, 'only the two aria-invalid lines mention undefined');
  });

  it('keeps both labels, autocomplete, values and handlers untouched', () => {
    assert.ok(account.includes('htmlFor={ids.password}'), 'the password label stays bound');
    assert.ok(account.includes('htmlFor={ids.confirm}'), 'the confirm label stays bound');
    assert.ok(PASSWORD_TAG.includes('autoComplete="current-password"'), 'the password autocomplete stays');
    assert.ok(PASSWORD_TAG.includes('value={password}'), 'the password value stays');
    assert.ok(PASSWORD_TAG.includes('onChange={(e) => setPassword(e.target.value)}'), 'the password handler stays');
    assert.ok(CONFIRM_TAG.includes('autoComplete="off"'), 'the confirm autocomplete stays');
    assert.ok(CONFIRM_TAG.includes('value={confirmText}'), 'the confirm value stays');
    assert.ok(CONFIRM_TAG.includes('onChange={(e) => setConfirmText(e.target.value)}'), 'the confirm handler stays');
  });
});

describe('DeleteAccount: buttons, busy status and shell stay locked', () => {
  it('keeps the three buttons and their busy wiring', () => {
    assert.equal(count(account, /<button/g), 3, 'trigger, submit and cancel stay');
    assert.equal(count(account, /type="button"/g), 2, 'trigger and cancel stay plain buttons');
    assert.equal(count(account, /type="submit"/g), 1, 'the submit stays a submit');
    assert.equal(count(account, /aria-busy=\{busy\}/g), 1, 'only the submit reports busy');
    assert.equal(count(account, /disabled=\{busy\}/g), 2, 'the submit and the cancel stay guarded');
    assert.ok(account.includes('Delete my account and all data'), 'the submit label stays');
    assert.ok(account.includes('Keep my account'), 'the cancel label stays');
    assert.ok(account.includes('Delete my account…'), 'the closed-state trigger stays');
  });

  it('keeps the busy line and marks both fields invalid without aria-errormessage', () => {
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the busy line stays a sr-only polite status',
    );
    assert.equal(count(account, /aria-live=/g), 1, 'one live region stays');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line stays');
    // The alert is referenced from the inputs by id; the invalid line marks the fields.
    assert.equal(count(account, /aria-invalid=\{error \? true : undefined\}/g), 2, 'both inputs are marked invalid while the error shows');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is introduced');
    assert.equal(count(account, /aria-labelledby=/g), 1, 'only the existing section label stays');
    assert.equal(count(account, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('keeps the submit flow, local-owner guard and section shell', () => {
    assert.ok(account.includes('const submit = async (e: FormEvent) => {'), 'submit stays');
    assert.ok(account.includes('if (busy) return;'), 'the busy guard stays');
    assert.ok(account.includes("return setError(`Type ${CONFIRM_WORD} to confirm.`);"), 'the confirm guard stays');
    assert.ok(account.includes("return setError('Enter your password.');"), 'the password guard stays');
    assert.ok(account.includes('await authClient.deleteUser({ password })'), 'the deletion call stays');
    assert.ok(account.includes("window.location.assign('/sign-in?deleted=1');"), 'the reload after success stays');
    assert.ok(account.includes("if (!user || user.id === LOCAL_OWNER_ID) return null;"), 'the local-owner guard stays');
    assert.ok(
      account.includes(
        '<section aria-labelledby={ids.heading} className="mt-10 rounded-xl border border-red-500/30 p-4 sm:p-6" data-testid="delete-account">',
      ),
      'the section shell stays',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /aria-describedby=/g), 2, 'one conditional reference per input');
    assert.equal(count(account, / id="/g), 1, 'only the error id is static');
    assert.equal(count(account, / id=/g), 5, 'heading, hint, two inputs and the error id');
    assert.equal(count(account, /id=\{ids\./g), 4, 'heading, hint and both inputs');
    assert.equal(count(account, /useId/g), 5, 'the import plus four ids stay');
    assert.equal(count(account, /<form /g), 1, 'the single confirm form stays');
    assert.equal(count(account, /<input/g), 2, 'the two text fields stay');
    assert.equal(count(account, /<label /g), 2, 'the two labels stay');
  });
});

describe('DeleteAccount: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('delete-account-error'), false, `${file} gained the error association`);
      assert.equal(other.includes('Deleting your account removes'), false, `${file} gained the explainer copy`);
    }
  });
});

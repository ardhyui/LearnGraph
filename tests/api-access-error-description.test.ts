/**
 * The creation error of "Connect an AI assistant" is described with the Key
 * name input (`src/components/ApiAccess.tsx`, used on `/profile`).
 *
 * When **Create a read-only key** fails, the panel shows a `role="alert"`
 * paragraph under the form, but the **Key name** input only referenced the
 * static hint. A screen reader that returns to the input therefore heard the
 * visible error only once, not as the field's description (WCAG 3.3.1/3.3.3).
 * This file locks the error paragraph's id as its first attribute, the input's
 * conditional `aria-describedby` that keeps the hint and appends the error
 * while it is visible, the untouched copy/label/handlers/classes, the rest of
 * the panel, the file-wide counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'ApiAccess.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const account = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const HINT_ID = 'api-access-hint';
const ERROR_ID = 'api-access-error';
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const DESCRIPTION = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Key name input's opening tag, from `<input` to its closing `>`. */
const nameStart = account.indexOf('<input\n            id={ids.name}');
assert.ok(nameStart > 0, 'the Key name input is rendered');
const nameEnd = account.indexOf('/>', nameStart) + '/>'.length;
const nameInput = account.slice(nameStart, nameEnd);

describe('ApiAccess: the visible error is the Key name input description', () => {
  it('gives the error paragraph its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(account, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(account, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.equal(count(account, /role="alert"/g), 1, 'the single error alert stays');
    assert.equal(count(account, / id="/g), 2, 'the hint and error ids are the static id attributes');
  });

  it('keeps role, classes and the error text untouched', () => {
    assert.ok(account.includes('{error}'), 'the visible error text stays');
    assert.equal(count(account, /text-red-600 dark:text-red-400/g), 1, 'the error classes stay once');
  });

  it('adds the error to aria-describedby only while it is present', () => {
    assert.equal(countLiteral(account, DESCRIPTION), 1, 'one conditional description expression');
    assert.equal(count(account, /aria-describedby/g), 1, 'the input keeps the only description attribute');
    assert.equal(countLiteral(account, HINT_ID), 3, 'the hint id plus both branches of the description');
    assert.equal(countLiteral(account, ERROR_ID), 2, 'the error id plus its description reference');
    assert.ok(nameInput.includes(DESCRIPTION), 'the input carries the conditional description');
    assert.equal(nameInput.includes('undefined'), false, 'no undefined leaks into the description');
    assert.ok(
      nameInput.indexOf(DESCRIPTION) > nameInput.indexOf('id={ids.name}'),
      'the description follows the input id',
    );
    assert.ok(
      nameInput.indexOf(DESCRIPTION) < nameInput.indexOf('value={name}'),
      'the description stays before the controlled value',
    );
  });

  it('does not add a new label, invalid state, live region or id helper', () => {
    assert.equal(nameInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(nameInput.includes('aria-invalid'), false, 'no invalid state is introduced');
    assert.equal(nameInput.includes('role='), false, 'no role is added to the input');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is introduced');
    assert.equal(count(account, /aria-live/g), 2, 'only the two busy statuses stay live');
    assert.equal(count(account, /useId/g), 4, 'no id helper is added');
  });
});

describe('ApiAccess: the hint and the rest of the panel stay locked', () => {
  it('keeps the hint paragraph and the privacy link', () => {
    assert.ok(
      account.includes(`<p id="${HINT_ID}" className="mt-1 text-sm text-muted-foreground">`),
      'the hint paragraph keeps its id',
    );
    assert.ok(account.includes('A key lets an assistant or tool you trust'), 'the explanation copy stays');
    assert.ok(
      account.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'the privacy link and its focus pair stay',
    );
    assert.ok(account.includes('How your data is handled'), 'the privacy link copy stays');
  });

  it('keeps the heading, label, form and Create button', () => {
    assert.ok(account.includes('id={ids.heading}'), 'the section heading keeps its id');
    assert.ok(
      account.includes('<label htmlFor={ids.name} className="block text-sm font-medium text-foreground">'),
      'the Key name label keeps its htmlFor',
    );
    assert.ok(
      account.includes('<form onSubmit={create} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the create form stays',
    );
    assert.ok(account.includes('type="submit"') && account.includes('Create a read-only key'), 'the submit button stays');
  });

  it('keeps the new-key block, Copy button and named key list', () => {
    assert.ok(account.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(account.includes('Your new key — copy it now, it is not shown again'), 'the new-key label stays');
    assert.ok(account.includes("onClick={() => void copy()}"), 'the copy handler stays');
    assert.ok(account.includes("{copied ? 'Copied' : 'Copy'}"), 'the Copy/Copied label stays');
    assert.ok(account.includes('aria-label="Your API keys"'), 'the key list keeps its name');
    assert.ok(account.includes("onClick={() => void revoke(k)}"), 'the revoke handler stays');
    assert.ok(account.includes('Revoke<span className="sr-only"> {k.name}</span>'), 'each Revoke keeps its hidden name');
  });

  it('keeps both busy statuses and the handlers', () => {
    assert.ok(account.includes("{busy ? 'Creating your key…' : ''}"), 'the creating status stays');
    assert.ok(account.includes("{revoking ? 'Revoking the key…' : ''}"), 'the revoking status stays');
    assert.ok(account.includes('await createMyApiKey({ data: { name } })'), 'the create call stays');
    assert.ok(account.includes('await revokeMyApiKey({ data: { id: key.id } })'), 'the revoke call stays');
    assert.ok(account.includes('await navigator.clipboard.writeText(secret);'), 'the clipboard write stays');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(account, / id="/g), 2, 'the hint and error static ids');
    assert.equal(count(account, / id=/g), 5, 'two static ids plus three bound ids');
    assert.equal(count(account, /id=\{ids\./g), 3, 'heading, name and secret ids');
    assert.equal(count(account, /<input/g), 2, 'the name and secret inputs');
    assert.equal(count(account, /<button/g), 3, 'create, copy and revoke');
    assert.equal(count(account, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(account, /type="button"/g), 2, 'two plain buttons');
    assert.equal(count(account, /aria-busy/g), 2, 'create and revoke report busy');
    assert.equal(count(account, /disabled=/g), 2, 'create and revoke stay guarded');
    assert.equal(count(account, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(account, /role="status"/g), 2, 'the two busy statuses stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(ERROR_ID), false, `${file} gained the api access error reference`);
    }
  });
});

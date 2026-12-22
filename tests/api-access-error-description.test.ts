/**
 * The "Connect an AI assistant" error line is announced with the **Key name**
 * input (`src/components/ApiAccess.tsx`, used on `/profile`).
 *
 * When creating a key fails (empty or too long name, server error), the panel
 * shows a `role="alert"` paragraph under the form. A screen reader user who
 * returns to the name field only heard the panel hint, not the visible error
 * (WCAG 3.3.1/3.3.3). The error paragraph now carries a static
 * `id="api-access-error"` as its first attribute, and the input's
 * `aria-describedby` conditionally appends that id after the always-present
 * `api-access-hint`.
 *
 * This file locks the id, the conditional description and its attribute
 * order, the untouched hint/privacy link/label/form/secret block/key list/
 * statuses/handlers, the file-wide counts, and that no data path was added.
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
const DESCRIBED_BY = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Key name input's opening tag, from `<input` to its closing `>`. */
const nameStart = account.indexOf('<input\n            id={ids.name}');
assert.ok(nameStart > 0, 'the Key name input is rendered');
const nameEnd = account.indexOf('/>', nameStart) + '/>'.length;
const nameInput = account.slice(nameStart, nameEnd);

describe('ApiAccess: the error line is described by the Key name input', () => {
  it('puts id="api-access-error" as the error paragraph first attribute, exactly once', () => {
    assert.equal(countLiteral(account, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(account, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.ok(account.includes('role="alert"'), 'the paragraph keeps its alert role');
    assert.equal(count(account, /role="alert"/g), 1, 'there is still one alert line');
  });

  it('appends the error id to aria-describedby only when an error exists', () => {
    assert.equal(countLiteral(account, DESCRIBED_BY), 1, 'one conditional description on the Key name input');
    assert.equal(countLiteral(nameInput, 'aria-describedby'), 1, 'the input has exactly one description');
    assert.ok(
      nameInput.includes(`'${HINT_ID} ${ERROR_ID}'`),
      'the error branch keeps the hint first and appends the error id',
    );
    assert.ok(nameInput.includes(`: '${HINT_ID}'}`), 'the default branch keeps only the hint');
    assert.equal(countLiteral(nameInput, DESCRIBED_BY), 1, 'the describedby expression keeps its two real branches');
    assert.equal(count(account, /aria-errormessage/g), 0, 'no aria-errormessage is introduced');
  });

  it('keeps the description between the id and the controlled value', () => {
    assert.ok(nameInput.includes('id={ids.name}'), 'the input keeps its id');
    assert.ok(
      nameInput.indexOf('id={ids.name}') < nameInput.indexOf(DESCRIBED_BY),
      'the reference follows the id',
    );
    assert.ok(
      nameInput.indexOf(DESCRIBED_BY) < nameInput.indexOf('value={name}'),
      'the reference stays before the controlled value',
    );
  });

  it('keeps the static ids unique and the error id only on the alert', () => {
    assert.equal(count(account, / id="/g), 2, 'the hint paragraph plus the error paragraph');
    assert.equal(count(account, /api-access-hint/g), 3, 'one hint id and the two conditional branches');
    assert.equal(count(account, /api-access-error/g), 2, 'one error id and one conditional reference');
  });
});

describe('ApiAccess: the hint, label and form stay untouched', () => {
  it('keeps the hint paragraph, its copy and the privacy link', () => {
    assert.ok(
      account.includes(`<p id="${HINT_ID}" className="mt-1 text-sm text-muted-foreground">`),
      'the hint paragraph keeps its id as the first attribute',
    );
    assert.ok(account.includes('A key lets an assistant or tool you trust'), 'the permission sentence stays');
    assert.ok(account.includes('<strong>read</strong>'), 'the read emphasis stays');
    assert.ok(
      account.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'the privacy link and its focus classes stay',
    );
    assert.ok(account.includes('How your data is handled'), 'the privacy link copy stays');
  });

  it('keeps the heading, label, input attributes and submit button', () => {
    assert.ok(account.includes('id={ids.heading}'), 'the heading id stays');
    assert.ok(account.includes('aria-labelledby={ids.heading}'), 'the section keeps its heading reference');
    assert.ok(
      account.includes(
        '<label htmlFor={ids.name} className="block text-sm font-medium text-foreground">\n            Key name',
      ),
      'the Key name label and its htmlFor stay',
    );
    assert.ok(nameInput.includes('value={name}'), 'the controlled value stays');
    assert.ok(nameInput.includes('maxLength={100}'), 'the length cap stays');
    assert.ok(nameInput.includes('onChange={(e) => setName(e.target.value)}'), 'the change handler stays');
    assert.ok(nameInput.includes('placeholder="e.g. My study assistant"'), 'the placeholder stays');
    assert.ok(
      nameInput.includes(
        'className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"',
      ),
      'the input classes stay',
    );
    assert.ok(
      account.includes('<form onSubmit={create} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the create form stays',
    );
    assert.ok(account.includes('type="submit"') && account.includes('Create a read-only key'), 'the submit button stays');
  });
});

describe('ApiAccess: the rest of the panel and the flows stay locked', () => {
  it('keeps the secret block, the Copy button and the key list', () => {
    assert.ok(account.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(account.includes('Your new key — copy it now, it is not shown again'), 'the new-key label stays');
    assert.ok(account.includes('onClick={() => void copy()}'), 'the copy handler stays');
    assert.ok(account.includes("{copied ? 'Copied' : 'Copy'}"), 'the Copy/Copied label stays');
    assert.ok(account.includes('aria-label="Your API keys"'), 'the key list keeps its name');
    assert.ok(account.includes('onClick={() => void revoke(k)}'), 'the revoke handler stays');
    assert.ok(account.includes('Revoke<span'), 'the Revoke label stays');
  });

  it('keeps both live regions and the create/revoke guards', () => {
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">\n          {busy ? \'Creating your key…\' : \'\'}'),
      'the create status line stays',
    );
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">\n        {revoking ? \'Revoking the key…\' : \'\'}'),
      'the revoke status line stays',
    );
    assert.ok(account.includes('disabled={busy}') && account.includes('aria-busy={busy}'), 'create keeps its busy guard');
    assert.ok(account.includes('disabled={revoking !== null}'), 'revoke keeps its guard');
  });

  it('keeps the handlers and error messages untouched', () => {
    assert.ok(account.includes("setError(err instanceof Error ? err.message : 'Could not load your keys.')"), 'the load error stays');
    assert.ok(account.includes("setError(err instanceof Error ? err.message : 'Could not create the key.')"), 'the create error stays');
    assert.ok(account.includes("setError(err instanceof Error ? err.message : 'Could not revoke the key.')"), 'the revoke error stays');
    assert.ok(account.includes('setError(null);'), 'errors are still cleared by the flows');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(account, /aria-describedby/g), 1, 'only the Key name reference');
    assert.equal(count(account, /id=\{ids\.name\}/g), 1, 'one Key name input');
    assert.equal(count(account, /ids\.name/g), 2, 'the name id and its label target');
    assert.equal(count(account, /id=\{ids\./g), 3, 'heading, name and secret keep their generated ids');
    assert.equal(count(account, /useId/g), 4, 'the three ids plus the import stay');
    assert.equal(count(account, / id="/g), 2, 'the hint and error paragraph ids');
    assert.equal(count(account, / id=/g), 5, 'the two static ids plus three generated ids');
    assert.equal(count(account, /<input/g), 2, 'the name input plus the secret input stay');
    assert.equal(count(account, /<button/g), 3, 'the three buttons stay');
    assert.equal(count(account, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(account, /type="button"/g), 2, 'two plain buttons');
    assert.equal(count(account, /aria-busy/g), 2, 'the two busy markers stay');
    assert.equal(count(account, /aria-live/g), 2, 'the two live regions stay');
    assert.equal(count(account, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(account, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line');
    assert.equal(count(account, /role="status"/g), 2, 'the create and revoke statuses stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(ERROR_ID), false, `${file} gained the api access error reference`);
    }
  });
});

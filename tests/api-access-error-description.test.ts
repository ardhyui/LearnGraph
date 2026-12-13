/**
 * The create-key error is announced with the Key name input
 * (`src/components/ApiAccess.tsx`, used on `/profile`).
 *
 * The panel renders its error as a `role="alert"` paragraph below the form.
 * An alert announces itself once, but it had no id and the **Key name** input
 * only pointed at the static hint, so a screen reader user who returned to the
 * field after a failed **Create a read-only key** did not hear the message that
 * is visibly tied to it (WCAG 3.3.1/3.3.3).
 *
 * This file locks the error paragraph's static id as its first attribute and
 * the input's conditional `aria-describedby` (`api-access-hint` always, plus
 * `api-access-error` when an error is shown) with its position unchanged, the
 * untouched hint paragraph/privacy link, heading, label, form, Create/Copy/
 * Revoke buttons, secret block, key list, both busy statuses and the handlers,
 * the file-wide counts, and that no data path or new id wiring was added.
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
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-sm text-muted-foreground">`;
const ERROR_PARAGRAPH =
  `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const DESCRIBEDBY_EXPR = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Key name input's opening tag, from `<input` to its closing `>`. */
const nameStart = account.indexOf('<input\n            id={ids.name}');
assert.ok(nameStart > 0, 'the Key name input is rendered');
const nameEnd = account.indexOf('/>', nameStart) + '/>'.length;
const nameInput = account.slice(nameStart, nameEnd);

describe('ApiAccess: the error paragraph is a stable description target', () => {
  it('puts id="api-access-error" first and exactly once', () => {
    assert.equal(countLiteral(account, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(account, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.ok(ERROR_PARAGRAPH.startsWith(`<p id="${ERROR_ID}" role="alert"`), 'the id is the paragraph first attribute');
    assert.ok(account.includes('{error && ('), 'the error stays conditional');
  });

  it('keeps the alert role, classes and message untouched', () => {
    assert.equal(count(account, /role="alert"/g), 1, 'one alert line for errors');
    assert.ok(
      account.includes('className="mt-2 text-sm text-red-600 dark:text-red-400"'),
      'the error classes stay',
    );
    assert.ok(account.includes('\n          {error}\n'), 'the error message stays rendered');
  });
});

describe('ApiAccess: Key name points at the hint and the error', () => {
  it('uses exactly the conditional description expression', () => {
    assert.equal(countLiteral(account, DESCRIBEDBY_EXPR), 1, 'one conditional description reference');
    assert.equal(count(account, /aria-describedby/g), 1, 'no second description attribute appears');
    assert.equal(nameInput.includes('undefined'), false, 'no undefined branch is rendered');
    assert.equal(nameInput.includes(DESCRIBEDBY_EXPR), true, 'the input carries the expression');
  });

  it('keeps api-access-hint before api-access-error in the reference', () => {
    const expr = nameInput.slice(
      nameInput.indexOf('aria-describedby='),
      nameInput.indexOf('value={name}'),
    );
    assert.ok(expr.includes(`${HINT_ID} ${ERROR_ID}`), 'the hint is announced first, then the error');
    assert.ok(expr.indexOf(HINT_ID) < expr.indexOf(ERROR_ID), 'hint precedes error');
  });

  it('keeps the reference position between id={ids.name} and value={name}', () => {
    assert.ok(nameInput.includes('id={ids.name}'), 'the input keeps its id');
    assert.ok(
      nameInput.indexOf('id={ids.name}') < nameInput.indexOf(DESCRIBEDBY_EXPR),
      'the reference follows the id',
    );
    assert.ok(
      nameInput.indexOf(DESCRIBEDBY_EXPR) < nameInput.indexOf('value={name}'),
      'the reference stays before the controlled value',
    );
  });

  it('adds no extra invalid state, message, role or id wiring to the input', () => {
    assert.equal(nameInput.includes('aria-errormessage'), false, 'no second error channel');
    assert.equal(nameInput.includes('aria-invalid'), false, 'no invalid state is introduced');
    assert.equal(nameInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(nameInput.includes('role='), false, 'no role is added');
  });
});

describe('ApiAccess: the hint, label and form stay locked', () => {
  it('keeps the hint paragraph and its privacy link', () => {
    assert.equal(countLiteral(account, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(account, `id="${HINT_ID}"`), 1, 'the hint id is declared once');
    assert.ok(account.includes('A key lets an assistant or tool you trust'), 'the permission copy stays');
    assert.ok(
      account.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'the privacy link and its focus classes stay',
    );
    assert.ok(account.includes('How your data is handled'), 'the privacy link copy stays');
  });

  it('keeps the heading and the Key name label', () => {
    assert.ok(account.includes('aria-labelledby={ids.heading}'), 'the section keeps its heading reference');
    assert.ok(account.includes('id={ids.heading}'), 'the heading keeps its id');
    assert.ok(
      account.includes(
        '<label htmlFor={ids.name} className="block text-sm font-medium text-foreground">\n            Key name',
      ),
      'the Key name label and its htmlFor stay',
    );
  });

  it('keeps the form and the create button', () => {
    assert.ok(
      account.includes('<form onSubmit={create} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">'),
      'the create form stays',
    );
    assert.ok(account.includes('type="submit"'), 'the create button stays a submit button');
    assert.ok(account.includes('Create a read-only key'), 'the create label stays');
    assert.ok(account.includes('disabled={busy}') && account.includes('aria-busy={busy}'), 'the busy wiring stays');
  });
});

describe('ApiAccess: the secret block, key list and statuses stay locked', () => {
  it('keeps the new-key block and its Copy/Copied toggle', () => {
    assert.ok(account.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(account.includes('Your new key — copy it now, it is not shown again'), 'the key label stays');
    assert.ok(account.includes('{copied ? \'Copied\' : \'Copy\'}'), 'the Copy/Copied label stays');
    assert.ok(account.includes('onClick={() => void copy()}'), 'the copy handler stays');
  });

  it('keeps the named key list and the Revoke buttons', () => {
    assert.ok(account.includes('aria-label="Your API keys"'), 'the key list keeps its name');
    assert.ok(account.includes('onClick={() => void revoke(k)}'), 'the revoke handler stays');
    assert.ok(account.includes('Revoke<span className="sr-only"> {k.name}</span>'), 'each Revoke keeps its hidden name');
  });

  it('keeps both busy statuses', () => {
    assert.ok(account.includes("{busy ? 'Creating your key…' : ''}"), 'the creating status stays');
    assert.ok(account.includes("{revoking ? 'Revoking the key…' : ''}"), 'the revoking status stays');
  });

  it('keeps the handlers untouched', () => {
    assert.ok(account.includes('const create = async (e: FormEvent) => {'), 'create stays');
    assert.ok(account.includes('const revoke = async (key: KeyInfo) => {'), 'revoke stays');
    assert.ok(account.includes('const copy = async () => {'), 'copy stays');
    assert.ok(account.includes('void load();'), 'load stays wired');
  });
});

describe('ApiAccess: expected file-wide counts and no new data path', () => {
  it('matches the counts of the fixed panel', () => {
    assert.equal(count(account, /aria-describedby/g), 1, 'one conditional description reference');
    assert.equal(count(account, /api-access-hint/g), 3, 'the hint id plus the two conditional branches');
    assert.equal(count(account, /api-access-error/g), 2, 'the error id plus the conditional reference');
    assert.equal(count(account, / id="/g), 2, 'the hint and error static ids');
    assert.equal(count(account, / id=/g), 5, 'hint, error and the three useId attributes');
    assert.equal(count(account, /id=\{ids\./g), 3, 'heading, name and secret ids');
    assert.equal(count(account, /useId/g), 4, 'the import plus the three ids');
    assert.equal(count(account, /<input/g), 2, 'the name and secret inputs');
    assert.equal(count(account, /<button/g), 3, 'create, copy and revoke');
    assert.equal(count(account, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(account, /type="button"/g), 2, 'two plain buttons');
    assert.equal(count(account, /aria-busy/g), 2, 'create and revoke report busy');
    assert.equal(count(account, /aria-live/g), 2, 'both statuses stay live');
    assert.equal(count(account, /disabled=/g), 2, 'create and revoke stay guarded');
    assert.equal(count(account, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(account, /role="status"/g), 2, 'both busy statuses stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(ERROR_ID), false, `${file} gained the api access error id`);
    }
  });
});

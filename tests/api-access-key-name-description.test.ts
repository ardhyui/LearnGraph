/**
 * The "Connect an AI assistant" explanation is announced with the Key name
 * input (`src/components/ApiAccess.tsx`, used on `/profile`).
 *
 * The panel renders the paragraph "A key lets an assistant or tool you trust
 * read the same brief …" under its heading, but the **Key name** input did not
 * reference it, so a screen reader tabbing into the name field heard only the
 * label **Key name** without the read-only permission/privacy explanation
 * (WCAG 1.3.1/3.3.2). The panel renders once, so a static id is enough; no
 * extra `useId`/`ids` entry is added.
 *
 * This file locks the paragraph id as its first attribute and the input's
 * `aria-describedby="api-access-hint"` right after `id={ids.name}` and before
 * `value={name}`, the untouched copy/label/handler/classes, the rest of the
 * panel, the file-wide counts, and that no data path was added.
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
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-sm text-muted-foreground">`;
const HINT_COPY = 'A key lets an assistant or tool you trust';
const ERROR_ID = 'api-access-error';
/** The hint always describes the input; a visible error is added while present. */
const DESCRIPTION = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The Key name input's opening tag, from `<input` to its closing `>`. */
const nameStart = account.indexOf('<input\n            id={ids.name}');
assert.ok(nameStart > 0, 'the Key name input is rendered');
const nameEnd = account.indexOf('/>', nameStart) + '/>'.length;
const nameInput = account.slice(nameStart, nameEnd);

describe('ApiAccess: the Key name input is described by the panel explanation', () => {
  it('puts the conditional description right after id={ids.name}, before value', () => {
    assert.equal(countLiteral(account, 'id={ids.name}'), 1, 'the Key name input id stays once');
    assert.equal(countLiteral(account, DESCRIPTION), 1, 'one conditional reference to the hint and error');
    assert.equal(countLiteral(nameInput, `'${HINT_ID}'`), 1, 'the hint still describes the idle input');
    assert.equal(
      countLiteral(nameInput, `'${HINT_ID} ${ERROR_ID}'`),
      1,
      'the error is added to the description while present',
    );
    assert.equal(nameInput.includes('undefined'), false, 'no undefined leaks into the description');
    assert.equal(countLiteral(account, '<input'), 2, 'the two inputs stay');

    assert.ok(nameInput.includes('id={ids.name}'), 'the input keeps its id');
    assert.ok(nameInput.includes(DESCRIPTION), 'the input points at the panel explanation and error');
    assert.ok(
      nameInput.indexOf('id={ids.name}') < nameInput.indexOf(DESCRIPTION),
      'the reference follows the id',
    );
    assert.ok(
      nameInput.indexOf(DESCRIPTION) < nameInput.indexOf('value={name}'),
      'the reference stays before the controlled value',
    );
  });

  it('keeps the input attributes and classes untouched', () => {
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
  });

  it('adds no label, invalid state, role or extra wiring to the input', () => {
    assert.equal(nameInput.includes('aria-labelledby'), false, 'the label already names the input');
    assert.equal(nameInput.includes('aria-invalid'), false, 'no invalid state is introduced');
    assert.equal(nameInput.includes('role='), false, 'no role is added');
  });
});

describe('ApiAccess: the explanation paragraph stays as the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(account, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(account, `id="${HINT_ID}"`), 1, 'the hint id is declared once');
    assert.equal(count(account, / id="/g), 2, 'the hint and error ids are the space-prefixed id attributes');
  });

  it('keeps the visible copy untouched', () => {
    assert.ok(account.includes(HINT_COPY), 'the permission sentence stays');
    assert.ok(
      account.includes(
        'know, where you struggle and what is next. It can never change anything, and you can revoke it at any time.',
      ),
      'the privacy sentence stays',
    );
    const hintStart = account.indexOf(HINT_PARAGRAPH);
    const hintEnd = account.indexOf('</p>', hintStart);
    assert.equal(count(account.slice(hintStart, hintEnd), /<strong>read<\/strong>/g), 1, 'the read emphasis stays once');
    assert.ok(account.includes('<strong>read</strong>'), 'the strong read wording stays');
  });

  it('keeps the privacy link and its focus pair untouched', () => {
    assert.ok(
      account.includes(
        '<Link to="/privacy" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">',
      ),
      'the privacy link and its focus classes stay',
    );
    assert.ok(account.includes('How your data is handled'), 'the privacy link copy stays');
  });

  it('keeps the label wired as before', () => {
    assert.ok(
      account.includes(
        '<label htmlFor={ids.name} className="block text-sm font-medium text-foreground">\n            Key name',
      ),
      'the Key name label and its htmlFor stay',
    );
  });
});

describe('ApiAccess: the rest of the panel stays locked', () => {
  it('keeps the create button, the new-key block and the copy/revoke buttons', () => {
    assert.ok(account.includes('type="submit"') && account.includes('Create a read-only key'), 'the submit button stays');
    assert.ok(account.includes('onClick={() => void copy()}'), 'the copy handler stays');
    assert.ok(account.includes("onClick={() => void revoke(k)}"), 'the revoke handler stays');
    assert.ok(account.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(account.includes('Your new key — copy it now, it is not shown again'), 'the new-key label stays');
  });

  it('keeps the key list, live regions and alerts', () => {
    assert.ok(account.includes('aria-label="Your API keys"'), 'the key list keeps its name');
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">\n          {busy ? \'Creating your key…\' : \'\'}'),
      'the create status line stays',
    );
    assert.ok(
      account.includes('<p role="status" aria-live="polite" className="sr-only">\n        {revoking ? \'Revoking the key…\' : \'\'}'),
      'the revoke status line stays',
    );
    assert.ok(account.includes('role="alert"'), 'the error alert stays');
    assert.ok(account.includes('aria-labelledby={ids.heading}'), 'the section keeps its heading reference');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(account, /aria-describedby/g), 1, 'only the new hint reference');
    assert.equal(count(account, / id="/g), 2, 'the hint and error static ids');
    assert.equal(count(account, /ids\.name/g), 2, 'the name id and its label target');
    assert.equal(count(account, /id=\{ids\.name\}/g), 1, 'one Key name input');
    assert.equal(count(account, /<input/g), 2, 'the name input plus the secret input stay');
    assert.equal(count(account, /<button/g), 3, 'the three buttons stay');
    assert.equal(count(account, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(account, /type="button"/g), 2, 'two plain buttons');
    assert.equal(count(account, /aria-busy/g), 2, 'the two busy markers stay');
    assert.equal(count(account, /aria-live/g), 2, 'the two live regions stay');
    assert.equal(count(account, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(account, /aria-pressed/g), 0, 'no toggle state is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(account), false, 'the component adds no other data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(HINT_ID), false, `${file} gained the api access hint reference`);
    }
  });
});

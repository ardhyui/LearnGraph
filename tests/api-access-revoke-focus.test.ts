/**
 * Revoking an API key in "Connect an AI assistant" (`ApiAccess.tsx`) moves
 * keyboard focus to a remaining Revoke button, or back to "Create a read-only
 * key" when no key is left.
 *
 * `revoke(key)` confirmed, revoked and reloaded the key list, which replaced
 * the focused per-key **Revoke** button and dropped focus to `<body>`
 * (WCAG 2.4.3). While the request ran every Revoke button was disabled too.
 *
 * This file locks the `useRef` import and both refs declared right after `ids`,
 * the row `index` captured after the confirm guard and before `setError(null)`,
 * the animation-frame focus request after `await load()` in the success `try`
 * that picks the nearest remaining enabled Revoke button or falls back to the
 * submit button ref, the `ref` attributes on the key list and submit button,
 * the untouched create/copy/catch paths, buttons/icons/labels/statuses/error/
 * secret block, the file-wide counts, and that no data path or dependency was
 * added.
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
const page = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const USE_REF_IMPORT = "import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';";
const IDS_LINE = 'const ids = { heading: useId(), name: useId(), secret: useId() };';
const KEYS_REF_LINE = 'const keysListRef = useRef<HTMLUListElement>(null);';
const CREATE_REF_LINE = 'const createButtonRef = useRef<HTMLButtonElement>(null);';
const INDEX_LINE = 'const index = keys?.findIndex((k) => k.id === key.id) ?? -1;';
const FOCUS_BLOCK = [
  'requestAnimationFrame(() => {',
  "        const buttons = keysListRef.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])');",
  '        if (buttons && buttons.length > 0) {',
  '          buttons[Math.min(Math.max(index, 0), buttons.length - 1)].focus();',
  '        } else {',
  '          createButtonRef.current?.focus();',
  '        }',
  '      });',
].join('\n');

/** The body of `revoke`, from its declaration to `const copy`. */
const revokeBlock = () => {
  const start = page.indexOf('const revoke = async (key: KeyInfo) => {');
  const end = page.indexOf('const copy = async', start);
  assert.ok(start > 0 && end > start, 'the revoke handler is present');
  return page.slice(start, end);
};

describe('ApiAccess: revoking a key moves keyboard focus', () => {
  it('imports useRef and declares both refs right after ids', () => {
    assert.ok(page.includes(USE_REF_IMPORT), 'useRef is imported from react');
    const idsAt = page.indexOf(IDS_LINE);
    const keysAt = page.indexOf(KEYS_REF_LINE);
    const createAt = page.indexOf(CREATE_REF_LINE);
    assert.ok(idsAt > 0 && keysAt > 0 && createAt > 0, 'ids and both refs are declared');
    assert.ok(keysAt > idsAt && createAt > keysAt, 'the refs follow ids in order');
    assert.equal(
      page.slice(idsAt + IDS_LINE.length, keysAt).trim(),
      '',
      'keysListRef is declared immediately after ids',
    );
    assert.equal(
      page.slice(keysAt + KEYS_REF_LINE.length, createAt).trim(),
      '',
      'createButtonRef follows keysListRef',
    );
  });

  it('captures the row index after the confirm guard and before setError(null)', () => {
    const revoke = revokeBlock();
    const confirmAt = revoke.indexOf(
      'if (!window.confirm(`Revoke “${key.name}”? Anything using it stops working.`)) return;',
    );
    const indexAt = revoke.indexOf(INDEX_LINE);
    const setErrorAt = revoke.indexOf('setError(null);');
    assert.ok(confirmAt > 0, 'the confirm guard stays');
    assert.ok(indexAt > confirmAt, 'index is captured after the confirm guard');
    assert.ok(setErrorAt > indexAt, 'index is captured before setError(null)');
    assert.equal(
      revoke.slice(confirmAt + 'if (!window.confirm(`Revoke “${key.name}”? Anything using it stops working.`)) return;'.length, indexAt).trim(),
      '',
      'index sits immediately after the confirm guard',
    );
    assert.equal(
      revoke.slice(indexAt + INDEX_LINE.length, setErrorAt).trim(),
      '',
      'setError(null) follows index immediately',
    );
  });

  it('moves focus after await load() in the success try, using enabled Revoke buttons and the create fallback', () => {
    const revoke = revokeBlock();
    const revokeCallAt = revoke.indexOf('await revokeMyApiKey({ data: { id: key.id } });');
    const loadAt = revoke.indexOf('await load();', revokeCallAt);
    const focusAt = revoke.indexOf('requestAnimationFrame(() => {', loadAt);
    const catchAt = revoke.indexOf('} catch (err) {', focusAt);
    assert.ok(revokeCallAt > 0 && loadAt > revokeCallAt, 'revoke then reload stay in order');
    assert.ok(focusAt > loadAt, 'the focus request follows the reload');
    assert.ok(catchAt > focusAt, 'the focus request stays in the success try before catch');
    assert.equal(
      revoke.slice(loadAt + 'await load();'.length, focusAt).trim(),
      '',
      'the focus request sits immediately after await load()',
    );
    assert.ok(revoke.includes(FOCUS_BLOCK), 'the success block uses the exact focus pickup');
    assert.ok(FOCUS_BLOCK.includes("querySelectorAll<HTMLButtonElement>('button:not([disabled])')"), 'only enabled buttons are focused');
    assert.ok(
      FOCUS_BLOCK.includes('buttons[Math.min(Math.max(index, 0), buttons.length - 1)].focus();'),
      'the nearest remaining row is clamped into range',
    );
    assert.ok(FOCUS_BLOCK.includes('createButtonRef.current?.focus();'), 'empty lists fall back to Create');
  });

  it('keeps the revoke flow state, error and cleanup intact', () => {
    const revoke = revokeBlock();
    assert.ok(revoke.startsWith('const revoke = async (key: KeyInfo) => {\n    if (revoking) return;'), 'the guard stays');
    assert.ok(revoke.includes('setRevoking(key.id);'), 'revoking starts with the key id');
    assert.ok(
      revoke.includes("setError(err instanceof Error ? err.message : 'Could not revoke the key.');"),
      'the error path stays',
    );
    assert.ok(revoke.includes('} finally {\n      setRevoking(null);\n    }'), 'finally still clears revoking');
    assert.equal(
      count(revoke, /requestAnimationFrame/g),
      1,
      'only the success path requests focus once',
    );
    assert.equal(
      revoke.slice(revoke.indexOf('} catch (err) {')).includes('.focus('),
      false,
      'the catch path adds no focus call',
    );
  });
});

describe('ApiAccess: the key list and create button are the focus targets', () => {
  it('puts the list ref first on the key list', () => {
    assert.ok(
      page.includes('<ul ref={keysListRef} className="mt-4 space-y-2 text-sm" aria-label="Your API keys">'),
      'the key list carries keysListRef before its class and label',
    );
    assert.equal(count(page, /ref=\{keysListRef\}/g), 1, 'the list ref is attached once');
  });

  it('puts the create ref first on the submit button', () => {
    assert.ok(
      page.includes('<button\n          ref={createButtonRef}\n          type="submit"'),
      'Create a read-only key carries createButtonRef before type',
    );
    assert.equal(count(page, /ref=\{createButtonRef\}/g), 1, 'the create ref is attached once');
  });

  it('keeps create, copy and their states untouched', () => {
    assert.ok(page.includes('const create = async (e: FormEvent) => {'), 'create stays');
    assert.ok(page.includes('const created = await createMyApiKey({ data: { name } });'), 'create call stays');
    assert.ok(page.includes('const copy = async () => {'), 'copy stays');
    assert.ok(page.includes('await navigator.clipboard.writeText(secret);'), 'clipboard write stays');
    assert.ok(
      page.includes("setError('Copying was blocked by the browser — select the key and copy it by hand.');"),
      'copy error stays',
    );
    const createBlock = page.slice(page.indexOf('const create = async'), page.indexOf('const revoke = async'));
    const copyBlock = page.slice(page.indexOf('const copy = async'), page.indexOf('  return ('));
    assert.equal(createBlock.includes('.focus('), false, 'create adds no focus call');
    assert.equal(copyBlock.includes('.focus('), false, 'copy adds no focus call');
    assert.equal(page.includes('tabIndex'), false, 'no tabIndex is introduced');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('keeps the buttons, icons, labels, statuses, error and secret block', () => {
    assert.ok(page.includes('Create a read-only key'), 'the create label stays');
    assert.ok(page.includes('{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}'), 'the spinner stays');
    assert.ok(page.includes('{copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}'), 'the copy icons stay');
    assert.ok(page.includes("{copied ? 'Copied' : 'Copy'}"), 'the copy label stays');
    assert.ok(page.includes('onClick={() => void copy()}'), 'copy handler stays');
    assert.ok(page.includes('onClick={() => void revoke(k)}'), 'revoke handler stays');
    assert.ok(page.includes('disabled={revoking !== null}'), 'revoke stays disabled while any revoke runs');
    assert.ok(page.includes('aria-busy={revoking === k.id}'), 'revoke keeps its per-key busy marker');
    assert.ok(page.includes('Revoke<span className="sr-only"> {k.name}</span>'), 'the hidden key name stays');
    assert.ok(page.includes("{busy ? 'Creating your key…' : ''}"), 'the creating status stays');
    assert.ok(page.includes("{revoking ? 'Revoking the key…' : ''}"), 'the revoking status stays');
    assert.ok(
      page.includes('<p id="api-access-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error alert stays',
    );
    assert.ok(page.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(page.includes('data-testid="api-access"'), 'the panel identity stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /useRef/g), 3, 'the import plus two ref declarations');
    assert.equal(count(page, /keysListRef/g), 3, 'declaration, ref attribute and queried list');
    assert.equal(count(page, /createButtonRef/g), 3, 'declaration, ref attribute and fallback focus');
    assert.equal(count(page, /requestAnimationFrame/g), 1, 'one animation-frame focus request');
    assert.equal(count(page, /\.focus\(/g), 2, 'the remaining button and the create fallback');
    assert.equal(count(page, /querySelectorAll/g), 1, 'one enabled-button lookup');
    assert.equal(count(page, /tabIndex/g), 0, 'no tabIndex is added');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(page, /aria-busy=/g), 2, 'create and revoke report busy');
    assert.equal(count(page, /aria-live/g), 2, 'creating and revoking statuses stay live');
    assert.equal(count(page, /role="status"/g), 2, 'both sr-only statuses stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the single error alert stays');
    assert.equal(count(page, /<button/g), 3, 'create, copy and revoke stay');
    assert.equal(count(page, /type="button"/g), 2, 'copy and revoke stay plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'create stays a submit button');
    assert.equal(count(page, /focus-visible/g), 10, 'the key-name input, three focus pairs and the privacy link');
  });

  it('adds no server function, RPC schema, migration or dependency', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the component adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('keysListRef'), false, `${file} gained the key-list focus ref`);
      assert.equal(source(file).includes('createButtonRef'), false, `${file} gained the create focus ref`);
    }
    const pkg = JSON.parse(source(join(ROOT, 'package.json')));
    assert.equal(pkg.dependencies.react, '^19.2.0', 'React stays on the existing version');
  });
});

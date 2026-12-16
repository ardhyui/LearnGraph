/**
 * Keyboard focus survives revoking an API key in the "Connect an AI
 * assistant" panel (`src/components/ApiAccess.tsx`, used on `/profile`).
 *
 * The per-key **Revoke** button runs `revoke(k)`, which reloads `keys` after
 * success. The focused row is removed from the DOM, so focus fell to `<body>`
 * (WCAG 2.4.3); while the request is in flight every Revoke button is
 * `disabled`, which can also drop focus. After success focus must move to the
 * nearest remaining Revoke button (`min(index, buttons - 1)`), or to the
 * **Create a read-only key** submit button when no keys remain.
 *
 * This file locks the refs, the captured index, the focus move only on the
 * success path inside `requestAnimationFrame`, the unchanged create/copy
 * paths, the `catch`/`finally` with no new focus, the exact button/label/status
 * structure, the file counts, and that no server function, RPC schema or
 * migration was added.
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
const at = (needle: string) => {
  const index = page.indexOf(needle);
  assert.ok(index >= 0, `the source contains ${needle}`);
  return index;
};

const revokeStart = at('const revoke = async (key: KeyInfo) => {');
const revokeEnd = at('\n  const copy = async () => {');
const revokeBody = page.slice(revokeStart, revokeEnd);

const createStart = at('const create = async (e: FormEvent) => {');
const createEnd = at('\n  const revoke = async (key: KeyInfo) => {');
const createBody = page.slice(createStart, createEnd);

const copyStart = at('const copy = async () => {');
const copyEnd = at('\n  return (');
const copyBody = page.slice(copyStart, copyEnd);

describe('ApiAccess revoke: refs and captured row index', () => {
  it('imports useRef and declares both refs right after ids', () => {
    assert.match(page, /import \{ useCallback, useEffect, useId, useRef, useState, type FormEvent \} from 'react';/);
    const idsLine = at('const ids = { heading: useId(), name: useId(), secret: useId() };');
    const keysRefDecl = at('const keysListRef = useRef<HTMLUListElement>(null);');
    const createRefDecl = at('const createButtonRef = useRef<HTMLButtonElement>(null);');
    assert.ok(idsLine < keysRefDecl, 'keysListRef is declared right after ids');
    assert.ok(keysRefDecl < createRefDecl, 'createButtonRef follows keysListRef');
    assert.equal(count(page, /useRef/g), 3, 'one import plus two declarations');
  });

  it('captures the revoked row index after confirmation and before clearing the error', () => {
    const confirmAt = revokeBody.indexOf('window.confirm');
    const indexAt = revokeBody.indexOf('const index = keys?.findIndex((k) => k.id === key.id) ?? -1;');
    const clearAt = revokeBody.indexOf('setError(null);');
    assert.ok(confirmAt > 0, 'the confirmation stays');
    assert.ok(confirmAt < indexAt, 'the index is captured only after confirming');
    assert.ok(indexAt < clearAt, 'the index is captured before clearing the error');
    assert.equal(count(revokeBody, /const index =/g), 1, 'one index is captured');
  });

  it('keeps the revoke flags and RPC call in order', () => {
    const setRevokingAt = revokeBody.indexOf('setRevoking(key.id);');
    const callAt = revokeBody.indexOf('await revokeMyApiKey({ data: { id: key.id } });');
    const loadAt = revokeBody.indexOf('await load();');
    assert.ok(callAt > 0 && loadAt > callAt, 'the list reloads after revoking');
    assert.ok(setRevokingAt > 0 && setRevokingAt < callAt, 'the revoking state is set before the call');
    assert.ok(revokeBody.includes('} catch (err) {\n      setError('), 'the error path stays');
    assert.ok(revokeBody.includes('} finally {\n      setRevoking(null);'), 'the finally resets revoking');
  });
});

describe('ApiAccess revoke: focus moves only after a successful revoke', () => {
  it('schedules one focus move inside requestAnimationFrame right after the reload', () => {
    assert.equal(count(page, /requestAnimationFrame/g), 1, 'exactly one frame is scheduled');
    assert.equal(count(revokeBody, /requestAnimationFrame/g), 1, 'the frame lives in revoke');
    const loadAt = revokeBody.indexOf('await load();');
    const rafAt = revokeBody.indexOf('requestAnimationFrame(() => {');
    const catchAt = revokeBody.indexOf('} catch (err) {');
    assert.ok(loadAt > 0 && rafAt > loadAt, 'the frame is scheduled after load resolves');
    assert.ok(rafAt < catchAt, 'the frame is scheduled inside the success try block');
    assert.equal(count(createBody, /requestAnimationFrame|\.focus\(/g), 0, 'create gains no focus move');
    assert.equal(count(copyBody, /requestAnimationFrame|\.focus\(/g), 0, 'copy gains no focus move');
  });

  it('focuses the nearest remaining Revoke button, or the create button when empty', () => {
    const rafAt = revokeBody.indexOf('requestAnimationFrame(() => {');
    const block = revokeBody.slice(rafAt, revokeBody.indexOf('});', rafAt) + 3);
    assert.ok(
      block.includes("const buttons = keysListRef.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])');"),
      'the remaining enabled Revoke buttons are queried through the list ref',
    );
    assert.ok(block.includes('if (buttons && buttons.length > 0) {'), 'non-empty list is handled');
    assert.ok(
      block.includes('buttons[Math.min(Math.max(index, 0), buttons.length - 1)].focus();'),
      'focus clamps the captured index into the remaining buttons',
    );
    assert.ok(block.includes('} else {\n          createButtonRef.current?.focus();\n        }'), 'empty list falls back to create');
    assert.equal(count(page, /\.focus\(/g), 2, 'only the two branches call focus');
  });

  it('adds no focus call in the catch or finally paths', () => {
    const catchAt = revokeBody.indexOf('} catch (err) {');
    const finallyAt = revokeBody.indexOf('} finally {');
    const catchBody = revokeBody.slice(catchAt, finallyAt);
    const finallyBody = revokeBody.slice(finallyAt);
    assert.equal(count(catchBody, /\.focus\(|requestAnimationFrame/g), 0, 'the catch does not move focus');
    assert.equal(count(finallyBody, /\.focus\(|requestAnimationFrame/g), 0, 'the finally does not move focus');
  });
});

describe('ApiAccess revoke: DOM wiring and untouched structure', () => {
  it('attaches keysListRef first on the key list and createButtonRef first on the submit button', () => {
    assert.ok(
      page.includes('<ul ref={keysListRef} className="mt-4 space-y-2 text-sm" aria-label="Your API keys">'),
      'the key list takes the ref as its first attribute',
    );
    assert.ok(
      page.includes('<button\n          ref={createButtonRef}\n          type="submit"'),
      'the create button takes the ref before its type',
    );
    assert.equal(count(page, /keysListRef/g), 3, 'declaration, query and ul ref only');
    assert.equal(count(page, /createButtonRef/g), 3, 'declaration, create ref and fallback focus');
  });

  it('keeps the buttons, icons, labels, statuses, alert and secret block', () => {
    assert.ok(page.includes('Create a read-only key'), 'the create label stays');
    assert.ok(page.includes('Revoke<span className="sr-only"> {k.name}</span>'), 'the per-key label stays');
    assert.ok(page.includes("{busy ? 'Creating your key…' : ''}"), 'the creating status stays');
    assert.ok(page.includes("{revoking ? 'Revoking the key…' : ''}"), 'the revoking status stays');
    assert.ok(page.includes('<p id="api-access-error" role="alert"'), 'the error alert stays');
    assert.ok(page.includes('data-testid="new-api-key"'), 'the new-key block stays');
    assert.ok(page.includes('How your data is handled'), 'the privacy link stays');
    assert.ok(page.includes('data-testid="api-access"'), 'the panel test id stays');
    assert.equal(count(page, /<button/g), 3, 'three buttons stay');
    assert.equal(count(page, /type="button"/g), 2, 'copy and revoke stay plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'create stays submit');
    assert.equal(count(page, /aria-busy=/g), 2, 'create and revoke stay busy-aware');
    assert.equal(count(page, /aria-live/g), 2, 'both status lines stay live');
    assert.equal(count(page, /role="status"/g), 2, 'both status lines stay');
    assert.equal(count(page, /role="alert"/g), 1, 'one alert stays');
    assert.equal(count(page, /focus-visible/g), 10, 'focus styling counts stay');
  });

  it('adds no new controls, roles, live regions or tab order changes', () => {
    assert.equal(count(page, /tabIndex|tabindex/g), 0, 'no tab order change');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle');
    assert.equal(count(page, /aria-label=/g), 1, 'only the existing key list label');
    assert.equal(count(page, /aria-labelledby=/g), 1, 'only the section label');
    assert.equal(count(page, /aria-describedby=/g), 1, 'only the key-name input description');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('createButtonRef'), false, `${file} gained revoke focus wiring`);
    }
  });
});

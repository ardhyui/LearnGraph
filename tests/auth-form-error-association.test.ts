/**
 * Auth form errors are associated with their fields (`/sign-in`,
 * `/forgot-password`, `/reset-password`).
 *
 * The three auth forms already had a labelled `<label htmlFor>` and an
 * error paragraph with `role="alert"`. But the paragraph had no `id` and no
 * input pointed at it with `aria-describedby`, so a screen reader returning
 * to a field after a failed submit only heard the label, not the message
 * (WCAG 3.3.1). This file locks one stable `id` per error paragraph and a
 * conditional `aria-describedby` on every relevant input, without adding
 * `aria-errormessage`, live regions, handlers or data paths. The
 * `aria-invalid` markers layered on the same associations are locked in
 * `tests/auth-input-invalid.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SIGN_IN_FILE = join(ROOT, 'src', 'routes', 'sign-in.tsx');
const FORGOT_FILE = join(ROOT, 'src', 'routes', 'forgot-password.tsx');
const RESET_FILE = join(ROOT, 'src', 'routes', 'reset-password.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const signIn = source(SIGN_IN_FILE);
const forgot = source(FORGOT_FILE);
const reset = source(RESET_FILE);

/** The opening tag of the `<input>` whose `id` is `id`. */
const inputTag = (page: string, id: string) => {
  const idIdx = page.indexOf(`id="${id}"`);
  assert.ok(idIdx > 0, `the "${id}" input is rendered`);
  const open = page.lastIndexOf('<input', idIdx);
  assert.ok(open > 0, `the "${id}" input has an opening tag`);
  const close = page.indexOf('/>', idIdx);
  assert.ok(close > idIdx, `the "${id}" input is self-closing`);
  return page.slice(open, close + '/>'.length);
};

describe('auth forms: every error paragraph has a stable id', () => {
  it('sign-in error paragraph keeps role/class and gains its id', () => {
    assert.ok(
      signIn.includes('<p role="alert" id="sign-in-error" className="form-error">'),
      'the sign-in error paragraph is id-addressable',
    );
    assert.equal(count(signIn, /role="alert"/g), 1, 'the error paragraph stays the only alert');
    assert.equal(count(signIn, /className="form-error"/g), 1, 'one form-error paragraph');
  });

  it('forgot-password error paragraph keeps role/class and gains its id', () => {
    assert.ok(
      forgot.includes('<p role="alert" id="forgot-password-error" className="form-error">'),
      'the forgot-password error paragraph is id-addressable',
    );
    assert.equal(count(forgot, /role="alert"/g), 1, 'the error paragraph stays the only alert');
    assert.equal(count(forgot, /className="form-error"/g), 1, 'one form-error paragraph');
  });

  it('reset-password error paragraph keeps role/class and gains its id', () => {
    assert.ok(
      reset.includes('<p role="alert" id="reset-password-error" className="form-error">'),
      'the reset-password form error paragraph is id-addressable',
    );
    assert.equal(count(reset, /role="alert"/g), 2, 'the invalid-link notice and the form error');
    assert.equal(count(reset, /className="form-error"/g), 1, 'one form-error paragraph');
  });
});

describe('auth forms: inputs describe the error only while it is present', () => {
  it('sign-in name, email and password point at the sign-in error', () => {
    for (const id of ['name', 'email', 'password']) {
      const tag = inputTag(signIn, id);
      assert.ok(
        tag.includes("aria-describedby={error ? 'sign-in-error' : undefined}"),
        `${id} describes the sign-in error conditionally`,
      );
    }
    assert.equal(count(signIn, /aria-describedby=/g), 3, 'one association per input');
  });

  it('forgot-password email points at the help hint and the error', () => {
    const tag = inputTag(forgot, 'reset-email');
    assert.ok(
      tag.includes("aria-describedby={error ? 'forgot-password-help forgot-password-error' : 'forgot-password-help'}"),
      'reset-email describes the help hint and the forgot-password error conditionally',
    );
    assert.equal(count(forgot, /aria-describedby=/g), 1, 'one association for the single input');
  });

  it('reset-password fields point at the reset-password error', () => {
    for (const id of ['new-password', 'confirm-password']) {
      const tag = inputTag(reset, id);
      assert.ok(
        tag.includes("aria-describedby={error ? 'reset-password-error' : undefined}"),
        `${id} describes the reset-password error conditionally`,
      );
    }
    assert.equal(count(reset, /aria-describedby=/g), 2, 'one association per field');
  });

  it('locks the aria-invalid markers and adds no aria-errormessage', () => {
    for (const [name, page, expected] of [
      ['sign-in', signIn, 3],
      ['forgot-password', forgot, 1],
      ['reset-password', reset, 2],
    ] as const) {
      assert.equal(count(page, /aria-invalid=\{error \? true : undefined\}/g), expected, `${name} marks each input invalid`);
      assert.equal(count(page, /aria-errormessage/g), 0, `${name} gains no aria-errormessage`);
    }
  });
});

describe('auth forms: existing labels, fields and status lines stay', () => {
  it('keeps the label/input wiring and autoComplete hints', () => {
    assert.equal(count(signIn, /<input/g), 3, 'sign-in keeps its three inputs');
    assert.equal(count(forgot, /<input/g), 1, 'forgot-password keeps its one input');
    assert.equal(count(reset, /<input/g), 2, 'reset-password keeps its two inputs');

    assert.ok(signIn.includes('<label className="form-label" htmlFor="name">'), 'name label stays');
    assert.ok(signIn.includes('<label className="form-label" htmlFor="email">'), 'email label stays');
    assert.ok(signIn.includes('<label className="form-label" htmlFor="password">'), 'password label stays');
    assert.ok(forgot.includes('<label className="form-label" htmlFor="reset-email">'), 'reset-email label stays');
    assert.ok(reset.includes('<label className="form-label" htmlFor="new-password">'), 'new-password label stays');
    assert.ok(reset.includes('<label className="form-label" htmlFor="confirm-password">'), 'confirm-password label stays');

    assert.ok(inputTag(signIn, 'name').includes('autoComplete="name"'), 'name autocomplete stays');
    assert.ok(inputTag(signIn, 'email').includes('autoComplete="email"'), 'email autocomplete stays');
    assert.ok(
      inputTag(signIn, 'password').includes("autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}"),
      'password autocomplete stays',
    );
    assert.ok(inputTag(forgot, 'reset-email').includes('autoComplete="email"'), 'reset-email autocomplete stays');
    for (const id of ['new-password', 'confirm-password']) {
      assert.ok(inputTag(reset, id).includes('autoComplete="new-password"'), `${id} autocomplete stays`);
    }
  });

  it('keeps the submit buttons and busy announcements untouched', () => {
    for (const [name, page] of [
      ['sign-in', signIn],
      ['forgot-password', forgot],
      ['reset-password', reset],
    ] as const) {
      assert.equal(count(page, /type="submit"/g), 1, `${name} keeps its submit button`);
      assert.ok(page.includes('disabled={pending}'), `${name} submit still disables while pending`);
      assert.ok(page.includes('aria-busy={pending}'), `${name} submit still announces busy`);
      assert.ok(page.includes('aria-live="polite"'), `${name} keeps its polite status line`);
    }
  });

  it('keeps the stale-link notice outside the reset-password form', () => {
    assert.ok(
      reset.includes('<p role="alert" className="mt-3 text-sm text-foreground">'),
      'the invalid-link notice is unchanged',
    );
    assert.ok(reset.includes('!token'), 'the stale-link condition stays');
  });
});

describe('auth forms: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    for (const [name, page] of [
      ['sign-in', signIn],
      ['forgot-password', forgot],
      ['reset-password', reset],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, `${name} gains no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('auth-form-error'), false, `${file} gained error wiring`);
      assert.equal(other.includes('sign-in-error'), false, `${file} gained the sign-in error id`);
    }
  });
});

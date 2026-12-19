/**
 * Auth form inputs are marked invalid while an error is shown (`/sign-in`,
 * `/forgot-password`, `/reset-password`).
 *
 * The three auth forms already point their inputs at the error paragraph with
 * a conditional `aria-describedby` (PR #345), but no `aria-invalid` was set,
 * so a screen reader returning to a field only heard the message, not the
 * state of the field itself (WCAG 3.3.1). This file locks `aria-invalid={error
 * ? true : undefined}` as the line right after the existing
 * `aria-describedby` on all six inputs, the untouched error paragraphs with
 * `role="alert"` and their stable ids, the `htmlFor` labels, the file-wide
 * counts (3/1/2 inputs per page, no `aria-errormessage`), and that no server
 * function, RPC schema or migration was added.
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

const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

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

describe('auth forms: every input is marked invalid while the error is shown', () => {
  it('sign-in name, email and password carry the invalid line after their describedby', () => {
    for (const id of ['name', 'email', 'password']) {
      const tag = inputTag(signIn, id);
      assert.ok(
        tag.includes("aria-describedby={error ? 'sign-in-error' : undefined}"),
        `${id} keeps its conditional sign-in error association`,
      );
      assert.ok(tag.includes(INVALID_LINE), `${id} is marked invalid`);
      assert.ok(
        tag.indexOf("aria-describedby={error ? 'sign-in-error' : undefined}") < tag.indexOf(INVALID_LINE),
        `${id} puts aria-invalid right after aria-describedby`,
      );
    }
  });

  it('forgot-password email carries the invalid line after its describedby', () => {
    const tag = inputTag(forgot, 'reset-email');
    assert.ok(
      tag.includes("aria-describedby={error ? 'forgot-password-help forgot-password-error' : 'forgot-password-help'}"),
      'reset-email keeps its conditional help-and-error association',
    );
    assert.ok(tag.includes(INVALID_LINE), 'reset-email is marked invalid');
    assert.ok(
      tag.indexOf("aria-describedby={error ? 'forgot-password-help forgot-password-error' : 'forgot-password-help'}")
        < tag.indexOf(INVALID_LINE),
      'reset-email puts aria-invalid right after aria-describedby',
    );
  });

  it('reset-password fields carry the invalid line after their describedby', () => {
    for (const id of ['new-password', 'confirm-password']) {
      const tag = inputTag(reset, id);
      assert.ok(
        tag.includes("aria-describedby={error ? 'reset-password-error' : undefined}"),
        `${id} keeps its conditional reset-password error association`,
      );
      assert.ok(tag.includes(INVALID_LINE), `${id} is marked invalid`);
      assert.ok(
        tag.indexOf("aria-describedby={error ? 'reset-password-error' : undefined}") < tag.indexOf(INVALID_LINE),
        `${id} puts aria-invalid right after aria-describedby`,
      );
    }
  });
});

describe('auth forms: the error paragraphs and labels stay locked', () => {
  it('keeps each error paragraph with its role and stable id', () => {
    assert.ok(
      signIn.includes('<p role="alert" id="sign-in-error" className="form-error">'),
      'the sign-in error paragraph is unchanged',
    );
    assert.ok(
      forgot.includes('<p role="alert" id="forgot-password-error" className="form-error">'),
      'the forgot-password error paragraph is unchanged',
    );
    assert.ok(
      reset.includes('<p role="alert" id="reset-password-error" className="form-error">'),
      'the reset-password error paragraph is unchanged',
    );
  });

  it('keeps every label bound to its input', () => {
    assert.ok(signIn.includes('<label className="form-label" htmlFor="name">'), 'name label stays');
    assert.ok(signIn.includes('<label className="form-label" htmlFor="email">'), 'email label stays');
    assert.ok(signIn.includes('<label className="form-label" htmlFor="password">'), 'password label stays');
    assert.ok(forgot.includes('<label className="form-label" htmlFor="reset-email">'), 'reset-email label stays');
    assert.ok(reset.includes('<label className="form-label" htmlFor="new-password">'), 'new-password label stays');
    assert.ok(reset.includes('<label className="form-label" htmlFor="confirm-password">'), 'confirm-password label stays');
  });
});

describe('auth forms: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(signIn, /aria-invalid=/g), 3, 'sign-in marks its three inputs');
    assert.equal(count(forgot, /aria-invalid=/g), 1, 'forgot-password marks its one input');
    assert.equal(count(reset, /aria-invalid=/g), 2, 'reset-password marks its two inputs');
    for (const [name, page] of [
      ['sign-in', signIn],
      ['forgot-password', forgot],
      ['reset-password', reset],
    ] as const) {
      assert.equal(count(page, /aria-errormessage/g), 0, `${name} gains no aria-errormessage`);
      assert.equal(count(page, /aria-invalid=/g), count(page, /aria-describedby=/g), `${name} keeps one invalid line per association`);
    }
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const [name, page] of [
      ['sign-in', signIn],
      ['forgot-password', forgot],
      ['reset-password', reset],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, `${name} adds no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('sign-in-error'), false, `${file} gained the sign-in error id`);
    }
  });
});

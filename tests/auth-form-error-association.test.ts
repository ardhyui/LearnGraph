/**
 * Auth form errors are associated with their fields (`/sign-in`,
 * `/forgot-password`, `/reset-password`).
 *
 * The three public auth forms already pair each `<label htmlFor>` with its
 * input and mark failures with `role="alert"`, but the error paragraph had no
 * `id` and no input pointed at it. A screen-reader user who returns to a field
 * after a failed submit only heard the label, not the message (WCAG 3.3.1).
 *
 * This file locks the six conditional `aria-describedby` links (three on
 * `/sign-in`, one on `/forgot-password`, two on `/reset-password`), the three
 * exact error-paragraph ids, and that labels, handlers, `role="alert"`,
 * `form-error`, field ids/counts and the rest of each form stay untouched,
 * without `aria-invalid`/`aria-errormessage` or any new data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGES = {
  signIn: join(ROOT, 'src', 'routes', 'sign-in.tsx'),
  forgot: join(ROOT, 'src', 'routes', 'forgot-password.tsx'),
  reset: join(ROOT, 'src', 'routes', 'reset-password.tsx'),
} as const;
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const signIn = source(PAGES.signIn);
const forgot = source(PAGES.forgot);
const reset = source(PAGES.reset);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const ERROR_PARAGRAPHS = [
  { page: 'sign-in', text: signIn, id: 'sign-in-error' },
  { page: 'forgot-password', text: forgot, id: 'forgot-password-error' },
  { page: 'reset-password', text: reset, id: 'reset-password-error' },
] as const;

const FIELDS = [
  { page: 'sign-in', text: signIn, id: 'sign-in-error', fields: ['name', 'email', 'password'] },
  { page: 'forgot-password', text: forgot, id: 'forgot-password-error', fields: ['reset-email'] },
  {
    page: 'reset-password',
    text: reset,
    id: 'reset-password-error',
    fields: ['new-password', 'confirm-password'],
  },
] as const;

describe('auth form errors: each alert has a stable id', () => {
  it('adds exactly one id per error paragraph', () => {
    for (const { page, text, id } of ERROR_PARAGRAPHS) {
      assert.equal(count(text, new RegExp(`id="${id}"`, 'g')), 1, `${page}: one ${id} id`);
    }
    assert.equal(
      count(signIn, /id="sign-in-error"/g) + count(forgot, /id="forgot-password-error"/g) + count(reset, /id="reset-password-error"/g),
      3,
      'exactly one error id per page',
    );
  });

  it('keeps role="alert" and form-error on the id-carrying paragraph', () => {
    const expected = [
      ['sign-in', signIn, 'sign-in-error'],
      ['forgot-password', forgot, 'forgot-password-error'],
      ['reset-password', reset, 'reset-password-error'],
    ] as const;
    for (const [page, text, id] of expected) {
      assert.ok(
        text.includes(`<p role="alert" id="${id}" className="form-error">`),
        `${page}: the alert keeps its role, id and class in order`,
      );
    }
  });
});

describe('auth form errors: every field points at its form alert', () => {
  it('adds exactly one conditional aria-describedby to each input', () => {
    const total = FIELDS.reduce(
      (sum, { text }) => sum + count(text, /aria-describedby=\{error \? '[a-z-]+-error' : undefined\}/g),
      0,
    );
    assert.equal(total, 6, 'three on /sign-in, one on /forgot-password, two on /reset-password');
  });

  it('uses the matching id and only while an error is present', () => {
    for (const { page, text, id, fields } of FIELDS) {
      assert.equal(
        count(text, new RegExp(`aria-describedby=\\{error \\? '${id}' : undefined\\}`, 'g')),
        fields.length,
        `${page}: every field uses ${id}`,
      );
    }
  });

  it('places aria-describedby right after autoComplete on each input', () => {
    const blocks = [
      [signIn, 'name', 'sign-in-error'],
      [signIn, 'email', 'sign-in-error'],
      [signIn, 'password', 'sign-in-error'],
      [forgot, 'reset-email', 'forgot-password-error'],
      [reset, 'new-password', 'reset-password-error'],
      [reset, 'confirm-password', 'reset-password-error'],
    ] as const;
    for (const [text, field, id] of blocks) {
      const idIdx = text.indexOf(`id="${field}"`);
      assert.ok(idIdx > 0, `${field}: the input id is rendered`);
      const start = text.lastIndexOf('<input', idIdx);
      const end = text.indexOf('/>', idIdx) + '/>'.length;
      const input = text.slice(start, end);
      assert.ok(input.startsWith('<input'), `${field}: the id sits on an input`);
      assert.match(
        input,
        new RegExp(
          `autoComplete=(?:"[a-z-]+"|\\{[^}]+\\})\\s+aria-describedby=\\{error \\? '${id}' : undefined\\}`,
        ),
        `${field}: aria-describedby follows autoComplete`,
      );
    }
  });
});

describe('auth form errors: no stricter ARIA and no new data path', () => {
  it('adds no aria-invalid or aria-errormessage', () => {
    for (const text of [signIn, forgot, reset]) {
      assert.equal(count(text, /aria-invalid/g), 0);
      assert.equal(count(text, /aria-errormessage/g), 0);
    }
  });

  it('keeps labels, field ids and input counts untouched', () => {
    assert.equal(count(signIn, /<input/g), 3);
    assert.equal(count(forgot, /<input/g), 1);
    assert.equal(count(reset, /<input/g), 2);
    const fields = [
      [signIn, ['name', 'email', 'password']],
      [forgot, ['reset-email']],
      [reset, ['new-password', 'confirm-password']],
    ] as const;
    for (const [text, ids] of fields) {
      for (const id of ids) {
        assert.equal(count(text, new RegExp(`htmlFor="${id}"`, 'g')), 1, `htmlFor="${id}" once`);
        assert.equal(count(text, new RegExp(`id="${id}"`, 'g')), 1, `id="${id}" once`);
      }
    }
  });

  it('keeps the role="alert" and form-error counts per page', () => {
    assert.equal(count(signIn, /role="alert"/g), 1);
    assert.equal(count(forgot, /role="alert"/g), 1);
    assert.equal(count(reset, /role="alert"/g), 2);
    assert.equal(count(signIn, /form-error/g), 1);
    assert.equal(count(forgot, /form-error/g), 1);
    assert.equal(count(reset, /form-error/g), 1);
  });

  it('keeps the submit handlers, guards and rate-limit copy', () => {
    assert.ok(signIn.includes('const parsed = credentialsSchema.safeParse({'));
    assert.ok(signIn.includes('setError(parsed.error.issues[0]?.message ?? \'Invalid input\');'));
    assert.ok(signIn.includes('await authClient.signIn.email({'));
    assert.ok(forgot.includes("z.email().safeParse(email.trim())"));
    assert.ok(forgot.includes('await authClient.requestPasswordReset({'));
    assert.ok(reset.includes("if (password.length < 8) return setError('Password must be at least 8 characters');"));
    assert.ok(reset.includes("if (password !== confirm) return setError('The two passwords do not match');"));
    for (const text of [signIn, forgot, reset]) {
      assert.ok(text.includes('rateLimitMessage()'), 'rate-limit copy stays');
      assert.ok(text.includes('setPending(true);'), 'pending still starts with the request');
      assert.ok(text.includes('finally {\n      setPending(false);'), 'pending still clears in finally');
    }
  });

  it('adds no server function, RPC call or migration', () => {
    for (const text of [signIn, forgot, reset]) {
      assert.equal(/createServerFn|graphCall|rpc-schemas/.test(text), false);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-describedby'), false, `${file} gained field associations`);
    }
  });
});

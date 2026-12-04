/**
 * Keyboard focus is visible on the three footer links of the password pages
 * (`/forgot-password` and `/reset-password`).
 *
 * These public pages are the product's front door. The **Back to sign in**
 * link on `/forgot-password` and the **Ask for a new one** / **Sign in** links
 * on `/reset-password` were literal-class links with no `:focus-visible` style
 * — and `src/styles.css` has no global rule — so a keyboard user tabbing to
 * them saw no focus indicator. The submit buttons and the inputs already had
 * focus styles (PR #216, #241).
 *
 * This file locks the exact class string of each link ending with the two
 * focus classes (old classes kept and not reordered, without
 * `focus:outline-none`), the untouched `to` targets, labels and neighbouring
 * `role="alert"`/`role="status"` paragraphs, the unchanged submit buttons,
 * the file-wide counts, and that no server function, RPC schema or migration
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FORGOT_FILE = join(ROOT, 'src', 'routes', 'forgot-password.tsx');
const RESET_FILE = join(ROOT, 'src', 'routes', 'reset-password.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const forgot = source(FORGOT_FILE);
const reset = source(RESET_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const BACK_TO_SIGN_IN_CLASS = `font-medium text-foreground hover:underline ${FOCUS_PAIR}`;
const RESET_LINK_CLASS = `font-medium text-primary underline ${FOCUS_PAIR}`;

/** Slice a `<Link …>…</Link>` by its `to` target and visible label. */
function linkTo(page: string, to: string, label: string) {
  const marker = `<Link to="${to}"`;
  const start = page.indexOf(marker);
  assert.ok(start >= 0, `${label}: the link is rendered`);
  const close = page.indexOf('</Link>', start) + '</Link>'.length;
  return page.slice(start, close);
}

const BACK_TO_SIGN_IN = linkTo(forgot, '/sign-in', 'Back to sign in');
const ASK_FOR_NEW = linkTo(reset, '/forgot-password', 'Ask for a new one');
const RESET_SIGN_IN = linkTo(reset, '/sign-in', 'Sign in');

describe('auth footer links: each shows keyboard focus', () => {
  it('Back to sign in ends its exact class string with the focus pair', () => {
    assert.ok(
      BACK_TO_SIGN_IN.includes(`className="${BACK_TO_SIGN_IN_CLASS}"`),
      'Back to sign in keeps its exact classes with the focus pair appended',
    );
    assert.ok(BACK_TO_SIGN_IN_CLASS.endsWith(FOCUS_PAIR), 'the focus pair ends the classes');
    assert.equal(count(BACK_TO_SIGN_IN, /focus-visible/g), 2, 'both focus classes appear once');
    assert.equal(count(BACK_TO_SIGN_IN, /className=/g), 1, 'one class attribute');
    assert.equal(BACK_TO_SIGN_IN.includes('focus:outline-none'), false, 'no outline reset is added');
  });

  it('both reset links share the exact class string ending with the focus pair', () => {
    for (const [link, label] of [
      [ASK_FOR_NEW, 'Ask for a new one'],
      [RESET_SIGN_IN, 'Sign in'],
    ] as const) {
      assert.ok(
        link.includes(`className="${RESET_LINK_CLASS}"`),
        `${label}: keeps its exact classes with the focus pair appended`,
      );
      assert.ok(RESET_LINK_CLASS.endsWith(FOCUS_PAIR), `${label}: the focus pair ends the classes`);
      assert.equal(count(link, /focus-visible/g), 2, `${label}: both focus classes appear once`);
      assert.equal(count(link, /className=/g), 1, `${label}: one class attribute`);
      assert.equal(link.includes('focus:outline-none'), false, `${label}: no outline reset is added`);
    }
    assert.equal(count(reset, new RegExp(RESET_LINK_CLASS, 'g')), 2, 'both reset links share the class');
  });

  it('keeps each to target, label and surrounding paragraph untouched', () => {
    assert.ok(BACK_TO_SIGN_IN.includes('to="/sign-in"'), 'Back to sign in still targets /sign-in');
    assert.ok(BACK_TO_SIGN_IN.includes('Back to sign in'), 'Back to sign in keeps its label');
    assert.ok(
      forgot.includes('<p className="mt-6 text-center text-sm">'),
      'the forgot footer paragraph stays',
    );

    assert.ok(ASK_FOR_NEW.includes('to="/forgot-password"'), 'Ask for a new one still targets /forgot-password');
    assert.ok(ASK_FOR_NEW.includes('Ask for a new one'), 'Ask for a new one keeps its label');
    assert.ok(RESET_SIGN_IN.includes('to="/sign-in"'), 'Sign in still targets /sign-in');
    assert.ok(RESET_SIGN_IN.includes('Sign in'), 'Sign in keeps its label');
    assert.ok(
      reset.includes('This reset link is not valid any more. Links work once, for one hour.'),
      'the invalid-link alert copy stays',
    );
    assert.ok(reset.includes('Your password is changed.'), 'the done status copy stays');
    assert.ok(reset.includes('with the new one.'), 'the done status tail stays');
    assert.ok(
      reset.includes('<p role="alert" className="mt-3 text-sm text-foreground">'),
      'the invalid-link alert role stays',
    );
    assert.ok(
      reset.includes('<p role="status" className="mt-3 text-sm text-foreground">'),
      'the done status role stays',
    );
  });

  it('leaves the already-focused submit buttons unchanged', () => {
    const submitClass = `btn btn-primary flex w-full items-center justify-center gap-2 ${FOCUS_PAIR}`;
    for (const [page, label] of [
      [forgot, '/forgot-password submit'],
      [reset, '/reset-password submit'],
    ] as const) {
      const open = page.indexOf('<button');
      const close = page.indexOf('</button>', open) + '</button>'.length;
      const button = page.slice(open, close);
      assert.ok(button.includes(`className="${submitClass}"`), `${label}: classes untouched`);
      assert.ok(button.includes('type="submit"'), `${label}: stays a submit button`);
      assert.ok(button.includes('disabled={pending}'), `${label}: stays guarded by pending`);
      assert.ok(button.includes('aria-busy={pending}'), `${label}: keeps its busy marker`);
    }
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(forgot, /focus-visible/g), 4, 'the submit button plus the footer link');
    assert.equal(count(forgot, /<Link/g), 1, 'one footer link stays');
    assert.equal(count(forgot, /<button/g), 1, 'the submit button stays alone');
    assert.equal(count(forgot, /type="submit"/g), 1, 'one submit button stays');

    assert.equal(count(reset, /focus-visible/g), 6, 'the submit button plus both reset links');
    assert.equal(count(reset, /<Link/g), 2, 'the two reset links stay');
    assert.equal(count(reset, /<button/g), 1, 'the submit button stays alone');
    assert.equal(count(reset, /type="submit"/g), 1, 'one submit button stays');
  });

  it('adds no new element, state or data path', () => {
    assert.equal(count(forgot, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(reset, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    for (const page of [forgot, reset]) {
      assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'the pages add no data path');
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained footer-link focus styles`);
    }
  });
});

/**
 * The "We will email you a link…" hint on `/forgot-password` is announced
 * with the email field.
 *
 * The form renders a hint paragraph right below the form opening and directly
 * above the Email field, but the paragraph had no `id` and the input's
 * `aria-describedby` only pointed at the error paragraph while an error was
 * present, so a screen reader tabbing to the field heard just "Email" without
 * the promise of a reset link (WCAG 1.3.1/3.3.2).
 *
 * This file locks the static `forgot-password-help` id as the first attribute
 * of the hint paragraph, the conditional `aria-describedby` on the email
 * input (help always, error appended while present), the input wiring and
 * attribute order (the `aria-invalid` marker layered on the same input is
 * locked here and in `tests/auth-input-invalid.test.ts`), the form
 * surroundings (label, error alert, submit button, busy status, back link,
 * feature/sent branches), the file-wide counts, and that no data path was
 * added. A static id is enough because the page renders one form.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'forgot-password.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HINT_ID = 'forgot-password-help';
const ERROR_ID = 'forgot-password-error';
const HINT_PARAGRAPH =
  '<p id="forgot-password-help" className="text-sm text-muted-foreground">We will email you a link to choose a new password.</p>';
const DESCRIBED_BY = "aria-describedby={error ? 'forgot-password-help forgot-password-error' : 'forgot-password-help'}";

/** The opening tag of the `<input>` whose `id` is `id`. */
function inputTag(id: string) {
  const idIdx = page.indexOf(`id="${id}"`);
  assert.ok(idIdx > 0, `the "${id}" input is rendered`);
  const open = page.lastIndexOf('<input', idIdx);
  assert.ok(open > 0, `the "${id}" input has an opening tag`);
  const close = page.indexOf('/>', idIdx);
  assert.ok(close > idIdx, `the "${id}" input is self-closing`);
  return page.slice(open, close + '/>'.length);
}

describe('/forgot-password: the hint paragraph carries a static id', () => {
  it('puts the id first on the hint paragraph, exactly once', () => {
    assert.equal(page.split(HINT_PARAGRAPH).length - 1, 1, 'the described paragraph matches exactly once');
    assert.equal(count(page, new RegExp(`id="${HINT_ID}"`, 'g')), 1, 'the hint id appears once');
    const paragraphStart = page.indexOf(HINT_PARAGRAPH);
    assert.equal(page.slice(paragraphStart, paragraphStart + `<p id="${HINT_ID}"`.length), `<p id="${HINT_ID}"`, 'the id is the first attribute');
    assert.equal(page.includes(`<p ${HINT_ID}`), false, 'the id is a quoted attribute');
  });

  it('sits inside the form, above the Email label', () => {
    const formStart = page.indexOf('<form onSubmit={onSubmit}');
    const hintAt = page.indexOf(HINT_PARAGRAPH);
    const labelAt = page.indexOf('htmlFor="reset-email"');
    assert.ok(formStart > 0, 'the form is rendered');
    assert.ok(hintAt > formStart, 'the hint paragraph sits inside the form');
    assert.ok(labelAt > hintAt, 'the hint paragraph sits above the Email label');
  });
});

describe('/forgot-password: the email input is described by the hint', () => {
  it('carries one conditional aria-describedby naming the hint and the error', () => {
    const tag = inputTag('reset-email');
    assert.equal(page.split(DESCRIBED_BY).length - 1, 1, 'the conditional reference matches exactly once');
    assert.ok(tag.includes(DESCRIBED_BY), 'the reference sits on the email input');
    assert.equal(count(tag, /aria-describedby=/g), 1, 'the input carries the reference once');
    const expressionStart = tag.indexOf('aria-describedby=');
    const expressionEnd = tag.indexOf('}', expressionStart);
    const expression = tag.slice(expressionStart, expressionEnd + 1);
    assert.ok(expression.includes(`'${HINT_ID} ${ERROR_ID}'`), 'the help id precedes the error id inside the error branch');
    assert.ok(expression.includes(`: '${HINT_ID}'`), 'the help id is announced on its own when no error is present');
    assert.equal(expression.includes('undefined'), false, 'the hint is always announced, error or not');
  });

  it('keeps the input wiring and attribute order untouched', () => {
    const tag = inputTag('reset-email');
    const order = [
      'id="reset-email"',
      'type="email"',
      'className="form-input"',
      'value={email}',
      'onChange={(e) => setEmail(e.target.value)}',
      'autoComplete="email"',
      DESCRIBED_BY,
    ];
    let previous = -1;
    for (const attribute of order) {
      const at = tag.indexOf(attribute);
      assert.ok(at !== -1, `${attribute} stays on the input`);
      assert.ok(at > previous, `${attribute} keeps its position`);
      previous = at;
    }
    assert.equal(count(tag, / id=/g), 1, 'no extra id on the input');
    assert.equal(count(tag, /aria-label=/g), 0, 'no aria-label is added');
    assert.equal(count(tag, /aria-labelledby=/g), 0, 'no aria-labelledby is added');
    assert.equal(count(tag, /aria-invalid=\{error \? true : undefined\}/g), 1, 'the input is marked invalid while the error is shown');
    assert.equal(count(tag, /aria-errormessage/g), 0, 'no aria-errormessage is added');
  });

  it('keeps the label wired to the input', () => {
    assert.ok(page.includes('<label className="form-label" htmlFor="reset-email">'), 'the Email label stays');
    assert.equal(count(page, /htmlFor="reset-email"/g), 1, 'one label pair');
  });
});

describe('/forgot-password: the form surroundings stay locked', () => {
  it('keeps the error paragraph, submit button and busy status', () => {
    assert.ok(page.includes(`<p role="alert" id="${ERROR_ID}" className="form-error">`), 'the error paragraph keeps its role, id and class');
    assert.equal(count(page, /role="alert"/g), 1, 'the form error stays the only alert');
    assert.ok(page.includes('type="submit"'), 'the submit button stays');
    assert.ok(page.includes('disabled={pending}'), 'the submit button still disables while pending');
    assert.ok(page.includes('aria-busy={pending}'), 'the submit button still announces busy');
    assert.ok(page.includes('Send the reset link'), 'the submit label stays');
    assert.ok(page.includes('<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />'), 'the spinner stays hidden');
    assert.ok(page.includes("<p role=\"status\" aria-live=\"polite\" className=\"sr-only\">"), 'the busy status line stays');
    assert.ok(page.includes("{pending ? 'Sending the reset link…' : ''}"), 'the status text still clears when idle');
  });

  it('keeps the heading, back link and feature/sent branches', () => {
    assert.ok(page.includes('<h1 className="text-xl font-semibold text-foreground">Reset your password</h1>'), 'the heading stays');
    assert.ok(page.includes('to="/sign-in"'), 'the back link still targets /sign-in');
    assert.ok(page.includes('Back to sign in'), 'the back link label stays');
    assert.ok(page.includes('!features.passwordReset'), 'the feature-flag branch stays');
    assert.ok(page.includes('If an account uses that email, a reset link is on its way. It works for one hour.'), 'the sent branch copy stays');
  });
});

describe('/forgot-password: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 1, 'one conditional reference on the single input');
    assert.equal(count(page, / id="/g), 3, 'the hint id joins the input id and the error id');
    assert.equal(count(page, /<form/g), 1, 'the one form stays');
    assert.equal(count(page, /<input/g), 1, 'the one input stays');
    assert.equal(count(page, /<label/g), 1, 'the one label stays');
    assert.equal(count(page, /<button/g), 1, 'the one button stays');
    assert.equal(count(page, /type="submit"/g), 1, 'the submit button stays');
    assert.equal(count(page, /type="button"/g), 0, 'no plain button is introduced');
    assert.equal(count(page, /aria-busy/g), 1, 'the busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the one live region stays');
    assert.equal(count(page, /disabled=/g), 1, 'the one disabled guard stays');
    assert.equal(count(page, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(page, /useId/g), 0, 'no useId is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(readFileSync(file, 'utf8').includes(HINT_ID), false, `${file} gained the hint id`);
    }
  });
});

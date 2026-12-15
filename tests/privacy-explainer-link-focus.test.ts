/**
 * Keyboard focus is visible on the two "How your data is handled" privacy
 * explainer links of the account panels at the bottom of `/profile`.
 *
 * Both `src/components/ApiAccess.tsx` and `src/components/DeleteAccount.tsx`
 * render exactly one `<Link to="/privacy" className="font-medium
 * text-primary hover:underline">` with the identical literal class string,
 * which relied on the browser's default outline only — `src/styles.css` has
 * no global `:focus-visible` rule, so a keyboard user tabbing to the link saw
 * no focus indicator while every button and input of both panels already had
 * one. This file locks the exact class string now ending with the two focus
 * classes (old classes kept and not reordered), exactly one class attribute
 * without `focus:outline-none`, the untouched `to="/privacy"`, label and
 * companion paragraphs (the ApiAccess intro now carries
 * `id="api-access-hint"` from the `aria-describedby` wiring; DeleteAccount
 * keeps the plain tag), the already-focused controls of both panels, the
 * file-wide counts, and that no server function, RPC schema or migration was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const API_FILE = join(ROOT, 'src', 'components', 'ApiAccess.tsx');
const DELETE_FILE = join(ROOT, 'src', 'components', 'DeleteAccount.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const api = source(API_FILE);
const account = source(DELETE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const LINK_CLASS = `font-medium text-primary hover:underline ${FOCUS_PAIR}`;
const LINK_TAG = `<Link to="/privacy" className="${LINK_CLASS}">`;

/** The full opening tag of the single privacy link in `page`. */
const linkTagOf = (page: string) => {
  const open = page.indexOf('<Link to="/privacy"');
  assert.ok(open > 0, 'the privacy link is rendered');
  return page.slice(open, page.indexOf('>', open) + 1);
};

const panels = [
  {
    name: 'ApiAccess',
    file: API_FILE,
    page: api,
    tag: linkTagOf(api),
    intro: '<p id="api-access-hint" className="mt-1 text-sm text-muted-foreground">',
  },
  {
    name: 'DeleteAccount',
    file: DELETE_FILE,
    page: account,
    tag: linkTagOf(account),
    intro: '<p id={ids.hint} className="mt-1 text-sm text-muted-foreground">',
  },
];

/** Already-focused literal class strings, shared with the older guard tests. */
const API_CREATE_CLASS =
  'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary';
const API_COPY_CLASS =
  'inline-flex items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary';
const API_REVOKE_CLASS =
  'rounded-lg px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-500/10 dark:text-red-400 focus-visible:outline-2 focus-visible:outline-primary';
const API_INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const DELETE_TRIGGER_CLASS =
  'mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-400';
const DELETE_SUBMIT_CLASS =
  'inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-60';
const DELETE_KEEP_CLASS =
  'inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary';
const DELETE_INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';

describe('Privacy explainer links: both panels show keyboard focus', () => {
  it('each link keeps the exact class string ending with the focus pair exactly once', () => {
    assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), 'the focus classes end the class string');
    for (const { name, page, tag } of panels) {
      assert.equal(count(page, /<Link to="\/privacy"/g), 1, `${name} keeps exactly one privacy link`);
      assert.ok(page.includes(LINK_TAG), `${name} keeps the exact link class string`);
      assert.equal(count(tag, /className="/g), 1, `${name} has exactly one class attribute`);
      assert.equal(count(tag, /focus-visible/g), 2, `${name} carries both focus classes once`);
      assert.equal(count(tag, /focus:outline-none/g), 0, `${name} adds no focus:outline-none`);
      assert.equal(count(tag, /</g), 1, `${name} keeps a single opening tag`);
    }
  });

  it('keeps to="/privacy", the label and the companion paragraphs untouched', () => {
    for (const { name, page, intro } of panels) {
      assert.ok(page.includes('<Link to="/privacy"'), `${name} keeps its destination`);
      assert.equal(count(page, /How your data is handled/g), 1, `${name} keeps its label once`);
      assert.ok(page.includes(intro), `${name} keeps its intro paragraph`);
    }
    assert.ok(
      api.includes('A key lets an assistant or tool you trust <strong>read</strong> the same brief'),
      'ApiAccess keeps its read-only promise sentence',
    );
    assert.ok(
      api.includes('know, where you struggle and what is next. It can never change anything, and you can revoke it at any time.'),
      'ApiAccess keeps its revoke sentence',
    );
    assert.ok(
      account.includes('Deleting your account removes your sign-in and everything in this workspace: learners, concepts, progress,'),
      'DeleteAccount keeps its scope sentence',
    );
    assert.ok(
      account.includes('quiz results, lessons and the activity log. This cannot be undone.'),
      'DeleteAccount keeps its warning sentence',
    );
  });

  it('keeps every already-focused control of both panels unchanged', () => {
    assert.ok(api.includes(`className="${API_CREATE_CLASS}"`), 'the Create a read-only key button keeps its focus pair');
    assert.ok(api.includes(`className="${API_COPY_CLASS}"`), 'the Copy button keeps its focus pair');
    assert.ok(api.includes(`className="${API_REVOKE_CLASS}"`), 'the Revoke button keeps its focus pair');
    assert.ok(api.includes(`className="${API_INPUT_CLASS}"`), 'the key-name input keeps its focus ring');

    assert.ok(account.includes(`className="${DELETE_TRIGGER_CLASS}"`), 'the Delete my account… trigger keeps its ring');
    assert.ok(account.includes(`className="${DELETE_SUBMIT_CLASS}"`), 'the submit keeps its ring');
    assert.ok(account.includes(`className="${DELETE_KEEP_CLASS}"`), 'the Keep my account button keeps its focus pair');
    assert.equal(
      count(account, new RegExp(DELETE_INPUT_CLASS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')),
      2,
      'both form inputs keep their ring',
    );
  });

  it('keeps tab order and pressed state untouched, and only DeleteAccount moves form focus', () => {
    for (const { name, page } of panels) {
      assert.doesNotMatch(page, /tabIndex|tabindex/, `${name} adds no tab order change`);
      assert.equal(count(page, /aria-pressed/g), 0, `${name} adds no pressed toggle`);
    }
    assert.doesNotMatch(api, /\.focus\(/, 'ApiAccess adds no focus call');
    assert.equal(count(account, /\.focus\(/g), 2, 'DeleteAccount only focuses the password input and its trigger');
    assert.equal(count(account, /requestAnimationFrame/g), 2, 'both focus moves wait one frame');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(api, /focus-visible/g), 10, 'the key-name input, three focus pairs and the new link pair');
    assert.equal(count(api, /<Link/g), 1, 'only the privacy link stays');
    assert.equal(count(api, /<button/g), 3, 'create, copy and revoke stay');

    assert.equal(count(account, /focus-visible/g), 13, 'the existing focus classes plus the new link pair');
    assert.equal(count(account, /<Link/g), 1, 'only the privacy link stays');
    assert.equal(count(account, /<button/g), 3, 'the trigger, submit and cancel stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const { name, page } of panels) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, `${name} adds no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained focus styles`);
    }
  });
});

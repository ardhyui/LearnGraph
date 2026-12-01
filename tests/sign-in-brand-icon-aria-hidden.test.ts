/**
 * The brand icon on `/sign-in` is hidden from screen readers.
 *
 * The page pairs its two lucide icons with visible text: the `Network` brand
 * icon sits next to the `<h1>LearnGraph</h1>` heading, and the `Loader2`
 * spinner sits inside the submit button that already has a visible label.
 * Without `aria-hidden`, assistive technology announces the icon names again
 * next to that text — for the brand icon that means hearing "network" before
 * the product name on every sign-in. This cycle adds `aria-hidden="true"` to
 * the brand icon only; the spinner was already hidden. No server function,
 * RPC schema or migration is involved.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'sign-in.tsx');
const BUTTON_FOCUS_TEST = join(ROOT, 'tests', 'auth-button-focus.test.ts');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The brand icon that gained `aria-hidden="true"` this cycle. */
const BRAND_ICON = '<Network className="h-5 w-5" aria-hidden="true" />';

/** The spinner icon that was already hidden and must stay untouched. */
const SPINNER_ICON = '<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />';

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS = /<(Network|Loader2)\b[^>]*\/>/g;

describe('/sign-in: the brand icon is hidden from screen readers', () => {
  it('hides the brand icon exactly once with its original class', () => {
    assert.equal(page.split(BRAND_ICON).length - 1, 1, 'the brand icon carries aria-hidden once');
    assert.equal(
      page.split('<Network className="h-5 w-5" />').length - 1,
      0,
      'the unhidden brand icon is gone',
    );
    assert.equal(
      count(page, /<Network className="h-5 w-5"/g),
      1,
      'the brand icon keeps its single class and component',
    );
  });

  it('leaves the already-hidden spinner unchanged', () => {
    assert.equal(page.split(SPINNER_ICON).length - 1, 1, 'the submit spinner stays hidden');
    assert.equal(
      count(page, /<Loader2 className="h-4 w-4 animate-spin"/g),
      1,
      'the spinner is not confused with the brand icon',
    );
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 2, 'the page still renders two literal lucide icons');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'both literal lucide icons are decorative and hidden');
  });

  it('keeps the heading, copy, form controls and footer links', () => {
    assert.ok(page.includes('<h1 className="text-xl font-semibold">LearnGraph</h1>'), 'the brand heading stays');
    assert.ok(page.includes("mode === 'sign-in' ? 'Sign in to your workspace' : 'Create your account'"), 'the subtitle stays');
    assert.equal(count(page, /type="submit"/g), 1, 'the submit button stays');
    assert.equal(count(page, /type="button"/g), 1, 'the mode toggle stays');
    assert.equal(count(page, /<Link/g), 2, 'the two footer links stay');
    assert.ok(page.includes('Forgot your password?'), 'the forgot-password link copy stays');
    assert.ok(page.includes('How your data is handled'), 'the privacy link copy stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 2, 'the spinner plus the brand icon');
    assert.equal(count(page, /focus-visible/g), 8, 'the four focus pairs stay');
    assert.equal(count(page, /<button/g), 2, 'the submit button and the toggle stay');
    assert.equal(count(page, /type="button"/g), 1, 'one plain toggle stays');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button stays');
    assert.equal(count(page, /aria-busy/g), 1, 'the pending busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the polite status line stays');
    assert.equal(count(page, /aria-pressed/g), 0, 'no toggle state is added');
  });

  it('updates the shared sign-in count guard to two hidden icons', () => {
    const focusTest = source(BUTTON_FOCUS_TEST);
    assert.ok(
      focusTest.includes("assert.equal(count(signIn, /aria-hidden/g), 2, 'the spinner and the brand icon stay hidden');"),
      'the auth button focus test counts both hidden icons',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('Network className'), false, `${file} gained the brand icon`);
    }
  });
});

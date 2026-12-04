/**
 * Keyboard focus is visible on the two "How your data is handled" links
 * rendered in the account section at the bottom of `/profile`
 * (`src/components/ApiAccess.tsx` and `src/components/DeleteAccount.tsx`).
 *
 * Both panels carry exactly one `<Link to="/privacy">` with the literal class
 * `font-medium text-primary hover:underline`, which relied on the browser
 * outline only — and `src/styles.css` has no global `:focus-visible` rule —
 * so a keyboard user tabbing through the account section saw no focus
 * indicator on either link, while every button and input of both panels
 * already showed one. The sign-in privacy link and the `/privacy` page
 * itself are already focused (PR #216/#241) and are not touched here.
 *
 * This file locks the exact class string of each link now ending with the
 * two focus classes (old classes kept and not reordered, no
 * `focus:outline-none` added), exactly one class attribute each, the
 * untouched `to`/label and companion paragraphs, the already-focused
 * buttons of both panels, the file-wide counts of both files, and that no
 * server function, RPC schema or migration was added.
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

/** The opening tag of the privacy link inside `text`. */
const privacyLink = (text: string) => {
  const labelIdx = text.indexOf('How your data is handled');
  assert.ok(labelIdx > 0, 'the privacy link label is rendered');
  const open = text.lastIndexOf('<Link', labelIdx);
  assert.ok(open >= 0, 'the label has a Link opening tag');
  const close = text.indexOf('>', open);
  assert.ok(close > open, 'the Link opening tag is closed');
  assert.equal(
    text.slice(open, labelIdx).includes('</Link>'),
    false,
    'the label is inside its link',
  );
  return text.slice(open, close + 1);
};

const API_LINK = privacyLink(api);
const DELETE_LINK = privacyLink(account);

const PANELS: Array<{ name: string; text: string; link: string }> = [
  { name: 'ApiAccess', text: api, link: API_LINK },
  { name: 'DeleteAccount', text: account, link: DELETE_LINK },
];

describe('privacy explainer link: both links show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, text, link } of PANELS) {
      assert.ok(link.includes(`className="${LINK_CLASS}"`), `${name} keeps its exact classes`);
      assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.ok(!LINK_CLASS.includes('focus:outline-none'), `${name} adds no focus:outline-none`);
      assert.equal(count(link, /className=/g), 1, `${name} has one class attribute`);
      assert.equal(count(link, /focus-visible/g), 2, `${name} has both focus classes`);
      assert.equal(
        count(text, new RegExp(LINK_CLASS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')),
        1,
        `${name} renders the locked class once`,
      );
      assert.equal(
        count(text, /className="font-medium text-primary hover:underline"/g),
        0,
        `${name} keeps no old class list without the focus pair`,
      );
    }
  });

  it('keeps the destination, the label and adds no attributes to the links', () => {
    for (const { name, text, link } of PANELS) {
      assert.ok(link.includes('to="/privacy"'), `${name} keeps the privacy destination`);
      assert.ok(
        link.indexOf('to="/privacy"') < link.indexOf('className='),
        `${name} keeps to before the class`,
      );
      assert.equal(count(text, /How your data is handled/g), 1, `${name} keeps the label once`);
      assert.equal(/tabIndex|tabindex/.test(link), false, `${name} gains no tabIndex`);
      assert.equal(
        /aria-busy|aria-pressed|aria-label|disabled=|role=/.test(link),
        false,
        `${name} gains no state attribute`,
      );
    }
  });

  it('keeps each companion paragraph untouched', () => {
    assert.ok(
      api.includes(
        'A key lets an assistant or tool you trust <strong>read</strong> the same brief',
      ),
      'the ApiAccess intro paragraph stays',
    );
    assert.ok(
      api.includes('It can never change anything, and you can revoke it at any time.'),
      'the ApiAccess intro paragraph keeps its second line',
    );
    assert.ok(
      account.includes(
        'Deleting your account removes your sign-in and everything in this workspace: learners, concepts, progress,',
      ),
      'the DeleteAccount intro paragraph stays',
    );
    assert.ok(
      account.includes('This cannot be undone.'),
      'the DeleteAccount intro paragraph keeps its second line',
    );
  });
});

describe('privacy explainer link: the already-focused controls stay unchanged', () => {
  it('keeps the three ApiAccess buttons and the key-name input as they were', () => {
    assert.equal(
      count(
        api,
        /inline-flex min-h-9 items-center justify-center gap-1\.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary\/90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary/g,
      ),
      1,
      'the create button keeps its focus pair',
    );
    assert.equal(
      count(
        api,
        /inline-flex items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium hover:bg-primary\/10 focus-visible:outline-2 focus-visible:outline-primary/g,
      ),
      1,
      'the copy button keeps its focus pair',
    );
    assert.equal(
      count(
        api,
        /rounded-lg px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-500\/10 dark:text-red-400 focus-visible:outline-2 focus-visible:outline-primary/g,
      ),
      1,
      'the revoke button keeps its focus pair',
    );
    assert.equal(
      count(api, /focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/g),
      1,
      'the key-name input keeps its focus ring',
    );
    assert.ok(api.includes('<form onSubmit={create}'), 'the create-key form stays');
    assert.ok(api.includes('onClick={() => void copy()}'), 'the copy handler stays');
    assert.ok(api.includes('onClick={() => void revoke(k)}'), 'the revoke handler stays');
  });

  it('keeps the three DeleteAccount buttons and both inputs as they were', () => {
    assert.equal(
      count(
        account,
        /mt-3 inline-flex min-h-9 items-center gap-1\.5 rounded-lg border border-red-500\/40 px-3 py-1\.5 text-sm font-medium text-red-700 hover:bg-red-500\/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-400/g,
      ),
      1,
      'the closed-state trigger keeps its focus ring',
    );
    assert.equal(
      count(
        account,
        /inline-flex min-h-9 items-center gap-1\.5 rounded-lg bg-red-600 px-3 py-1\.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-60/g,
      ),
      1,
      'the submit button keeps its focus ring',
    );
    assert.equal(
      count(
        account,
        /inline-flex min-h-9 items-center rounded-lg px-3 py-1\.5 text-sm font-medium text-muted-foreground hover:bg-primary\/10 hover:text-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary/g,
      ),
      1,
      'the cancel button keeps its focus pair',
    );
    assert.equal(
      count(account, /focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/g),
      2,
      'both inputs keep their focus ring',
    );
    assert.ok(account.includes('authClient.deleteUser({ password })'), 'the delete call stays');
    assert.ok(account.includes('window.location.assign'), 'the full reload stays');
  });
});

describe('privacy explainer link: the shells and counts stay locked', () => {
  it('keeps both section shells and their headings', () => {
    assert.ok(
      api.includes(
        '<section aria-labelledby={ids.heading} className="mt-10 rounded-xl border border-border p-4 sm:p-6" data-testid="api-access">',
      ),
      'the ApiAccess section shell stays',
    );
    assert.ok(
      account.includes(
        '<section aria-labelledby={ids.heading} className="mt-10 rounded-xl border border-red-500/30 p-4 sm:p-6" data-testid="delete-account">',
      ),
      'the DeleteAccount section shell stays',
    );
    assert.ok(api.includes('Connect an AI assistant'), 'the ApiAccess heading stays');
    assert.ok(account.includes('Your account'), 'the DeleteAccount heading stays');
  });

  it('matches the file-wide counts of both files', () => {
    assert.equal(
      count(api, /focus-visible/g),
      10,
      'the key-name input and three button pairs plus the link pair',
    );
    assert.equal(count(api, /<Link/g), 1, 'the privacy link stays the only link');
    assert.equal(count(api, /<button/g), 3, 'create, copy and revoke stay');

    assert.equal(
      count(account, /focus-visible/g),
      13,
      'the existing focus classes plus the link pair',
    );
    assert.equal(count(account, /<Link/g), 1, 'the privacy link stays the only link');
    assert.equal(count(account, /<button/g), 3, 'the trigger, submit and cancel stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(api),
      false,
      'ApiAccess adds no data path',
    );
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(account),
      false,
      'DeleteAccount adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained focus styles`);
    }
  });
});

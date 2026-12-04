/**
 * Keyboard focus is visible on the system status Refresh button
 * (`src/routes/status.tsx`).
 *
 * The page header renders exactly one button — **Refresh**, which re-runs the
 * existing `fetchStatus`. It already had `type="button"`, `disabled` and
 * `aria-busy` wiring (guarded by `tests/status-refresh-status.test.ts`), but
 * no `:focus-visible` style, and `src/styles.css` has no global rule, so a
 * keyboard user tabbing to it saw no focus indicator. This file locks the
 * exact class string with the two focus classes appended at the end, the
 * button attributes in order, its decorative spinner icon and label, and the
 * file-wide counts. No server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'status.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const REFRESH_CLASS =
  'flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary';

/** The Refresh button, from its opening tag to its `</button>`. */
const buttonStart = page.indexOf('<button');
assert.ok(buttonStart > 0, 'the Refresh button is rendered');
const buttonEnd = page.indexOf('</button>', buttonStart) + '</button>'.length;
const BUTTON = page.slice(buttonStart, buttonEnd);

describe('/status: the Refresh button shows keyboard focus', () => {
  it('keeps the exact class string with the focus classes at the end', () => {
    assert.ok(
      BUTTON.includes(`className="${REFRESH_CLASS}"`),
      'the Refresh classes stay with the focus pair appended',
    );
    assert.ok(REFRESH_CLASS.endsWith(FOCUS_PAIR), 'the focus classes end the class string');
    assert.equal(
      BUTTON.indexOf(REFRESH_CLASS),
      BUTTON.indexOf(`"${REFRESH_CLASS}"`) + 1,
      'the class string is a single string attribute',
    );
  });

  it('carries the focus pair exactly once', () => {
    assert.equal(count(BUTTON, /focus-visible/g), 2, 'both focus classes are on the button');
  });
});

describe('/status: the Refresh button keeps its behaviour', () => {
  it('keeps type, handler, disabled and busy in order', () => {
    assert.ok(BUTTON.startsWith('<button'), 'the button is still a plain button');
    assert.ok(BUTTON.includes('type="button"'), 'type="button" stays');
    assert.ok(BUTTON.includes('onClick={fetchStatus}'), 'the handler still reuses fetchStatus');
    assert.ok(BUTTON.includes('disabled={loading}'), 'disabled follows loading');
    assert.ok(BUTTON.includes('aria-busy={loading}'), 'aria-busy is still driven by loading');
    assert.ok(
      BUTTON.indexOf('type="button"') < BUTTON.indexOf('onClick=') &&
        BUTTON.indexOf('onClick=') < BUTTON.indexOf('disabled=') &&
        BUTTON.indexOf('disabled=') < BUTTON.indexOf('aria-busy=') &&
        BUTTON.indexOf('aria-busy=') < BUTTON.indexOf('className='),
      'type, handler, disabled, busy and class order stays',
    );
  });

  it('keeps the decorative spinner icon and the label untouched', () => {
    assert.ok(
      BUTTON.includes(
        "<RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden=\"true\" />",
      ),
      'the spinner keeps its size, loading class and hidden state',
    );
    assert.equal(count(BUTTON, />\s*Refresh\s*</g), 1, 'the Refresh label stays once');
  });
});

describe('/status: the reload flow stays intact', () => {
  it('keeps the status line right after the button', () => {
    assert.ok(page.includes('<p role="status" aria-live="polite" className="sr-only">'), 'the status line stays');
    assert.ok(
      page.indexOf('<p role="status" aria-live="polite"') > buttonEnd,
      'the announcement still follows the button',
    );
  });

  it('keeps the auto-refresh interval and the quick action links', () => {
    assert.equal(count(page, /setInterval\(fetchStatus, 30000\)/g), 1, 'the 30-second interval stays');
    assert.ok(page.includes('Run Functional Tests'), 'the tests link stays');
    assert.ok(page.includes('View Gap Analysis'), 'the gaps link stays');
    assert.ok(page.includes('View Recommendations'), 'the recommendations link stays');
  });
});

describe('/status: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 8, 'one focus pair on the button and three quick action links');
    assert.equal(count(page, /<button/g), 1, 'the single button stays');
    assert.equal(count(page, /type="button"/g), 1, 'the button stays a plain button');
    assert.equal(count(page, /aria-busy/g), 1, 'the single busy marker stays');
    assert.equal(count(page, /aria-live/g), 1, 'the single live region stays');
    assert.equal(count(page, /disabled=/g), 1, 'the single disabled guard stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

/**
 * Keyboard focus is visible on the Download workspace button
 * (`src/components/DownloadWorkspace.tsx`).
 *
 * The component renders exactly one button — **Download workspace (JSON)**,
 * shown on Admin → Learners. It already had `type="button"`, `disabled`,
 * `aria-busy` and its `sr-only` status line (guarded by
 * `tests/workspace-export.test.ts`), but no `:focus-visible` style, and
 * `src/styles.css` has no global rule, so a keyboard user tabbing to it saw
 * no focus indicator. This file locks the exact class string with the two
 * focus classes appended at the end, the button attributes in order, its
 * `data-testid`, its decorative icons and conditional labels, and the
 * file-wide counts. No server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'DownloadWorkspace.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const component = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const DOWNLOAD_CLASS =
  'btn btn-secondary inline-flex min-h-10 items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-primary';

/** The Download button, from its opening tag to its `</button>`. */
const buttonStart = component.indexOf('<button');
assert.ok(buttonStart > 0, 'the Download button is rendered');
const buttonEnd = component.indexOf('</button>', buttonStart) + '</button>'.length;
const BUTTON = component.slice(buttonStart, buttonEnd);

describe('DownloadWorkspace: the Download button shows keyboard focus', () => {
  it('keeps the exact class string with the focus classes at the end', () => {
    assert.ok(
      BUTTON.includes(`className="${DOWNLOAD_CLASS}"`),
      'the Download classes stay with the focus pair appended',
    );
    assert.ok(DOWNLOAD_CLASS.endsWith(FOCUS_PAIR), 'the focus classes end the class string');
    assert.equal(
      BUTTON.indexOf(DOWNLOAD_CLASS),
      BUTTON.indexOf(`"${DOWNLOAD_CLASS}"`) + 1,
      'the class string is a single string attribute',
    );
  });

  it('carries the focus pair exactly once', () => {
    assert.equal(count(BUTTON, /focus-visible/g), 2, 'both focus classes are on the button');
  });
});

describe('DownloadWorkspace: the Download button keeps its behaviour', () => {
  it('keeps type, handler, disabled, busy and testid in order', () => {
    assert.ok(BUTTON.startsWith('<button'), 'the button is still a plain button');
    assert.ok(BUTTON.includes('type="button"'), 'type="button" stays');
    assert.ok(BUTTON.includes('onClick={() => void download()}'), 'the handler still runs download');
    assert.ok(BUTTON.includes('disabled={!isReady || busy}'), 'disabled still follows readiness and busy');
    assert.ok(BUTTON.includes('aria-busy={busy}'), 'aria-busy is still driven by busy');
    assert.ok(BUTTON.includes('data-testid="download-workspace"'), 'the test id stays');
    assert.ok(
      BUTTON.indexOf('type="button"') < BUTTON.indexOf('onClick=') &&
        BUTTON.indexOf('onClick=') < BUTTON.indexOf('disabled=') &&
        BUTTON.indexOf('disabled=') < BUTTON.indexOf('aria-busy=') &&
        BUTTON.indexOf('aria-busy=') < BUTTON.indexOf('data-testid=') &&
        BUTTON.indexOf('data-testid=') < BUTTON.indexOf('className='),
      'type, handler, disabled, busy, testid and class order stays',
    );
  });

  it('keeps the decorative icons and the conditional labels', () => {
    assert.ok(
      BUTTON.includes('<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />'),
      'the busy spinner stays decorative',
    );
    assert.ok(
      BUTTON.includes('<Download className="h-4 w-4" aria-hidden="true" />'),
      'the download icon stays decorative',
    );
    assert.ok(
      BUTTON.includes("{busy ? 'Preparing workspace…' : 'Download workspace (JSON)'}"),
      'the conditional label stays',
    );
  });
});

describe('DownloadWorkspace: the export flow stays intact', () => {
  it('still reads through the existing account-scoped RPCs only', () => {
    assert.ok(component.includes('buildWorkspaceExport'), 'the builder stays');
    assert.ok(component.includes('workspaceExportFileName'), 'the file name helper stays');
    for (const call of ['db.listLearnerProfiles()', 'db.listConcepts()', 'db.listEdges()', 'db.getLearnerKnowledgeStates(']) {
      assert.ok(component.includes(call), `missing ${call}`);
    }
    assert.equal(/createServerFn/.test(component), false, 'no server function is added');
  });

  it('keeps the status and error lines after the button', () => {
    assert.ok(component.includes('<p aria-live="polite" role="status"'), 'the status line stays');
    assert.ok(
      component.indexOf('<p aria-live="polite" role="status"') > buttonEnd,
      'the status line still follows the button',
    );
    assert.ok(component.includes('Could not prepare your download. Please try again.'), 'the error copy stays');
  });
});

describe('DownloadWorkspace: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(component, /focus-visible/g), 2, 'one focus pair on the single button');
    assert.equal(count(component, /<button/g), 1, 'the single button stays');
    assert.equal(count(component, /type="button"/g), 1, 'the button stays a plain button');
    assert.equal(count(component, /aria-busy/g), 1, 'the single busy marker stays');
    assert.equal(count(component, /aria-live/g), 1, 'the single live region stays');
    assert.equal(count(component, /disabled=/g), 1, 'the single disabled guard stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(component),
      false,
      'the component adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained component focus styles`);
    }
  });
});

/**
 * The "Download workspace (JSON)" button is marked invalid while an error is
 * shown (`DownloadWorkspace`).
 *
 * `src/components/DownloadWorkspace.tsx` (used in Admin → Learners) already
 * ties the button to the error paragraph through a conditional
 * `aria-describedby` (PR #412), but no `aria-invalid` was set, so a screen
 * reader returning to the button after a failed download only heard the
 * message, not the state of the button itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the attribute right after the
 * existing `aria-describedby`, the untouched error paragraph with
 * `role="alert"` and its stable id, the file-wide counts (`aria-invalid=` 1,
 * no `aria-errormessage`), and that no server function, RPC schema or
 * migration was added.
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

const INVALID_LINE = 'aria-invalid={error ? true : undefined}';
const DESCRIPTION = "aria-describedby={error ? 'download-workspace-error' : undefined}";

/** The Download button, from its opening tag to its closing `</button>`. */
const buttonStart = component.indexOf('<button');
assert.ok(buttonStart > 0, 'the Download button is rendered');
const buttonEnd = component.indexOf('</button>', buttonStart) + '</button>'.length;
const button = component.slice(buttonStart, buttonEnd);

describe('DownloadWorkspace: the button is marked invalid while the error is shown', () => {
  it('carries the invalid attribute right after its describedby', () => {
    assert.ok(button.includes(DESCRIPTION), 'the button keeps its conditional association');
    assert.ok(button.includes(INVALID_LINE), 'the button is marked invalid');
    assert.ok(
      button.indexOf(DESCRIPTION) < button.indexOf(INVALID_LINE),
      'the button puts aria-invalid right after aria-describedby',
    );
  });
});

describe('DownloadWorkspace: the error paragraph and surroundings stay locked', () => {
  it('keeps the error paragraph with its role and stable id', () => {
    assert.ok(
      component.includes('<p id="download-workspace-error" role="alert" className="w-full mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph is unchanged',
    );
  });
});

describe('DownloadWorkspace: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(component, /aria-invalid=/g), 1, 'the button is marked invalid');
    assert.equal(count(component, /aria-errormessage/g), 0, 'no aria-errormessage is added');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(component), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('download-workspace-error'), false, `${file} gained the error association`);
    }
  });
});
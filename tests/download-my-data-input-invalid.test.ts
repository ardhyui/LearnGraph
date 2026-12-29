/**
 * The "Your data" download button group is marked invalid while an error is
 * shown (`src/components/DownloadMyData.tsx`, used on the **My learning**
 * card and `/profile`).
 *
 * `src/components/DownloadMyData.tsx` already ties the group of two download
 * buttons to the hint and the error paragraph through a conditional
 * `aria-describedby` (PR #411), but no `aria-invalid` was set, so a screen
 * reader returning to the group after a failed download only heard the
 * message, not the state of the group itself (WCAG 3.3.1). This file locks
 * `aria-invalid={error ? true : undefined}` as the attribute right after the
 * existing `aria-describedby`, the untouched error paragraph with
 * `role="alert"` and its stable id, the `aria-labelledby` heading, the
 * file-wide counts (`aria-invalid=` 1, `aria-errormessage` 0), and that no
 * server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'DownloadMyData.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const panel = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HINT_ID = 'your-data-hint';
const ERROR_ID = 'your-data-error';
const GROUP_DESCRIPTION = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;
const INVALID_LINE = 'aria-invalid={error ? true : undefined}';

/** The button group's opening tag, from `<div role="group"` to its closing `>`. */
const groupStart = panel.indexOf('<div role="group"');
assert.ok(groupStart > 0, 'the download button group is rendered');
const groupEnd = panel.indexOf('>', groupStart) + '>'.length;
const group = panel.slice(groupStart, groupEnd);

describe('DownloadMyData: the button group is marked invalid while the error is shown', () => {
  it('carries the invalid line right after its describedby', () => {
    assert.ok(group.includes(GROUP_DESCRIPTION), 'the group keeps its conditional association');
    assert.ok(group.includes(INVALID_LINE), 'the group is marked invalid');
    assert.ok(
      group.indexOf(GROUP_DESCRIPTION) < group.indexOf(INVALID_LINE),
      'the group puts aria-invalid right after aria-describedby',
    );
  });
});

describe('DownloadMyData: the error paragraph and heading stay locked', () => {
  it('keeps the error paragraph with its role and stable id', () => {
    assert.ok(
      panel.includes('<p id="your-data-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error paragraph keeps its role and classes',
    );
    assert.equal(count(panel, /role="alert"/g), 1, 'one alert line stays');
  });

  it('keeps the heading naming the group', () => {
    assert.ok(panel.includes('aria-labelledby="your-data-heading"'), 'the heading still names the group');
  });
});

describe('DownloadMyData: file-wide counts and no new data path', () => {
  it('matches the aria-invalid counts and adds no aria-errormessage', () => {
    assert.equal(count(panel, /aria-invalid=/g), 1, 'the group marks invalid');
    assert.equal(count(panel, /aria-errormessage/g), 0, 'no aria-errormessage is added');
    assert.equal(
      count(panel, /aria-invalid=/g),
      count(panel, /aria-describedby=/g),
      'one invalid line per association',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(panel), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-invalid'), false, `${file} gained invalid wiring`);
      assert.equal(other.includes('your-data-error'), false, `${file} gained the error id`);
    }
  });
});
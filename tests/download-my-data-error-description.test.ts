/**
 * The "Your data" download error is announced with its button group
 * (`src/components/DownloadMyData.tsx`, used on the **My learning** card and
 * `/profile`).
 *
 * When preparing a download fails, the panel renders a visible `role="alert"`
 * paragraph below the two download buttons. The alert is announced once, but a
 * screen reader returning to **Download progress (CSV)** / **Download
 * everything (JSON)** did not hear that message because the group only
 * referenced the hint paragraph (WCAG 3.3.1/3.3.3). The error paragraph now
 * carries a static id and the group appends it to `aria-describedby` only while
 * an error is present.
 *
 * This file locks the error id as its first attribute, the conditional
 * `aria-describedby` in its original position, the untouched heading, hint,
 * buttons, status line and handler, the file-wide counts, and that no data path
 * was added.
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
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const HINT_ID = 'your-data-hint';
const ERROR_ID = 'your-data-error';
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-sm text-muted-foreground">`;
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">`;
const GROUP_DESCRIPTION = `aria-describedby={error ? '${HINT_ID} ${ERROR_ID}' : '${HINT_ID}'}`;

/** The button group's opening tag, from `<div role="group"` to its closing `>`. */
const groupStart = panel.indexOf('<div role="group"');
assert.ok(groupStart > 0, 'the download button group is rendered');
const groupEnd = panel.indexOf('>', groupStart) + '>'.length;
const group = panel.slice(groupStart, groupEnd);

describe('DownloadMyData: the button group is described by the error too', () => {
  it('appends the error id conditionally, after the hint, before the class', () => {
    assert.equal(countLiteral(panel, GROUP_DESCRIPTION), 1, 'one conditional description reference');
    assert.ok(group.includes(GROUP_DESCRIPTION), 'the group references the hint and the error');
    assert.ok(
      group.indexOf('aria-labelledby="your-data-heading"') < group.indexOf(GROUP_DESCRIPTION),
      'the reference follows the group label',
    );
    assert.ok(
      group.indexOf(GROUP_DESCRIPTION) < group.indexOf('className='),
      'the reference stays before the group class',
    );
    assert.equal(GROUP_DESCRIPTION.includes('undefined'), false, 'the describedby expression never emits an undefined id');
    assert.equal(group.includes('aria-errormessage'), false, 'no second error wiring is introduced');
    assert.equal(count(group, /aria-invalid=/g), 1, 'the group marks invalid');
  });

  it('keeps the group role and its original name', () => {
    assert.ok(group.startsWith('<div role="group"'), 'the group role stays');
    assert.ok(group.includes('aria-labelledby="your-data-heading"'), 'the heading still names the group');
    assert.ok(
      group.includes('className="mt-3 flex flex-col gap-2 sm:flex-row"'),
      'the group classes stay',
    );
  });
});

describe('DownloadMyData: the error paragraph becomes the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(panel, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(panel, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.equal(count(panel, / id="/g), 3, 'the heading, hint and error ids are the only static ids');
  });

  it('keeps the role, classes and rendered message untouched', () => {
    assert.equal(count(panel, /role="alert"/g), 1, 'the single error alert stays');
    const errorStart = panel.indexOf(ERROR_PARAGRAPH);
    const errorEnd = panel.indexOf('</p>', errorStart);
    assert.ok(errorStart > 0 && errorEnd > errorStart, 'the error paragraph stays well formed');
    assert.ok(panel.slice(errorStart, errorEnd).includes('{error}'), 'the error text still renders');
    assert.ok(panel.includes('dark:text-red-400'), 'the error color stays');
  });

  it('keeps the heading and hint paragraph as before', () => {
    assert.ok(
      panel.includes('<h3 id="your-data-heading" className="text-sm font-semibold text-foreground">'),
      'the heading id and classes stay',
    );
    assert.equal(countLiteral(panel, HINT_PARAGRAPH), 1, 'the hint paragraph matches exactly once');
    assert.equal(countLiteral(panel, `id="${HINT_ID}"`), 1, 'the hint id is declared once');
    assert.ok(
      panel.includes('Keep a copy of your progress. The file is made on this device and only includes this learner.'),
      'the hint copy stays',
    );
  });
});

describe('DownloadMyData: the rest of the panel stays locked', () => {
  it('keeps both download buttons and their wiring', () => {
    assert.ok(panel.includes("['csv', 'Download progress (CSV)']"), 'the CSV button stays');
    assert.ok(panel.includes("['json', 'Download everything (JSON)']"), 'the JSON button stays');
    assert.ok(panel.includes('onClick={() => download(kind)}'), 'both buttons keep their handler');
    assert.ok(panel.includes('disabled={!isReady || busy !== null}'), 'the busy guard stays');
    assert.ok(panel.includes('aria-busy={busy === kind}'), 'the per-button busy marker stays');
    assert.ok(panel.includes('<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />'), 'the spinner stays');
    assert.ok(panel.includes('<Download className="h-4 w-4" aria-hidden="true" />'), 'the download icon stays');
  });

  it('keeps the status line and the download flow', () => {
    assert.ok(
      panel.includes(
        "<p aria-live=\"polite\" role=\"status\" className={notice ? 'mt-2 text-sm text-emerald-700 dark:text-emerald-400' : 'sr-only'}>",
      ),
      'the polite status line stays',
    );
    assert.ok(panel.includes('const download = async (kind: Kind) =>'), 'the download handler stays');
    assert.ok(panel.includes('buildLearnerExport({ learner, states, concepts, now })'), 'the export build stays');
    assert.ok(
      panel.includes("setError('Could not prepare your download. Please try again.')"),
      'the visible message stays',
    );
    assert.ok(panel.includes('data-testid="download-my-data"'), 'the panel test id stays');
  });

  it('keeps the expected file-wide counts', () => {
    assert.equal(count(panel, /aria-describedby/g), 1, 'only the group references a description');
    assert.equal(countLiteral(panel, HINT_ID), 3, 'one hint id plus the two conditional branches');
    assert.equal(countLiteral(panel, ERROR_ID), 2, 'one error id plus one reference');
    assert.equal(count(panel, / id="/g), 3, 'the heading, hint and error ids');
    assert.equal(count(panel, / id=/g), 3, 'no dynamic id is introduced');
    assert.equal(count(panel, /<button/g), 1, 'one button element inside the map');
    assert.equal(count(panel, /type="button"/g), 1, 'the download buttons stay plain buttons');
    assert.equal(count(panel, /aria-busy/g), 1, 'the download buttons report busy');
    assert.equal(count(panel, /disabled=/g), 1, 'the download buttons stay guarded');
    assert.equal(count(panel, /role="alert"/g), 1, 'the error alert');
    assert.equal(count(panel, /role="status"/g), 1, 'the notice status');
    assert.equal(count(panel, /aria-labelledby/g), 1, 'the group is named by the heading');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(panel),
      false,
      'the component adds no other data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes(ERROR_ID), false, `${file} gained the Your data error reference`);
    }
  });
});

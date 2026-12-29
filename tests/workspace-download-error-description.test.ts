/**
 * The "Download workspace (JSON)" error is announced with its button
 * (`src/components/DownloadWorkspace.tsx`, used on Admin → Learners).
 *
 * When preparing the workspace download fails, the component renders a visible
 * `role="alert"` paragraph right below the button. The alert is announced once,
 * but a screen reader returning to **Download workspace (JSON)** did not hear
 * that message because the paragraph had no id and the button no
 * `aria-describedby` (WCAG 3.3.1/3.3.3). The error paragraph now carries a
 * static id and the button references it only while an error is present.
 *
 * This file locks the error id as its first attribute, the conditional
 * `aria-describedby` between `aria-busy` and `data-testid`, the untouched
 * label, handler, `disabled`, busy marker, icons, status line and test id, the
 * file-wide counts, and that no data path was added.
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
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const ERROR_ID = 'download-workspace-error';
const ERROR_PARAGRAPH = `<p id="${ERROR_ID}" role="alert" className="w-full mt-2 text-sm text-red-600 dark:text-red-400">`;
const DESCRIPTION = `aria-describedby={error ? '${ERROR_ID}' : undefined}`;

/** The Download button, from its opening tag to its closing `</button>`. */
const buttonStart = component.indexOf('<button');
assert.ok(buttonStart > 0, 'the Download button is rendered');
const buttonEnd = component.indexOf('</button>', buttonStart) + '</button>'.length;
const button = component.slice(buttonStart, buttonEnd);

describe('DownloadWorkspace: the error paragraph becomes the description target', () => {
  it('keeps its id as the first attribute, exactly once', () => {
    assert.equal(countLiteral(component, ERROR_PARAGRAPH), 1, 'the error paragraph matches exactly once');
    assert.equal(countLiteral(component, `id="${ERROR_ID}"`), 1, 'the error id is declared once');
    assert.equal(count(component, / id="/g), 1, 'the error id is the only static id');
    assert.equal(component.indexOf(ERROR_PARAGRAPH), component.indexOf(`<p id="${ERROR_ID}"`), 'the id leads the paragraph');
  });

  it('keeps the role, classes and rendered message untouched', () => {
    assert.equal(count(component, /role="alert"/g), 1, 'the single error alert stays');
    const errorStart = component.indexOf(ERROR_PARAGRAPH);
    const errorEnd = component.indexOf('</p>', errorStart);
    assert.ok(errorStart > 0 && errorEnd > errorStart, 'the error paragraph stays well formed');
    assert.ok(component.slice(errorStart, errorEnd).includes('{error}'), 'the error text still renders');
    assert.ok(component.includes('dark:text-red-400'), 'the error color stays');
  });
});

describe('DownloadWorkspace: the button is described by the error too', () => {
  it('references the error id conditionally, after aria-busy and before data-testid', () => {
    assert.equal(countLiteral(component, DESCRIPTION), 1, 'one conditional description reference');
    assert.ok(button.includes(DESCRIPTION), 'the button references the error');
    assert.ok(DESCRIPTION.includes('undefined'), 'the idle branch clears the reference');
    assert.ok(
      button.indexOf('aria-busy={busy}') < button.indexOf(DESCRIPTION),
      'the reference follows the busy marker',
    );
    assert.ok(
      button.indexOf(DESCRIPTION) < button.indexOf('data-testid="download-workspace"'),
      'the reference stays before the test id',
    );
    assert.equal(button.includes('aria-errormessage'), false, 'no second error wiring is introduced');
    assert.ok(button.includes('aria-invalid={error ? true : undefined}'), 'the button is marked invalid');
  });

  it('keeps the handler, busy guard, label, icons, status and test id', () => {
    assert.ok(button.includes('type="button"'), 'the button stays a plain button');
    assert.ok(button.includes('onClick={() => void download()}'), 'the handler still runs download');
    assert.ok(button.includes('disabled={!isReady || busy}'), 'disabled still follows readiness and busy');
    assert.ok(button.includes('aria-busy={busy}'), 'aria-busy is still driven by busy');
    assert.ok(button.includes('data-testid="download-workspace"'), 'the test id stays');
    assert.ok(
      button.includes("<Loader2 className=\"h-4 w-4 animate-spin\" aria-hidden=\"true\" />"),
      'the busy spinner stays',
    );
    assert.ok(button.includes('<Download className="h-4 w-4" aria-hidden="true" />'), 'the download icon stays');
    assert.ok(
      button.includes("{busy ? 'Preparing workspace…' : 'Download workspace (JSON)'}"),
      'the conditional label stays',
    );
    assert.ok(component.includes('<p aria-live="polite" role="status"'), 'the status line stays');
  });
});

describe('DownloadWorkspace: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(component, /aria-describedby/g), 1, 'only the button references a description');
    assert.equal(countLiteral(component, ERROR_ID), 2, 'one error id plus one reference');
    assert.equal(count(component, / id="/g), 1, 'one static id on the error paragraph');
    assert.equal(count(component, / id=/g), 1, 'no dynamic id is introduced');
    assert.equal(count(component, /<button/g), 1, 'the single button stays');
    assert.equal(count(component, /type="button"/g), 1, 'the button stays a plain button');
    assert.equal(count(component, /aria-busy/g), 1, 'the single busy marker stays');
    assert.equal(count(component, /disabled=/g), 1, 'the single disabled guard stays');
    assert.equal(count(component, /role="alert"/g), 1, 'the error alert');
    assert.equal(count(component, /role="status"/g), 1, 'the notice status');
    assert.equal(count(component, /data-testid=/g), 1, 'the single test id stays');
    assert.equal(count(component, /aria-label/g), 0, 'no replaced name is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(component),
      false,
      'the component adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes(ERROR_ID), false, `${file} gained the workspace error reference`);
    }
  });
});

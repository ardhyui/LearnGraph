/**
 * Icon-only buttons in the remaining `src/routes/` pages carry an accessible
 * name.
 *
 * Audit 2026-12-23 (after the per-page icon-button guards for
 * `/admin/concepts`, `/admin/learners`, `/admin/prerequisites` and
 * `/admin/states`, plus the component guard): every `<button>` in
 * `src/routes/` (outside the Michi contract) whose visible content is only a
 * decorative icon already carries `aria-label`/`aria-labelledby` — the
 * per-row Edit/Delete buttons of `/admin/content`, both dismiss buttons of
 * `/admin/psychometrics`, and the per-row Edit/Delete plus the remove-option
 * button of `/admin/questions`. There was no static guard locking this
 * remaining inventory, so a later change could silently add an unnamed
 * icon-only button. This file locks the inventory (button + its label), the
 * per-file `aria-label=` counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const CONTENT_FILE = join(ROOT, 'src', 'routes', 'admin', 'content.tsx');
const PSYCHOMETRICS_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const QUESTIONS_FILE = join(ROOT, 'src', 'routes', 'admin', 'questions.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const content = source(CONTENT_FILE);
const psychometrics = source(PSYCHOMETRICS_FILE);
const questions = source(QUESTIONS_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

describe('src/routes: icon-only buttons carry an accessible name', () => {
  it('locks the lesson content edit and delete buttons', () => {
    assert.ok(content.includes('aria-label={`Edit ${c.title}`'), 'Edit keeps its label');
    assert.ok(content.includes('aria-label={`Delete ${c.title}`'), 'Delete keeps its label');
    assert.equal(count(content, /aria-label=/g), 3, 'content keeps its aria-label count');
  });

  it('locks the psychometrics dismiss buttons', () => {
    assert.ok(psychometrics.includes('aria-label="Dismiss error message"'), 'error dismiss keeps its label');
    assert.ok(psychometrics.includes('aria-label="Dismiss success message"'), 'success dismiss keeps its label');
    assert.equal(count(psychometrics, /aria-label=/g), 4, 'psychometrics keeps its aria-label count');
  });

  it('locks the quiz questions icon-only buttons', () => {
    assert.ok(questions.includes('aria-label={`Remove option ${i + 1}`'), 'remove option keeps its label');
    assert.ok(questions.includes('aria-label={`Edit question ${n + 1}`'), 'edit question keeps its label');
    assert.ok(questions.includes('aria-label={`Delete question ${n + 1}`'), 'delete question keeps its label');
    assert.equal(count(questions, /aria-label=/g), 6, 'questions keeps its aria-label count');
  });
});

describe('src/routes: no new data path', () => {
  it('adds no server function, RPC schema or migration', () => {
    for (const [name, page] of [
      ['content', content],
      ['psychometrics', psychometrics],
      ['questions', questions],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, `${name} adds no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-label="Dismiss error message"'), false, `${file} gained the dismiss-error label`);
      assert.equal(other.includes('aria-label="Dismiss success message"'), false, `${file} gained the dismiss-success label`);
    }
  });
});
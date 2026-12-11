/**
 * The Curriculum Import instructions are tied to the draft form (Admin →
 * Curriculum Import).
 *
 * The page renders one permanent paragraph above the form that explains what
 * drafting a curriculum does: concepts and prerequisites are drafted, the
 * person reviews every one, only what they keep is saved, and existing
 * concepts are never changed. A screen reader entering the form only hears
 * field after field, so the paragraph needs a stable id and the form needs
 * `aria-describedby` pointing at it (WCAG 1.3.1/3.3.2).
 *
 * This file locks the paragraph id as its first attribute, the form's
 * `aria-describedby` right after `noValidate`, the untouched copy, fields,
 * labels, checkbox, buttons, notices and review section, the file counts, and
 * that no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'curriculum.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const INTRO_OPEN = '<p id="curriculum-intro" className="text-muted-foreground">';
const FORM_OPEN =
  '<form onSubmit={draft} className="glass-card space-y-4 p-4 sm:p-6" noValidate aria-describedby="curriculum-intro">';

describe('curriculum import: the instructions describe the draft form', () => {
  it('gives the instruction paragraph a stable id as its first attribute', () => {
    assert.equal(count(page, /id="curriculum-intro"/g), 1, 'the intro id appears exactly once');
    assert.ok(page.includes(INTRO_OPEN), 'the id is the first attribute and the class is unchanged');
    assert.ok(
      page.indexOf(INTRO_OPEN) < page.indexOf(FORM_OPEN),
      'the paragraph is rendered before the form it describes',
    );
  });

  it('keeps the full instruction copy', () => {
    const flat = page.replace(/\s+/g, ' ');
    assert.ok(
      flat.includes(
        'Describe a course; Claude drafts its concepts and prerequisites. You review every one, and only what you keep is saved. Existing concepts are never changed.',
      ),
      'the review-and-save copy stays',
    );
  });

  it('points the form at the instructions right after noValidate', () => {
    assert.equal(count(page, /<form\b/g), 1, 'the page renders a single form');
    assert.equal(count(page, /aria-describedby=/g), 1, 'only the form references a description');
    assert.ok(page.includes(FORM_OPEN), 'the form keeps its submit handler, class and noValidate');
    assert.ok(
      page.indexOf('noValidate') < page.indexOf('aria-describedby="curriculum-intro"'),
      'aria-describedby follows noValidate',
    );
    assert.ok(
      page.indexOf('aria-describedby="curriculum-intro"') < page.indexOf('>', page.indexOf(FORM_OPEN)),
      'aria-describedby sits before the form tag closes',
    );
  });

  it('keeps the heading, fields, labels and checkbox untouched', () => {
    assert.equal(count(page, /<h1[^>]*>Curriculum Import<\/h1>/g), 1, 'the heading stays');
    assert.equal(count(page, /<label\b/g), 7, 'all seven labels stay');
    assert.equal(count(page, /<input\b/g), 6, 'all six inputs stay');
    assert.equal(count(page, /<textarea\b/g), 1, 'the syllabus textarea stays');
    assert.ok(
      page.includes('Let Claude draft curricula and questions (with your own API key)'),
      'the AI-drafting checkbox copy stays',
    );
  });

  it('keeps the buttons, status lines and review section', () => {
    assert.equal(count(page, /<button\b/g), 2, 'the two action buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'Draft with Claude stays a submit button');
    assert.equal(count(page, /type="button"/g), 1, 'Save what I kept stays a plain button');
    assert.ok(page.includes('Draft with Claude'), 'the draft label stays');
    assert.ok(page.includes('Save what I kept'), 'the save label stays');
    assert.ok(page.includes("'Drafting your curriculum…'"), 'the draft status text stays');
    assert.equal(count(page, /role="status"/g), 3, 'the notice, draft and save status regions stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the error alert stays');
    assert.ok(page.includes('aria-label="Review the draft"'), 'the review section stays');
  });

  it('keeps the file counts at the agreed values', () => {
    assert.equal(count(page, /aria-describedby=/g), 1);
    assert.equal(count(page, / id="/g), 1);
    assert.equal(count(page, / id=/g), 5);
    assert.equal(count(page, /<form\b/g), 1);
    assert.equal(count(page, /<input\b/g), 6);
    assert.equal(count(page, /<textarea\b/g), 1);
    assert.equal(count(page, /<label\b/g), 7);
    assert.equal(count(page, /aria-busy=/g), 2);
    assert.equal(count(page, /aria-live=/g), 3);
    assert.equal(count(page, /disabled=/g), 3);
    assert.equal(count(page, /aria-pressed=/g), 0);
  });

  it('adds no server call, RPC schema or migration', () => {
    assert.equal(count(page, /createServerFn/g), 0, 'the page renders, it does not call the server');
    assert.equal(count(page, /graphCall/g), 0, 'no RPC call is added');
    assert.equal(source(SCHEMAS_FILE).includes('curriculum-intro'), false, 'the RPC schemas stay untouched');
    assert.equal(source(MIGRATIONS_FILE).includes('curriculum-intro'), false, 'no migration is added');
  });
});

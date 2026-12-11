/**
 * The Lesson Content instructions are tied to the item form (Admin → Lesson
 * Content).
 *
 * The page renders one permanent paragraph under the heading that explains
 * the text format learners will see: blank lines between paragraphs, "- "
 * for bullet points, **bold**, `code`, and links that must start with
 * https://. A screen reader entering the form only heard the "New item" /
 * "Edit item" heading, then field after field, without the format rules,
 * because the form did not reference the paragraph (WCAG 1.3.1/3.3.2). The
 * form renders one at a time, so a static id is enough.
 *
 * This file locks the paragraph id as its first attribute, the form's
 * `aria-describedby` right after `aria-labelledby`, the untouched copy,
 * heading, concept picker, lesson link, fields, labels, buttons, status
 * lines, empty state and item list, the file counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'content.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const INTRO_OPEN = '<p id="lesson-content-intro" className="text-muted-foreground">';
const FORM_OPEN =
  '<form onSubmit={submit} aria-labelledby={ids.form} aria-describedby="lesson-content-intro" className="glass-card mb-6 space-y-4 p-4 sm:p-6" noValidate>';

describe('Lesson Content: the instructions describe the item form', () => {
  it('gives the instruction paragraph a stable id as its first attribute', () => {
    assert.equal(count(page, /id="lesson-content-intro"/g), 1, 'the intro id appears exactly once');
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
        'What learners read and practise on a concept’s lesson page. Text supports blank lines between paragraphs, “- ” for bullet points, **bold** and `code`. Links must start with https://.',
      ),
      'the text-format copy stays',
    );
  });

  it('points the form at the instructions right after aria-labelledby', () => {
    assert.equal(count(page, /<form\b/g), 1, 'the page renders a single form');
    assert.equal(count(page, /aria-describedby=/g), 1, 'only the form references a description');
    assert.ok(page.includes(FORM_OPEN), 'the form keeps its submit handler, heading label, class and noValidate');
    assert.ok(
      page.indexOf('aria-labelledby={ids.form}') <
        page.indexOf('aria-describedby="lesson-content-intro"'),
      'aria-describedby follows aria-labelledby',
    );
    assert.ok(
      page.indexOf('aria-describedby="lesson-content-intro"') < page.indexOf('>', page.indexOf(FORM_OPEN)),
      'aria-describedby sits before the form tag closes',
    );
  });

  it('keeps the heading, concept picker and lesson link untouched', () => {
    assert.equal(count(page, /<h1[^>]*>Lesson Content<\/h1>/g), 1, 'the heading stays');
    assert.ok(page.includes('htmlFor={ids.concept}'), 'the concept select keeps its label');
    assert.ok(page.includes('Open the lesson page'), 'the lesson page link stays');
    assert.ok(
      page.includes('{draft.id ? \'Edit item\' : \'New item\'}'),
      'the form heading copy stays',
    );
  });

  it('keeps the fields and labels untouched', () => {
    const labelled = ['kind', 'title', 'body', 'solution', 'url', 'minutes', 'source', 'position']
      .map((fieldId) => `htmlFor={ids.${fieldId}}`)
      .filter((marker) => page.includes(marker));
    assert.equal(labelled.length, 8, 'all eight form fields are still labelled');
    assert.ok(page.includes('CONTENT_KIND_LABELS'), 'the kind labels stay');
  });

  it('keeps the buttons, status lines, empty state and item list', () => {
    assert.ok(page.includes('Save item'), 'the submit label stays');
    assert.ok(page.includes('Cancel'), 'the cancel label stays');
    assert.ok(page.includes('Add item'), 'the add trigger stays');
    assert.ok(page.includes('aria-label={`Edit ${c.title}`}'), 'the edit button keeps its label');
    assert.ok(page.includes('aria-label={`Delete ${c.title}`}'), 'the delete button keeps its label');
    assert.ok(page.includes("'Saving the item…'"), 'the saving status text stays');
    assert.ok(page.includes("'Deleting the item…'"), 'the deleting status text stays');
    assert.ok(
      page.includes('No lesson material yet. The lesson page shows the concept’s description and its quiz until you add some.'),
      'the empty state copy stays',
    );
    assert.ok(
      page.includes('aria-label={`Lesson content for ${concept.name}`}'),
      'the item list keeps its name',
    );
  });

  it('keeps the file counts at the agreed values', () => {
    assert.equal(count(page, /aria-describedby=/g), 1);
    assert.equal(count(page, / id="/g), 1);
    assert.equal(count(page, / id=/g), 11);
    assert.equal(count(page, /aria-labelledby=/g), 1);
    assert.equal(count(page, /<form\b/g), 1);
    assert.equal(count(page, /<input\b/g), 5);
    assert.equal(count(page, /<textarea\b/g), 2);
    assert.equal(count(page, /<select\b/g), 2);
    assert.equal(count(page, /<label\b/g), 9);
    assert.equal(count(page, /<button\b/g), 5);
    assert.equal(count(page, /type="submit"/g), 1);
    assert.equal(count(page, /type="button"/g), 4);
    assert.equal(count(page, /aria-busy=/g), 2);
    assert.equal(count(page, /aria-live=/g), 3);
    assert.equal(count(page, /disabled=/g), 4);
    assert.equal(count(page, /aria-pressed=/g), 0);
  });

  it('adds no server call, RPC schema or migration', () => {
    assert.equal(count(page, /createServerFn/g), 0, 'the page renders, it does not define a server function');
    assert.equal(count(page, /graphCall/g), 0, 'no RPC call is added');
    assert.equal(source(SCHEMAS_FILE).includes('lesson-content-intro'), false, 'the RPC schemas stay untouched');
    assert.equal(source(MIGRATIONS_FILE).includes('lesson-content-intro'), false, 'no migration is added');
  });
});

/**
 * The full-screen database-error icons of the admin Quiz Questions and
 * Lesson Content pages are hidden from screen readers.
 *
 * Both pages (`src/routes/admin/questions.tsx`, `src/routes/admin/content.tsx`)
 * render the same early return when the workspace database fails: a centered
 * `text-destructive` block whose only content is an `AlertCircle` above the
 * paragraph `Database error: {dbError.message}`. The paragraph already carries
 * the whole meaning, so the icon is decorative — yet until this cycle it was
 * the one lucide usage in each file without `aria-hidden="true"`, so a screen
 * reader announced the icon name ("alert-circle") on top of the error text.
 * The `h-4 w-4 shrink-0` banner variant was already hidden and stays as is.
 *
 * This file locks exactly those two additions: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the version without
 * it gone, the banner variant and every other hidden usage unchanged, the
 * complete inventories (12/12/0 and 9/9/0 — neither page exposes an icon to
 * screen readers), the DB error blocks and their text, the file-wide attribute
 * counts, and confirms that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const QUESTIONS_FILE = join(ROOT, 'src', 'routes', 'admin', 'questions.tsx');
const CONTENT_FILE = join(ROOT, 'src', 'routes', 'admin', 'content.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const questions = source(QUESTIONS_FILE);
const content = source(CONTENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The DB error icon that gained `aria-hidden="true"` this cycle, in both files. */
const HIDDEN_ICON = '<AlertCircle className="mx-auto mb-3 h-8 w-8" aria-hidden="true" />';
/** The same tag without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICON = '<AlertCircle className="mx-auto mb-3 h-8 w-8" />';
/** The error banner variant, which was already hidden and must not change. */
const BANNER_ICON = '<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />';

/** Every lucide icon usage each page renders (all self-closing literals). */
const QUESTIONS_ICONS =
  /<(AlertCircle|CheckCircle2|ListChecks|Loader2|Pencil|Plus|Save|Trash2|X)\b[^>]*\/>/g;
const CONTENT_ICONS = /<(AlertCircle|FileText|Loader2|Pencil|Plus|Save|Trash2)\b[^>]*\/>/g;

/** The full-screen DB error block, identical in both files except only for the attribute. */
const DB_ERROR_BLOCK =
  '      <div className="flex min-h-screen items-center justify-center bg-background">\n' +
  '        <div className="text-center text-destructive">\n' +
  '          <AlertCircle className="mx-auto mb-3 h-8 w-8" aria-hidden="true" />\n' +
  '          <p>Database error: {dbError.message}</p>\n' +
  '        </div>\n' +
  '      </div>';

/** Every other hidden usage in the Quiz Questions page, which must not change. */
const ALREADY_HIDDEN_QUESTIONS: Array<[string, number]> = [
  ['<ListChecks className="h-6 w-6 text-indigo-500" aria-hidden="true" />', 1],
  ['<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />', 1],
  ['<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />', 2],
  ['<Plus className="h-4 w-4" aria-hidden="true" />', 1],
  ['<X className="h-4 w-4" aria-hidden="true" />', 1],
  ['<Plus className="h-3.5 w-3.5" aria-hidden="true" />', 1],
  ['<Save className="h-4 w-4" aria-hidden="true" />', 1],
  ['<Pencil className="h-4 w-4" aria-hidden="true" />', 1],
  ['<Trash2 className="h-4 w-4" aria-hidden="true" />', 1],
  ['<CheckCircle2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />', 1],
];

/** Every other hidden usage in the Lesson Content page, which must not change. */
const ALREADY_HIDDEN_CONTENT: Array<[string, number]> = [
  ['<FileText className="h-6 w-6 text-emerald-500" aria-hidden="true" />', 1],
  ['<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />', 1],
  ['<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />', 2],
  ['<Plus className="h-4 w-4" aria-hidden="true" />', 1],
  ['<Save className="h-4 w-4" aria-hidden="true" />', 1],
  ['<Pencil className="h-4 w-4" aria-hidden="true" />', 1],
  ['<Trash2 className="h-4 w-4" aria-hidden="true" />', 1],
];

describe('Admin Quiz Questions: the database error icon is hidden from screen readers', () => {
  it('hides the DB error icon exactly once, with the attribute last', () => {
    assert.equal(questions.split(HIDDEN_ICON).length - 1, 1, 'the DB error icon carries the attribute');
    assert.equal(count(HIDDEN_ICON, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
    assert.ok(
      HIDDEN_ICON.endsWith('aria-hidden="true" />'),
      'the attribute is the last one before the self-closing bracket',
    );
  });

  it('no longer renders the DB error icon without aria-hidden', () => {
    assert.equal(questions.split(UNHIDDEN_ICON).length - 1, 0, 'the unhidden version is gone');
  });

  it('keeps the banner variant and every other hidden usage unchanged', () => {
    assert.equal(questions.split(BANNER_ICON).length - 1, 1, 'the banner variant stays hidden');
    let total = 0;
    for (const [tag, times] of ALREADY_HIDDEN_QUESTIONS) {
      assert.equal(questions.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
      total += times;
    }
    assert.equal(total, 11, 'the eleven previously hidden usages stay hidden');
  });

  it('matches the icon inventory after the change', () => {
    const icons = questions.match(QUESTIONS_ICONS) ?? [];
    assert.equal(icons.length, 12, 'twelve lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 12, 'the page exposes no icon to screen readers');
    assert.equal(unhidden.length, 0, 'no icon stays visible to screen readers');
    assert.ok(hidden.includes(HIDDEN_ICON), 'the DB error icon counts as hidden');
  });

  it('keeps the DB error screen and its text', () => {
    assert.ok(questions.includes(DB_ERROR_BLOCK), 'the DB error block keeps its wrapper, icon and paragraph');
    assert.equal(count(questions, /Database error: \{dbError.message\}/g), 1, 'the error copy stays once');
    assert.ok(questions.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(questions.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });
});

describe('Admin Lesson Content: the database error icon is hidden from screen readers', () => {
  it('hides the DB error icon exactly once, with the attribute last', () => {
    assert.equal(content.split(HIDDEN_ICON).length - 1, 1, 'the DB error icon carries the attribute');
    assert.equal(count(HIDDEN_ICON, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
    assert.ok(
      HIDDEN_ICON.endsWith('aria-hidden="true" />'),
      'the attribute is the last one before the self-closing bracket',
    );
  });

  it('no longer renders the DB error icon without aria-hidden', () => {
    assert.equal(content.split(UNHIDDEN_ICON).length - 1, 0, 'the unhidden version is gone');
  });

  it('keeps the banner variant and every other hidden usage unchanged', () => {
    assert.equal(content.split(BANNER_ICON).length - 1, 1, 'the banner variant stays hidden');
    let total = 0;
    for (const [tag, times] of ALREADY_HIDDEN_CONTENT) {
      assert.equal(content.split(tag).length - 1, times, `${tag} appears ${times} time(s) as before`);
      total += times;
    }
    assert.equal(total, 8, 'the eight previously hidden usages stay hidden');
  });

  it('matches the icon inventory after the change', () => {
    const icons = content.match(CONTENT_ICONS) ?? [];
    assert.equal(icons.length, 9, 'nine lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 9, 'the page exposes no icon to screen readers');
    assert.equal(unhidden.length, 0, 'no icon stays visible to screen readers');
    assert.ok(hidden.includes(HIDDEN_ICON), 'the DB error icon counts as hidden');
  });

  it('keeps the DB error screen and its text', () => {
    assert.ok(content.includes(DB_ERROR_BLOCK), 'the DB error block keeps its wrapper, icon and paragraph');
    assert.equal(count(content, /Database error: \{dbError.message\}/g), 1, 'the error copy stays once');
    assert.ok(content.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(content.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });
});

describe('Admin DB error icons: the surrounding pages stay locked', () => {
  it('adds no new attribute, handler, button or type to Quiz Questions', () => {
    assert.equal(count(questions, /aria-hidden/g), 12, 'eleven old plus the new attribute');
    const ariaHiddenLines = questions.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 11, 'eleven lines carry the attribute; the spinner row holds two');
    assert.equal(count(questions, /aria-label=/g), 6, 'the existing accessible labels stay');
    assert.equal(count(questions, /role=/g), 5, 'the existing roles stay');
    assert.equal(count(questions, /tabIndex/g), 1, 'the form heading keeps its single tabIndex');
    assert.equal(count(questions, /aria-busy/g), 2, 'no busy state is added');
    assert.equal(count(questions, /aria-live/g), 3, 'no live region is added');
    assert.equal(count(questions, /<button/g), 7, 'no button is added');
    assert.equal(count(questions, /type="button"/g), 6, 'no plain-button type is added');
    assert.equal(count(questions, /type="submit"/g), 1, 'the submit button stays a submit');
  });

  it('adds no new attribute, handler, button or type to Lesson Content', () => {
    assert.equal(count(content, /aria-hidden/g), 9, 'eight old plus the new attribute');
    const ariaHiddenLines = content.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 8, 'eight lines carry the attribute; the spinner row holds two');
    assert.equal(count(content, /aria-label=/g), 3, 'the existing accessible labels stay');
    assert.equal(count(content, /role=/g), 5, 'the existing roles stay');
    assert.equal(count(content, /tabIndex/g), 1, 'the form heading keeps its single tabIndex');
    assert.equal(count(content, /aria-busy/g), 2, 'no busy state is added');
    assert.equal(count(content, /aria-live/g), 3, 'no live region is added');
    assert.equal(count(content, /<button/g), 5, 'no button is added');
    assert.equal(count(content, /type="button"/g), 4, 'no plain-button type is added');
    assert.equal(count(content, /type="submit"/g), 1, 'the submit button stays a submit');
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const page of [questions, content]) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

/**
 * The three form fields of `/admin/learners` are wired to their visible labels
 * (`src/routes/admin/learners.tsx`).
 *
 * The **New Learner** / **Edit Learner** form renders three text fields —
 * **User ID**, **Name**, **Email** — that until this cycle only relied on a
 * sibling `<label className="form-label">` with no `htmlFor`, while the input
 * had no `id`. A screen reader announced a nameless "edit text" and clicking
 * the visible label did not focus the input (WCAG 1.3.1/4.1.2).
 *
 * Each pair is now wired through one generated id:
 *
 * - the three `useId()` calls live in a single `const ids = { ... }` object
 *   right after the last state declaration (`deleting`), before `handleImport`,
 * - every label gains `htmlFor={ids.x}` as its first attribute before
 *   `className`,
 * - every input gains `id={ids.x}` as its first attribute before `type`.
 *
 * The implicit file-import control (a `<label>` that wraps
 * `<input type="file" className="sr-only">`) was already connected and stays
 * untouched, as do the field behaviour (`type`/`value`/`onChange`/`required`/
 * `disabled`/`className`/`placeholder`), the visible label copy (including the
 * `*` and the auto-generated hint), the buttons, the table and the absent new
 * data path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'learners.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The whole `<input …/>` element bound to a given value. */
const inputOf = (valueBinding: string) => {
  assert.equal(
    page.split(valueBinding).length - 1,
    1,
    `the ${valueBinding} input binding appears once`,
  );
  const binding = page.indexOf(valueBinding);
  const open = page.lastIndexOf('<input', binding);
  assert.ok(open >= 0, `the ${valueBinding} input has an opening tag`);
  const close = page.indexOf('/>', open);
  assert.ok(close > open, `the ${valueBinding} input is closed`);
  return page.slice(open, close + '/>'.length);
};

const EXPECTED = [
  {
    key: 'userId',
    value: 'value={formData.userId}',
    label: '<label htmlFor={ids.userId} className="form-label">',
  },
  {
    key: 'name',
    value: 'value={formData.name}',
    label: '<label htmlFor={ids.name} className="form-label">',
  },
  {
    key: 'email',
    value: 'value={formData.email}',
    label: '<label htmlFor={ids.email} className="form-label">Email</label>',
  },
] as const;

describe('/admin/learners: the three form fields are named by their visible labels', () => {
  it('wires each visible label to its input through the same generated id', () => {
    for (const { key, value, label } of EXPECTED) {
      assert.equal(page.split(label).length - 1, 1, `${key}: label carries htmlFor={ids.${key}} first`);
      const field = inputOf(value);
      assert.ok(
        new RegExp(`^<input\\s+id=\\{ids\\.${key}\\}`).test(field),
        `${key}: the input carries id={ids.${key}} as its first attribute`,
      );
      assert.equal(count(field, /id=\{ids\./g), 1, `${key}: the input has exactly one generated id`);
    }
  });

  it('keeps the visible labels, including the asterisk and auto-generated hint', () => {
    assert.ok(page.includes('User ID{\' \'}'), 'the User ID copy stays');
    assert.ok(
      page.includes(
        '<span className="text-muted-foreground font-normal">(auto-generated if empty)</span>',
      ),
      'the auto-generated hint stays',
    );
    assert.ok(
      page.includes('Name <span className="text-destructive">*</span>'),
      'the required Name asterisk stays',
    );
    assert.ok(page.includes('>Email</label>'), 'the Email copy stays');
    assert.equal(page.split("User ID{' '}").length - 1, 1, 'the User ID label renders once');
    assert.equal(page.split('>Email</label>').length - 1, 1, 'the Email label renders once');
  });

  it('declares the ids in one object right after the last state declaration', () => {
    assert.ok(
      page.includes("import { useState, useId, useRef } from 'react';"),
      'useId is imported once from react',
    );
    assert.equal(count(page, /from 'react'/g), 1, 'there is a single react import');
    const lines = page.split('\n').filter((line) => line.includes('const ids = {'));
    assert.equal(lines.length, 1, 'the ids object is declared once');
    const idsLine = lines[0];
    assert.ok(idsLine, 'the ids object is declared');
    for (const { key } of EXPECTED) {
      assert.ok(idsLine.includes(`${key}: useId()`), `the ids object declares ${key}`);
    }
    assert.equal(count(idsLine, /useId\(\)/g), 3, 'the ids object holds exactly three useId calls');
    assert.ok(idsLine.trim().endsWith('};'), 'the ids object is a single-line object');
    const callAt = page.indexOf('const ids = {');
    const lastStateAt = page.indexOf('const [deleting, setDeleting] = useState<string | null>(null);');
    const handlerAt = page.indexOf('async function handleImport(file: File) {');
    assert.ok(lastStateAt >= 0 && callAt > lastStateAt, 'the ids object follows the last state declaration');
    assert.ok(callAt < handlerAt, 'the ids object comes before handleImport');
  });
});

describe('/admin/learners: form field behaviour stays locked', () => {
  it('keeps the User ID input', () => {
    const field = inputOf('value={formData.userId}');
    assert.ok(field.includes('type="text"'), 'the User ID input stays a text input');
    assert.ok(
      field.includes('onChange={(e) => setFormData({ ...formData, userId: e.target.value })}'),
      'the User ID handler stays',
    );
    assert.ok(field.includes('disabled={!!editingLearner}'), 'the User ID input stays locked while editing');
    assert.ok(field.includes('className="form-input disabled:opacity-50"'), 'the User ID styling stays');
    assert.ok(field.includes('placeholder="e.g., user-123"'), 'the User ID placeholder stays');
    assert.equal(field.includes('required'), false, 'the User ID input stays optional');
  });

  it('keeps the Name input', () => {
    const field = inputOf('value={formData.name}');
    assert.ok(field.includes('type="text"'), 'the Name input stays a text input');
    assert.ok(
      field.includes('onChange={(e) => setFormData({ ...formData, name: e.target.value })}'),
      'the Name handler stays',
    );
    assert.ok(field.includes('required'), 'the Name input stays required');
    assert.ok(field.includes('className="form-input"'), 'the Name styling stays');
    assert.ok(field.includes('placeholder="e.g., John Doe"'), 'the Name placeholder stays');
  });

  it('keeps the Email input', () => {
    const field = inputOf('value={formData.email}');
    assert.ok(field.includes('type="email"'), 'the Email input stays an email input');
    assert.ok(
      field.includes('onChange={(e) => setFormData({ ...formData, email: e.target.value })}'),
      'the Email handler stays',
    );
    assert.ok(field.includes('className="form-input"'), 'the Email styling stays');
    assert.ok(field.includes('placeholder="e.g., john@example.com"'), 'the Email placeholder stays');
    assert.equal(field.includes('required'), false, 'the Email input stays optional');
  });

  it('does not replace the visible labels with aria-label or aria-labelledby', () => {
    for (const { key, value } of EXPECTED) {
      const field = inputOf(value);
      assert.equal(field.includes('aria-label='), false, `${key} gains no aria-label`);
      assert.equal(field.includes('aria-labelledby='), false, `${key} gains no aria-labelledby`);
      assert.equal(field.includes('role='), false, `${key} gains no role`);
      assert.equal(field.includes('name='), false, `${key} gains no name`);
      assert.equal(field.includes('tabIndex'), false, `${key} gains no tab order change`);
    }
  });

  it('leaves the implicit file-import control untouched', () => {
    assert.ok(
      page.includes(
        '<label className="btn btn-secondary flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-primary" aria-busy={importing}>',
      ),
      'the file-import label keeps its class and busy marker',
    );
    const fileInputs = page.match(/<input[\s\S]*?\/>/g) ?? [];
    const fileInput = fileInputs.find((field) => field.includes('type="file"'));
    assert.ok(fileInput, 'the file input stays');
    assert.ok(fileInput.includes('className="sr-only"'), 'the file input stays visually hidden');
    assert.ok(fileInput.includes('disabled={importing}'), 'the file input stays disabled while importing');
    assert.equal(fileInput.includes('htmlFor='), false, 'the wrapped file input needs no htmlFor');
    assert.equal(fileInput.includes(' id='), false, 'the wrapped file input gains no id');
  });
});

describe('/admin/learners: file-wide counts and no new data path', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /htmlFor=/g), 3, 'three labels point at their input');
    assert.equal(count(page, / id=/g), 3, 'three inputs carry a generated id');
    assert.equal(count(page, /useId/g), 4, 'one import plus three useId calls');
    assert.equal(count(page, /useId\(\)/g), 3, 'three useId calls live in the ids object');
    assert.equal(count(page, /<label/g), 4, 'three form labels plus the file-import wrapper stay');
    assert.equal(count(page, /<input/g), 4, 'three form inputs plus the file input stay');
    assert.equal(count(page, /type="file"/g), 1, 'the single file input stays');
    assert.equal(count(page, /type="text"/g), 2, 'the two text inputs stay');
    assert.equal(count(page, /type="email"/g), 1, 'the single email input stays');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 1, 'the single submit button stays');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('ids.userId'),
        false,
        `${file} gained learner field ids`,
      );
    }
  });
});

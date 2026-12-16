/**
 * The "Draft questions with Claude" panel moves keyboard focus when drafts
 * appear and after a decision removes the focused button.
 *
 * `src/components/AiQuestionDrafts.tsx` renders the draft list after
 * `draft()` succeeds (`setDrafts(result.valid)`) without moving focus, so a
 * keyboard or screen-reader user stays on the **Draft 4 questions** trigger;
 * and after **Approve** or **Discard** succeeds (`setDrafts(...filter...)`)
 * the focused button leaves the DOM so focus falls to `<body>` (WCAG 2.4.3).
 * **Edit first** already hands focus to the page (`edit` → `onEdit` →
 * `openForm`) and is untouched.
 *
 * This file locks the `useRef` import and `draftsRegionRef` declaration right
 * after `ids`, the animation-frame focus request after `setRejected(...)` in
 * `draft()` and after `onSaved()` in `decide()`, the exact focusable drafts
 * container (`ref`, `tabIndex={-1}`, classes including `focus:outline-none`,
 * `aria-live="polite"`), the untouched `edit()` path, buttons/handlers/icons/
 * labels/ARIA/copy, the file-wide counts, and that no data path or dependency
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENT_FILE = join(ROOT, 'src', 'components', 'AiQuestionDrafts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(COMPONENT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_CALL = 'requestAnimationFrame(() => draftsRegionRef.current?.focus());';
const REGION =
  '<div ref={draftsRegionRef} tabIndex={-1} className="mt-3 space-y-2 focus:outline-none" aria-live="polite">';

/** The body of `draft`, from its declaration to `const decide`. */
const draftBlock = () => {
  const start = page.indexOf('const draft = async');
  const end = page.indexOf('const decide = async', start);
  assert.ok(start > 0 && end > start, 'the draft handler is present');
  return page.slice(start, end);
};

/** The body of `decide`, from its declaration to `const edit`. */
const decideBlock = () => {
  const start = page.indexOf('const decide = async');
  const end = page.indexOf('const edit =', start);
  assert.ok(start > 0 && end > start, 'the decide handler is present');
  return page.slice(start, end);
};

/** The body of `edit`, from its declaration to the returned markup. */
const editBlock = () => {
  const start = page.indexOf('const edit =');
  const end = page.indexOf('  return (', start);
  assert.ok(start > 0 && end > start, 'the edit handler is present');
  return page.slice(start, end);
};

describe('AiQuestionDrafts: the drafts container receives focus', () => {
  it('imports useRef and declares draftsRegionRef right after ids', () => {
    assert.ok(
      page.includes("import { useEffect, useId, useRef, useState } from 'react';"),
      'useRef is imported from react',
    );
    const idsAt = page.indexOf('const ids = { key: useId(), kind: useId() };');
    const refAt = page.indexOf('const draftsRegionRef = useRef<HTMLDivElement>(null);');
    assert.ok(idsAt > 0 && refAt > 0, 'the ids object and drafts ref are declared');
    assert.ok(refAt > idsAt, 'draftsRegionRef follows ids');
    assert.equal(
      page.slice(idsAt + 'const ids = { key: useId(), kind: useId() };'.length, refAt).trim(),
      '',
      'draftsRegionRef is declared immediately after ids',
    );
  });

  it('moves focus to the drafts region after drafts succeed in draft()', () => {
    const draft = draftBlock();
    const setDraftsAt = draft.indexOf('setDrafts(result.valid);');
    const setRejectedAt = draft.indexOf('setRejected(result.rejected);');
    const focusAt = draft.indexOf(FOCUS_CALL);
    const catchAt = draft.indexOf('} catch (err) {');
    assert.ok(setDraftsAt > 0 && setRejectedAt > setDraftsAt, 'drafts and rejected land in order');
    assert.ok(focusAt > setRejectedAt, 'focus follows setRejected');
    assert.ok(catchAt > focusAt, 'focus sits in the success try, before catch');
    assert.equal(
      draft.slice(setRejectedAt + 'setRejected(result.rejected);'.length, focusAt).trim(),
      '',
      'focus is requested immediately after setRejected',
    );
    assert.ok(
      draft.slice(setRejectedAt, catchAt).includes(FOCUS_CALL),
      'the success block requests animation-frame focus',
    );
  });

  it('moves focus to the drafts region after Approve or Discard in decide()', () => {
    const decide = decideBlock();
    const filterAt = decide.indexOf('setDrafts((prev) => prev?.filter((x) => x !== d) ?? null);');
    const savedAt = decide.indexOf("if (decision === 'approved') onSaved();");
    const focusAt = decide.indexOf(FOCUS_CALL);
    const catchAt = decide.indexOf('} catch (err) {');
    assert.ok(filterAt > 0 && savedAt > filterAt, 'the draft is filtered before onSaved');
    assert.ok(focusAt > savedAt, 'focus follows onSaved');
    assert.ok(catchAt > focusAt, 'focus sits in the success try, before catch');
    assert.equal(
      decide.slice(
        savedAt + "if (decision === 'approved') onSaved();".length,
        focusAt,
      ).trim(),
      '',
      'focus is requested immediately after onSaved',
    );
    assert.ok(
      decide.slice(savedAt, catchAt).includes(FOCUS_CALL),
      'the success block requests animation-frame focus',
    );
    assert.equal(
      decide.indexOf(FOCUS_CALL, focusAt + FOCUS_CALL.length),
      -1,
      'the error path adds no second focus request',
    );
  });

  it('makes the drafts container focusable with the exact markup', () => {
    assert.equal(count(page, /<div ref=\{draftsRegionRef\}/g), 1, 'the region wraps the drafts once');
    assert.ok(page.includes(REGION), 'the drafts container carries its ref, tabIndex, classes and aria-live');
    assert.ok(REGION.includes('tabIndex={-1}'), 'the region is programmatically focusable only');
    assert.ok(REGION.includes('focus:outline-none'), 'the region suppresses the default focus ring');
    const regionAt = page.indexOf(REGION);
    const draftsBlock = page.indexOf('{drafts && (');
    assert.ok(draftsBlock > 0 && regionAt > draftsBlock, 'the region sits inside the drafts block');
    assert.ok(
      page.slice(regionAt, page.indexOf('</div>', regionAt)).includes('No drafts left to review.'),
      'the empty state stays inside the region',
    );
  });

  it('keeps Edit first without a new focus handoff', () => {
    const edit = editBlock();
    assert.ok(
      edit.includes('setDrafts((prev) => prev?.filter((x) => x !== d) ?? null);'),
      'Edit first still removes the draft',
    );
    assert.ok(edit.includes('onEdit(d, trigger);'), 'Edit first still hands its trigger to the page');
    assert.equal(edit.includes('draftsRegionRef'), false, 'Edit first adds no region focus');
    assert.equal(edit.includes('requestAnimationFrame'), false, 'Edit first adds no focus request');
  });
});

describe('AiQuestionDrafts: the panel content stays locked', () => {
  it('keeps the trigger, decision buttons, handlers, icons and labels', () => {
    assert.ok(page.includes('onClick={() => void draft()}'), 'the draft handler stays');
    assert.ok(page.includes('Draft 4 questions'), 'the draft label stays');
    assert.ok(page.includes('onClick={() => void decide(d, \'approved\')}'), 'Approve stays wired');
    assert.ok(page.includes('onClick={(e) => edit(d, e.currentTarget)}'), 'Edit first stays wired');
    assert.ok(page.includes('onClick={() => void decide(d, \'discarded\')}'), 'Discard stays wired');
    assert.ok(page.includes('<Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve'), 'Approve keeps its icon and label');
    assert.ok(page.includes('<Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit first'), 'Edit first keeps its icon and label');
    assert.ok(page.includes('<X className="h-3.5 w-3.5" aria-hidden="true" /> Discard'), 'Discard keeps its icon and label');
    assert.ok(page.includes('{rejected} draft(s) were left out because they were not valid.'), 'the rejected notice stays');
  });

  it('keeps the live statuses, error alert, hint and panel identity', () => {
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">\n        {busy ? \'Drafting questions…\' : \'\'}'),
      'the drafting status stays',
    );
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">\n        {deciding ? \'Saving your decision…\' : \'\'}'),
      'the deciding status stays',
    );
    assert.ok(
      page.includes('<p id="ai-drafts-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">'),
      'the error alert stays',
    );
    assert.ok(page.includes('aria-label="Draft questions with Claude"'), 'the section label stays');
    assert.ok(page.includes('data-testid="ai-question-drafts"'), 'the test id stays');
    assert.ok(page.includes('Uses your own Anthropic API key.'), 'the key hint copy stays');
    assert.ok(page.includes('id="ai-drafts-key-hint"'), 'the key hint id stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /useRef/g), 2, 'the import plus one ref declaration');
    assert.equal(count(page, /draftsRegionRef/g), 4, 'declaration, ref attribute and two focus calls');
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'draft success and decision success only');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 1, 'only the drafts region is focusable');
    assert.equal(count(page, /focus:outline-none/g), 2, 'the API key input plus the drafts region');
    assert.equal(count(page, /aria-live=/g), 3, 'the drafts container and both statuses');
    assert.equal(count(page, /role="status"/g), 2, 'the drafting and deciding statuses');
    assert.equal(count(page, /role="alert"/g), 1, 'the single error alert');
    assert.equal(count(page, /<button/g), 4, 'the trigger and three decision buttons');
    assert.equal(count(page, /type="button"/g), 4, 'every button declares its type');
    assert.equal(count(page, /focus-visible/g), 8, 'the API key input plus three focus pairs');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('adds no server function, RPC schema, migration or dependency', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the component adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const text = source(file);
      assert.equal(text.includes('draftsRegionRef'), false, `${file} gained the drafts focus ref`);
    }
    const pkg = JSON.parse(source(join(ROOT, 'package.json')));
    assert.equal(pkg.dependencies.react, '^19.2.0', 'React stays on the existing version');
  });
});

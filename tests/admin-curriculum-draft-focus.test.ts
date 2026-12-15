/**
 * Keyboard focus moves when the curriculum draft appears and when saving
 * closes it (`src/routes/admin/curriculum.tsx`).
 *
 * The "Review the draft" panel is rendered conditionally from `plan`, so when
 * `draftCurriculumWithAI` resolves and `setPlan(result)` runs, focus stayed on
 * **Draft with Claude** and a screen reader was not told the panel appeared.
 * When **Save what I kept** succeeds (`setNotice`, `setPlan(null)`), the focused
 * button is removed from the DOM and focus falls back to `<body>` (WCAG 2.4.3)
 * even though the status notice sits above the form.
 *
 * This file locks focus moving to the draft heading after a successful draft,
 * moving to the result notice after a successful save, the heading/notice
 * attributes and exact classes, the untouched validation, server calls and
 * other handlers, the file-wide counts, and that no server function, RPC
 * schema or migration was added.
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

const DRAFT_HEADING_OPEN =
  '<h2 ref={draftHeadingRef} tabIndex={-1} className="text-lg font-semibold text-foreground focus:outline-none">Review the draft</h2>';
const NOTICE_OPEN =
  "<p ref={noticeRef} role=\"status\" aria-live=\"polite\" tabIndex={-1} className={notice ? 'mb-4 text-sm text-emerald-700 dark:text-emerald-400 focus:outline-none' : 'sr-only'}>";

/** The `draft` handler, from its declaration to `const save`. */
const draftBlock = () => {
  const start = page.indexOf('const draft = async');
  const end = page.indexOf('const save = async', start);
  assert.ok(start > 0 && end > start, 'the draft handler is present');
  return page.slice(start, end);
};

/** The `save` handler, from its declaration to `const toggle`. */
const saveBlock = () => {
  const start = page.indexOf('const save = async');
  const end = page.indexOf('const toggle =', start);
  assert.ok(start > 0 && end > start, 'the save handler is present');
  return page.slice(start, end);
};

describe('curriculum import: focus follows the draft panel and save notice', () => {
  it('declares useRef and both refs right after ids', () => {
    assert.ok(
      page.includes("import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';"),
      'useRef joins the React import',
    );
    const idsAt = page.indexOf('const ids = { subject: useId(), text: useId(), key: useId(), pdf: useId() };');
    const draftHeadingAt = page.indexOf('const draftHeadingRef = useRef<HTMLHeadingElement>(null);');
    const noticeAt = page.indexOf('const noticeRef = useRef<HTMLParagraphElement>(null);');
    assert.ok(idsAt > 0, 'ids stays');
    assert.ok(draftHeadingAt > idsAt, 'draftHeadingRef is declared after ids');
    assert.ok(noticeAt > draftHeadingAt, 'noticeRef is declared after draftHeadingRef');
    assert.equal(count(page, /useRef/g), 3, 'one import and two declarations');
    assert.equal(count(page, /draftHeadingRef/g), 3, 'declaration, ref and focus call');
    assert.equal(count(page, /noticeRef/g), 3, 'declaration, ref and focus call');
  });

  it('focuses the draft heading after a successful draft', () => {
    const draft = draftBlock();
    const keepEdgesAt = draft.indexOf('setKeepEdges(new Set(result.edges.map(edgeKey)));');
    const focusAt = draft.indexOf('requestAnimationFrame(() => draftHeadingRef.current?.focus());');
    assert.ok(keepEdgesAt > 0, 'the edge preselection stays');
    assert.ok(focusAt > keepEdgesAt, 'the heading focus follows setKeepEdges');
    assert.ok(
      focusAt < draft.indexOf('} catch (err) {'),
      'the heading focus stays in the success path only',
    );
    assert.equal(count(draft, /requestAnimationFrame/g), 1, 'draft focuses once');
  });

  it('makes the draft heading focusable with its classes preserved', () => {
    assert.ok(page.includes(DRAFT_HEADING_OPEN), 'the heading keeps its ref, tabIndex and exact classes');
    assert.equal(
      page.indexOf('ref={draftHeadingRef}') < page.indexOf('tabIndex={-1}', page.indexOf('ref={draftHeadingRef}')),
      true,
      'ref comes before tabIndex',
    );
  });

  it('focuses the result notice after save closes the panel', () => {
    const save = saveBlock();
    const planAt = save.indexOf('setPlan(null);');
    const focusAt = save.indexOf('requestAnimationFrame(() => noticeRef.current?.focus());');
    const loadAt = save.indexOf('await loadAi();');
    assert.ok(planAt > 0, 'setPlan(null) stays');
    assert.ok(focusAt > planAt, 'notice focus follows setPlan(null)');
    assert.ok(loadAt > focusAt, 'notice focus precedes await loadAi()');
    assert.ok(focusAt < save.indexOf('} catch (err) {'), 'the notice focus stays in the success path');
  });

  it('makes the notice focusable while keeping its conditional classes', () => {
    assert.ok(page.includes(NOTICE_OPEN), 'the notice keeps its ref, roles, tabIndex and conditional classes');
    const visible = NOTICE_OPEN.slice(NOTICE_OPEN.indexOf("notice ? '"), NOTICE_OPEN.indexOf("' : 'sr-only'"));
    assert.ok(visible.endsWith('focus:outline-none'), 'focus:outline-none only in the visible branch');
    assert.equal(count(page, /focus:outline-none/g), 3, 'the shared field class plus the heading and visible notice');
  });
});

describe('curriculum import: surrounding behaviour stays locked', () => {
  it('keeps validation, server calls and error paths intact', () => {
    const draft = draftBlock();
    assert.ok(draft.includes('/^sk-ant-[A-Za-z0-9_-]{20,300}$/'), 'the key validation stays');
    assert.ok(draft.includes('if (!subject.trim()) return setError'), 'the subject validation stays');
    assert.ok(draft.includes('text.trim().length < 20 && !pdf'), 'the text/PDF validation stays');
    assert.ok(draft.includes('if (busy) return;'), 'the draft guard stays');
    assert.ok(draft.includes('setPlan(null);'), 'the plan reset stays');
    assert.ok(draft.includes('setNotice(null);'), 'the notice reset stays');
    assert.ok(draft.includes('setBusy(true);'), 'busy starts on draft');
    assert.ok(draft.includes('setDrafting(true);'), 'drafting starts on draft');
    assert.ok(
      draft.includes('await draftCurriculumWithAI({ data: { subject, text, apiKey: apiKey.trim(), pdfBase64: pdf?.base64 } });'),
      'the draft call stays',
    );
    assert.ok(draft.includes('setPlan(result);'), 'the result becomes the plan');
    assert.ok(searchError(draft), 'the draft error path stays');

    const save = saveBlock();
    assert.ok(save.includes('if (!plan || busy) return;'), 'the save guard stays');
    assert.ok(save.includes('const keptIds = new Set(['), 'the kept ids stay');
    assert.ok(save.includes('keptIds.has(e.from) && keptIds.has(e.to)'), 'both edge ends must stay');
    assert.ok(
      save.includes('await applyCurriculumDraft({ data: { subject, proposed: strip(plan), kept: strip(kept) } });'),
      'the apply call stays',
    );
    assert.ok(save.includes('setNotice(`Saved ${result.concepts} concepts and ${result.edges} prerequisites to “${subject}”.`);'), 'the save notice stays');
    assert.ok(searchError(save), 'the save error path stays');
  });

  it('keeps the other handlers and controls untouched', () => {
    assert.ok(page.includes('const pickFile = async (file: File | undefined) =>'), 'pickFile stays');
    assert.ok(page.includes('const toggleAi = async (enabled: boolean) =>'), 'toggleAi stays');
    assert.ok(page.includes('const loadAi = useCallback'), 'loadAi stays');
    assert.ok(page.includes('const toggle = (set: Set<string>, value: string, on: boolean) =>'), 'toggle stays');
    assert.ok(page.includes('onSubmit={draft}'), 'the form still submits draft');
    assert.ok(page.includes('onClick={() => void save()}'), 'the save button handler stays');
    for (const icon of [
      '<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />',
      '{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}',
      '{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}',
    ]) {
      assert.ok(page.includes(icon), 'icons stay untouched');
    }
    assert.ok(page.includes('Turn on “Let Claude draft …” above to describe a course.'), 'the disabled-AI copy stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /useRef/g), 3, 'one import and two declarations');
    assert.equal(count(page, /draftHeadingRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(page, /noticeRef/g), 3, 'declaration, ref and focus');
    assert.equal(count(page, /requestAnimationFrame/g), 2, 'one focus per success path');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 2, 'heading and notice are programmatically focusable');
    assert.equal(count(page, /focus:outline-none/g), 3, 'the shared field class plus heading and visible notice');
    assert.equal(count(page, /<h2/g), 1, 'the draft panel heading stays');
    assert.equal(count(page, /role="status"/g), 3, 'notice and two pending status lines stay');
    assert.equal(count(page, /role="alert"/g), 1, 'the error alert stays');
    assert.equal(count(page, /aria-live/g), 3, 'the live regions stay');
    assert.equal(count(page, /<form\b/g), 1, 'one form');
    assert.equal(count(page, / id="/g), 1, 'no new static id');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('draftHeadingRef'), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('noticeRef'), false, `${file} gained focus wiring`);
    }
  });
});

function searchError(block: string) {
  return /catch \(err\) \{\s*setError\(err instanceof Error \? err\.message :/.test(block);
}

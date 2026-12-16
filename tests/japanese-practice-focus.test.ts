/**
 * Keyboard focus moves when the `/japanese` practice panel opens and closes.
 *
 * The Indonesian-language Japanese page (`src/routes/japanese.tsx`, decision
 * D2) opens the practice panel from "Catat praktik". Before, the handler only
 * called `setPractice(m.id)`/`setNote('')` so focus stayed on the trigger while
 * the panel mounted below; after "Simpan praktik" succeeded, `setPractice('')`
 * unmounted the focused submit button and focus fell to `<body>` (WCAG 2.4.3).
 * This file locks the new `practiceHeadingRef`/`practiceTriggerRef` refs, the
 * `openPractice` helper, the trigger handler, the focusable panel heading, the
 * focus return on save, the quiz focus from PR #443/#446, the untouched flow,
 * ARIA, copy and Michi integration, the counts and data paths.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'japanese.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const PRACTICE_HEADING_OPEN =
  '<h2 ref={practiceHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">';
const QUIZ_HEADING_OPEN =
  '<h2 id="quiz-title" ref={quizHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">';

describe('/japanese practice: opening the panel moves focus to its heading', () => {
  it('declares both practice refs right after quizTriggerRef', () => {
    assert.ok(page.includes("import { useEffect, useRef, useState } from 'react';"), 'useRef is imported');
    const triggerRefAt = page.indexOf('const quizTriggerRef = useRef<HTMLButtonElement | null>(null);');
    const headingRefAt = page.indexOf('const practiceHeadingRef = useRef<HTMLHeadingElement>(null);');
    const practiceTriggerRefAt = page.indexOf(
      'const practiceTriggerRef = useRef<HTMLButtonElement | null>(null);',
    );
    const refreshAt = page.indexOf('async function refresh() {');
    assert.ok(triggerRefAt > 0, 'the quiz trigger ref stays');
    assert.ok(headingRefAt > triggerRefAt, 'the practice heading ref follows the quiz trigger ref');
    assert.ok(practiceTriggerRefAt > headingRefAt, 'the practice trigger ref follows the heading ref');
    assert.ok(practiceTriggerRefAt < refreshAt, 'both practice refs sit before refresh');
  });

  it('adds openPractice after closeQuiz and focuses the heading after opening', () => {
    const closeStart = page.indexOf('function closeQuiz() {');
    const openAt = page.indexOf('function openPractice(id: string, trigger: HTMLButtonElement) {');
    assert.ok(closeStart > 0, 'closeQuiz stays');
    assert.ok(openAt > closeStart, 'openPractice follows closeQuiz');
    assert.ok(
      page.includes(
        'function openPractice(id: string, trigger: HTMLButtonElement) {\n' +
          '    practiceTriggerRef.current = trigger;\n' +
          '    setPractice(id);\n' +
          "    setNote('');\n" +
          '    requestAnimationFrame(() => practiceHeadingRef.current?.focus());\n' +
          '  }',
      ),
      'openPractice stores the trigger, opens the panel and focuses the heading',
    );
  });

  it('points the Catat praktik button at openPractice with its label, class and type intact', () => {
    assert.ok(
      page.includes(
        '<button\n' +
          '                            type="button"\n' +
          '                            className={outline}\n' +
          '                            onClick={(e) => openPractice(m.id, e.currentTarget)}\n' +
          '                          >\n' +
          '                            Catat praktik\n' +
          '                          </button>',
      ),
      'the trigger keeps type, outline class, label and passes itself to openPractice',
    );
    assert.equal(count(page, /openPractice\(/g), 2, 'one declaration and one button handler');
    assert.equal(count(page, /Catat praktik/g), 2, 'trigger label and panel heading prefix');
  });

  it('locks the practice heading element exactly', () => {
    assert.ok(page.includes(PRACTICE_HEADING_OPEN), 'the practice heading carries ref, tabIndex and class');
    assert.ok(
      page.includes('Catat praktik: {data.modules.find((m) => m.id === practice)?.name}'),
      'the practice heading text stays',
    );
    assert.equal(count(page, /practiceHeadingRef/g), 3, 'declaration, focus move and ref attribute');
  });
});

describe('/japanese practice: saving returns focus to the trigger', () => {
  it('focuses the stored trigger after clearing practice and before refresh', () => {
    const callAt = page.indexOf(
      'await recordJapanesePractice({ data: { concept: practice, minutes, note } });',
    );
    assert.ok(callAt > 0, 'the practice save stays');
    const noticeAt = page.indexOf("setNotice('Praktik tersimpan.');", callAt);
    const resetAt = page.indexOf("setPractice('');", callAt);
    const focusAt = page.indexOf(
      'requestAnimationFrame(() => practiceTriggerRef.current?.focus());',
      resetAt,
    );
    const refreshAt = page.indexOf('await refresh();', callAt);
    assert.ok(noticeAt > callAt, 'the notice still sets after the save');
    assert.ok(resetAt > noticeAt, 'the panel still closes after the notice');
    assert.ok(focusAt > resetAt, 'focus returns to the trigger after closing');
    assert.ok(focusAt < refreshAt, 'focus returns before refresh');
    assert.equal(count(page, /practiceTriggerRef/g), 3, 'declaration, store and focus return');
  });

  it('keeps focus moves on the quiz unchanged', () => {
    assert.ok(
      page.includes(
        'function closeQuiz() {\n' +
          '    setQuiz(null);\n' +
          '    setResult(null);\n' +
          '    requestAnimationFrame(() => quizTriggerRef.current?.focus());\n' +
          '  }',
      ),
      'closeQuiz keeps returning focus to the quiz trigger',
    );
    assert.ok(page.includes(QUIZ_HEADING_OPEN), 'the quiz heading stays focusable');
    assert.ok(
      page.includes(
        '<p ref={quizResultRef} role="status" tabIndex={-1} className="my-4 text-xl font-semibold focus:outline-none">',
      ),
      'the quiz result stays focusable',
    );
    assert.equal(count(page, /quizTriggerRef/g), 3, 'quiz trigger ref usage stays');
  });
});

describe('/japanese practice: Indonesian copy, flow and ARIA stay intact', () => {
  it('keeps the Indonesian labels and copy', () => {
    for (const copy of [
      'Catat praktik',
      'Catat praktik: {data.modules.find((m) => m.id === practice)?.name}',
      'Simpan praktik',
      'Menyimpan praktik…',
      'Praktik tersimpan.',
      'Menit belajar nyata',
      'Bukti dan catatan',
      'Catatan ini merekam aktivitas, tidak membuktikan kelulusan atau mastery.',
    ]) {
      assert.ok(page.includes(copy), `keeps "${copy}"`);
    }
  });

  it('keeps the practice flow, fields, validation and busy wiring', () => {
    assert.ok(
      page.includes('await recordJapanesePractice({ data: { concept: practice, minutes, note } });'),
      'the practice call stays',
    );
    assert.ok(page.includes('required'), 'the fields stay required');
    assert.ok(page.includes('minLength={10}'), 'the note minimum stays');
    assert.ok(page.includes('maxLength={2000}'), 'the note maximum stays');
    assert.ok(page.includes('aria-busy={savingPractice}'), 'the save busy marker stays');
    assert.ok(page.includes("setSavingPractice(true);"), 'savingPractice still starts');
    assert.ok(page.includes('setSavingPractice(false);'), 'savingPractice still clears');
    assert.ok(page.includes("const [practice, setPractice] = useState('');"), 'practice state stays');
    assert.ok(page.includes('}, 30000);'), 'the 30 second interval stays');
  });

  it('keeps the Michi integration untouched', () => {
    assert.ok(page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"), 'Michi import stays');
    assert.ok(page.includes('<MichiSkillEvidence />'), 'Michi panel stays');
  });

  it('matches the locked counts', () => {
    assert.equal(count(page, /useRef/g), 6, 'import plus five declarations');
    assert.equal(count(page, /openPractice/g), 2, 'declaration and one trigger handler');
    assert.equal(count(page, /requestAnimationFrame/g), 5, 'quiz start/result/close and practice open/save');
    assert.equal(count(page, /tabIndex=\{-1\}/g), 3, 'quiz heading, quiz result and practice heading');
    assert.equal(count(page, /focus:outline-none/g), 5, 'two fields plus quiz/practice headings');
    assert.equal(count(page, /<h2/g), 4, 'four headings unchanged');
    assert.equal(count(page, /role="status"/g), 7, 'seven status regions unchanged');
    assert.equal(count(page, /role="alert"/g), 1, 'one alert unchanged');
    assert.equal(count(page, /aria-live/g), 4, 'four live regions unchanged');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'no new data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('practiceHeadingRef'), false, `${file} gained practice heading focus`);
      assert.equal(other.includes('practiceTriggerRef'), false, `${file} gained practice trigger ref`);
      assert.equal(other.includes('openPractice'), false, `${file} gained practice open helper`);
    }
  });
});

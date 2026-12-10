/**
 * Keyboard focus and explicit button types on the `/profile` assessment flow.
 *
 * Sixteen buttons drive the assessment flow on `src/routes/profile.tsx` (modal
 * answers, overwrite confirmation, the save/cancel row, quiz length and layout
 * toggles, category cards, the batch save buttons and the all-questions answer
 * scale). Three already carried `type`, but none carried a `:focus-visible`
 * class and `src/styles.css` has no global focus rule, so keyboard users could
 * not see where focus was. The other thirteen lacked `type` as well.
 *
 * This file locks `type="button"` as the first attribute, the focus pair at the
 * end of every literal class or as the last `cn(...)` argument, the preserved
 * handlers/aria/data/ref wiring, the four later-polished buttons (see
 * `profile-remaining-button-focus.test.ts`), the exact page counts, and that no
 * server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const once = (text: string, literal: string, label: string) => {
  const found = text.split(literal).length - 1;
  assert.equal(found, 1, `${label} appears ${found} times`);
};

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** One `<button ...>` opening tag, brace-aware so `onClick={() => ...}` is not cut. */
function tagAt(text: string, start: number): string {
  let i = start + '<button'.length;
  let depth = 0;
  while (i < text.length) {
    const char = text[i];
    if (char === '{') depth++;
    else if (char === '}') depth--;
    else if (char === '>' && depth === 0 && text[i - 1] !== '=') {
      i++;
      break;
    }
    i++;
  }
  return text.slice(start, i);
}

/** Every `<button ...>` opening tag on the page. */
function buttonTags(text: string): string[] {
  const tags: string[] = [];
  let from = 0;
  for (;;) {
    const start = text.indexOf('<button', from);
    if (start < 0) return tags;
    const tag = tagAt(text, start);
    tags.push(tag);
    from = start + tag.length;
  }
}

const tags = buttonTags(page);
const flat = tags.map((tag) => tag.replace(/\s+/g, ' '));
const tagOf = (needle: string) => {
  const matches = flat.filter((tag) => tag.includes(needle));
  assert.equal(matches.length, 1, `one button opening contains ${needle}`);
  return matches[0]!;
};

/** The thirteen buttons that lacked `type` before this change (unique needle). */
const TYPE_ADDED = [
  'handleConfirmMode',
  'setOverwriteAtRisk([])',
  'submitAssessment(true)',
  'setActiveAssessment(null)',
  'submitAssessment()',
  "setAssessmentType('quick')",
  "setAssessmentType('full')",
  "setAssessmentViewMode('cards')",
  "setAssessmentViewMode('all')",
  'ref={batchSubmitRef}',
  'cancelBatchOverwrite',
  'submitBatchAssessments(true)',
  'px-6 py-3 rounded-xl',
];

/** The three buttons that already carried `type` but gained the focus pair. */
const TYPE_KEPT = [
  'setAssessmentAnswers((prev)',
  'quiz-card-${domainId}',
  'handleBatchAnswer(domainId',
];

describe('/profile assessment flow: type="button" comes first', () => {
  it('renders twenty button openings, all twenty typed', () => {
    assert.equal(tags.length, 20);
    assert.equal(count(page, /type="button"/g), 23);
    assert.equal(count(page, /type="submit"/g), 0);
  });

  it('types the Quick quiz link opened by the later polish', () => {
    const quickQuiz = tagOf('startAssessment(domain.id)');
    assert.match(quickQuiz, /^<button type="button" /);
    assert.ok(quickQuiz.includes('focus-visible:outline-2 focus-visible:outline-primary'));
  });

  it('starts each of the thirteen changed buttons with type="button"', () => {
    for (const needle of TYPE_ADDED) {
      assert.match(tagOf(needle), /^<button type="button" /, `${needle} keeps type first`);
    }
  });

  it('keeps type="button" on the three already-typed assessment buttons', () => {
    for (const needle of TYPE_KEPT) {
      assert.match(tagOf(needle), /^<button /, `${needle} has an opening tag`);
      assert.ok(tagOf(needle).includes('type="button"'), `${needle} stays type="button"`);
    }
  });
});

describe('/profile assessment flow: every button ends in the focus pair', () => {
  it('adds exactly two focus utilities to each of the twenty buttons', () => {
    assert.equal(count(page, /focus-visible/g), 60, 'one summary with three + twenty buttons with two + three motion buttons + the setup link with two + three sliders with three');
    assert.equal(count(page, new RegExp(FOCUS_PAIR, 'g')), 24, 'one pair per button or motion button, plus the setup link');
  });

  it('ends the nine literal-class buttons with the pair before the closing quote', () => {
    const literals = [
      'handleConfirmMode',
      'setOverwriteAtRisk([])',
      'submitAssessment(true)',
      'setActiveAssessment(null)',
      'submitAssessment()',
      'ref={batchSubmitRef}',
      'cancelBatchOverwrite',
      'submitBatchAssessments(true)',
      'px-6 py-3 rounded-xl',
    ];
    assert.equal(literals.length, 9);
    for (const [index, needle] of literals.entries()) {
      assert.match(
        tagOf(needle),
        /focus-visible:outline-2 focus-visible:outline-primary" ?\/?>$/,
        `literal button ${index + 1} ends its class in the focus pair`,
      );
    }
  });

  it('puts the pair last inside each of the seven cn(...) buttons', () => {
    const dynamic = [
      'setAssessmentAnswers((prev)',
      "setAssessmentType('quick')",
      "setAssessmentType('full')",
      "setAssessmentViewMode('cards')",
      "setAssessmentViewMode('all')",
      'quiz-card-${domainId}',
      'handleBatchAnswer(domainId',
    ];
    assert.equal(dynamic.length, 7);
    for (const [index, needle] of dynamic.entries()) {
      assert.match(
        tagOf(needle),
        /, 'focus-visible:outline-2 focus-visible:outline-primary' \)} ?>$/,
        `cn button ${index + 1} ends with the focus argument after the conditional`,
      );
    }
  });
});

describe('/profile assessment flow: handlers, state and labels are untouched', () => {
  it('keeps every click handler', () => {
    const handlers = [
      ['handleConfirmMode', 'handleConfirmMode'],
      ['setAssessmentAnswers((prev)', 'setAssessmentAnswers'],
      ['setOverwriteAtRisk([])', 'setOverwriteAtRisk([])'],
      ['submitAssessment(true)', 'submitAssessment(true)'],
      ['setActiveAssessment(null)', 'setActiveAssessment(null)'],
      ['submitAssessment()', 'submitAssessment()'],
      ["setAssessmentType('quick')", "setAssessmentType('quick')"],
      ["setAssessmentType('full')", "setAssessmentType('full')"],
      ["setAssessmentViewMode('cards')", "setAssessmentViewMode('cards')"],
      ["setAssessmentViewMode('all')", "setAssessmentViewMode('all')"],
      ['startAssessment(domainId)', 'startAssessment(domainId)'],
      ['ref={batchSubmitRef}', 'submitBatchAssessments()'],
      ['cancelBatchOverwrite', 'cancelBatchOverwrite'],
      ['submitBatchAssessments(true)', 'submitBatchAssessments(true)'],
      ['handleBatchAnswer(domainId', 'handleBatchAnswer(domainId'],
      ['px-6 py-3 rounded-xl', 'submitBatchAssessments()'],
    ];
    assert.equal(handlers.length, 16);
    for (const [needle, handler] of handlers) {
      assert.ok(tagOf(needle).includes(handler), `${handler} stays on its button`);
    }
  });

  it('keeps the answer scale wiring in both views', () => {
    const modal = tagOf('setAssessmentAnswers((prev)');
    assert.ok(modal.includes('aria-pressed={assessmentAnswers[q.id] === val}'));
    assert.ok(modal.includes('aria-label={answerButtonName(activeAssessment.scale, val)}'));
    assert.ok(modal.includes('title={answerButtonName(activeAssessment.scale, val)}'));

    const all = tagOf('handleBatchAnswer(domainId');
    assert.ok(all.includes('aria-pressed={currentAnswer === val}'));
    assert.ok(all.includes('aria-label={answerButtonName(assessment.scale, val)}'));
    assert.ok(all.includes('title={answerButtonName(assessment.scale, val)}'));
  });

  it('keeps the toggle pressed states and the category card data', () => {
    assert.ok(tagOf("setAssessmentType('quick')").includes("aria-pressed={assessmentType === 'quick'}"));
    assert.ok(tagOf("setAssessmentType('full')").includes("aria-pressed={assessmentType === 'full'}"));
    assert.ok(tagOf("setAssessmentViewMode('cards')").includes("aria-pressed={assessmentViewMode === 'cards'}"));
    assert.ok(tagOf("setAssessmentViewMode('all')").includes("aria-pressed={assessmentViewMode === 'all'}"));

    const card = tagOf('quiz-card-${domainId}');
    assert.ok(card.includes('data-testid={`quiz-card-${domainId}`}'));
    assert.ok(card.includes("data-done={isCompleted ? 'true' : 'false'}"));
    assert.ok(card.includes('onClick={() => startAssessment(domainId)}'));
  });

  it('keeps disabled, aria-busy, ref, icons and labels on the save buttons', () => {
    const saveResult = tagOf('submitAssessment(true)');
    assert.ok(saveResult.includes('disabled={saving}'));
    assert.ok(saveResult.includes('aria-busy={saving}'));

    const saveMine = tagOf('submitAssessment()');
    assert.ok(
      saveMine.includes(
        'disabled={saving || Object.keys(assessmentAnswers).length < activeAssessment.questions.length}',
      ),
    );
    assert.ok(saveMine.includes('aria-busy={saving}'));

    const header = tagOf('ref={batchSubmitRef}');
    assert.ok(header.includes('ref={batchSubmitRef}'));
    assert.ok(header.includes('disabled={saving || getBatchProgress().answered === 0}'));
    assert.ok(header.includes('aria-busy={saving}'));

    const floating = tagOf('px-6 py-3 rounded-xl');
    assert.ok(floating.includes('disabled={saving}'));
    assert.ok(floating.includes('aria-busy={saving}'));

    assert.ok(page.includes("{saving ? 'Saving…' : 'Save quiz result'}"));
    assert.ok(page.includes("{saving ? 'Saving…' : 'Save my answers'}"));
    assert.ok(page.includes("{saving ? 'Saving…' : 'Save quiz results'}"));
    assert.equal(count(page, /<CheckCircle className="w-4 h-4" aria-hidden="true" \/>/g), 3);
    assert.equal(count(page, /<Send className="w-5 h-5" aria-hidden="true" \/>/g), 2);
  });

  it('keeps the page-wide aria counts', () => {
    assert.equal(count(page, /aria-busy=/g), 6);
    assert.equal(count(page, /aria-pressed=/g), 7);
    assert.equal(count(page, /aria-expanded=/g), 1);
    assert.equal(count(page, /aria-live=/g), 3);
    assert.equal(count(page, /disabled=/g), 9);
  });
});

describe('/profile assessment flow: the four later-polished buttons stay aligned', () => {
  it('keeps the category accordion and summary in place', () => {
    const category = tagOf('toggleCategory(category.id)');
    assert.match(category, /^<button type="button" /);
    assert.ok(category.includes('aria-expanded={isExpanded}'));
    assert.ok(
      category.includes('className="w-full p-5 flex items-center gap-4 text-left hover:bg-secondary/30 transition-colors focus-visible:outline-2 focus-visible:outline-primary"'),
      'the category header keeps its original class plus the focus pair',
    );

    once(
      page,
      '<summary className="cursor-pointer p-5 font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">',
      'the disclosure summary',
    );
  });

  it('keeps both topic consent buttons disabled and focused', () => {
    for (const needle of ['setMoreTopicsConsent(!moreTopicsConsent)', 'removeMoreTopicAnswers()']) {
      const tag = tagOf(needle);
      assert.match(tag, /^<button type="button" /);
      assert.ok(tag.includes('disabled={saving}'));
      assert.ok(tag.includes('focus-visible:outline-2 focus-visible:outline-primary'), `${needle} has the focus pair`);
    }
  });
});

describe('/profile assessment flow: no contract or data path changes', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained focus wiring`);
      assert.equal(other.includes('profile-assessment-button-focus'), false, `${file} gained wiring`);
    }
  });
});

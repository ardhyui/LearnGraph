/**
 * Assessment cards on `/profile` announce their status to screen readers.
 *
 * The Cards view renders one quiz card per domain whose only done/not-done
 * marker is a `CheckCircle`/`Circle` icon, and the All-questions view
 * renders one batch row per domain with a three-state icon (`CheckCircle`
 * green when completed, `CheckCircle` amber when every question is
 * answered, `Circle` grey otherwise). Icons are not text, so screen
 * readers never heard the status: a completed card and an untouched one
 * sounded exactly the same. Each icon block is now followed by a
 * `sr-only` span built from the same `isCompleted`/`allAnswered` flags
 * that drive the icons, so the announced wording cannot drift from what
 * is on screen. The five icons stay the visual cue for sighted learners;
 * since the 2026-12-07 audit they also carry `aria-hidden="true"` so
 * screen readers hear the status text once instead of the lucide icon
 * name on top of it.
 *
 * The page is locked statically: both spans exist exactly once with their
 * exact expressions, each sits right after its icon block and right
 * before the card/row content, the status words appear only inside the
 * spans, the five status icons are hidden with `aria-hidden="true"`, the
 * three old saving announcements and the file-wide counts stay, and no
 * new read, server function, RPC or migration.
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

/** The quiz-card span, added after the two-state icon of the Cards view. */
const CARD_SPAN = `<span className="sr-only">{isCompleted ? 'Completed' : 'Not started'}</span>`;

/** The batch-row span, added after the three-state icon of the All-questions view. */
const BATCH_SPAN = `<span className="sr-only">{isCompleted ? 'Completed' : allAnswered ? 'All questions answered' : 'Not started'}</span>`;

/**
 * The five status icons. Each sits next to `sr-only` status text, so the
 * text carries the meaning to screen readers while the icons remain the
 * visual cue for sighted learners; the 2026-12-07 audit hid the icons.
 */
const STATUS_ICONS = [
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
];

describe('/profile assessment status: the two sr-only announcements', () => {
  it('adds the quiz-card span exactly once with the exact expression', () => {
    assert.equal(page.split(CARD_SPAN).length - 1, 1, 'the Cards-view span appears once');
  });

  it('adds the batch-row span exactly once with the exact expression', () => {
    assert.equal(page.split(BATCH_SPAN).length - 1, 1, 'the All-questions-view span appears once');
  });

  it('uses the three status words only inside the spans', () => {
    assert.equal(count(page, /'Completed'/g), 2, 'Completed appears in both spans only');
    assert.equal(count(page, /'Not started'/g), 2, 'Not started appears in both spans only');
    assert.equal(count(page, /'All questions answered'/g), 1, 'All questions answered appears in the batch span only');
  });

  it('derives both flags exactly as the icons do', () => {
    assert.equal(
      page.split('const isCompleted = completedAssessments.has(domainId);').length - 1,
      2,
      'isCompleted keeps its two declarations (Cards and All questions views)',
    );
    assert.ok(
      page.includes('const allAnswered = assessment.questions.every((q) => domainAnswers[q.id] !== undefined);'),
      'allAnswered keeps its existing derivation',
    );
  });
});

describe('/profile assessment status: placement next to the icons', () => {
  it('puts the quiz-card span right after the icon block, before the card content', () => {
    const icon = '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />';
    const iconAt = page.indexOf(icon);
    assert.ok(iconAt > 0, 'the quiz-card status icon exists');
    const spanAt = page.indexOf(CARD_SPAN, iconAt);
    assert.ok(spanAt > iconAt, 'the span follows the icon');
    assert.equal(
      page.slice(iconAt + icon.length, spanAt).replace(/\s/g, ''),
      ')}',
      'only the icon block closing brace sits between the icon and the span',
    );
    const after = page.slice(spanAt + CARD_SPAN.length, spanAt + CARD_SPAN.length + 200).replace(/\s+/g, ' ').trim();
    assert.ok(
      after.startsWith('<div className="flex-1 min-w-0">'),
      'the span sits immediately before the card content',
    );
  });

  it('puts the batch-row span right after the icon block, before the row heading', () => {
    const icon = '<Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />';
    const iconAt = page.indexOf(icon);
    assert.ok(iconAt > 0, 'the batch-row status icon exists');
    const spanAt = page.indexOf(BATCH_SPAN, iconAt);
    assert.ok(spanAt > iconAt, 'the span follows the icon');
    assert.equal(
      page.slice(iconAt + icon.length, spanAt).replace(/\s/g, ''),
      ')}',
      'only the icon block closing brace sits between the icon and the span',
    );
    const after = page.slice(spanAt + BATCH_SPAN.length, spanAt + BATCH_SPAN.length + 200).replace(/\s+/g, ' ').trim();
    assert.ok(
      after.startsWith('<div> <h5 className="font-medium text-foreground">'),
      'the span sits immediately before the row heading block',
    );
  });
});

describe('/profile assessment status: existing contract unchanged', () => {
  it('keeps the three old saving announcements sr-only', () => {
    assert.equal(
      count(page, /<p role="status" aria-live="polite" className="sr-only">/g),
      3,
      'the three saving announcements stay',
    );
    assert.ok(page.includes("{saving ? 'Saving your quiz result…' : success ? 'Quiz result saved.' : ''}"), 'the quiz-result saving text stays');
    assert.ok(page.includes("{saving ? 'Saving your quiz results…' : success ? 'Quiz results saved.' : ''}"), 'the batch saving text stays');
    assert.ok(page.includes("{saving ? 'Saving your profile…' : success ? 'Profile saved.' : ''}"), 'the profile saving text stays');
  });

  it('hides the five status icons with aria-hidden', () => {
    for (const tag of STATUS_ICONS) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} stays exactly once`);
      assert.equal(tag.includes('aria-hidden="true"'), true, `${tag} carries aria-hidden`);
    }
    assert.equal(count(page, /aria-hidden/g), 35, 'the five status icons add to the thirty existing attributes');
  });

  it('keeps the quiz cards and batch rows themselves unchanged', () => {
    assert.ok(page.includes('data-testid={`quiz-card-${domainId}`}'), 'the quiz card test id stays');
    assert.ok(page.includes("data-done={isCompleted ? 'true' : 'false'}"), 'the quiz card done flag stays');
    assert.ok(page.includes('onClick={() => startAssessment(domainId)}'), 'the quiz card handler stays');
    assert.ok(page.includes('onClick={() => submitBatchAssessments()}'), 'the Save answers handler stays');
    assert.ok(page.includes("{saving ? 'Saving…' : 'Save answers'}"), 'the Save answers label stays');
    assert.ok(page.includes('quizLengthLine(assessment.questions.length)'), 'the length line stays');
    assert.ok(page.includes('{assessment.shortName}'), 'the assessment name stays');
    assert.ok(page.includes('editedScores[domainId].interpretation'), 'the interpretation stays');
    assert.ok(page.includes('editedScores[domainId].score'), 'the score stays');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /className="sr-only"/g), 5, 'three old saving texts plus two new status texts');
    assert.equal(count(page, /focus-visible/g), 60, 'the focus pairs stay, plus the setup link\'s two and the three slider pairs');
    assert.equal(count(page, /type="button"/g), 23, 'no button type is touched');
    assert.equal(count(page, /aria-live/g), 3, 'no live region is added');
    assert.equal(count(page, /<button/g), 20, 'no button is added');
    assert.equal(count(page, /role=/g), 14, 'no role is added beyond the four progressbars');
    assert.equal(count(page, /aria-label=/g), 11, 'no label beyond the three slider names and the four progressbars is added');
    assert.equal(count(page, /aria-pressed/g), 7, 'no toggle state is added');
    assert.equal(count(page, /aria-expanded/g), 1, 'no expansion is added');
    assert.equal(count(page, /disabled=/g), 9, 'no disabled gate is added');
  });
});

describe('/profile assessment status: no new data path', () => {
  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('sr-only'), false, `${file} gained page markup`);
    }
  });
});

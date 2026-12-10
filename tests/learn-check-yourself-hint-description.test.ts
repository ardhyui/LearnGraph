/**
 * The "Check yourself" hints on `/learn/$conceptId` are announced with the
 * buttons they explain.
 *
 * The lesson page renders a `<section aria-labelledby={ids.check}>` with a
 * paragraph above the quiz button ("Pass a short quiz to mark …") and another
 * paragraph above the two self-report buttons ("This concept has no quiz yet,
 * so you decide when you know it…"). Neither paragraph had an `id` and neither
 * button referenced one, so a screen reader tabbing straight to a button never
 * heard the explanation (WCAG 1.3.1/3.3.2).
 *
 * This file locks the two static ids as the first attribute of their
 * paragraphs, the matching `aria-describedby` on the three buttons in the
 * agreed position, the untouched copy, handlers, labels and classes, the
 * file-wide counts, and that no data path was added. Static ids are enough
 * because the page renders one "Check yourself" block at a time.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'learn.$conceptId.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const QUIZ_HINT_ID = 'lesson-quiz-hint';
const SELF_REPORT_HINT_ID = 'lesson-self-report-hint';
const QUIZ_HINT = `<p id="${QUIZ_HINT_ID}" className="mt-1 text-sm text-muted-foreground">`;
const SELF_REPORT_HINT = `<p id="${SELF_REPORT_HINT_ID}" className="mt-1 text-sm text-muted-foreground">`;

const buttonBlock = (marker: string) => {
  const markerAt = page.indexOf(marker);
  assert.ok(markerAt !== -1, `found ${marker}`);
  const start = page.lastIndexOf('<button', markerAt);
  assert.ok(start !== -1, `found the button around ${marker}`);
  return page.slice(start, page.indexOf('</button>', start) + '</button>'.length);
};

const QUIZ_BUTTON = buttonBlock('ref={quizButtonRef}');
const GOT_IT_BUTTON = buttonBlock('onClick={() => void selfReport(\'got-it\')}');
const STILL_LEARNING_BUTTON = buttonBlock('onClick={() => void selfReport(\'started\')}');

describe('/learn Check yourself: the hint paragraphs carry static ids', () => {
  it('puts each id first on its paragraph, exactly once', () => {
    assert.equal(page.split(QUIZ_HINT).length - 1, 1, 'the quiz hint paragraph matches exactly once');
    assert.equal(page.split(SELF_REPORT_HINT).length - 1, 1, 'the self-report hint paragraph matches exactly once');
    assert.equal(count(page, /lesson-quiz-hint/g), 2, 'the quiz hint id appears on the paragraph and its button');
    assert.equal(count(page, /lesson-self-report-hint/g), 3, 'the self-report hint id appears on the paragraph and both buttons');
  });

  it('leaves the hint copy untouched', () => {
    assert.ok(
      page.includes('Pass a short quiz to mark “{lesson.concept.name}” as mastered. Your answers are checked on the server.'),
      'the quiz hint copy stays',
    );
    assert.ok(
      page.includes('This concept has no quiz yet, so you decide when you know it (shown as self-reported).'),
      'the self-report hint copy stays',
    );
  });
});

describe('/learn Check yourself: each button is described by its hint', () => {
  it('links the quiz button right after type="button"', () => {
    const typeAt = QUIZ_BUTTON.indexOf('type="button"');
    const describedAt = QUIZ_BUTTON.indexOf(`aria-describedby="${QUIZ_HINT_ID}"`);
    const clickAt = QUIZ_BUTTON.indexOf('onClick={() => {');
    assert.ok(typeAt !== -1, 'the quiz button stays a plain button');
    assert.ok(describedAt > typeAt, 'the reference follows type="button"');
    assert.ok(clickAt > describedAt, 'the reference precedes onClick');
    assert.equal(
      QUIZ_BUTTON.slice(typeAt + 'type="button"'.length, describedAt).trim(),
      '',
      'nothing sits between type="button" and the reference',
    );
    assert.equal(count(QUIZ_BUTTON, /aria-describedby=/g), 1, 'the reference appears once');
  });

  it('links both self-report buttons right after aria-busy', () => {
    for (const [name, block] of [
      ["I've got it", GOT_IT_BUTTON],
      ['Still learning', STILL_LEARNING_BUTTON],
    ] as const) {
      const busyAt = block.indexOf('aria-busy={busy}');
      const describedAt = block.indexOf(`aria-describedby="${SELF_REPORT_HINT_ID}"`);
      const classAt = block.indexOf('className=');
      assert.ok(busyAt !== -1, `${name} keeps its busy marker`);
      assert.ok(describedAt > busyAt, `${name} references the hint after aria-busy`);
      assert.ok(classAt > describedAt, `${name} references the hint before className`);
      assert.equal(
        block.slice(busyAt + 'aria-busy={busy}'.length, describedAt).trim(),
        '',
        `${name} has nothing between aria-busy and the reference`,
      );
      assert.equal(count(block, /aria-describedby=/g), 1, `${name} references the hint once`);
      assert.ok(block.startsWith('<button\n                        type="button"'), `${name} keeps type first`);
    }
  });
});

describe('/learn Check yourself: handlers, labels and classes stay locked', () => {
  it('keeps the quiz button wiring', () => {
    assert.ok(QUIZ_BUTTON.includes('ref={quizButtonRef}'), 'the quiz button ref stays');
    assert.ok(QUIZ_BUTTON.includes('setNotice(null);'), 'the notice reset stays');
    assert.ok(QUIZ_BUTTON.includes('setQuizOpen(true);'), 'the open handler stays');
    assert.ok(
      QUIZ_BUTTON.includes('className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"'),
      'the quiz button class stays',
    );
    assert.ok(QUIZ_BUTTON.includes('<CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Take the quick quiz'), 'the quiz icon and label stay');
  });

  it('keeps both self-report buttons wired', () => {
    assert.ok(GOT_IT_BUTTON.includes('disabled={busy}'), "I've got it keeps its disabled guard");
    assert.ok(GOT_IT_BUTTON.includes('onClick={() => void selfReport(\'got-it\')}'), "I've got it keeps its handler");
    assert.ok(GOT_IT_BUTTON.includes('I&apos;ve got it'), "I've got it keeps its label");
    assert.ok(
      GOT_IT_BUTTON.includes('className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"'),
      "I've got it keeps its class",
    );

    assert.ok(STILL_LEARNING_BUTTON.includes('disabled={busy}'), 'Still learning keeps its disabled guard');
    assert.ok(STILL_LEARNING_BUTTON.includes('onClick={() => void selfReport(\'started\')}'), 'Still learning keeps its handler');
    assert.ok(STILL_LEARNING_BUTTON.includes('Still learning'), 'Still learning keeps its label');
    assert.ok(
      STILL_LEARNING_BUTTON.includes('className="inline-flex min-h-9 items-center rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-primary/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"'),
      'Still learning keeps its class',
    );
  });

  it('keeps the section heading and the self-report live region', () => {
    assert.ok(page.includes('<section aria-labelledby={ids.check} className="glass-card mt-6 p-4 sm:p-5">'), 'the section keeps its heading reference');
    assert.ok(page.includes('<BookOpen className="h-4 w-4 text-primary" aria-hidden="true" /> Check yourself'), 'the heading stays');
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">\n                        {busy ? \'Saving…\' : \'\'}\n                      </p>'),
      'the self-report live region stays',
    );
  });

  it('leaves Try again and the solution toggle alone', () => {
    assert.equal(count(page, /Try again/g), 1, 'the retry button stays');
    assert.ok(page.includes('onClick={() => void load()}'), 'the retry handler stays');
    assert.equal(count(page, /Show the solution/g), 1, 'the solution toggle stays');
    assert.ok(
      page.includes("className=\"text-sm font-medium text-primary underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary\""),
      'the solution toggle class stays',
    );
    assert.ok(page.includes('aria-expanded={shownSolutions.has(item.id)}'), 'the solution toggle expansion stays');
    assert.ok(page.includes('aria-controls={`solution-${item.id}`}'), 'the solution toggle controls stay');
  });

  it('leaves the Show first hint alone', () => {
    assert.ok(page.includes('data-testid="format-choice" aria-describedby="lesson-format-hint"'), 'the format hint reference stays');
    assert.equal(count(page, /lesson-format-hint/g), 2, 'the format hint id and reference stay');
  });
});

describe('/learn Check yourself: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 4, 'the format hint plus the three new references');
    assert.equal(count(page, / id="/g), 5, 'lesson title, two headings and the two new hint ids');
    assert.equal(count(page, /id="lesson/g), 7, 'static ids start with lesson');
    assert.equal(count(page, / id=/g), 8, 'the expression ids plus the five static ids');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all buttons stay plain buttons');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button appears');
    assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the live regions stay');
    assert.equal(count(page, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(page, /aria-pressed/g), 0, 'no toggle state is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas/.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes(QUIZ_HINT_ID) ||
          readFileSync(file, 'utf8').includes(SELF_REPORT_HINT_ID),
        false,
        `${file} gained a Check yourself hint id`,
      );
    }
  });
});

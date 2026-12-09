/**
 * The "Show first" hint on `/learn/$conceptId` is announced with the format
 * fieldset it explains.
 *
 * `src/routes/learn.$conceptId.tsx` renders a fieldset for choosing the order
 * of lesson material. Its `<legend>` only says "Show first"; the paragraph
 * below the radios explains that the choice is saved for every lesson and may
 * come from the learner's profile. The paragraph had no `id` and the fieldset
 * did not reference it, so a screen reader entering the radio group missed the
 * explanation (WCAG 1.3.1/3.3.2).
 *
 * This file locks the static id as the first attribute of the paragraph, the
 * matching `aria-describedby` right after `data-testid` and before the tag
 * closes, the untouched radio group and hint copy, the file-wide counts, and
 * that no data path was added.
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

const HINT_ID = 'lesson-format-hint';
const PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const FIELDSET = `<fieldset className="mt-6" data-testid="format-choice" aria-describedby="${HINT_ID}">`;

describe('/learn/$conceptId: the format hint carries a static id', () => {
  it('puts the id first on the hint paragraph and only once', () => {
    assert.equal(page.split(PARAGRAPH).length - 1, 1, 'the hint paragraph matches exactly once');
    assert.equal(count(page, /id="lesson-format-hint"/g), 1, 'the static id appears once');
    assert.equal(count(page, /lesson-format-hint/g), 2, 'the id and the fieldset reference are the only uses');
  });

  it('keeps the three hint branches', () => {
    assert.ok(page.includes("? 'Your choice, saved for every lesson.'"), 'the chosen branch stays');
    assert.ok(page.includes("? 'Suggested from your profile. It’s only a starting point — pick what works for you.'"), 'the suggested branch stays');
    assert.ok(page.includes(": 'Pick the order that works for you; it’s saved for every lesson.'"), 'the fallback branch stays');
  });
});

describe('/learn/$conceptId: the fieldset is described by the hint', () => {
  it('carries exactly one aria-describedby', () => {
    assert.equal(page.split(FIELDSET).length - 1, 1, 'the fieldset line matches exactly once');
    assert.equal(count(page, /aria-describedby=/g), 1, 'the page carries one description reference');
  });

  it('places the reference right after data-testid and before the tag closes', () => {
    const describedAt = FIELDSET.indexOf('aria-describedby=');
    const testIdAt = FIELDSET.indexOf('data-testid="format-choice"');
    const classNameAt = FIELDSET.indexOf('className=');
    assert.ok(testIdAt !== -1, 'the test id stays');
    assert.ok(describedAt > testIdAt, 'the reference follows data-testid');
    assert.ok(classNameAt < describedAt, 'className is not reordered');
    assert.ok(FIELDSET.endsWith(`aria-describedby="${HINT_ID}">`), 'the reference sits last before the tag closes');
  });
});

describe('/learn/$conceptId: the radio group stays locked', () => {
  it('keeps the legend and generated radio options', () => {
    assert.ok(page.includes('<legend className="text-sm font-medium text-foreground">Show first</legend>'), 'the legend stays');
    assert.ok(page.includes('{FORMAT_PREFERENCES.map((p) => ('), 'the preference loop stays');
    assert.ok(page.includes('lesson.strategy.preference === p'), 'the selected comparison stays');
  });

  it('keeps every radio attribute and the choice handler', () => {
    assert.ok(page.includes('type="radio"'), 'the radios stay radios');
    assert.ok(page.includes('name={ids.format}'), 'the shared radio name stays');
    assert.ok(page.includes('checked={lesson.strategy.preference === p}'), 'the checked state stays');
    assert.ok(page.includes('onChange={() => void chooseFormat(p)}'), 'the choice handler stays');
    assert.ok(page.includes('{FORMAT_LABELS[p]}'), 'the visible labels stay');
  });

  it('keeps the label wrapper styling and focus-within ring', () => {
    assert.ok(
      page.includes(
        "'flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm focus-within:ring-2 focus-within:ring-primary',",
      ),
      'the radio label styling stays',
    );
    assert.ok(page.includes('? \'border-primary bg-primary/10\' : \'border-border bg-background hover:bg-primary/5\','), 'the conditional label styling stays');
  });
});

describe('/learn/$conceptId: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 1, 'the single format hint reference');
    assert.equal(count(page, /lesson-format-hint/g), 2, 'the paragraph id and the fieldset reference');
    assert.equal(count(page, / id="/g), 3, 'the three static ids stay');
    assert.equal(count(page, / id=/g), 6, 'the static ids plus the dynamic ones');
    assert.equal(count(page, /id=\{`/g), 1, 'the solution id stays the only templated id');
    assert.equal(count(page, /id=\{/g), 3, 'the learner, quiz and solution ids stay');
    assert.equal(count(page, /<fieldset/g), 1, 'the single format fieldset stays');
    assert.equal(count(page, /<legend/g), 1, 'the single legend stays');
    assert.equal(count(page, /data-testid/g), 5, 'the existing test ids stay');
    assert.equal(count(page, /aria-label=/g), 2, 'the two accessible names stay');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all five buttons stay explicit buttons');
    assert.equal(count(page, /aria-busy/g), 2, 'the two busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status regions stay');
    assert.equal(count(page, /disabled=/g), 2, 'the two guards stay');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed state is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes(HINT_ID),
        false,
        `${file} gained the format hint id`,
      );
    }
  });
});

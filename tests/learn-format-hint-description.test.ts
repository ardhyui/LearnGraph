/**
 * The "Show first" hint on the lesson page is announced with its fieldset.
 *
 * `src/routes/learn.$conceptId.tsx` renders the format choice block for
 * lessons with more than one item: a `<fieldset data-testid="format-choice">`
 * with a **Show first** legend, three radio buttons, and a hint paragraph that
 * explains the choice ("Pick the order that works for you…", "Suggested from
 * your profile…", "Your choice, saved for every lesson."). Before this cycle
 * the paragraph had no `id` and the fieldset never referenced it, so a screen
 * reader entering the radio group heard only "Show first" and skipped the
 * explanation (WCAG 1.3.1/3.3.2).
 *
 * This file locks the hint `id` as the first attribute of the paragraph, the
 * matching `aria-describedby` right after `data-testid` on the fieldset, the
 * untouched legend/radios/hint branches, the file-wide counts, and that no
 * data path was added.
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
const HINT_PARAGRAPH = `<p id="${HINT_ID}" className="mt-1 text-xs text-muted-foreground">`;
const FIELDSET = `<fieldset className="mt-6" data-testid="format-choice" aria-describedby="${HINT_ID}">`;

/** The first opening tag that starts with `openTag` after the format fieldset. */
const fieldsetAt = page.indexOf(FIELDSET);
assert.notEqual(fieldsetAt, -1, 'the format fieldset is rendered with its description');

const fieldsetTag = page.slice(fieldsetAt, page.indexOf('>', fieldsetAt) + 1);

const tagAfter = (anchor: string, openTag: string) => {
  const anchorIdx = page.indexOf(anchor, fieldsetAt);
  assert.ok(anchorIdx > fieldsetAt, `the "${anchor}" anchor follows the fieldset`);
  const open = page.indexOf(openTag, anchorIdx);
  assert.ok(open > anchorIdx, `a ${openTag} follows the anchor`);
  const close = page.indexOf('/>', open);
  assert.ok(close > open, `the ${openTag} tag is self-closing`);
  return page.slice(open, close + 2);
};

const radio = tagAfter('FORMAT_PREFERENCES.map', '<input');

describe('/learn: the format hint carries a static id', () => {
  it('puts the id first on the hint paragraph and only once', () => {
    assert.equal(count(page, new RegExp(HINT_ID, 'g')), 2, 'the hint id is used twice: paragraph and fieldset');
    assert.equal(page.split(HINT_PARAGRAPH).length - 1, 1, 'the hint paragraph matches exactly once');
    assert.ok(
      page.includes('{lesson.items.length > 1 && ('),
      'the format block stays gated on more than one item',
    );
  });
});

describe('/learn: the format fieldset is described by its hint', () => {
  it('carries exactly one aria-describedby matching the hint', () => {
    assert.equal(count(fieldsetTag, /aria-describedby=/g), 1, 'the fieldset carries the attribute once');
    assert.equal(page.split(FIELDSET).length - 1, 1, 'the fieldset tag matches exactly once');
  });

  it('places the reference right after data-testid and before the closing bracket', () => {
    const testIdAt = fieldsetTag.indexOf('data-testid="format-choice"');
    const describedAt = fieldsetTag.indexOf('aria-describedby=');
    assert.ok(testIdAt !== -1, 'the fieldset keeps its test id');
    assert.ok(describedAt > testIdAt, 'the description follows data-testid');
    assert.equal(fieldsetTag.indexOf('data-testid="format-choice"'), testIdAt, 'data-testid is not reordered');
    assert.ok(
      fieldsetTag === `<fieldset className="mt-6" data-testid="format-choice" aria-describedby="${HINT_ID}">`,
      'className and data-testid keep their order',
    );
  });
});

describe('/learn: the format controls stay locked', () => {
  it('keeps the legend, the radio loop and the radio behaviour', () => {
    assert.ok(
      page.includes('<legend className="text-sm font-medium text-foreground">Show first</legend>'),
      'the legend stays',
    );
    assert.ok(page.includes('{FORMAT_PREFERENCES.map((p) => ('), 'the radio loop stays');
    assert.ok(radio.includes('type="radio"'), 'the radio type stays');
    assert.ok(radio.includes('name={ids.format}'), 'the radio group name stays');
    assert.ok(radio.includes('checked={lesson.strategy.preference === p}'), 'the checked state stays');
    assert.ok(radio.includes('onChange={() => void chooseFormat(p)}'), 'the change handler stays');
    assert.ok(radio.includes('className="h-4 w-4 accent-primary"'), 'the radio styling stays');
  });

  it('keeps the label wrapper and its format labels', () => {
    assert.ok(page.includes('{FORMAT_LABELS[p]}'), 'the format labels stay');
    assert.ok(
      page.includes("'flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm focus-within:ring-2 focus-within:ring-primary',"),
      'the focusable label wrapper stays',
    );
    assert.ok(page.includes("lesson.strategy.preference === p ? 'border-primary bg-primary/10' : 'border-border bg-background hover:bg-primary/5'"), 'the selected styling stays');
  });

  it('keeps all three hint branches', () => {
    assert.ok(page.includes("'Your choice, saved for every lesson.'"), 'the chosen hint stays');
    assert.ok(
      page.includes("'Suggested from your profile. It’s only a starting point — pick what works for you.'"),
      'the suggested hint stays',
    );
    assert.ok(page.includes("'Pick the order that works for you; it’s saved for every lesson.'"), 'the default hint stays');
    assert.ok(page.includes('lesson.strategy.source === \'chosen\''), 'the chosen branch stays');
    assert.ok(page.includes('lesson.strategy.source === \'suggested\''), 'the suggested branch stays');
  });
});

describe('/learn: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 1, 'one fieldset description');
    assert.equal(count(page, /lesson-format-hint/g), 2, 'the hint paragraph id and the fieldset reference');
    assert.equal(count(page, / id="/g), 3, 'the static element ids stay');
    assert.equal(count(page, / id=/g), 6, 'the six element ids stay');
    assert.equal(count(page, /id=\{`/g), 1, 'the templated solution ids stay');
    assert.equal(count(page, /<fieldset/g), 1, 'the single format fieldset stays');
    assert.equal(count(page, /<legend/g), 1, 'the single legend stays');
    assert.equal(count(page, /data-testid/g), 5, 'the five test ids stay');
    assert.equal(count(page, /aria-label=/g), 2, 'the two accessible names stay');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all five buttons stay plain buttons');
    assert.equal(count(page, /aria-busy/g), 2, 'both self-report buttons report busy');
    assert.equal(count(page, /aria-live/g), 2, 'the result notice and the busy line stay live');
    assert.equal(count(page, /disabled=/g), 2, 'both self-report buttons stay guarded');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is introduced');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes(HINT_ID),
        false,
        `${file} gained the lesson format hint id`,
      );
    }
  });
});

/**
 * The "Show first" hint on `/learn/$conceptId` is announced with its radios.
 *
 * The lesson page renders a `<fieldset data-testid="format-choice">` with the
 * "Show first" legend, three format radios and a paragraph below them that
 * explains the choice ("Pick the order that works for you…", "Suggested from
 * your profile…" or "Your choice, saved for every lesson."). The paragraph had
 * no `id` and nothing referenced it, so a screen reader entering the radio
 * group heard "Show first" without the explanation (WCAG 1.3.1/3.3.2).
 *
 * This file locks the static `lesson-format-hint` id as the first attribute of
 * the paragraph, the matching `aria-describedby` right after
 * `data-testid="format-choice"` and before the fieldset closes, the untouched
 * radio wiring and hint copy, the file-wide counts, and that no data path was
 * added. A static id is enough because the page renders one format block.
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

describe('/learn format block: the hint paragraph carries a static id', () => {
  it('puts the id first on the hint paragraph, exactly once', () => {
    assert.equal(page.split(HINT_PARAGRAPH).length - 1, 1, 'the described paragraph matches exactly once');
    assert.equal(count(page, /lesson-format-hint/g), 2, 'the id appears on the paragraph and the fieldset');
  });

  it('leaves the three hint branches untouched', () => {
    assert.ok(
      page.includes("? 'Your choice, saved for every lesson.'"),
      'the chosen hint stays',
    );
    assert.ok(
      page.includes(
        "? 'Suggested from your profile. It’s only a starting point — pick what works for you.'",
      ),
      'the suggested hint stays',
    );
    assert.ok(
      page.includes(": 'Pick the order that works for you; it’s saved for every lesson.'"),
      'the default hint stays',
    );
  });
});

describe('/learn format block: the fieldset is described by its hint', () => {
  it('carries one matching aria-describedby right after data-testid', () => {
    assert.equal(page.split(FIELDSET).length - 1, 1, 'the fieldset tag matches exactly once');
    const fieldset = page.slice(page.indexOf(FIELDSET), page.indexOf('>', page.indexOf(FIELDSET)) + 1);
    assert.equal(count(fieldset, /aria-describedby=/g), 1, 'the fieldset carries the reference once');
    const testIdAt = fieldset.indexOf('data-testid="format-choice"');
    const describedAt = fieldset.indexOf(`aria-describedby="${HINT_ID}"`);
    assert.ok(testIdAt !== -1, 'the format-choice test id stays');
    assert.ok(describedAt > testIdAt, 'the reference follows the test id');
    assert.equal(fieldset.slice(testIdAt + 'data-testid="format-choice"'.length, describedAt).trim(), '', 'nothing sits between them');
  });
});

describe('/learn format block: the radios and legend stay locked', () => {
  it('keeps the legend and the format radio wiring', () => {
    assert.ok(
      page.includes('<legend className="text-sm font-medium text-foreground">Show first</legend>'),
      'the legend stays',
    );
    assert.ok(page.includes('{FORMAT_PREFERENCES.map((p) => ('), 'the three preferences still render');
    assert.ok(page.includes('name={ids.format}'), 'the radios still share one name');
    assert.ok(page.includes('checked={lesson.strategy.preference === p}'), 'the checked state stays');
    assert.ok(page.includes('onChange={() => void chooseFormat(p)}'), 'the format handler stays');
    assert.ok(page.includes('{FORMAT_LABELS[p]}'), 'the visible format label stays');
    assert.ok(page.includes("'flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm focus-within:ring-2 focus-within:ring-primary'"), 'the focus-within label class stays');
    assert.equal(count(page, /chooseFormat/g), 2, 'the handler is declared and called once');
  });

  it('adds no aria-labelledby, role or new id to the radios', () => {
    const fieldsetStart = page.indexOf(FIELDSET);
    const fieldsetEnd = page.indexOf('</fieldset>', fieldsetStart);
    const block = page.slice(fieldsetStart, fieldsetEnd);
    assert.equal(count(block, /aria-labelledby=/g), 0, 'the legend already names the group');
    assert.equal(count(block, /role=/g), 0, 'no role is added');
    assert.equal(count(block, / id=/g), 1, 'only the hint paragraph carries the new id');
    assert.ok(block.includes(HINT_PARAGRAPH), 'the one id belongs to the hint paragraph');
    assert.equal(count(block, /<input/g), 1, 'the radio template is the only input');
    assert.equal(count(block, /id=\{/g), 0, 'the radio template gains no expression id');
  });
});

describe('/learn format block: file-wide counts and no new data path', () => {
  it('keeps the expected attribute counts', () => {
    assert.equal(count(page, /aria-describedby/g), 4, 'the format-hint reference plus the three Check yourself references');
    assert.equal(count(page, /lesson-format-hint/g), 2, 'the paragraph id and the fieldset reference');
    assert.equal(count(page, / id="/g), 5, 'the static ids: lesson title, goals heading, format hint and two Check yourself hints');
    assert.equal(count(page, / id=/g), 8, 'the five expression ids plus the three static ones');
    assert.equal(count(page, /id=\{/g), 3, 'the existing expression ids stay');
    assert.equal(count(page, /<fieldset/g), 1, 'the one fieldset stays');
    assert.equal(count(page, /<legend/g), 1, 'the one legend stays');
    assert.equal(count(page, /data-testid/g), 5, 'the test ids are unchanged');
    assert.equal(count(page, /aria-label=/g), 2, 'the two labels stay');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all buttons stay plain buttons');
    assert.equal(count(page, /aria-busy/g), 2, 'the busy markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the live regions stay');
    assert.equal(count(page, /disabled=/g), 2, 'the two disabled guards stay');
    assert.equal(count(page, /aria-pressed/g), 0, 'no toggle state is introduced');
    assert.equal(count(page, /useId/g), 4, 'no new useId call');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas/.test(page),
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

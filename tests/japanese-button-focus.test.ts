/**
 * Keyboard focus and explicit button types on `/japanese`.
 *
 * The Japanese learning page (`src/routes/japanese.tsx`, Indonesian UI per D2)
 * renders ten `<button>` openings (one is the five-level N5-N1 map) and three
 * anchors that reuse its two shared class constants (`button`, `outline`).
 * None of them carried a `:focus-visible` class and `src/styles.css` has no
 * global focus rule, so keyboard users could not see where focus was. Nine
 * buttons also lacked `type`, so they would submit if moved into a form.
 *
 * This file locks the two constants ending in the focus pair, the exact button
 * counts and per-button `type`, the handlers/aria/labels and the three anchors,
 * and that no server function, RPC schema or migration was added. It does not
 * change any existing Japanese test.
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
const once = (text: string, literal: string, label: string) => {
  const found = text.split(literal).length - 1;
  assert.equal(found, 1, `${label} appears ${found} times`);
};

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const BUTTON_CLASS =
  'rounded-xl bg-primary px-4 py-2.5 text-primary-foreground disabled:opacity-50';
const OUTLINE_CLASS =
  'rounded-xl border border-border px-4 py-2.5 hover:bg-muted disabled:opacity-50';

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
/** The opening tag of the button whose visible label is `label`. */
const tagForLabel = (label: string) => {
  const labelIdx = page.indexOf(label);
  assert.ok(labelIdx > 0, `the "${label}" button is rendered`);
  const open = page.lastIndexOf('<button', labelIdx);
  assert.ok(open > 0, `the "${label}" button has an opening tag`);
  return tagAt(page, open).replace(/\s+/g, ' ');
};

describe('/japanese: both class constants end in the focus pair', () => {
  it('keeps the shared button and outline classes and appends the focus pair', () => {
    once(page, `const button =\n  '${BUTTON_CLASS} ${FOCUS_PAIR}';`, 'the button constant');
    once(page, `const outline =\n  '${OUTLINE_CLASS} ${FOCUS_PAIR}';`, 'the outline constant');
    assert.equal(count(page, /const button =/g), 1);
    assert.equal(count(page, /const outline =/g), 1);
  });

  it('adds the focus pair to both constants and the Michi review link', () => {
    assert.equal(
      count(page, /focus-visible/g),
      10,
      'two per constant plus the review link, plus the two practice fields',
    );
    assert.equal(count(page, new RegExp(FOCUS_PAIR, 'g')), 3, 'one pair per constant plus the review link');
    assert.equal(
      count(page, /focus-visible:outline-2 focus-visible:outline-primary';/g),
      2,
      'each constant ends with the pair',
    );
  });
});

describe('/japanese: every button opening names an explicit type first', () => {
  it('renders ten button openings, none of them implicit', () => {
    assert.equal(tags.length, 10);
    assert.equal(count(page, /type="button"/g), 8);
    assert.equal(count(page, /type="submit"/g), 2);
    for (const [index, tag] of flat.entries()) {
      assert.match(
        tag,
        /^<button (?:key=\{l\} )?type="(?:button|submit)"/,
        `button ${index + 1} starts with a type: ${tag}`,
      );
    }
  });

  it('keeps the eight plain buttons on type="button"', () => {
    assert.match(tagForLabel('Coba lagi'), /^<button type="button" /);
    assert.match(tagOf('begin(next.id, e.currentTarget)'), /^<button type="button" /);
    assert.match(tagOf('setRefreshing(true)'), /^<button type="button" /);
    assert.match(tagForLabel('Selesai membahas'), /^<button type="button" /);
    assert.match(tagForLabel('Tutup tanpa menilai'), /^<button type="button" /);
    assert.match(tagOf('key={l}'), /^<button key=\{l\} type="button" /);
    assert.match(tagOf('begin(m.id, e.currentTarget)'), /^<button type="button" /);
    assert.match(tagOf('openPractice(m.id, e.currentTarget)'), /^<button type="button" /);
  });

  it('keeps the two form buttons on type="submit" and never plain', () => {
    const grade = tagOf('aria-busy={gradingQuiz}');
    assert.match(grade, /^<button type="submit" /);
    assert.ok(
      grade.includes('disabled={busy || Object.keys(answers).length !== quiz.questions.length}'),
    );
    const save = tagOf('aria-busy={savingPractice}');
    assert.match(save, /^<button type="submit" /);
    assert.ok(save.includes("className={button + ' mt-3'}"));
  });
});

describe('/japanese: handlers, state and labels are untouched', () => {
  it('keeps the retry, quiz and refresh wiring', () => {
    assert.ok(tagForLabel('Coba lagi').includes('onClick={() => void run(refresh)}'));
    assert.ok(tagOf('begin(next.id, e.currentTarget)').includes('aria-busy={startingQuiz}'));
    assert.ok(tagOf('begin(next.id, e.currentTarget)').includes('disabled={busy}'));
    assert.ok(tagOf('setRefreshing(true)').includes('aria-busy={refreshing}'));
    assert.ok(tagOf('setRefreshing(true)').includes('await refresh();'));
    assert.ok(tagForLabel('Selesai membahas').includes('onClick={closeQuiz}'));
    assert.ok(page.includes('function closeQuiz() {'), 'Selesai membahas keeps its close helper');
    assert.ok(tagForLabel('Tutup tanpa menilai').includes('onClick={closeQuiz}'));
    assert.equal(tagForLabel('Tutup tanpa menilai').includes('aria-busy'), false);
  });

  it('keeps the level group pressed state and the module actions', () => {
    const level = tagOf('key={l}');
    assert.ok(level.includes('className={level === l ? button : outline}'));
    assert.ok(level.includes('aria-pressed={level === l}'));
    assert.ok(level.includes('onClick={() => setLevel(l)}'));
    assert.ok(tagOf('begin(m.id, e.currentTarget)').includes('className={outline}'));
    assert.ok(tagOf('begin(m.id, e.currentTarget)').includes('aria-busy={startingQuiz && topic === m.id}'));
    assert.equal(
      tagOf('openPractice(m.id, e.currentTarget)').includes('setPractice'),
      false,
      'the trigger opens through openPractice',
    );
    assert.ok(
      page.includes(
        'function openPractice(id: string, trigger: HTMLButtonElement) {\n' +
          '    practiceTriggerRef.current = trigger;\n' +
          '    setPractice(id);\n' +
          "    setNote('');",
      ),
      'openPractice sets the module and clears the note',
    );
  });

  it('keeps the aria and status counts', () => {
    assert.equal(count(page, /aria-busy=/g), 5);
    assert.equal(count(page, /aria-live=/g), 4);
    assert.equal(count(page, /role="/g), 9);
    assert.equal(count(page, /aria-pressed=/g), 1);
    assert.equal(count(page, /disabled=/g), 5);
  });
});

describe('/japanese: the three shared-class anchors keep their targets', () => {
  it('keeps Buka Michi, Materi Irodori and the module resource link', () => {
    once(page, `<a className={outline} href="http://127.0.0.1:17831/">`, 'Buka Michi');
    once(
      page,
      [
        '<a',
        '                  className={outline}',
        '                  href="https://www.irodori-online.jpf.go.jp/"',
        '                  target="_blank"',
        '                  rel="noreferrer"',
        '                >',
      ].join('\n'),
      'Materi Irodori',
    );
    once(
      page,
      '<a className={outline} href={m.resource} target="_blank" rel="noreferrer">',
      'module resource',
    );
    assert.ok(page.includes("{m.mode === 'michi' ? 'Latihan di Michi' : 'Buka sumber'}"));
    assert.equal(count(page, /className=\{outline\}/g), 7, 'four buttons + three anchors');
  });
});

describe('/japanese: no contract or data path changes', () => {
  it('keeps the Michi evidence panel and data imports', () => {
    assert.equal(count(page, /<MichiSkillEvidence \/>/g), 1);
    assert.ok(
      page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"),
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained focus wiring`);
      assert.equal(source(file).includes('japanese-button-focus'), false, `${file} gained wiring`);
    }
  });
});

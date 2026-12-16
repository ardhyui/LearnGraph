/**
 * The `/japanese` page declares its Indonesian language (`src/routes/japanese.tsx`).
 *
 * `/japanese` is an Indonesian page (decision D2), but `src/routes/__root.tsx`
 * puts `<html lang="en">` around every route and the page did not mark its own
 * content. A screen reader therefore pronounced Indonesian copy with English
 * rules. The single `<main>` now carries `lang="id"`; the two Japanese quotes
 * keep their own `lang="ja"` so they still win over the page language.
 *
 * This file locks the exact main tag and attribute order, the untouched outer
 * wrapper, Sidebar and Michi contract component, both Japanese quotes, the
 * Indonesian copy and the data handlers, the file counts, and that `/japanese`
 * gained no server function, RPC schema or migration. It changes no other
 * Japanese test.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'japanese.tsx');
const ROOT_FILE = join(ROOT, 'src', 'routes', '__root.tsx');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);
const root = source(ROOT_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const once = (text: string, literal: string, label: string) => {
  const found = text.split(literal).length - 1;
  assert.equal(found, 1, `${label} appears ${found} times`);
};

const MAIN_TAG =
  '<main lang="id" className="mx-auto w-full max-w-5xl space-y-6 p-5 sm:p-9">';
const OUTER_WRAPPER =
  '<div className="min-h-screen bg-background text-foreground lg:flex">';

/** The opening `<div ...>` tag that wraps the page above `<main>`. */
const openingTag = (text: string, start: number) => {
  const end = text.indexOf('>', start);
  assert.ok(end > start, 'the opening tag is closed');
  return text.slice(start, end + 1);
};

describe('japanese page language: the main landmark is Indonesian', () => {
  it('renders the exact main tag once with lang before className', () => {
    once(page, MAIN_TAG, 'the Indonesian main tag');
    assert.equal(count(page, /<main\b/g), 1, 'the page has one main landmark');
    assert.equal(count(page, /lang="id"/g), 1, 'only the main landmark carries lang="id"');

    const mainAt = page.indexOf('<main');
    const langAt = page.indexOf('lang="id"', mainAt);
    const classAt = page.indexOf('className=', mainAt);
    assert.ok(langAt > mainAt, 'lang sits inside the main opening tag');
    assert.ok(langAt < classAt, 'lang="id" comes before className');
  });

  it('leaves the outer wrapper, Sidebar and Michi component untouched', () => {
    once(page, OUTER_WRAPPER, 'the outer page wrapper');
    const wrapperAt = page.indexOf(OUTER_WRAPPER);
    const wrapper = openingTag(page, wrapperAt);
    assert.equal(wrapper.includes('lang='), false, 'the outer wrapper has no lang');
    once(page, '<Sidebar />', 'the Sidebar');
    once(page, '<MichiSkillEvidence />', 'the Michi evidence component');
  });

  it('keeps both Japanese quotes above the page language', () => {
    assert.equal(count(page, /lang="ja"/g), 2, 'both Japanese quotes stay');
    once(page, '<p lang="ja">{f.prompt}</p>', 'the quiz result prompt quote');
    once(page, '<span lang="ja">{q.prompt}</span>', 'the quiz question prompt quote');
  });

  it('keeps the html element English for every other page', () => {
    once(root, '<html lang="en" suppressHydrationWarning>', 'the root html element');
  });
});

describe('japanese page language: copy and handlers stay Indonesian', () => {
  it('keeps the Indonesian headings, copy and notices', () => {
    for (const literal of [
      'Bahasa Jepang sampai N1',
      'Latihan terarah, pengulangan tertunda, dan bukti kemampuan.',
      'Menyiapkan peta belajar…',
      'Sesi hari ini · 90 menit',
      'Buka Michi untuk memulai sinkron lokal.',
    ]) {
      assert.ok(page.includes(literal), `${literal} stays`);
    }
  });

  it('keeps the data handlers and their server functions', () => {
    once(page, 'async function refresh()', 'the dashboard refresh');
    once(page, 'function begin(id: string, trigger: HTMLButtonElement)', 'the quiz starter');
    once(page, 'async function run(action: () => Promise<void>)', 'the shared busy runner');
    for (const literal of [
      'japaneseDashboard()',
      'startJapaneseQuiz({ data: { concept: id } })',
      'submitJapaneseQuiz({ data: { id: quiz.id, answers } })',
      'recordJapanesePractice',
    ]) {
      assert.ok(page.includes(literal), `${literal} stays`);
    }
  });
});

describe('japanese page language: counts and boundaries', () => {
  it('counts the language markers and landmarks per file', () => {
    assert.equal(count(page, /lang="id"/g), 1, 'japanese.tsx lang="id"');
    assert.equal(count(page, /lang="ja"/g), 2, 'japanese.tsx lang="ja"');
    assert.equal(count(page, /<main\b/g), 1, 'japanese.tsx <main');
    assert.equal(count(page, /<Sidebar\b/g), 1, 'japanese.tsx <Sidebar');
    assert.equal(count(page, /<MichiSkillEvidence\b/g), 1, 'japanese.tsx <MichiSkillEvidence');
    assert.equal(count(root, /<html lang="en"/g), 1, '__root.tsx <html lang="en"');
  });

  it('adds no data path or migration to the page', () => {
    for (const literal of ['createServerFn', 'graphCall', 'rpc-schemas']) {
      assert.equal(page.includes(literal), false, `japanese.tsx has no ${literal}`);
    }
    assert.equal(page.includes("from '@/lib/migrations'"), false, 'no migration import');
  });
});

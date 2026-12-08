/**
 * New-tab notices on the two external anchors of `/japanese`.
 *
 * The Indonesian page (`src/routes/japanese.tsx`, UI per D2) renders exactly two
 * anchors with `target="_blank"`: **Materi Irodori** and the per-module resource
 * link. Both opened a second tab without telling keyboard or screen-reader
 * users, so each now carries one visually hidden Indonesian note
 * `(terbuka di tab baru)` after its visible label. The same-tab **Buka Michi**
 * anchor stays untouched.
 *
 * This file locks the two notices, the unchanged href/target/rel/labels, the
 * file counts, and that no server function, RPC schema or migration was added.
 * It does not change any existing Japanese test.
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

const NOTE = '<span className="sr-only"> (terbuka di tab baru)</span>';
const MATERI_NOTE =
  'Materi Irodori\n                  <span className="sr-only"> (terbuka di tab baru)</span>';
const MODULE_NOTE =
  "{m.mode === 'michi' ? 'Latihan di Michi' : 'Buka sumber'}\n                            <span className=\"sr-only\"> (terbuka di tab baru)</span>";

/** Every `<a ...>...</a>` element, non-greedily closed so anchors stay separate. */
const anchors = page.match(/<a(?=[\s>])[\s\S]*?<\/a>/g) ?? [];
const externalAnchors = anchors.filter((anchor) => anchor.includes('target="_blank"'));
const anchorContaining = (needle: string) => {
  const matches = anchors.filter((anchor) => anchor.includes(needle));
  assert.equal(matches.length, 1, `one anchor contains ${needle}`);
  return matches[0]!;
};

describe('/japanese: the two external anchors announce the new tab', () => {
  it('renders exactly two target="_blank" anchors, each with one hidden note', () => {
    assert.equal(externalAnchors.length, 2);
    assert.equal(count(page, /target="_blank"/g), 2);
    for (const anchor of externalAnchors) {
      const notes = anchor.split(NOTE).length - 1;
      assert.equal(notes, 1, `one new-tab note per external anchor: ${anchor}`);
    }
  });

  it('places the note after the Materi Irodori label', () => {
    const materi = anchorContaining('Materi Irodori');
    assert.ok(materi.includes(MATERI_NOTE), materi);
    assert.ok(materi.includes('href="https://www.irodori-online.jpf.go.jp/"'));
    assert.ok(materi.includes('rel="noreferrer"'));
  });

  it('places the note after the module resource label', () => {
    const module = anchorContaining('m.resource');
    assert.ok(module.includes(MODULE_NOTE), module);
    assert.ok(module.includes('href={m.resource}'));
    assert.ok(module.includes('rel="noreferrer"'));
    assert.ok(module.includes('className={outline}'));
  });

  it('leaves the same-tab Buka Michi anchor without a note', () => {
    const michi = anchorContaining('Buka Michi');
    assert.equal(michi.includes('target="_blank"'), false);
    assert.equal(michi.includes('terbuka di tab baru'), false);
    assert.ok(michi.includes('href="http://127.0.0.1:17831/"'));
  });
});

describe('/japanese: labels, notes and counts', () => {
  it('uses the Indonesian announcement exactly twice', () => {
    assert.equal(count(page, /terbuka di tab baru/g), 2);
    assert.equal(count(page, /className="sr-only"/g), 6, 'four status lines plus two notes');
    assert.equal(count(page, /<a /g), 3, 'three single-line anchors');
    assert.equal(count(page, /rel="noreferrer"/g), 2);
    assert.equal(count(page, /className=\{outline\}/g), 7, 'four buttons + three anchors');
  });

  it('keeps the existing status announcements and quiz aria wiring', () => {
    assert.equal(count(page, /aria-live=/g), 4);
    assert.equal(count(page, /role="/g), 9);
    once(page, 'Materi Irodori', 'the Materi Irodori label');
  });

  it('adds no aria-label, guidance title or icon to the anchors', () => {
    for (const anchor of externalAnchors) {
      assert.equal(anchor.includes('aria-label'), false, anchor);
      assert.equal(anchor.includes('title='), false, anchor);
    }
  });
});

describe('/japanese: no contract or data path changes', () => {
  it('keeps the Michi evidence panel untouched', () => {
    once(page, '<MichiSkillEvidence />', 'the Michi evidence panel');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('terbuka di tab baru'), false, `${file} gained wiring`);
      assert.equal(source(file).includes('japanese-external-link'), false, `${file} gained wiring`);
    }
  });
});

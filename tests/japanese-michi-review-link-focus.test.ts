/**
 * Keyboard focus is visible on the **Review di Michi** link of `/japanese`
 * (`src/routes/japanese.tsx`, Indonesian UI per D2).
 *
 * The due-kanji card renders a literal anchor
 * `<a className="mt-3 inline-block underline" href="http://127.0.0.1:17831/ulang">`
 * with no `:focus-visible` class, and `src/styles.css` has no global rule, so a
 * keyboard user tabbing to it saw only the browser outline. The three other
 * anchors reuse the shared `outline` constant, which already ends in the focus
 * pair.
 *
 * This file locks the exact anchor class ending in the focus pair (old classes
 * kept and not reordered), its href and label, the due-kanji card inventory,
 * the shared-class anchors, the file-wide counts, the untouched Michi evidence
 * contract, and that no server function, RPC schema or migration was added.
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
const LINK_CLASS = `mt-3 inline-block underline ${FOCUS_PAIR}`;
const LINK_OPEN = `<a className="${LINK_CLASS}" href="http://127.0.0.1:17831/ulang">`;

/** The due-kanji card `<li>` that holds the review link. */
const CARD_OPEN = '<li className="rounded-2xl border border-border bg-card p-5">';
const cardOf = (anchor: string) => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, 'the review link is rendered');
  const open = page.lastIndexOf(CARD_OPEN, anchorIdx);
  assert.ok(open >= 0, 'the review link is inside a summary card');
  const close = page.indexOf('</li>', anchorIdx);
  assert.ok(close > anchorIdx, 'the summary card closes after the link');
  return page.slice(open, close + '</li>'.length);
};
const card = cardOf('Review di Michi');

describe('/japanese: the Michi review link shows keyboard focus', () => {
  it('keeps its exact classes ending with the focus pair exactly once', () => {
    once(page, LINK_OPEN, 'the Review di Michi anchor');
    assert.ok(LINK_CLASS.endsWith(FOCUS_PAIR), 'the link class ends with the focus pair');
    assert.equal(count(LINK_OPEN, /focus-visible/g), 2, 'the link has both focus classes');
    assert.equal(
      count(page, /focus-visible/g),
      10,
      'two per constant plus the link, plus the two practice fields',
    );
  });

  it('keeps its href, label and due-kanji card', () => {
    assert.ok(
      page.includes('href="http://127.0.0.1:17831/ulang"'),
      'the link still points at the Michi review page',
    );
    assert.ok(page.includes('Review di Michi →'), 'the Indonesian label stays');
    assert.ok(card.includes('Kanji jatuh tempo'), 'the due-kanji card heading stays');
    assert.ok(card.includes('{data.michi?.due ?? 0}'), 'the due count stays');
    assert.ok(card.includes(LINK_OPEN), 'the focused link stays in the due-kanji card');
    assert.equal(count(card, /<a /g), 1, 'the card keeps exactly one anchor');
    assert.equal(count(card, /focus-visible/g), 2, 'the card adds no other focus pair');
    assert.equal(LINK_OPEN.includes('focus:outline-none'), false, 'the link gains no outline reset');
  });

  it('keeps the three shared-class anchors and the file-wide counts', () => {
    assert.equal(count(page, /className=\{outline\}/g), 7, 'four buttons + three shared anchors');
    assert.ok(page.includes('<a className={outline} href="http://127.0.0.1:17831/">'), 'Buka Michi stays');
    assert.ok(
      page.includes('<a className={outline} href={m.resource} target="_blank" rel="noreferrer">'),
      'the module resource link stays',
    );
    assert.equal(count(page, /<a\b/g), 4, 'four anchors total');
    assert.equal(count(page, /<button/g), 10, 'ten buttons stay');
    assert.equal(count(page, /type="button"/g), 8, 'eight plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 2, 'two submit buttons stay');
    assert.equal(count(page, /aria-busy=/g), 5, 'busy wiring stays');
    assert.equal(count(page, /aria-pressed=/g), 1, 'the level toggle stays');
    assert.equal(count(page, /disabled=/g), 5, 'the disabled guards stay');
  });

  it('keeps the Michi evidence contract untouched', () => {
    assert.equal(count(page, /<MichiSkillEvidence \/>/g), 1, 'the evidence panel stays mounted');
    assert.ok(
      page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"),
      'the evidence import stays',
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes(FOCUS_PAIR), false, `${file} gained Michi review focus styles`);
      assert.equal(other.includes('michi-michi-review'), false, `${file} gained wiring`);
    }
  });
});

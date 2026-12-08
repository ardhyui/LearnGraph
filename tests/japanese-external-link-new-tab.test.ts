/**
 * External links on `/japanese` announce that they open a new tab.
 *
 * The Japanese learning page (`src/routes/japanese.tsx`, Indonesian UI per D2)
 * has exactly two anchors with `target="_blank"`: **Materi Irodori** and the
 * per-module resource link (conditional label **Latihan di Michi** or **Buka
 * sumber**). Both opened a second tab without telling keyboard or screen-reader
 * users. Each now carries a hidden Indonesian note, `(terbuka di tab baru)`,
 * while **Buka Michi** stays in the same tab and gains no note.
 *
 * This file locks the two anchors, their href/target/rel and visible labels,
 * exactly one note per external anchor, the untouched same-tab **Buka Michi**
 * link, the file-wide counts, and that no server function, RPC schema or
 * migration was added. It does not change any existing Japanese test.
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

type Anchor = { open: string; body: string };

/** Every `<a ...>...</a>` element, opening tag and body included. */
function anchors(text: string): Anchor[] {
  const found: Anchor[] = [];
  const open = /<a(?=[\s>])/g;
  let match: RegExpExecArray | null;
  while ((match = open.exec(text))) {
    const start = match.index;
    // Brace-aware so `onClick={() => ...}` is not cut at the arrow's `>`.
    let i = start + '<a'.length;
    let depth = 0;
    while (i < text.length) {
      const char = text[i];
      if (char === '{') depth++;
      else if (char === '}') depth--;
      else if (char === '>' && depth === 0) {
        i++;
        break;
      }
      i++;
    }
    const openEnd = i - 1;
    assert.ok(openEnd > start, 'the anchor opening tag is closed');
    const close = text.indexOf('</a>', openEnd);
    assert.ok(close > openEnd, 'the anchor element is closed');
    found.push({ open: text.slice(start, openEnd + 1), body: text.slice(openEnd + 1, close) });
    open.lastIndex = close + '</a>'.length;
  }
  return found;
}

const all = anchors(page);
const external = all.filter((anchor) => anchor.open.includes('target="_blank"'));

describe('/japanese: exactly two external links open a new tab', () => {
  it('keeps two target="_blank" anchors and two same-tab links', () => {
    assert.equal(all.length, 4, 'four anchors total, one of them multi-line');
    assert.equal(external.length, 2, 'two anchors open a new tab');
    assert.equal(count(page, /target="_blank"/g), 2);
    assert.equal(count(page, /rel="noreferrer"/g), 2);
    assert.equal(count(page, /<a /g), 3, 'three anchors start with a literal "<a "');
  });

  it('keeps the Materi Irodori href, target and rel', () => {
    const matches = external.filter((anchor) =>
      anchor.open.includes('href="https://www.irodori-online.jpf.go.jp/"'),
    );
    assert.equal(matches.length, 1, 'Materi Irodori is the Irodori Online anchor');
    const anchor = matches[0]!;
    assert.ok(anchor.open.includes('className={outline}'));
    assert.ok(anchor.open.includes('target="_blank"'));
    assert.ok(anchor.open.includes('rel="noreferrer"'));
    assert.ok(anchor.body.includes('Materi Irodori'));
  });

  it('keeps the module resource href and conditional label', () => {
    const matches = external.filter((anchor) => anchor.open.includes('href={m.resource}'));
    assert.equal(matches.length, 1, 'the module resource anchor is rendered');
    const anchor = matches[0]!;
    assert.ok(anchor.open.includes('className={outline}'));
    assert.ok(anchor.open.includes('target="_blank"'));
    assert.ok(anchor.open.includes('rel="noreferrer"'));
    assert.ok(
      anchor.body.includes("{m.mode === 'michi' ? 'Latihan di Michi' : 'Buka sumber'}"),
      'the conditional module label is untouched',
    );
  });
});

describe('/japanese: each external link announces the new tab', () => {
  it('adds exactly one hidden note to each external anchor', () => {
    assert.equal(count(page, /terbuka di tab baru/g), 2);
    assert.equal(count(page, /className="sr-only"/g), 6, 'four status lines plus two notes');
    for (const anchor of external) {
      const notes = anchor.body.split(NOTE).length - 1;
      assert.equal(notes, 1, `one note in: ${anchor.body.trim()}`);
    }
  });

  it('keeps the note after the visible label in Indonesian', () => {
    const irodori = external.find((anchor) =>
      anchor.open.includes('href="https://www.irodori-online.jpf.go.jp/"'),
    )!;
    once(irodori.body, 'Materi Irodori', 'the Materi Irodori label');
    assert.ok(
      irodori.body.indexOf('Materi Irodori') < irodori.body.indexOf('(terbuka di tab baru)'),
      'the Materi Irodori note follows its label',
    );

    const module = external.find((anchor) => anchor.open.includes('href={m.resource}'))!;
    assert.ok(
      module.body.indexOf("'Buka sumber'") < module.body.indexOf('(terbuka di tab baru)'),
      'the module note follows its label',
    );
  });

  it('leaves the same-tab Buka Michi link without a note', () => {
    const michi = all.find((anchor) => anchor.body.includes('Buka Michi'));
    assert.ok(michi, 'the Buka Michi anchor is rendered');
    assert.equal(michi!.open.includes('target="_blank"'), false, 'Buka Michi stays in the same tab');
    assert.equal(michi!.body.includes('terbuka di tab baru'), false, 'Buka Michi has no note');
    once(michi!.open, '<a className={outline} href="http://127.0.0.1:17831/">', 'Buka Michi');
  });
});

describe('/japanese: shared classes and aria counts are untouched', () => {
  it('keeps the shared outline class on four buttons and three anchors', () => {
    assert.equal(count(page, /className=\{outline\}/g), 7);
  });

  it('keeps the four live regions', () => {
    assert.equal(count(page, /aria-live=/g), 4);
  });
});

describe('/japanese: no contract or data path changes', () => {
  it('keeps the Michi evidence panel', () => {
    assert.equal(count(page, /<MichiSkillEvidence \/>/g), 1);
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('terbuka di tab baru'),
        false,
        `${file} gained new-tab wiring`,
      );
    }
  });
});

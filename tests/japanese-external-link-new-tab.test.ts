/**
 * External links on `/japanese` announce that they open a new tab.
 *
 * The Japanese learning page (`src/routes/japanese.tsx`, Indonesian UI per D2)
 * renders three anchors. Only two of them open a second tab:
 * **Materi Irodori** and the per-module resource link (**Latihan di Michi** /
 * **Buka sumber**). Both carried `target="_blank"` without any text telling
 * keyboard and screen-reader users that a new tab opens, so focus could move
 * to a tab the person did not expect. **Buka Michi** stays in the same tab and
 * must not gain a note.
 *
 * This file locks one hidden Indonesian note per new-tab anchor, placed after
 * the visible label and before `</a>`, with the href/target/rel/labels intact,
 * plus the page counts and the absence of a new data path. It does not change
 * any existing Japanese test.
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

const NOTE = '<span className="sr-only"> (terbuka di tab baru)</span>';

/** One `<a ...>` opening tag, brace-aware so `className={outline}` is not cut. */
function tagAt(text: string, start: number): string {
  let i = start + '<a'.length;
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

/** Every `<a ...>...</a>` anchor (single or multi-line), opening through closing tag. */
function anchors(text: string): string[] {
  const found: string[] = [];
  const opening = /<a[\s>]/g;
  for (;;) {
    const match = opening.exec(text);
    if (!match) return found;
    const start = match.index;
    if (text[start + 2] === '>') {
      const close = text.indexOf('</a>', start);
      assert.ok(close > 0, 'every anchor is closed');
      found.push(text.slice(start, close + '</a>'.length));
      opening.lastIndex = close + '</a>'.length;
      continue;
    }
    const open = tagAt(text, start);
    const close = text.indexOf('</a>', start + open.length);
    assert.ok(close > 0, 'every anchor is closed');
    found.push(text.slice(start, close + '</a>'.length));
    opening.lastIndex = close + '</a>'.length;
  }
}

const all = anchors(page);
const withNote = all.filter((anchor) => anchor.includes(NOTE));
const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

const NEW_TAB = all.filter((anchor) => anchor.includes('target="_blank"'));
const SAME_TAB = all.filter((anchor) => !anchor.includes('target="_blank"'));

const anchorFor = (needle: string) => {
  const matches = all.filter((anchor) => anchor.includes(needle));
  assert.equal(matches.length, 1, `one anchor contains ${needle}`);
  return matches[0]!;
};

const MATERI = anchorFor('Materi Irodori');
const MODULE = anchorFor('{m.mode === \'michi\' ? \'Latihan di Michi\' : \'Buka sumber\'}');
const MICHI = anchorFor('Buka Michi');
const REVIEW = anchorFor('Review di Michi');

describe('/japanese: only the two new-tab anchors carry the note', () => {
  it('renders four anchors, two of them opening a new tab', () => {
    assert.equal(all.length, 4, 'four anchors');
    assert.equal(count(page, /<a[\s>]/g), 4, 'four anchor openings');
    assert.equal(NEW_TAB.length, 2, 'two anchors open a new tab');
    assert.equal(SAME_TAB.length, 2, 'the two Michi links stay in the same tab');
  });

  it('puts exactly one hidden note in each new-tab anchor', () => {
    assert.equal(withNote.length, 2, 'both new-tab anchors are announced');
    for (const anchor of NEW_TAB) {
      assert.equal(anchor.split(NOTE).length - 1, 1, `one note in ${flat(anchor)}`);
    }
    assert.equal(count(page, /terbuka di tab baru/g), 2, 'the note copy appears twice');
  });

  it('leaves the two same-tab Michi links without target, rel or note', () => {
    assert.ok(MICHI.includes('href="http://127.0.0.1:17831/"'), 'Buka Michi target stays');
    assert.ok(REVIEW.includes('href="http://127.0.0.1:17831/ulang"'), 'Review di Michi target stays');
    for (const [label, anchor] of [
      ['Buka Michi', MICHI],
      ['Review di Michi', REVIEW],
    ] as const) {
      assert.equal(anchor.includes('target="_blank"'), false, `${label} stays in this tab`);
      assert.equal(anchor.includes('rel='), false, `${label} has no rel`);
      assert.equal(anchor.includes('terbuka di tab baru'), false, `${label} gains no note`);
    }
  });
});

describe('/japanese: Materi Irodori stays intact and announces the new tab', () => {
  it('keeps the shared class, href, target and rel', () => {
    assert.ok(MATERI.includes('className={outline}'), 'Materi Irodori keeps the outline class');
    assert.ok(
      MATERI.includes('href="https://www.irodori-online.jpf.go.jp/"'),
      'the Irodori destination stays',
    );
    assert.ok(MATERI.includes('target="_blank"'), 'the new-tab target stays');
    assert.ok(MATERI.includes('rel="noreferrer"'), 'the noreferrer relation stays');
  });

  it('places the note after the visible label and before the closing tag', () => {
    const labelIdx = MATERI.indexOf('Materi Irodori');
    const noteIdx = MATERI.indexOf(NOTE);
    const closeIdx = MATERI.indexOf('</a>');
    assert.ok(labelIdx > 0, 'the visible label stays');
    assert.ok(noteIdx > labelIdx, 'the note follows the label');
    assert.ok(closeIdx > noteIdx, 'the note sits before the closing tag');
    assert.equal(MATERI.slice(labelIdx + 'Materi Irodori'.length, noteIdx).trim(), '', 'label and note touch');
    assert.equal(MATERI.split('Materi Irodori').length - 1, 1, 'the label appears once');
  });
});

describe('/japanese: the module resource link stays intact and announces the new tab', () => {
  it('keeps the shared class, dynamic href, target and rel', () => {
    assert.ok(MODULE.includes('className={outline}'), 'the module link keeps the outline class');
    assert.ok(MODULE.includes('href={m.resource}'), 'the module destination stays dynamic');
    assert.ok(MODULE.includes('target="_blank"'), 'the new-tab target stays');
    assert.ok(MODULE.includes('rel="noreferrer"'), 'the noreferrer relation stays');
  });

  it('keeps the conditional label and places the note right after it', () => {
    const label = "{m.mode === 'michi' ? 'Latihan di Michi' : 'Buka sumber'}";
    assert.ok(MODULE.includes(label), 'the mode label stays');
    const labelIdx = MODULE.indexOf(label);
    const noteIdx = MODULE.indexOf(NOTE);
    const closeIdx = MODULE.indexOf('</a>');
    assert.ok(noteIdx > labelIdx, 'the note follows the label');
    assert.ok(closeIdx > noteIdx, 'the note sits before the closing tag');
    assert.equal(MODULE.slice(labelIdx + label.length, noteIdx).trim(), '', 'label and note touch');
    assert.equal(MODULE.split(label).length - 1, 1, 'the label appears once');
  });
});

describe('/japanese: counts and untouched surroundings', () => {
  it('keeps the file counts after adding exactly two notes', () => {
    assert.equal(count(page, /target="_blank"/g), 2);
    assert.equal(count(page, /rel="noreferrer"/g), 2);
    assert.equal(count(page, /className="sr-only"/g), 6, 'four status lines plus two notes');
    assert.equal(count(page, /aria-live/g), 4);
    assert.equal(count(page, /className=\{outline\}/g), 7, 'four buttons + three outline anchors');
    assert.equal(count(page, /aria-label=/g), 3, 'no accessible name replaced');
    assert.equal(count(page, /<span/g), 3, 'one existing span plus two notes');
  });

  it('keeps the Michi evidence panel and imports', () => {
    assert.equal(count(page, /<MichiSkillEvidence \/>/g), 1);
    assert.ok(
      page.includes("import { MichiSkillEvidence } from '@/components/michi/SkillEvidence';"),
    );
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('terbuka di tab baru'), false, `${file} gained the note copy`);
      assert.equal(other.includes('japanese-external-link'), false, `${file} gained wiring`);
    }
  });
});

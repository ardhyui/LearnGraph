/**
 * Keyboard focus is visible on the two practice-form fields (`/japanese`).
 *
 * The "Catat praktik" form wraps its number input and textarea in `<label>`s,
 * so they are already named for assistive technology, but neither field carried
 * a `:focus-visible` style and `src/styles.css` has no global rule for plain
 * inputs, so a keyboard user only saw the browser's thin default ring. This file
 * locks the exact class string of each field now ending with the focus pair
 * (old classes kept and not reordered), the wrapping labels and every behaviour
 * attribute, the untouched shared `button`/`outline` constants and save button,
 * the file-wide counts, and that no server function, RPC schema or migration was
 * added.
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

const FOCUS_PAIR = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/** The practice form, from its `<form>` to its closing `</form>`. */
const formStart = page.indexOf('Catat praktik: {data.modules.find');
assert.ok(formStart > 0, 'the practice form is rendered');
const formOpen = page.indexOf('<form', formStart);
const formEnd = page.indexOf('</form>', formOpen) + '</form>'.length;
const form = page.slice(formOpen, formEnd);
assert.ok(form.includes('Simpan praktik'), 'the form holds the submit button');

/** The opening tag of the field whose tag name is `tag`. */
const fieldOf = (tag: 'input' | 'textarea') => {
  const open = form.indexOf(`<${tag}`);
  assert.ok(open > 0, `the ${tag} is rendered`);
  const close = form.indexOf('/>', open);
  assert.ok(close > open, `the ${tag} is self-closing`);
  return form.slice(open, close + '/>'.length);
};

const MINUTES = fieldOf('input');
const NOTE = fieldOf('textarea');

const FIELDS: Array<{ name: string; element: string; className: string; anchor: string }> = [
  {
    name: 'Menit belajar nyata',
    element: MINUTES,
    className: `mx-3 rounded border border-border bg-background p-2 ${FOCUS_PAIR}`,
    anchor: '<label className="block">\n                    Menit belajar nyata\n',
  },
  {
    name: 'Bukti dan catatan',
    element: NOTE,
    className: `mt-2 block w-full rounded-xl border border-border bg-background p-3 ${FOCUS_PAIR}`,
    anchor: '<label className="mt-3 block">\n                    Bukti dan catatan\n',
  },
];

describe('/japanese practice form: both fields show keyboard focus', () => {
  it('each ends its exact class string with the focus pair exactly once', () => {
    for (const { name, element, className } of FIELDS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus utilities`);
      assert.equal(count(element, /focus:outline-none/g), 1, `${name} drops the default outline`);
    }
  });

  it('keeps each field wrapped in its already-named label', () => {
    for (const { name, anchor } of FIELDS) {
      assert.ok(form.includes(anchor), `${name} keeps its wrapping label and copy`);
    }
    assert.ok(
      form.indexOf('</label>', form.indexOf('Menit belajar nyata')) < form.indexOf('<textarea'),
      'the minutes input stays inside the first label',
    );
    assert.ok(
      form.indexOf('</label>', form.indexOf('Bukti dan catatan')) > form.indexOf('<textarea'),
      'the note textarea stays inside the second label',
    );
    assert.equal(count(form, /<label/g), 2, 'both fields keep a label');
    assert.equal(count(form, /htmlFor=|aria-label=/g), 0, 'no new naming attribute was added');
  });
});

describe('/japanese practice form: behaviour attributes stay untouched', () => {
  it('keeps the minutes number input behaviour', () => {
    assert.ok(MINUTES.includes('type="number"'), 'the input stays a number field');
    assert.ok(MINUTES.includes('min="1"'), 'the minimum stays');
    assert.ok(MINUTES.includes('max="1440"'), 'the maximum stays');
    assert.ok(MINUTES.includes('required'), 'the field stays required');
    assert.ok(MINUTES.includes('value={minutes}'), 'the value stays bound');
    assert.ok(
      MINUTES.includes('onChange={(e) => setMinutes(Number(e.target.value))}'),
      'the change handler stays',
    );
  });

  it('keeps the note textarea behaviour', () => {
    assert.ok(NOTE.includes('required'), 'the field stays required');
    assert.ok(NOTE.includes('minLength={10}'), 'the minimum length stays');
    assert.ok(NOTE.includes('maxLength={2000}'), 'the maximum length stays');
    assert.ok(NOTE.includes('value={note}'), 'the value stays bound');
    assert.ok(
      NOTE.includes('onChange={(e) => setNote(e.target.value)}'),
      'the change handler stays',
    );
  });

  it('keeps the submit button and its status line untouched', () => {
    assert.ok(
      form.includes(
        '<button\n                    type="submit"\n                    className={button + \' mt-3\'}\n                    disabled={busy}\n                    aria-busy={savingPractice}\n                  >\n                    Simpan praktik\n                  </button>',
      ),
      'the save button stays',
    );
    assert.ok(
      form.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the saving status stays',
    );
    assert.ok(
      form.includes("{savingPractice ? 'Menyimpan praktik…' : ''}"),
      'the status copy stays',
    );
  });
});

describe('/japanese practice form: shared focus constants stay as they were', () => {
  it('keeps the button and outline constants with their outline focus pair', () => {
    assert.ok(
      page.includes(
        "const button =\n  'rounded-xl bg-primary px-4 py-2.5 text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary';",
      ),
      'the button constant stays',
    );
    assert.ok(
      page.includes(
        "const outline =\n  'rounded-xl border border-border px-4 py-2.5 hover:bg-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary';",
      ),
      'the outline constant stays',
    );
    assert.equal(count(page, /focus-visible:outline-2/g), 3, 'the three outline focus pairs stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(
      count(page, /focus-visible/g),
      10,
      'six on the three constants plus two per practice field',
    );
    assert.equal(count(page, /<label/g), 3, 'the two practice labels plus the level group');
    assert.equal(count(page, /<input/g), 2, 'the level radio and the minutes field');
    assert.equal(count(page, /<textarea/g), 1, 'one note textarea');
    assert.equal(count(page, /type="number"/g), 1, 'one number input');
    assert.equal(count(page, /className=\{outline\}/g), 7, 'the outline constant call sites stay');
    assert.equal(count(page, /aria-busy=/g), 5, 'the existing busy markers stay');
    assert.equal(count(page, /aria-live=/g), 4, 'the existing live regions stay');
    assert.equal(count(page, /disabled=/g), 5, 'the existing disabled guards stay');
  });

  it('adds no id, htmlFor, aria-* or state', () => {
    assert.equal(count(form, /id=/g), 0, 'the fields gain no id');
    assert.equal(count(form, /aria-describedby=/g), 0, 'the fields gain no description link');
    assert.equal(count(form, /aria-invalid=/g), 0, 'the fields gain no validity state');
    assert.equal(count(form, /useState/g), 0, 'the form gains no state');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas/.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes(FOCUS_PAIR),
        false,
        `${file} gained practice field focus styles`,
      );
    }
  });
});

/**
 * The last six decorative status icons on `/profile` and `/data-entry` are
 * hidden from screen readers.
 *
 * The 2026-12-07 audit of every lucide usage in the page sources found only six
 * literal icons without `aria-hidden="true"` that are purely decorative: the
 * five done/not-done markers on the quiz cards and batch rows of `/profile`
 * (each next to an `sr-only` status text since the 2026-12-04 cycle) and the
 * bouncing `ChevronDown` of the prerequisite connector on `/data-entry` (next
 * to the visible "leads to" label). Screen readers therefore announced the
 * icon names ("check-circle", "circle", "chevron-down") a second time on top
 * of the text. This file locks the six tags with `aria-hidden="true"` as
 * their last attribute, the versions without it gone, the neighbouring texts
 * and status ternaries, the complete icon inventories of both pages, the
 * file-wide attribute counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PROFILE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const DATA_ENTRY_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const profile = source(PROFILE_FILE);
const dataEntry = source(DATA_ENTRY_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The five status icons of `/profile` that gained `aria-hidden="true"`. */
const PROFILE_HIDDEN = [
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
];

/** The same five profile tags without the attribute, which must be gone. */
const PROFILE_UNHIDDEN = [
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" />',
  '<Circle className="w-5 h-5 text-muted-foreground" />',
];

/** The prerequisite connector chevron of `/data-entry` that gained the attribute. */
const DATA_ENTRY_HIDDEN =
  '<ChevronDown className="w-6 h-6 animate-bounce" aria-hidden="true" />';
const DATA_ENTRY_UNHIDDEN = '<ChevronDown className="w-6 h-6 animate-bounce" />';

/** Every literal lucide icon rendered by each page. */
const PROFILE_ICONS =
  /<(AlertCircle|User|Settings2|Lock|CheckCircle2|CheckCircle|ClipboardCheck|Zap|FileText|LayoutGrid|List|Circle|Send|Wand2|Shuffle|Save|Info|Play|Brain|ChevronRight)\b[^>]*\/>/g;
const DATA_ENTRY_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

describe('/profile and /data-entry: the last six status icons are hidden from screen readers', () => {
  it('hides each of the five profile status icons exactly once, with the attribute last', () => {
    for (const tag of PROFILE_HIDDEN) {
      assert.equal(profile.split(tag).length - 1, 1, `${tag} appears once`);
      assert.ok(tag.endsWith('aria-hidden="true" />'), 'the attribute is last before the self-closing bracket');
    }
  });

  it('no longer renders the five profile status icons without aria-hidden', () => {
    for (const tag of PROFILE_UNHIDDEN) {
      assert.equal(profile.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('hides the data-entry connector chevron exactly once, with the attribute last', () => {
    assert.equal(dataEntry.split(DATA_ENTRY_HIDDEN).length - 1, 1, 'the chevron appears once with its attribute');
    assert.ok(DATA_ENTRY_HIDDEN.endsWith('aria-hidden="true" />'), 'the attribute is last before the self-closing bracket');
    assert.equal(dataEntry.split(DATA_ENTRY_UNHIDDEN).length - 1, 0, 'the chevron without the attribute is gone');
  });

  it('keeps the text and conditional status next to the icons', () => {
    assert.ok(
      profile.includes("<span className=\"sr-only\">{isCompleted ? 'Completed' : 'Not started'}</span>"),
      'the quiz-card status text stays',
    );
    assert.ok(
      profile.includes(
        "<span className=\"sr-only\">{isCompleted ? 'Completed' : allAnswered ? 'All questions answered' : 'Not started'}</span>",
      ),
      'the batch-row status text stays',
    );
    assert.ok(
      dataEntry.includes('<span className="text-xs">leads to</span>'),
      'the visible connector label stays',
    );
  });

  it('leaves no literal lucide icon visible on either page', () => {
    for (const [name, page, pattern, expected] of [
      ['/profile', profile, PROFILE_ICONS, 32],
      ['/data-entry', dataEntry, DATA_ENTRY_ICONS, 32],
    ] as const) {
      const icons = page.match(pattern) ?? [];
      assert.equal(icons.length, expected, `${name} renders ${expected} literal icons`);
      const visible = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
      assert.deepEqual(visible, [], `${name} hides every icon from screen readers`);
    }
  });

  it('matches the file-wide aria-hidden counts', () => {
    for (const [name, page, expected] of [
      ['/profile', profile, 35],
      ['/data-entry', dataEntry, 32],
    ] as const) {
      assert.equal(count(page, /aria-hidden/g), expected, `${name} carries ${expected} attributes`);
      const lines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
      assert.equal(lines, expected, `${name} carries the attribute on ${expected} lines`);
    }
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const page of [profile, dataEntry]) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
        false,
        'the page adds no data path',
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

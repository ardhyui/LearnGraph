/**
 * The last decorative status icons of `/profile` and `/data-entry` are hidden
 * from screen readers.
 *
 * `/profile` renders the done/not-started markers of the quick-quiz cards and
 * the batch rows as lucide `CheckCircle`/`Circle` icons. Since the 2026-12-04
 * cycle each of those five tags sits next to an `sr-only` status text
 * (`Completed`/`Not started`/`All questions answered`), so a screen reader
 * used to announce the icon name on top of that status. `/data-entry` renders
 * a bouncing `ChevronDown` between the prerequisite fields next to the
 * visible "leads to" text. The 2026-12-07 audit hid all six.
 *
 * This file locks the six exact tags with `aria-hidden="true"` as their last
 * attribute, the version without it gone, the status text and the connector
 * copy, the untouched icons around them, the file-wide attribute counts, and
 * that no data path was added. The wider inventories stay locked by
 * `tests/profile-icon-aria-hidden.test.ts` and
 * `tests/data-entry-intro-toggle-icon-aria-hidden.test.ts`.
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
const occurrences = (text: string, fragment: string) => text.split(fragment).length - 1;

/** The five quick-quiz and batch-row status icons that gained `aria-hidden`. */
const PROFILE_ICONS = [
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
] as const;

/** The same five tags without the attribute, which must no longer be rendered. */
const PROFILE_ICONS_BEFORE = [
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" />',
  '<Circle className="w-5 h-5 text-muted-foreground" />',
] as const;

/** The "leads to" connector chevron that gained `aria-hidden`. */
const DATA_ENTRY_ICON =
  '<ChevronDown className="w-6 h-6 animate-bounce" aria-hidden="true" />';
const DATA_ENTRY_ICON_BEFORE = '<ChevronDown className="w-6 h-6 animate-bounce" />';

/** Every literal lucide icon rendered by `/profile` (all are one-line tags). */
const PROFILE_LUCIDE_ICONS =
  /<(AlertCircle|User|Settings2|Lock|CheckCircle2|CheckCircle|ClipboardCheck|Zap|FileText|LayoutGrid|List|Circle|Send|Wand2|Shuffle|Save|Info|Play|Brain|ChevronRight)\b[^>]*\/>/g;

/** Every lucide icon usage rendered by `/data-entry`. */
const DATA_ENTRY_ICONS =
  /<(AlertCircle|ArrowRight|BarChart3|BookOpen|Brain|Check|ChevronDown|ChevronRight|Code|Database|FileText|GitBranch|Icon|Info|Network|Plus|Sparkles|Users)\b[^>]*\/>/g;

describe('/profile and /data-entry: the last decorative status icons are hidden', () => {
  it('hides each of the six icons exactly once, with the attribute last', () => {
    for (const icon of PROFILE_ICONS) {
      assert.equal(occurrences(profile, icon), 1, `${icon} appears exactly once`);
      assert.ok(icon.endsWith('aria-hidden="true" />'), 'the attribute is the last one');
    }
    assert.equal(occurrences(dataEntry, DATA_ENTRY_ICON), 1, 'the connector chevron appears exactly once');
    assert.ok(DATA_ENTRY_ICON.endsWith('aria-hidden="true" />'), 'the connector attribute is the last one');
  });

  it('no longer renders the six icons without aria-hidden', () => {
    for (const icon of PROFILE_ICONS_BEFORE) {
      assert.equal(occurrences(profile, icon), 0, `${icon} is gone`);
    }
    assert.equal(occurrences(dataEntry, DATA_ENTRY_ICON_BEFORE), 0, 'the visible connector chevron is gone');
  });

  it('keeps the status text and the connector copy next to the icons', () => {
    assert.ok(profile.includes("{isCompleted ? 'Completed' : 'Not started'}"), 'the quiz-card status stays');
    assert.ok(
      profile.includes("{isCompleted ? 'Completed' : allAnswered ? 'All questions answered' : 'Not started'}"),
      'the batch-row status stays',
    );
    assert.ok(profile.includes('<span className="sr-only">'), 'the sr-only status wrapper stays');
    assert.ok(dataEntry.includes('<span className="text-xs">leads to</span>'), 'the visible connector copy stays');
    assert.ok(
      dataEntry.includes('<div className="flex flex-col items-center text-muted-foreground">'),
      'the connector wrapper keeps its classes',
    );
  });

  it('keeps the icons around the six unchanged', () => {
    assert.ok(
      profile.includes('<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />'),
      'the database-error icon stays hidden as before',
    );
    assert.ok(
      profile.includes('<CheckCircle className="w-4 h-4" aria-hidden="true" />'),
      'the small check icon still appears',
    );
    assert.ok(
      dataEntry.includes('<Sparkles className="w-6 h-6 text-white" aria-hidden="true" />'),
      'the intro icon stays hidden as before',
    );
    assert.ok(
      dataEntry.includes('<ChevronDown className="w-6 h-6 animate-bounce" aria-hidden="true" />'),
      'the connector chevron keeps its classes and animation',
    );
  });

  it('hides every remaining icon in both files', () => {
    const profileIcons = profile.match(PROFILE_LUCIDE_ICONS) ?? [];
    assert.equal(profileIcons.length, 32, 'thirty-two literal lucide icons are rendered by /profile');
    assert.equal(
      profileIcons.filter((icon) => !icon.includes('aria-hidden="true"')).length,
      0,
      'no /profile icon stays visible to screen readers',
    );

    const dataEntryIcons = dataEntry.match(DATA_ENTRY_ICONS) ?? [];
    assert.equal(dataEntryIcons.length, 32, 'thirty-two icon usages are rendered by /data-entry');
    assert.equal(
      dataEntryIcons.filter((icon) => !icon.includes('aria-hidden="true"')).length,
      0,
      'no /data-entry icon stays visible to screen readers',
    );
  });

  it('matches the file-wide attribute counts', () => {
    assert.equal(count(profile, /aria-hidden/g), 35, '/profile carries thirty-five aria-hidden attributes');
    assert.equal(
      profile.split('\n').filter((line) => line.includes('aria-hidden')).length,
      35,
      'thirty-five /profile lines carry the attribute',
    );
    assert.equal(count(dataEntry, /aria-hidden/g), 32, '/data-entry carries thirty-two aria-hidden attributes');
    assert.equal(
      dataEntry.split('\n').filter((line) => line.includes('aria-hidden')).length,
      32,
      'thirty-two /data-entry lines carry the attribute',
    );
  });
});

describe('/profile and /data-entry: the surrounding behaviour stays locked', () => {
  it('adds no new role, label, tab order or button', () => {
    assert.equal(count(profile, /role=/g), 14, 'the ten /profile roles plus the four progressbar roles stay');
    assert.equal(count(profile, /aria-label=/g), 11, 'the seven /profile labels plus the four progressbar names stay');
    assert.equal(count(profile, /tabIndex/g), 3, 'the /profile tab order stays');
    assert.equal(count(profile, /<button/g), 20, 'the twenty /profile buttons stay');
    assert.equal(count(profile, /aria-busy/g), 6, 'no /profile busy state is added');
    assert.equal(count(profile, /aria-live/g), 3, 'the three /profile live regions stay');

    assert.equal(count(dataEntry, /role=/g), 12, 'the twelve /data-entry roles stay');
    assert.equal(count(dataEntry, /aria-label=/g), 5, 'the five /data-entry labels stay');
    assert.equal(count(dataEntry, /tabIndex/g), 6, 'the /data-entry tab order stays');
    assert.equal(count(dataEntry, /<button/g), 10, 'the ten /data-entry buttons stay');
    assert.equal(count(dataEntry, /type="button"/g), 11, 'the /data-entry button types stay');
    assert.equal(count(dataEntry, /type="submit"/g), 4, 'the four /data-entry submits stay submits');
  });

  it('adds no server function, RPC schema or migration', () => {
    for (const [name, text] of [
      ['/profile', profile],
      ['/data-entry', dataEntry],
    ] as const) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migrat/i.test(text),
        false,
        `${name} adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

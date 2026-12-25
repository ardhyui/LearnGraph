/**
 * Decorative lucide icons on `/profile` are hidden from screen readers.
 *
 * `src/routes/profile.tsx` renders thirty-two literal lucide icons plus three
 * `<Icon>` template usages (two already hidden). Before this cycle nineteen
 * lines already carried `aria-hidden`. The 2026-12-02 audit after PR #252
 * listed fifteen more literal icons without the attribute: ten of them sit
 * next to text that already carries the meaning (the `AlertCircle` of the
 * database-error screen, the `Lock` marker of locked mode cards, the
 * `AlertCircle`/`CheckCircle2` of the error/success banners, the heading
 * icons `ClipboardCheck`/`List`/`Wand2`/`Info`/`Brain`, and the `Play` inside
 * the quick/full quiz buttons) and the `<Icon>` of the Mode Description block
 * beside `getModeConfig(activeMode).title` — those eleven are hidden now.
 * The remaining five literals (`CheckCircle`/`Circle` on quiz cards and batch
 * rows) were the only status markers with no accompanying text and stayed
 * visible on purpose. Since the 2026-12-04 cycle they sit next to `sr-only`
 * status text, so the 2026-12-07 cycle hid them too: screen readers hear the
 * status once instead of the lucide icon name on top of it. This file locks
 * the sixteen tags with `aria-hidden="true"` as their last attribute, the
 * nineteen hidden usages that existed before, the text next to the icons, the
 * button and aria counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The sixteen decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Lock className="w-3 h-3 text-muted-foreground" aria-hidden="true" />',
  '<Icon className="w-5 h-5 text-primary mt-0.5" aria-hidden="true" />',
  '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
  '<CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<ClipboardCheck className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<List className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Wand2 className="w-5 h-5 text-purple-500" aria-hidden="true" />',
  '<Info className="w-5 h-5 text-blue-500" aria-hidden="true" />',
  '<Play className="w-3 h-3" aria-hidden="true" />',
  '<Brain className="w-5 h-5 text-purple-500" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" />',
  '<Lock className="w-3 h-3 text-muted-foreground" />',
  '<Icon className="w-5 h-5 text-primary mt-0.5" />',
  '<AlertCircle className="w-5 h-5 text-destructive" />',
  '<CheckCircle2 className="w-5 h-5 text-emerald-500" />',
  '<ClipboardCheck className="w-5 h-5 text-amber-500" />',
  '<List className="w-5 h-5 text-amber-500" />',
  '<Wand2 className="w-5 h-5 text-purple-500" />',
  '<Info className="w-5 h-5 text-blue-500" />',
  '<Play className="w-3 h-3" />',
  '<Brain className="w-5 h-5 text-purple-500" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" />',
  '<Circle className="w-5 h-5 text-muted-foreground" />',
];

/**
 * Icon usages that were already hidden before this cycle, with the number of
 * times each appears (the multi-line `ChevronRight` carries the attribute on
 * its own line).
 */
const ALREADY_HIDDEN: Array<[string, number]> = [
  ['<User className="w-6 h-6 text-white" aria-hidden="true" />', 1],
  ['<AlertCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />', 1],
  ['<Settings2 className="w-5 h-5 text-muted-foreground" aria-hidden="true" />', 1],
  ['<Lock className="w-4 h-4" aria-hidden="true" />', 2],
  ["<Icon className={cn('w-6 h-6 mb-2', isActive ? 'text-white' : 'text-muted-foreground')} aria-hidden=\"true\" />", 1],
  ['<CheckCircle className="w-4 h-4" aria-hidden="true" />', 3],
  ['<Zap className="w-4 h-4" aria-hidden="true" />', 1],
  ['<FileText className="w-4 h-4" aria-hidden="true" />', 1],
  ['<LayoutGrid className="w-4 h-4" aria-hidden="true" />', 1],
  ['<List className="w-4 h-4" aria-hidden="true" />', 1],
  ['<Send className="w-5 h-5" aria-hidden="true" />', 2],
  ['<Shuffle className="w-5 h-5" aria-hidden="true" />', 1],
  ['<Save className="w-5 h-5" aria-hidden="true" />', 1],
  ['<Icon className="w-5 h-5 text-white" aria-hidden="true" />', 1],
  ['className={cn(\'w-5 h-5 shrink-0 text-muted-foreground transition-transform\', isExpanded && \'rotate-90\')}\n                      aria-hidden="true"', 1],
];

/**
 * The five status icons that used to stay visible. Since the 2026-12-04
 * cycle they sit next to `sr-only` status text, so the 2026-12-07 cycle
 * hid them as well: the status is announced once via the text, while the
 * icons stay the visual cue for sighted learners.
 */
const STATUS_ICONS = [
  '<CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<CheckCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
];

/** Every literal lucide icon rendered by the page. */
const LUCIDE_ICONS =
  /<(AlertCircle|User|Settings2|Lock|CheckCircle2|CheckCircle|ClipboardCheck|Zap|FileText|LayoutGrid|List|Circle|Send|Wand2|Shuffle|Save|Info|Play|Brain|ChevronRight)\b[^>]*\/>/g;

describe('/profile icons: decorative icons are hidden from screen readers', () => {
  it('hides each of the sixteen icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
  });

  it('no longer renders the sixteen tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the nineteen already-hidden icon usages unchanged', () => {
    let total = 0;
    for (const [fragment, times] of ALREADY_HIDDEN) {
      assert.equal(page.split(fragment).length - 1, times, `${fragment} appears ${times} time(s) as before`);
      total += times;
    }
    assert.equal(total, 19, 'nineteen old hidden usages stay');
  });

  it('hides all thirty-two literal lucide icons', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 32, 'thirty-two literal lucide icons are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 32, 'all thirty-two literal icons are hidden');
    assert.deepEqual(unhidden, [], 'no literal icon stays visible to screen readers');
    for (const tag of STATUS_ICONS) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} stays exactly once with aria-hidden`);
    }
  });

  it('keeps the classes, sizes and text next to the icons', () => {
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the database error text stays');
    assert.ok(page.includes('disabled={!!isLocked}'), 'locked mode cards stay disabled');
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error banner text stays');
    assert.ok(page.includes('<span className="text-emerald-600 dark:text-emerald-400">{success}</span>'), 'the success banner text stays');
    assert.ok(page.includes('Short questionnaires'), 'the questionnaire heading stays');
    assert.ok(page.includes('All questions on one page'), 'the batch heading stays');
    assert.ok(page.includes('Automatic: on'), 'the automatic heading stays');
    assert.ok(page.includes('How to read this'), 'the reading guide heading stays');
    assert.ok(page.includes("{assessmentType === 'quick' ? 'Quick quiz' : 'Full quiz'}"), 'the quiz button label stays');
    assert.ok(page.includes('Learning-style summary'), 'the summary heading stays');
    assert.ok(page.includes('{getModeConfig(activeMode).title}'), 'the mode title next to the template icon stays');
    assert.ok(page.includes('{getModeConfig(activeMode).description}'), 'the mode description stays');
  });

  it('keeps the banners and their aria wiring', () => {
    assert.ok(page.includes('role="alert"'), 'the error banner keeps its alert role');
    assert.ok(page.includes('role="status"'), 'the success banner keeps its status role');
    assert.ok(page.includes('data-testid="profile-success"'), 'the success banner keeps its test id');
    assert.equal(count(page, /role=/g), 14, 'the ten role attributes plus the four progressbar roles stay');
    assert.equal(count(page, /aria-label=/g), 11, 'the seven labels plus the four progressbar names stay');
    assert.equal(count(page, /tabIndex/g), 3, 'no tab order change is added');
  });
});

describe('/profile icons: the surrounding behaviour stays locked', () => {
  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /focus-visible/g), 60, 'the focus pairs stay, plus the setup link\'s two and the three slider pairs');
    assert.equal(count(page, /<button/g), 20, 'the twenty buttons stay');
    assert.equal(count(page, /type="button"/g), 23, 'the button types stay untouched');
    assert.equal(count(page, /aria-busy/g), 6, 'no busy state is added');
    assert.equal(count(page, /aria-pressed/g), 7, 'the seven toggle states stay');
    assert.equal(count(page, /aria-expanded/g), 1, 'the single accordion expansion stays');
    assert.equal(count(page, /aria-live/g), 3, 'the three live regions stay');
    assert.equal(count(page, /disabled=/g), 9, 'the nine disabled gates stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 35, 'nineteen old plus sixteen new aria-hidden attributes');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 35, 'thirty-five lines carry the attribute');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

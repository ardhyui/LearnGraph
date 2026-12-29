/**
 * The eleven remaining decorative icons of admin → Psychometrics are hidden
 * from screen readers.
 *
 * `src/routes/admin/psychometrics.tsx` renders fifteen lucide icon usages. The
 * accordion cycle of PR #272 already hid the two category chevrons, leaving
 * eleven decorative icons whose neighbouring text carries the whole meaning:
 * the DB error icon above `Database error: …`, the header/empty-state/card
 * `Brain` icons next to their headings, the error and success banner icons
 * next to their messages, the learner `User` icon next to its label, the
 * loading `Loader2` above its copy, and the `RefreshCw`/`Save` icons inside
 * the two labelled score buttons. Without `aria-hidden` a screen reader read
 * their names ("alert-circle", "brain", "user", "check-circle-2", "loader-2",
 * "refresh-cw", "save") on top of that text.
 *
 * This file locks exactly those eleven additions: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the version without
 * the attribute gone, the two banner-close `X` icons hidden by the
 * banner-close-aria cycle (which also gave their buttons accessible names),
 * the two already-hidden chevrons unchanged, the text companions and
 * button labels, the file-wide attribute counts, and confirms that no data
 * path was added. Keyboard focus is locked separately by
 * `tests/admin-psychometrics-button-focus.test.ts` and the accessible names
 * by `tests/admin-psychometrics-banner-close-aria.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The eleven decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Brain className="w-6 h-6 text-pink-500" aria-hidden="true" />',
  '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
  '<CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />',
  '<User className="w-5 h-5 text-blue-500" aria-hidden="true" />',
  '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
  '<Brain className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
  '<Brain className="w-5 h-5 text-purple-500" aria-hidden="true" />',
  '<Brain className="w-5 h-5 text-blue-500" aria-hidden="true" />',
  "<RefreshCw className={cn('w-4 h-4', saving && 'animate-spin')} aria-hidden=\"true\" />",
  '<Save className="w-4 h-4" aria-hidden="true" />',
] as const;

/** The same eleven tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** The two banner-close icons hidden by the banner-close-aria cycle, which must not change. */
const BANNER_X_ICONS = ['<X className="w-4 h-4" aria-hidden="true" />'] as const;

/** The two chevrons hidden by the accordion cycle, which must not change. */
const CHEVRONS = [
  '<ChevronDown className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<ChevronRight className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
] as const;

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|Brain|CheckCircle2|ChevronDown|ChevronRight|Loader2|RefreshCw|Save|User|X)\b[^>]*\/>/g;

describe('/admin/psychometrics: the remaining decorative icons are hidden', () => {
  it('hides each of the eleven icons exactly once, with the attribute last', () => {
    for (const icon of HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the eleven icons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 15, 'fifteen lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 15, 'every icon of the page is now hidden');
    assert.equal(unhidden.length, 0, 'no icon stays visible to screen readers');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
    for (const icon of BANNER_X_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });
});

describe('/admin/psychometrics: the already-hidden icons stay', () => {
  it('keeps both banner-close X icons hidden as the banner-close-aria cycle left them', () => {
    for (const icon of BANNER_X_ICONS) {
      assert.equal(page.split(icon).length - 1, 2, `${icon} appears twice, once per banner`);
    }
    assert.equal(page.split('<X className="w-4 h-4" />').length - 1, 0, 'the unhidden X icon is gone');
  });

  it('keeps both accordion chevrons hidden as the previous cycle left them', () => {
    for (const icon of CHEVRONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
    }
    assert.equal(count(page, /<ChevronDown className="w-5 h-5 text-muted-foreground" \/>/g), 0);
    assert.equal(count(page, /<ChevronRight className="w-5 h-5 text-muted-foreground" \/>/g), 0);
  });
});

describe('/admin/psychometrics: the text companions stay', () => {
  it('keeps the DB error screen and its copy', () => {
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the DB error copy stays');
    assert.ok(page.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(page.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });

  it('keeps every heading and message that carries the icon meaning', () => {
    assert.ok(
      page.includes('<h1 ref={bannerHeadingRef} tabIndex={-1} className="text-3xl font-bold text-foreground">Psychometric Profiles</h1>'),
      'the page heading stays',
    );
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error message stays');
    assert.ok(
      page.includes('<span className="text-emerald-600 dark:text-emerald-400">{success}</span>'),
      'the success message stays',
    );
    assert.ok(
      page.includes(
        '<label htmlFor={learnerSelectId} className="text-sm font-medium text-foreground">Select Learner:</label>',
      ),
      'the learner label stays',
    );
    assert.ok(page.includes('Loading psychometric data...'), 'the loading copy stays');
    assert.ok(
      page.includes('<h3 className="text-lg font-medium text-foreground mb-2">Select a learner</h3>'),
      'the empty-state heading stays',
    );
    assert.ok(
      page.includes('<h3 className="font-semibold text-lg text-foreground">Learning Style</h3>'),
      'the Learning Style heading stays',
    );
    assert.ok(
      page.includes('<h3 className="font-semibold text-lg text-foreground">Cognitive Profile</h3>'),
      'the Cognitive Profile heading stays',
    );
    assert.ok(page.includes('Compute Profiles'), 'the Compute Profiles label stays');
    assert.ok(page.includes('Save Scores'), 'the Save Scores label stays');
  });
});

describe('/admin/psychometrics: the page around the icons stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 15, 'two chevrons, eleven decorative icons and two banner-close icons');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 15, 'fifteen lines carry the attribute');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /focus-visible/g), 13, 'the focus pairs of the five buttons and the slider stay');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all five are plain buttons');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /role=/g), 4, 'the status, error-alert, success-status and progressbar roles stay');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
    assert.equal(count(page, /aria-label=/g), 4, 'the two banner-close buttons, the score slider and the score progressbar are named');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-psychometrics-icon'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

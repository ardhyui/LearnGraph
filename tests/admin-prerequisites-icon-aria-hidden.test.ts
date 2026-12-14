/**
 * The eleven decorative icons of admin → Prerequisites are hidden from screen
 * readers.
 *
 * `src/routes/admin/prerequisites.tsx` renders fourteen lucide icon usages.
 * Eleven of them are decorative because the accompanying text carries the
 * whole meaning: the DB error `AlertCircle` above `Database error: …`, the
 * header `GitBranch` next to the Prerequisites heading, the error banner
 * `AlertCircle` next to its message, the warning `AlertTriangle` next to the
 * "at least 2 concepts" copy, the `Plus` icons inside both labelled **Add
 * Prerequisite** buttons, the `ArrowRight` connector between the labelled
 * From/To selects, the `Save` icon inside the labelled submit button, the
 * loading `Loader2` above its copy, the empty-state `GitBranch` above the
 * **No prerequisites defined** heading, and the per-row `ArrowRight` next to
 * the strength badge. Without `aria-hidden` a screen reader read their names
 * ("alert-circle", "git-branch", "arrow-right", "loader-2", "plus", "save")
 * on top of that text.
 *
 * The three remaining usages — the two `X` icons and the per-row `Trash2` —
 * live in icon-only buttons. They are hidden too now that the buttons carry
 * accessible names (the pattern of PR #274/#276, locked by
 * `tests/admin-prerequisites-icon-button-aria.test.ts`); this file keeps the
 * original eleven plus that second shard.
 *
 * This file locks the fourteen hidden tags: each tag with `aria-hidden="true"`
 * as its last attribute exactly once, the version without the attribute gone,
 * the three previously visible button icons now hidden inside their wired
 * buttons, the text companions and button labels, the file-wide attribute
 * counts, and confirms that no data path was added. Keyboard focus is locked
 * separately by `tests/admin-prerequisites-button-focus.test.ts` and the busy
 * markers by `tests/prerequisite-save-status.test.ts` and
 * `tests/prerequisite-delete-status.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'prerequisites.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The fourteen decorative icons that carry `aria-hidden="true"`. */
const HIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<GitBranch className="w-6 h-6 text-purple-500" aria-hidden="true" />',
  '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
  '<AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />',
  '<Plus className="w-4 h-4" aria-hidden="true" />',
  '<ArrowRight className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<Save className="w-4 h-4" aria-hidden="true" />',
  '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
  '<GitBranch className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
  '<Plus className="w-4 h-4 mr-2" aria-hidden="true" />',
  '<ArrowRight className="w-4 h-4 text-muted-foreground" aria-hidden="true" />',
  '<X className="w-4 h-4" aria-hidden="true" />',
  '<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<Trash2 className="w-4 h-4" aria-hidden="true" />',
] as const;

/** The same fourteen tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** The three icon-only button icons hidden in the second shard. */
const BUTTON_ICONS = [
  '<X className="w-4 h-4" aria-hidden="true" />',
  '<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<Trash2 className="w-4 h-4" aria-hidden="true" />',
] as const;

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|AlertTriangle|ArrowRight|GitBranch|Loader2|Plus|Save|Trash2|X)\b[^>]*\/>/g;

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return page.slice(open, close + '</button>'.length);
};

const BANNER_CLOSE = buttonAt("onClick={() => dismissBanner()}");
const FORM_CLOSE = buttonAt('p-2 rounded-lg hover:bg-muted transition-colors');
const SUBMIT = buttonAt('type="submit"');
const DELETE = buttonAt('title="Delete"');

describe('/admin/prerequisites: the fourteen decorative icons are hidden', () => {
  it('hides each of the fourteen icons exactly once, with the attribute last', () => {
    for (const icon of HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the fourteen icons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 14, 'fourteen lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 14, 'all fourteen usages are hidden');
    assert.equal(unhidden.length, 0, 'no usage stays visible');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });
});

describe('/admin/prerequisites: the icon-only button icons are hidden too', () => {
  it('keeps the three button icons with aria-hidden exactly once', () => {
    for (const icon of BUTTON_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
    }
  });

  it('keeps the error banner close button and hides its X icon', () => {
    assert.ok(BANNER_CLOSE.includes("onClick={() => dismissBanner()}"), 'the dismiss handler stays');
    assert.ok(
      BANNER_CLOSE.includes(
        'className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(BANNER_CLOSE.includes('aria-label="Dismiss error message"'), 'the button is named');
    assert.ok(BANNER_CLOSE.includes('<X className="w-4 h-4" aria-hidden="true" />'), 'the small X icon is hidden');
  });

  it('keeps the form close button and hides its X icon', () => {
    assert.ok(FORM_CLOSE.includes('onClick={() => setShowForm(false)}'), 'the close handler stays');
    assert.ok(
      FORM_CLOSE.includes(
        'className="p-2 rounded-lg hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(FORM_CLOSE.includes('aria-label="Close the form"'), 'the button is named');
    assert.ok(
      FORM_CLOSE.includes('<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'the large X icon is hidden',
    );
  });

  it('keeps the per-row Delete button, its title and hides its trash icon', () => {
    assert.ok(
      DELETE.includes('onClick={(e) => handleDelete(edge.from, edge.to, e.currentTarget)}'),
      'Delete still passes its element for focus restoration',
    );
    assert.ok(DELETE.includes('title="Delete"'), 'Delete keeps its title');
    assert.ok(
      DELETE.includes('aria-label={`Delete ${getConceptName(edge.from)} to ${getConceptName(edge.to)}`}'),
      'the button is named after the relation',
    );
    assert.ok(DELETE.includes('<Trash2 className="w-4 h-4" aria-hidden="true" />'), 'the trash icon is hidden');
    assert.ok(DELETE.includes('disabled={deleting !== null}'), 'every row disables while deleting');
  });
});

describe('/admin/prerequisites: the text companions stay', () => {
  it('keeps the DB error screen and its copy', () => {
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the DB error copy stays');
    assert.ok(page.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(page.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });

  it('keeps every heading and message that carries the icon meaning', () => {
    assert.ok(
      page.includes('<h1 ref={bannerHeadingRef} tabIndex={-1} className="text-3xl font-bold text-foreground">Prerequisites</h1>'),
      'the page heading stays',
    );
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error message stays');
    assert.ok(
      page.includes('You need at least 2 concepts to create prerequisites.'),
      'the warning banner copy stays',
    );
    assert.ok(page.includes('From (Prerequisite)'), 'the From select label stays');
    assert.ok(page.includes('To (Dependent)'), 'the To select label stays');
    assert.ok(SUBMIT.includes('\n                      Create\n'), 'the visible label stays Create');
    assert.ok(page.includes('Loading prerequisites...'), 'the loading copy stays');
    assert.ok(
      page.includes('<h3 className="text-lg font-medium text-foreground mb-2">No prerequisites defined</h3>'),
      'the empty-state heading stays',
    );
    assert.ok(page.includes('{edge.strength}'), 'the strength badge the row arrow sits next to stays');
  });

  it('keeps both labelled Add Prerequisite buttons', () => {
    const addButtons = [...page.matchAll(/Add Prerequisite\s*<\/button>/g)];
    assert.equal(addButtons.length, 2, 'both Add Prerequisite buttons stay labelled');
    assert.equal(
      count(page, /disabled=\{concepts\.length < 2\}/g),
      2,
      'both Add buttons keep their guard',
    );
  });
});

describe('/admin/prerequisites: the page around the icons stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 14, 'the fourteen decorative icons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 14, 'fourteen lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 3, 'the three icon-only buttons are named');
    assert.equal(count(page, /title="Delete"/g), 1, 'Delete keeps its title');
    assert.equal(count(page, /focus-visible/g), 14, 'the focus pairs of the seven buttons stay');
    assert.equal(count(page, /<button/g), 7, 'the seven buttons stay');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /role=/g), 18, 'the table semantics, status roles and error alert stay');
    assert.equal(count(page, /className="sr-only"/g), 4, 'the caption and the three sr-only nodes stay');
    assert.equal(count(page, /disabled=/g), 5, 'the add, save and delete guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-prerequisites-icon'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

/**
 * The nine decorative icons of admin → Learners are hidden from screen
 * readers.
 *
 * `src/routes/admin/learners.tsx` renders fourteen lucide icon usages. Nine
 * of them are decorative because the accompanying text carries the whole
 * meaning: the DB error `AlertCircle` above `Database error: …`, the header
 * `Users` next to the Learners heading, the error banner `AlertCircle` next
 * to its message, the `Plus` icons inside both labelled **Add Learner**
 * buttons, the `Save` icon inside the labelled submit button, the loading
 * `Loader2` above its copy, the empty-state `Users` above the **No learners
 * yet** heading, and the avatar `User` next to the learner name. Without
 * `aria-hidden` a screen reader read their names ("alert-circle", "users",
 * "plus", "save", "loader-2", "user") on top of that text.
 *
 * The remaining four usages — the two `X` icons, the per-row `Edit` and the
 * per-row `Trash2` — stay visible because they live in icon-only buttons
 * without an accessible name; the next fragment of this audit names those
 * buttons and hides their icons (the PR #274/#279 pattern). The `Upload`
 * icon inside the import label has been hidden since PR #219.
 *
 * This file locks the nine hidden tags: each tag with `aria-hidden="true"`
 * as its last attribute exactly once, the version without the attribute
 * gone, the four button icons still visible inside their intact buttons, the
 * already-hidden `Upload` icon, the text companions and button labels, the
 * file-wide attribute counts, and confirms that no data path was added.
 * Keyboard focus is locked separately by
 * `tests/admin-learners-button-focus.test.ts` and the busy markers by
 * `tests/learner-delete-status.test.ts` and
 * `tests/learners-import-status.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'learners.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The nine decorative icons that carry `aria-hidden="true"`. */
const HIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<Users className="w-6 h-6 text-blue-500" aria-hidden="true" />',
  '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
  '<Plus className="w-4 h-4" aria-hidden="true" />',
  '<Save className="w-4 h-4" aria-hidden="true" />',
  '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
  '<Users className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
  '<Plus className="w-4 h-4 mr-2" aria-hidden="true" />',
  '<User className="w-5 h-5 text-white" aria-hidden="true" />',
] as const;

/** The same nine tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** The four icon-only button icons that stay visible until they are named. */
const VISIBLE_BUTTON_ICONS = [
  '<X className="w-4 h-4" />',
  '<X className="w-5 h-5 text-muted-foreground" />',
  '<Edit className="w-4 h-4" />',
  '<Trash2 className="w-4 h-4" />',
] as const;

/** The import label icon that has been hidden since PR #219. */
const ALREADY_HIDDEN = '<Upload className="w-4 h-4" aria-hidden="true" />';

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|Edit|Loader2|Plus|Save|Trash2|Upload|User|Users|X)\b[^>]*\/>/g;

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

const BANNER_CLOSE = buttonAt("onClick={() => setError('')}");
const FORM_CLOSE = buttonAt('p-2 rounded-lg hover:bg-muted transition-colors');
const EDIT = buttonAt('title="Edit"');
const DELETE = buttonAt('title="Delete"');

describe('/admin/learners: the nine decorative icons are hidden', () => {
  it('hides each of the nine icons exactly once, with the attribute last', () => {
    for (const icon of HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the nine icons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 14, 'fourteen lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 10, 'ten usages are hidden');
    assert.equal(unhidden.length, 4, 'the four icon-only button usages stay visible');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
    assert.ok(hidden.includes(ALREADY_HIDDEN), 'the import Upload icon counts as hidden');
    for (const icon of VISIBLE_BUTTON_ICONS) {
      assert.ok(unhidden.includes(icon), `${icon} counts as visible`);
    }
  });
});

describe('/admin/learners: the icon-only button icons stay visible', () => {
  it('renders each of the four button icons exactly once without the attribute', () => {
    for (const icon of VISIBLE_BUTTON_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(icon.includes('aria-hidden'), false, `${icon} stays visible`);
    }
  });

  it('keeps the error banner close button and its visible X icon', () => {
    assert.ok(BANNER_CLOSE.includes("onClick={() => setError('')}"), 'the dismiss handler stays');
    assert.ok(
      BANNER_CLOSE.includes(
        'className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(BANNER_CLOSE.includes('<X className="w-4 h-4" />'), 'the small X icon stays visible');
    assert.equal(BANNER_CLOSE.includes('aria-hidden'), false, 'the banner close adds no aria-hidden');
    assert.equal(BANNER_CLOSE.includes('aria-label'), false, 'the banner close is not named yet');
  });

  it('keeps the form close button and its visible X icon', () => {
    assert.ok(FORM_CLOSE.includes('onClick={() => setShowForm(false)}'), 'the close handler stays');
    assert.ok(
      FORM_CLOSE.includes(
        'className="p-2 rounded-lg hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(
      FORM_CLOSE.includes('<X className="w-5 h-5 text-muted-foreground" />'),
      'the large X icon stays visible',
    );
    assert.equal(FORM_CLOSE.includes('aria-hidden'), false, 'the form close adds no aria-hidden');
    assert.equal(FORM_CLOSE.includes('aria-label'), false, 'the form close is not named yet');
  });

  it('keeps the per-row Edit button, its title and its visible icon', () => {
    assert.ok(EDIT.includes('onClick={() => openEditForm(learner)}'), 'Edit opens the edit form');
    assert.ok(EDIT.includes('title="Edit"'), 'Edit keeps its title');
    assert.ok(EDIT.includes('<Edit className="w-4 h-4" />'), 'the Edit icon stays visible');
    assert.equal(EDIT.includes('aria-hidden'), false, 'Edit adds no aria-hidden');
    assert.equal(EDIT.includes('aria-label'), false, 'Edit is not named yet');
  });

  it('keeps the per-row Delete button, its title and its visible trash icon', () => {
    assert.ok(
      DELETE.includes('onClick={(e) => handleDelete(learner.userId, e.currentTarget)}'),
      'Delete still passes its element for focus restoration',
    );
    assert.ok(DELETE.includes('title="Delete"'), 'Delete keeps its title');
    assert.ok(DELETE.includes('<Trash2 className="w-4 h-4" />'), 'the trash icon stays visible');
    assert.ok(DELETE.includes('disabled={deleting !== null}'), 'every row disables while deleting');
    assert.ok(
      DELETE.includes('aria-busy={deleting === learner.userId}'),
      'only the deleted row is busy',
    );
    assert.equal(DELETE.includes('aria-hidden'), false, 'Delete adds no aria-hidden');
    assert.equal(DELETE.includes('aria-label'), false, 'Delete is not named yet');
  });
});

describe('/admin/learners: the text companions stay', () => {
  it('keeps the DB error screen and its copy', () => {
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the DB error copy stays');
    assert.ok(page.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(page.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });

  it('keeps every heading and message that carries the icon meaning', () => {
    assert.ok(
      page.includes('<h1 className="text-3xl font-bold text-foreground">Learners</h1>'),
      'the page heading stays',
    );
    assert.ok(
      page.includes('Manage learner profiles and psychometric data'),
      'the header subtitle stays',
    );
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error message stays');
    assert.ok(page.includes('Loading learners...'), 'the loading copy stays');
    assert.ok(
      page.includes('<h3 className="text-lg font-medium text-foreground mb-2">No learners yet</h3>'),
      'the empty-state heading stays',
    );
    assert.ok(
      page.includes('Click &quot;Add Learner&quot; to create your first learner profile'),
      'the empty-state copy stays',
    );
    assert.ok(
      page.includes('<span className="font-medium text-foreground">{learner.name}</span>'),
      'the avatar companion name stays',
    );
  });

  it('keeps both labelled Add Learner buttons', () => {
    const addButtons = [...page.matchAll(/Add Learner\s*<\/button>/g)];
    assert.equal(addButtons.length, 2, 'both Add Learner buttons stay labelled');
    for (const element of [buttonAt('btn btn-primary flex items-center gap-2 focus-visible'), buttonAt('btn btn-primary focus-visible')]) {
      assert.ok(element.includes('onClick={openNewForm}'), 'the button opens the new form');
    }
  });

  it('keeps the Save submit icon, type and label', () => {
    const submit = buttonAt('type="submit"');
    assert.ok(
      submit.includes('<Save className="w-4 h-4" aria-hidden="true" />'),
      'the Save icon is hidden',
    );
    assert.ok(
      submit.includes("{editingLearner ? 'Update' : 'Create'}"),
      'the label still follows the edit mode',
    );
  });

  it('keeps the import label with its already-hidden Upload icon', () => {
    assert.equal(page.split(ALREADY_HIDDEN).length - 1, 1, 'the Upload icon stays hidden once');
    assert.ok(
      page.includes("{importing ? 'Importing…' : 'Import from a file'}"),
      'the import label copy stays',
    );
    assert.ok(
      page.includes("{importing ? 'Importing the learner file…' : ''}"),
      'the importing status line stays',
    );
    assert.ok(
      page.includes("{deleting ? 'Deleting the learner…' : ''}"),
      'the deleting status line stays',
    );
    assert.ok(page.includes('data-testid="import-notice"'), 'the import notice stays');
  });
});

describe('/admin/learners: the page around the icons stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 10, 'the nine decorative icons and the import icon are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 10, 'ten lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 0, 'the icon-only buttons are not named yet');
    assert.equal(count(page, /title="Edit"/g), 1, 'Edit keeps its title');
    assert.equal(count(page, /title="Delete"/g), 1, 'Delete keeps its title');
    assert.equal(count(page, /focus-visible/g), 16, 'the focus pairs of the eight buttons stay');
    assert.equal(count(page, /<button/g), 8, 'the eight buttons stay');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'the import and delete markers stay');
    assert.equal(count(page, /aria-live/g), 3, 'the three status lines stay');
    assert.equal(count(page, /role=/g), 18, 'the table semantics and status roles stay');
    assert.equal(count(page, /className="sr-only"/g), 3, 'the three sr-only nodes stay');
    assert.equal(count(page, /disabled=/g), 3, 'the import, userId and delete guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-learners-icon'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

/**
 * The ten decorative icons of admin → Knowledge States are hidden from screen
 * readers.
 *
 * `src/routes/admin/states.tsx` renders thirteen lucide icon usages. Ten of
 * them are decorative because the accompanying text carries the whole meaning:
 * the DB error `AlertCircle` above `Database error: …`, the header `BarChart3`
 * next to the Knowledge States heading, the error banner `AlertCircle` next to
 * its message, the warning `AlertTriangle` next to the "at least 1 learner and
 * 1 concept" copy, the `Plus` icons inside both labelled **Add Knowledge
 * State** buttons, the `Save` icon inside the labelled submit button, the
 * loading `Loader2` above its copy, the empty-state `BarChart3` above the
 * **No knowledge states yet** heading, and the avatar `User` next to the
 * learner name. Without `aria-hidden` a screen reader read their names
 * ("alert-circle", "bar-chart-3", "alert-triangle", "plus", "save", "loader-2",
 * "user") on top of that text.
 *
 * The three remaining usages — the two `X` icons and the per-row `Trash2` —
 * stayed visible because they lived in icon-only buttons without an accessible
 * name; PR #281 named those buttons and hid their icons, so the inventory is
 * now 13/13/0.
 *
 * This file locks the ten hidden tags: each tag with `aria-hidden="true"` as
 * its last attribute exactly once, the version without the attribute gone, the
 * three button icons now hidden inside their named buttons, the text
 * companions and button labels, the file-wide attribute counts, and confirms
 * that no data path was added. Keyboard focus is locked separately by
 * `tests/admin-states-button-focus.test.ts` and the busy markers by
 * `tests/knowledge-state-save-status.test.ts` and
 * `tests/knowledge-state-delete-status.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'states.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The ten decorative icons that carry `aria-hidden="true"`. */
const HIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<BarChart3 className="w-6 h-6 text-amber-500" aria-hidden="true" />',
  '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
  '<AlertTriangle className="w-5 h-5 text-amber-500" aria-hidden="true" />',
  '<Plus className="w-4 h-4" aria-hidden="true" />',
  '<Save className="w-4 h-4" aria-hidden="true" />',
  '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
  '<BarChart3 className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
  '<Plus className="w-4 h-4 mr-2" aria-hidden="true" />',
  '<User className="w-4 h-4 text-white" aria-hidden="true" />',
] as const;

/** The same ten tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** The three icon-only button icons that PR #281 hid. */
const NEWLY_HIDDEN_ICONS = [
  '<X className="w-4 h-4" aria-hidden="true" />',
  '<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<Trash2 className="w-4 h-4" aria-hidden="true" />',
] as const;

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|AlertTriangle|BarChart3|Loader2|Plus|Save|Trash2|User|X)\b[^>]*\/>/g;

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

describe('/admin/states: the ten decorative icons are hidden', () => {
  it('hides each of the ten icons exactly once, with the attribute last', () => {
    for (const icon of HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the ten icons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 13, 'thirteen lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 13, 'all thirteen usages are hidden');
    assert.equal(unhidden.length, 0, 'no usage stays visible');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
    for (const icon of NEWLY_HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });
});

describe('/admin/states: the icon-only button icons are now hidden', () => {
  it('hides the three button icons with the attribute last exactly once', () => {
    for (const icon of NEWLY_HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(icon.endsWith('aria-hidden="true" />'), 'the attribute is the last one');
    }
  });

  it('keeps the error banner close button and its hidden X icon', () => {
    assert.ok(BANNER_CLOSE.includes("onClick={() => dismissBanner()}"), 'the dismiss handler stays');
    assert.ok(
      BANNER_CLOSE.includes(
        'className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(
      BANNER_CLOSE.includes('<X className="w-4 h-4" aria-hidden="true" />'),
      'the small X icon is hidden',
    );
  });

  it('keeps the form close button and its hidden X icon', () => {
    assert.ok(FORM_CLOSE.includes('onClick={closeForm}'), 'the close handler stays');
    assert.ok(
      FORM_CLOSE.includes(
        'className="p-2 rounded-lg hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(
      FORM_CLOSE.includes('<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'the large X icon is hidden',
    );
  });

  it('keeps the per-row Delete button, its title and its hidden trash icon', () => {
    assert.ok(
      DELETE.includes('onClick={(e) => handleDelete(state.userId, state.conceptId, e.currentTarget)}'),
      'Delete still passes its element for focus restoration',
    );
    assert.ok(DELETE.includes('title="Delete"'), 'Delete keeps its title');
    assert.ok(
      DELETE.includes('<Trash2 className="w-4 h-4" aria-hidden="true" />'),
      'the trash icon is hidden',
    );
    assert.ok(DELETE.includes('disabled={deleting !== null}'), 'every row disables while deleting');
    assert.ok(
      DELETE.includes('aria-busy={deleting === `${state.userId}:${state.conceptId}`}'),
      'the row busy marker stays',
    );
  });
});

describe('/admin/states: the text companions stay', () => {
  it('keeps the DB error screen and its copy', () => {
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the DB error copy stays');
    assert.ok(page.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(page.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });

  it('keeps every heading and message that carries the icon meaning', () => {
    assert.ok(
      page.includes('<h1 ref={bannerHeadingRef} tabIndex={-1} className="text-3xl font-bold text-foreground">Knowledge States</h1>'),
      'the page heading stays',
    );
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error message stays');
    assert.ok(
      page.includes('You need at least 1 learner and 1 concept to track knowledge states.'),
      'the warning banner copy stays',
    );
    assert.ok(page.includes('Saving the knowledge state…'), 'the save status copy stays');
    assert.ok(page.includes('Loading knowledge states...'), 'the loading copy stays');
    assert.ok(
      page.includes('<h3 className="text-lg font-medium text-foreground mb-2">No knowledge states yet</h3>'),
      'the empty-state heading stays',
    );
    assert.ok(page.includes('Deleting the knowledge state…'), 'the delete status copy stays');
  });

  it('keeps both labelled Add Knowledge State buttons', () => {
    const addButtons = [...page.matchAll(/Add Knowledge State\s*<\/button>/g)];
    assert.equal(addButtons.length, 2, 'both Add Knowledge State buttons stay labelled');
    assert.equal(
      count(page, /disabled=\{!canCreateState\}/g),
      1,
      'the toolbar Add button keeps its guard',
    );
  });

  it('keeps the Save submit icon, type and label', () => {
    assert.ok(SUBMIT.includes('<Save className="w-4 h-4" aria-hidden="true" />'), 'the Save icon is hidden');
    assert.ok(SUBMIT.includes('\n                      Save\n'), 'the visible label stays Save');
    assert.ok(SUBMIT.includes('disabled={saving}'), 'the submit keeps its busy guard');
    assert.ok(SUBMIT.includes('aria-busy={saving}'), 'the submit keeps its busy marker');
  });

  it('keeps the school-facing combobox copy around the filters', () => {
    assert.ok(page.includes('<label htmlFor={ids.filterLearner} className="text-sm text-muted-foreground">Learner:</label>'), 'the learner label stays');
    assert.ok(page.includes('<label htmlFor={ids.filterConcept} className="text-sm text-muted-foreground">Concept:</label>'), 'the concept label stays');
    assert.ok(page.includes('<option value="">All Learners</option>'), 'the learner empty option stays');
    assert.ok(page.includes('<option value="">All Concepts</option>'), 'the concept empty option stays');
  });
});

describe('/admin/states: the page around the icons stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 13, 'all thirteen decorative icons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 13, 'thirteen lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 5, 'the three icon-only buttons, the slider and the mastery progress bar are named');
    assert.equal(count(page, /title="Delete"/g), 1, 'Delete keeps its title');
    assert.equal(count(page, /focus-visible/g), 17, 'the seven button pairs plus the slider trio stay');
    assert.equal(count(page, /<button/g), 7, 'the seven buttons stay');
    assert.equal(count(page, /type="button"/g), 6, 'six plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /role=/g), 21, 'the table semantics, status roles, error alert and progress bar stay');
    assert.equal(count(page, /className="sr-only"/g), 3, 'the caption and the two sr-only nodes stay');
    assert.equal(count(page, /disabled=/g), 4, 'the add, save and delete guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-states-icon'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

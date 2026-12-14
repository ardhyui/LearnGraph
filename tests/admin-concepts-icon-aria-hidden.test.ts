/**
 * The fourteen decorative icons of admin → Concepts are hidden from screen
 * readers.
 *
 * `src/routes/admin/concepts.tsx` renders fourteen lucide icon usages. Nine
 * of them are decorative because the accompanying text carries the whole
 * meaning: the DB error `AlertCircle` above `Database error: …`, the header
 * `BookOpen` next to the Concepts heading, the error banner `AlertCircle`
 * next to its message, the `Plus` icons inside both labelled **Add Concept**
 * buttons, the `Save` icon inside the labelled submit button, the loading
 * `Loader2` above its copy, the empty-state `BookOpen` above the **No
 * concepts yet** heading, and the card `BookOpen` next to each concept name.
 * Without `aria-hidden` a screen reader read their names ("alert-circle",
 * "book-open", "loader-2", "plus", "save") on top of that text.
 *
 * The next four decorative usages are the two `X` icons and the per-card
 * `Edit`/`Trash2`: they live in icon-only buttons that gained an accessible
 * `aria-label` first (the pattern of PR #274) — that second shard hides
 * them and is locked in detail by
 * `tests/admin-concepts-icon-button-aria.test.ts`.
 *
 * The last usage, the `Filter` icon, was the only visual marker of the
 * still-unlabelled domain select; the third shard gave that select a real
 * `<label htmlFor>` (locked by
 * `tests/admin-concepts-domain-filter-label.test.ts`), so the icon is pure
 * decoration next to the **Domain** label and is hidden too. The icon audit
 * of the page is now closed: every usage carries `aria-hidden="true"`.
 *
 * This file locks the fourteen hidden tags: each tag with
 * `aria-hidden="true"` as its last attribute exactly once, the version
 * without the attribute gone, the text companions and button labels, the
 * file-wide attribute counts, and confirms that no data path was added.
 * Keyboard focus is locked separately by
 * `tests/admin-concepts-button-focus.test.ts` and the busy markers by
 * `tests/concept-save-status.test.ts` and
 * `tests/concept-delete-status.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'concepts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The fourteen decorative icons that carry `aria-hidden="true"`. */
const HIDDEN_ICONS = [
  '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
  '<BookOpen className="w-6 h-6 text-emerald-500" aria-hidden="true" />',
  '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
  '<Plus className="w-4 h-4" aria-hidden="true" />',
  '<Save className="w-4 h-4" aria-hidden="true" />',
  '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
  '<BookOpen className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
  '<Plus className="w-4 h-4 mr-2" aria-hidden="true" />',
  '<BookOpen className="w-6 h-6 text-white" aria-hidden="true" />',
  '<X className="w-4 h-4" aria-hidden="true" />',
  '<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<Edit className="w-4 h-4" aria-hidden="true" />',
  '<Trash2 className="w-4 h-4" aria-hidden="true" />',
  '<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />',
] as const;

/** The same fourteen tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|BookOpen|Edit|Filter|Loader2|Plus|Save|Trash2|X)\b[^>]*\/>/g;

describe('/admin/concepts: the fourteen decorative icons are hidden', () => {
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
    assert.equal(hidden.length, 14, 'the fourteen decorative icons are now hidden');
    assert.equal(unhidden.length, 0, 'the icon audit of the page is closed');
    for (const icon of HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });
});

describe('/admin/concepts: the labelled domain select stays', () => {
  it('keeps the domain select with its accessible label', () => {
    assert.ok(page.includes('id={filterSelectId}'), 'the select keeps its generated id');
    assert.ok(page.includes('value={filterDomain}'), 'the domain select stays');
    assert.ok(page.includes('All Domains'), 'the default option stays');
    assert.ok(
      page.includes('<label htmlFor={filterSelectId}'),
      'the select is labelled, so the Filter icon is pure decoration',
    );
    assert.equal(
      count(page, /aria-label=/g),
      7,
      'the four icon-only buttons plus the three slider names stay; the select is labelled by its label element',
    );
  });
});

describe('/admin/concepts: the text companions stay', () => {
  it('keeps the DB error screen and its copy', () => {
    assert.ok(page.includes('<p>Database error: {dbError.message}</p>'), 'the DB error copy stays');
    assert.ok(page.includes('if (dbError) {'), 'the DB error early return stays');
    assert.ok(page.includes('return <WorkspaceLoading />;'), 'the loading early return stays');
  });

  it('keeps every heading and message that carries the icon meaning', () => {
    assert.ok(
      page.includes('<h1 ref={bannerHeadingRef} tabIndex={-1} className="text-3xl font-bold text-foreground">Concepts</h1>'),
      'the page heading stays',
    );
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error message stays');
    assert.ok(page.includes('Loading concepts...'), 'the loading copy stays');
    assert.ok(
      page.includes('<h3 className="text-lg font-medium text-foreground mb-2">No concepts yet</h3>'),
      'the empty-state heading stays',
    );
    assert.ok(
      page.includes('<h3 className="font-semibold text-lg text-foreground">{concept.name}</h3>'),
      'the card heading stays',
    );
    assert.ok(
      page.includes("{editingConcept ? 'Update' : 'Create'}"),
      'the submit label still follows the edit mode',
    );
    assert.equal(count(page, /Add Concept/g), 3, 'the button labels and the empty-state copy stay');
  });
});

describe('/admin/concepts: the page around the icons stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 14, 'the fourteen decorative icons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 14, 'fourteen lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 7, 'the four icon-only buttons plus the three slider names stay');
    assert.equal(count(page, /focus-visible/g), 25, 'the focus pairs of the eight buttons plus the three slider trios stay');
    assert.equal(count(page, /<button/g), 8, 'the eight buttons stay');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /role=/g), 3, 'the two status roles and the error alert stay');
    assert.equal(count(page, /className="sr-only"/g), 2, 'the two sr-only lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'the id, save and delete guards stay');
    assert.equal(count(page, /title="Edit"/g), 1, 'Edit keeps its title');
    assert.equal(count(page, /title="Delete"/g), 1, 'Delete keeps its title');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-concepts-icon'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained icon hiding`);
    }
  });
});

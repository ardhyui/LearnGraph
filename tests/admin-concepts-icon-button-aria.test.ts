/**
 * The four icon-only buttons of admin → Concepts carry accessible names
 * and hide their icons (`src/routes/admin/concepts.tsx`).
 *
 * The page renders four buttons whose only child is a lucide icon: the
 * error banner close (`X`), the form close (`X`), and the per-card `Edit`
 * and `Trash2`. Until this change a screen reader announced just
 * "button": `title` attributes are not exposed reliably in every screen
 * reader / focus mode, so each button now carries an `aria-label` right
 * after `type="button"` and before `onClick` — the pattern of PR #274 on
 * `/admin/psychometrics` ("Dismiss error message") and the per-row
 * template labels of `/admin/questions`. Their four icons became purely
 * decorative and gained `aria-hidden="true"` as their last attribute.
 *
 * This file locks exactly those four additions: each button's attribute
 * order (type, aria-label, onClick, class, then title/disabled/aria-busy
 * where they already exist), each icon hidden exactly once with the
 * attribute last and the un-hidden version gone, the nine icons hidden
 * by PR #275 unchanged, the icon inventory (14 usages, 14 hidden, 0
 * visible — the `Filter` icon joined them once the domain select gained
 * its label, locked by `tests/admin-concepts-domain-filter-label.test.ts`),
 * the file-wide counts and that no data path was added. Keyboard focus is
 * locked separately by `tests/admin-concepts-button-focus.test.ts`, the
 * busy markers by `tests/concept-save-status.test.ts` and
 * `tests/concept-delete-status.test.ts`, and the PR #275 icon hiding by
 * `tests/admin-concepts-icon-aria-hidden.test.ts`.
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

/** The four icon-only buttons, anchored on their unique aria-label. */
const BANNER_CLOSE = buttonAt('aria-label="Dismiss error message"');
const FORM_CLOSE = buttonAt('aria-label="Close the form"');
const EDIT = buttonAt('aria-label={`Edit ${concept.name}`}');
const DELETE = buttonAt('aria-label={`Delete ${concept.name}`}');

/** The four icons that gained `aria-hidden="true"` this cycle. */
const NEWLY_HIDDEN_ICONS = [
  '<X className="w-4 h-4" aria-hidden="true" />',
  '<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />',
  '<Edit className="w-4 h-4" aria-hidden="true" />',
  '<Trash2 className="w-4 h-4" aria-hidden="true" />',
] as const;

/** The same four tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_ICONS = NEWLY_HIDDEN_ICONS.map((icon) => icon.replace(' aria-hidden="true"', ''));

/** Every lucide icon usage the page renders (all self-closing literals). */
const ICONS =
  /<(AlertCircle|BookOpen|Edit|Filter|Loader2|Plus|Save|Trash2|X)\b[^>]*\/>/g;

describe('/admin/concepts: the four icon-only buttons carry accessible names', () => {
  it('names each button right after type="button" and before onClick', () => {
    for (const [name, element, label] of [
      ['error banner close', BANNER_CLOSE, 'aria-label="Dismiss error message"'],
      ['form close', FORM_CLOSE, 'aria-label="Close the form"'],
      ['Edit', EDIT, 'aria-label={`Edit ${concept.name}`}'],
      ['Delete', DELETE, 'aria-label={`Delete ${concept.name}`}'],
    ] as const) {
      assert.ok(element.includes(label), `${name} carries its label`);
      const typeAt = element.indexOf('type="button"');
      const labelAt = element.indexOf(label);
      const handlerAt = element.indexOf('onClick=');
      assert.ok(typeAt > 0, `${name} is a plain button`);
      assert.ok(typeAt < labelAt, `${name} puts the label after the type`);
      assert.ok(labelAt < handlerAt, `${name} puts the label before the handler`);
    }
  });

  it('keeps the banner close exactly as PR #274 shaped it', () => {
    assert.ok(BANNER_CLOSE.includes("onClick={() => dismissBanner()}"), 'the dismiss handler stays');
    assert.ok(
      BANNER_CLOSE.includes(
        'className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.equal(BANNER_CLOSE.includes('title='), false, 'the banner close gains no title');
  });

  it('keeps the form close handler and classes', () => {
    assert.ok(FORM_CLOSE.includes('onClick={closeForm}'), 'the close handler stays');
    assert.ok(
      FORM_CLOSE.includes(
        'className="p-2 rounded-lg hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.equal(FORM_CLOSE.includes('title='), false, 'the form close gains no title');
  });

  it('keeps the Edit button wiring and its title', () => {
    assert.ok(EDIT.includes('onClick={(e) => openEditForm(concept, e.currentTarget)}'), 'Edit opens the form');
    assert.ok(
      EDIT.includes(
        'className="p-2 rounded-lg hover:bg-blue-500/10 text-blue-500 transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(EDIT.includes('title="Edit"'), 'Edit keeps its title');
    assert.equal(EDIT.includes('disabled'), false, 'no disabled on Edit');
    assert.equal(EDIT.includes('aria-busy'), false, 'no aria-busy on Edit');
  });

  it('keeps the Delete button wiring, guards and its title', () => {
    assert.ok(
      DELETE.includes('onClick={(e) => handleDelete(concept.conceptId, e.currentTarget)}'),
      'Delete still passes its element for focus restoration',
    );
    assert.ok(
      DELETE.includes(
        'className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors focus-visible:outline-2 focus-visible:outline-primary"',
      ),
      'the classes stay',
    );
    assert.ok(DELETE.includes('disabled={deleting !== null}'), 'every card disables while deleting');
    assert.ok(
      DELETE.includes('aria-busy={deleting === concept.conceptId}'),
      'only the deleted card is busy',
    );
    assert.ok(DELETE.includes('title="Delete"'), 'Delete keeps its title');
  });
});

describe('/admin/concepts: the four button icons are now hidden', () => {
  it('hides each of the four icons exactly once, with the attribute last', () => {
    for (const icon of NEWLY_HIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
      assert.equal(count(icon, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        icon.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
  });

  it('no longer renders any of the four icons without aria-hidden', () => {
    for (const icon of UNHIDDEN_ICONS) {
      assert.equal(page.split(icon).length - 1, 0, `${icon} is gone`);
    }
  });

  it('each hidden icon lives inside its named button', () => {
    assert.ok(BANNER_CLOSE.includes('<X className="w-4 h-4" aria-hidden="true" />'));
    assert.ok(FORM_CLOSE.includes('<X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'));
    assert.ok(EDIT.includes('<Edit className="w-4 h-4" aria-hidden="true" />'));
    assert.ok(DELETE.includes('<Trash2 className="w-4 h-4" aria-hidden="true" />'));
  });
});

describe('/admin/concepts: the previous shards stay locked', () => {
  it('keeps the nine icons hidden by PR #275', () => {
    const hiddenByPr275 = [
      '<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />',
      '<BookOpen className="w-6 h-6 text-emerald-500" aria-hidden="true" />',
      '<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />',
      '<Plus className="w-4 h-4" aria-hidden="true" />',
      '<Save className="w-4 h-4" aria-hidden="true" />',
      '<Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />',
      '<BookOpen className="w-8 h-8 text-muted-foreground" aria-hidden="true" />',
      '<Plus className="w-4 h-4 mr-2" aria-hidden="true" />',
      '<BookOpen className="w-6 h-6 text-white" aria-hidden="true" />',
    ];
    for (const icon of hiddenByPr275) {
      assert.equal(page.split(icon).length - 1, 1, `${icon} appears exactly once`);
    }
  });

  it('keeps the Filter icon hidden now that the domain select is labelled', () => {
    assert.equal(
      page.split('<Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />').length - 1,
      1,
    );
    assert.ok(page.includes('value={filterDomain}'), 'the domain select stays');
    assert.ok(page.includes('<label htmlFor={filterSelectId}'), 'the domain select is labelled');
  });

  it('matches the icon inventory after the change', () => {
    const icons = page.match(ICONS) ?? [];
    assert.equal(icons.length, 14, 'fourteen lucide usages are rendered');
    const hidden = icons.filter((icon) => icon.includes('aria-hidden="true"'));
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.equal(hidden.length, 14, 'the nine, the four button icons and the Filter icon are hidden');
    assert.equal(unhidden.length, 0, 'no usage stays visible');
    for (const icon of NEWLY_HIDDEN_ICONS) {
      assert.ok(hidden.includes(icon), `${icon} counts as hidden`);
    }
  });
});

describe('/admin/concepts: the page stays locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-label=/g), 7, 'the four icon-only buttons plus the three slider names stay');
    assert.equal(count(page, /aria-hidden/g), 14, 'the fourteen decorative icons are hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 14, 'fourteen lines carry the attribute');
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

  it('adds no live region, role or tabIndex beyond the existing ones', () => {
    assert.equal(count(page, /aria-live/g), 2, 'no new live region');
    assert.equal(count(page, /role=/g), 3, 'no new role beyond the error alert');
    assert.equal(count(page, /tabIndex/g), 2, 'the page heading and the form heading are focusable');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-concepts-icon-button'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('Dismiss error message'), false, `${file} gained labels`);
    }
  });
});

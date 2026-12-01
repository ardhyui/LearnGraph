/**
 * Decorative lucide icons in the sidebar are hidden from screen readers.
 *
 * `src/components/Sidebar.tsx` is rendered on every page. Five of its literal
 * icons — **Menu** on the mobile menu button, the two **Brain** brand logos,
 * **X** on the close button and **LogOut** on the sign-out button — had no
 * `aria-hidden`, so assistive technology read the icon name again next to the
 * visible label or the existing `aria-label`. This file locks those five tags
 * with `aria-hidden="true"` as their last attribute, the three icons/backdrops
 * that were already hidden, the absence of any remaining literal lucide icon
 * without `aria-hidden`, the untouched buttons/links/labels/focus trap/status
 * line, the file-wide counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SIDEBAR_FILE = join(ROOT, 'src', 'components', 'Sidebar.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const sidebar = source(SIDEBAR_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The five decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<Menu className="h-5 w-5" aria-hidden="true" />',
  '<Brain className="h-4 w-4 text-white" aria-hidden="true" />',
  '<Brain className="w-5 h-5 text-white" aria-hidden="true" />',
  '<X className="h-5 w-5" aria-hidden="true" />',
  '<LogOut className="h-3.5 w-3.5" aria-hidden="true" />',
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<Menu className="h-5 w-5" />',
  '<Brain className="h-4 w-4 text-white" />',
  '<Brain className="w-5 h-5 text-white" />',
  '<X className="h-5 w-5" />',
  '<LogOut className="h-3.5 w-3.5" />',
];

/** Icons and backdrops that were already hidden before this cycle. */
const ALREADY_HIDDEN = [
  '<ChevronRight\n                        aria-hidden="true"',
  '<Icon size={18} aria-hidden="true" />',
  'aria-hidden="true"\n          data-testid="sidebar-backdrop"',
];

/** Every literal lucide icon rendered by the sidebar (the item icon is dynamic). */
const LUCIDE_ICONS = /<(Menu|Brain|X|ChevronRight|LogOut)\b[^>]*\/>/g;

describe('Sidebar: decorative icons are hidden from screen readers', () => {
  it('hides each of the five icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(sidebar.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
  });

  it('no longer renders the five tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(sidebar.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the already-hidden icons and backdrop unchanged', () => {
    for (const fragment of ALREADY_HIDDEN) {
      assert.equal(sidebar.split(fragment).length - 1, 1, `${fragment} stays as it was`);
    }
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = sidebar.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 6, 'six literal lucide icons are rendered');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the icon classes, sizes and labels next to them', () => {
    assert.ok(sidebar.includes('aria-label="Open menu"'), 'the menu button keeps its label');
    assert.ok(sidebar.includes('aria-label="Close menu"'), 'the close button keeps its label');
    assert.ok(sidebar.includes('aria-label="Sign out"'), 'the sign-out button keeps its label');
    assert.ok(sidebar.includes('>LearnGraph</span>'), 'the mobile brand text stays');
    assert.ok(sidebar.includes('LearnGraph'), 'the drawer brand text stays');
    assert.ok(sidebar.includes('Sign out'), 'the sign-out text stays');
  });
});

describe('Sidebar: the surrounding behaviour stays locked', () => {
  it('keeps the four buttons, two links and their focus rings', () => {
    assert.equal(count(sidebar, /<button/g), 4, 'the four buttons stay');
    assert.equal(count(sidebar, /type="button"/g), 4, 'every button stays a plain button');
    assert.equal(count(sidebar, /<Link/g), 2, 'the two links stay');
    assert.equal(count(sidebar, /focus-visible/g), 12, 'six focus pairs stay');
  });

  it('keeps the focus trap and the sign-out status line', () => {
    assert.ok(sidebar.includes("drawerRef.current.querySelectorAll<HTMLElement>("), 'the focus trap stays');
    assert.ok(sidebar.includes('aria-expanded={open}'), 'the menu still reports the drawer state');
    assert.ok(sidebar.includes('aria-controls="app-sidebar"'), 'the menu still points at the drawer');
    assert.ok(sidebar.includes('disabled={signingOut}'), 'the sign-out guard stays');
    assert.ok(sidebar.includes('aria-busy={signingOut}'), 'the sign-out busy marker stays');
    assert.ok(sidebar.includes("{signingOut ? 'Signing you out…' : ''}"), 'the status copy stays');
    assert.equal(count(sidebar, /aria-busy/g), 1, 'the single sign-out marker');
    assert.equal(count(sidebar, /aria-live/g), 1, 'the sign-out status line');
  });

  it('adds no pressed state, focus handler or new attribute on the buttons', () => {
    assert.equal(count(sidebar, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(sidebar, /onFocus=/g), 0, 'no focus handler is introduced');
    assert.equal(count(sidebar, /role="button"/g), 0, 'no extra button role is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(sidebar, /aria-hidden/g), 8, 'three old plus five new aria-hidden attributes');
    assert.equal(count(sidebar, /className=\{cn\(/g), 5, 'the five cn blocks stay');
    assert.equal(count(sidebar, /className="sr-only"/g), 1, 'only the sign-out line is sr-only');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(sidebar),
      false,
      'the component adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained sidebar icons`);
    }
  });
});

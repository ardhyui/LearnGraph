/**
 * Keyboard focus is visible on the "Sign out" button in the sidebar footer
 * (`Sidebar`).
 *
 * `src/components/Sidebar.tsx` renders four buttons: the mobile menu button,
 * the drawer close button, the collapsible group headers and the footer
 * **Sign out** button. The first three and both `<Link>` elements (the brand
 * link and the navigation items) already carried `focus-visible:outline-2
 * focus-visible:outline-primary`, but the footer **Sign out** button had no
 * `:focus-visible` style at all and `src/styles.css` has no global rule, so a
 * keyboard user tabbing down the sidebar to **Sign out** saw no focus
 * indicator. This file locks the exact class string now ending with the two
 * focus classes (old classes kept and not reordered), `type="button"` as the
 * first attribute before the handler and class, the attribute order
 * `type` → `onClick` → `className` → `disabled` → `aria-busy` →
 * `aria-label`, the untouched sign-out handler, busy guard and label, the
 * `sr-only` busy line as the last child of the footer, the already-focused
 * menu/close/group-header buttons and both links, plus the file-wide counts
 * and that no server function, RPC schema or migration was added.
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

/** The footer block, from its opening tag to its closing `</div>`. */
const FOOTER_OPEN = '<div className="p-4 border-t border-sidebar-border">';
const footerStart = sidebar.indexOf(FOOTER_OPEN);
assert.ok(footerStart > 0, 'the sidebar footer is rendered');
const footerEnd = sidebar.indexOf('</div>\n      </aside>', footerStart) + '</div>'.length;
const footer = sidebar.slice(footerStart, footerEnd);

/** The Sign out button, from its opening tag to its closing `</button>`. */
const signOutLabelIdx = sidebar.indexOf('Sign out\n              </button>');
assert.ok(signOutLabelIdx > 0, 'the Sign out button is rendered');
const buttonOpen = sidebar.lastIndexOf('<button', signOutLabelIdx);
assert.ok(buttonOpen > 0, 'the Sign out button has an opening tag');
const buttonClose = sidebar.indexOf('</button>', buttonOpen) + '</button>'.length;
const BUTTON = sidebar.slice(buttonOpen, buttonClose);

/** The menu button, located through its label. */
const menuIdx = sidebar.indexOf('aria-label="Open menu"');
assert.ok(menuIdx > 0, 'the menu button is rendered');
const menuOpen = sidebar.lastIndexOf('<button', menuIdx);
const menuClose = sidebar.indexOf('</button>', menuOpen) + '</button>'.length;
const MENU = sidebar.slice(menuOpen, menuClose);

/** The close-drawer button, located through its label. */
const closeIdx = sidebar.indexOf('aria-label="Close menu"');
assert.ok(closeIdx > 0, 'the close button is rendered');
const closeOpen = sidebar.lastIndexOf('<button', closeIdx);
const closeClose = sidebar.indexOf('</button>', closeOpen) + '</button>'.length;
const CLOSE = sidebar.slice(closeOpen, closeClose);

/** The collapsible group header button, located through its expanded state. */
const headerIdx = sidebar.indexOf('aria-expanded={isOpen}');
assert.ok(headerIdx > 0, 'the group header button is rendered');
const headerOpen = sidebar.lastIndexOf('<button', headerIdx);
const headerClose = sidebar.indexOf('</button>', headerOpen) + '</button>'.length;
const HEADER = sidebar.slice(headerOpen, headerClose);

/** The brand link to the home page, from its opening tag to its `</Link>`. */
const brandStart = sidebar.indexOf('<Link');
assert.ok(brandStart > 0, 'the brand link is rendered');
const brandEnd = sidebar.indexOf('</Link>', brandStart) + '</Link>'.length;
const BRAND = sidebar.slice(brandStart, brandEnd);

/** The nav item link, from the second `<Link` to its `</Link>`. */
const navStart = sidebar.indexOf('<Link', brandEnd);
assert.ok(navStart > 0, 'the nav item link is rendered');
const navEnd = sidebar.indexOf('</Link>', navStart) + '</Link>'.length;
const NAV = sidebar.slice(navStart, navEnd);

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';
const SIGN_OUT_CLASS =
  'flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary';

describe('Sidebar: the Sign out button shows keyboard focus', () => {
  it('keeps the exact class string with the focus pair at the end', () => {
    assert.ok(BUTTON.includes(`className="${SIGN_OUT_CLASS}"`), 'the sign-out classes keep the focus pair appended');
    assert.ok(SIGN_OUT_CLASS.endsWith(FOCUS_PAIR), 'the focus classes end the class string');
    assert.equal(count(BUTTON, /focus-visible/g), 2, 'the focus pair appears exactly once');
  });

  it('keeps type="button" first, before the handler and the class', () => {
    assert.match(BUTTON, /^<button\s+type="button"/, 'type="button" is the first attribute');
    assert.ok(BUTTON.indexOf('type="button"') < BUTTON.indexOf('onClick='), 'type sits before the handler');
    assert.ok(BUTTON.indexOf('type="button"') < BUTTON.indexOf('className='), 'type sits before the class');
  });

  it('keeps the attribute order: onClick, class, disabled, aria-busy, aria-label', () => {
    assert.ok(BUTTON.includes('onClick={handleSignOut}'), 'the handler stays');
    assert.ok(
      BUTTON.indexOf('onClick=') < BUTTON.indexOf('className='),
      'the handler stays before the class',
    );
    assert.ok(
      BUTTON.indexOf('className=') < BUTTON.indexOf('disabled={signingOut}'),
      'disabled sits after className',
    );
    assert.ok(
      BUTTON.indexOf('disabled={signingOut}') < BUTTON.indexOf('aria-busy={signingOut}'),
      'aria-busy sits after disabled',
    );
    assert.ok(
      BUTTON.indexOf('aria-busy={signingOut}') < BUTTON.indexOf('aria-label="Sign out"'),
      'the existing label stays after the busy marker',
    );
  });

  it('keeps the icon and the visible label', () => {
    assert.ok(BUTTON.includes('<LogOut className="h-3.5 w-3.5" aria-hidden="true" />'), 'the icon stays');
    assert.ok(BUTTON.includes('Sign out\n              </button>'), 'the label stays');
    assert.equal(count(sidebar, /aria-label="Sign out"/g), 1, 'the Sign out label stays once');
  });
});

describe('Sidebar: the busy line and the footer stay locked', () => {
  it('keeps the sr-only polite status line as the last child of the footer', () => {
    assert.ok(
      footer.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the sign-out line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(footer.includes("{signingOut ? 'Signing you out…' : ''}"), 'the status copy stays');
    const statusStart = footer.lastIndexOf('<p role="status" aria-live="polite"');
    assert.ok(statusStart > 0, 'the sign-out line is in the footer');
    const userClose = footer.indexOf('          )}', footer.indexOf('{user && ('));
    assert.ok(userClose > 0, 'the user block is closed');
    assert.ok(userClose < statusStart, 'the status line stays outside the user block');
    const statusEnd = footer.indexOf('</p>', statusStart) + '</p>'.length;
    assert.equal(
      footer.slice(statusEnd).replace(/\s*\n\s*/g, ''),
      '</div>',
      'the status line is the last child of the footer',
    );
  });

  it('keeps the user block and the theme row of the footer', () => {
    assert.ok(footer.includes('{user && ('), 'the user block stays conditional');
    assert.ok(footer.includes('title={user.email ?? undefined}'), 'the user name keeps its title');
    assert.ok(footer.includes('<ThemeToggle />'), 'the footer keeps its theme toggle');
  });
});

describe('Sidebar: the already-focused controls stay unchanged', () => {
  it('the menu, close and group header buttons keep their focus classes', () => {
    for (const [name, button] of [
      ['menu', MENU],
      ['close', CLOSE],
      ['group header', HEADER],
    ] as const) {
      assert.ok(button.includes(FOCUS_PAIR), `${name}: the focus ring stays`);
    }
    assert.ok(BRAND.includes(`flex min-w-0 items-center gap-2 ${FOCUS_PAIR}"`), 'the brand link keeps its pair');
    assert.ok(NAV.includes(`'${FOCUS_PAIR}',`), 'the nav item link keeps its focus line');
  });

  it('adds no focus handler, pressed state or tabIndex', () => {
    assert.equal(count(sidebar, /aria-pressed/g), 0, 'no pressed toggle is introduced');
    assert.equal(count(sidebar, /tabIndex/g), 0, 'no React tabIndex is introduced');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(sidebar, /focus-visible/g), 12, 'six focus pairs: four buttons and two links');
    assert.equal(count(sidebar, /<button/g), 4, 'the four buttons stay');
    assert.equal(count(sidebar, /type="button"/g), 4, 'every button stays a plain button');
    assert.equal(count(sidebar, /type="submit"/g), 0, 'no submit button is added');
    assert.equal(count(sidebar, /aria-busy=/g), 1, 'only the sign-out button reports busy');
    assert.equal(count(sidebar, /aria-live=/g), 1, 'the sign-out status line stays the only live region');
    // One real `disabled={signingOut}` plus the `aria-disabled` substring of
    // the group header button.
    assert.equal(count(sidebar, /disabled=/g), 2, 'the guard and the aria-disabled substring stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(sidebar), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained focus styles`);
    }
  });
});

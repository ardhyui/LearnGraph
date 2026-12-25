/**
 * Admin CRUD save/delete errors are announced (`/admin/concepts`,
 * `/admin/learners`, `/admin/states`, `/admin/prerequisites`).
 *
 * Each of the four pages renders the same error banner inside an
 * `AnimatePresence`: a `<motion.div>` with the `AlertCircle` icon, the error
 * text and a close button. The banner was visible only — no `role="alert"` and
 * no live region — so a screen reader got no announcement when a save or
 * delete failed (WCAG 4.1.3). The banner now carries `role="alert"` as the
 * first attribute; the role is implicitly assertive, so nothing else is added.
 *
 * This file locks, per page: exactly one error banner whose opening tag starts
 * with `role="alert"` before `initial`, the untouched icon, error text, close
 * button (label, handler, focus classes) and animation/class attributes, the
 * file-wide counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;
const countLiteral = (text: string, needle: string) => text.split(needle).length - 1;

const PAGES = [
  { name: 'concepts', roles: 3, ariaLive: 2, motionDivs: 8 },
  { name: 'learners', roles: 19, ariaLive: 3, motionDivs: 7 },
  { name: 'states', roles: 21, ariaLive: 2, motionDivs: 8 },
  { name: 'prerequisites', roles: 18, ariaLive: 2, motionDivs: 8 },
] as const;

const pageOf = (name: string) =>
  source(join(ROOT, 'src', 'routes', 'admin', `${name}.tsx`));

/** The whole error banner, from its `<motion.div` to its closing tag. */
const bannerOf = (page: string, file: string) => {
  const marker = page.indexOf('{/* Error Message */}');
  assert.ok(marker > 0, `${file}: the error message block is rendered`);
  const open = page.indexOf('<motion.div', marker);
  assert.ok(open > marker, `${file}: the error banner is a motion.div`);
  const tagEnd = page.indexOf('>', open) + 1;
  const close = page.indexOf('</motion.div>', tagEnd) + '</motion.div>'.length;
  assert.ok(close > tagEnd, `${file}: the error banner is closed`);
  return { tag: page.slice(open, tagEnd), block: page.slice(open, close) };
};

describe('admin CRUD: each error banner is a live alert', () => {
  for (const { name } of PAGES) {
    const page = pageOf(name);
    const { tag, block } = bannerOf(page, name);

    it(`${name}: role="alert" is the first attribute, before initial`, () => {
      assert.ok(
        /^<motion\.div\s+role="alert"\s+initial=\{\{/.test(tag),
        `${name}: role="alert" leads the banner tag`,
      );
      assert.ok(
        tag.indexOf('role="alert"') < tag.indexOf('initial={{ opacity: 0, y: -10 }}'),
        `${name}: the role comes before the animation`,
      );
    });

    it(`${name}: exactly one banner carries the alert role`, () => {
      assert.equal(count(page, /role="alert"/g), 1, `${name}: one alert`);
      assert.equal(countLiteral(block, 'role="alert"'), 1, `${name}: one role in the banner`);
      assert.equal(count(page, /<motion\.div/g), PAGES.find((p) => p.name === name)!.motionDivs);
    });

    it(`${name}: the banner adds no other live-region wiring`, () => {
      assert.equal(tag.includes('aria-live'), false, `${name}: no aria-live`);
      assert.equal(tag.includes('aria-atomic'), false, `${name}: no aria-atomic`);
      assert.equal(tag.includes('aria-labelledby'), false, `${name}: no aria-labelledby`);
      assert.equal(tag.includes('aria-describedby'), false, `${name}: no aria-describedby`);
      assert.equal(tag.includes('tabIndex'), false, `${name}: no tabIndex`);
    });

    it(`${name}: the icon, text, close button and classes stay`, () => {
      assert.ok(
        block.includes('<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />'),
        `${name}: the decorative alert icon stays`,
      );
      assert.ok(block.includes('<span className="text-destructive">{error}</span>'), `${name}: the error text stays`);
      assert.ok(block.includes('aria-label="Dismiss error message"'), `${name}: the close button keeps its name`);
      assert.ok(block.includes("onClick={() => dismissBanner()}"), `${name}: the close handler stays`);
      assert.ok(
        block.includes(
          'className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"',
        ),
        `${name}: the close button keeps its focus classes`,
      );
      assert.ok(
        block.includes('initial={{ opacity: 0, y: -10 }}') &&
          block.includes('animate={{ opacity: 1, y: 0 }}') &&
          block.includes('exit={{ opacity: 0, y: -10 }}'),
        `${name}: the animation props stay`,
      );
      assert.ok(
        block.includes(
          'className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-3"',
        ),
        `${name}: the banner classes stay`,
      );
    });

    it(`${name}: the file-wide counts stay`, () => {
      const spec = PAGES.find((p) => p.name === name)!;
      assert.equal(count(page, /role=/g), spec.roles, `${name}: role count`);
      assert.equal(count(page, /aria-live/g), spec.ariaLive, `${name}: live region count`);
      assert.equal(
        count(page, /aria-label="Dismiss error message"/g),
        1,
        `${name}: one dismiss button`,
      );
    });
  }
});

describe('admin CRUD error banners: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    for (const { name } of PAGES) {
      const page = pageOf(name);
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
        false,
        `${name}: the page adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('role="alert"'), false, `${file} gained the banner role`);
    }
  });
});

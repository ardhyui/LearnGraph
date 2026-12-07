/**
 * JavaScript animations respect `prefers-reduced-motion` from one place.
 *
 * The CSS block from PR #337 shortens CSS animations, but `framer-motion`
 * drives its own animations with JavaScript, so the sidebar drawer, the graph
 * detail panel, `EtherealShadow` and every `motion.*` element kept moving for
 * learners with motion sensitivity. `src/routes/__root.tsx` now wraps the app
 * in `MotionConfig reducedMotion="user"`, which makes framer-motion follow the
 * operating-system preference globally.
 *
 * This file locks the single import, the exact wrapping tag inside
 * `<ThemeProvider>` and `<body>`, the untouched root document order and
 * `RootComponent`, and that no `useReducedMotion`, state, provider or second
 * `MotionConfig` was added anywhere in `src/`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC_DIR = join(ROOT, 'src');
const ROOT_ROUTE_FILE = join(SRC_DIR, 'routes', '__root.tsx');
const MICHI_DIR = join(SRC_DIR, 'components', 'michi');
const MIGRATIONS_FILE = join(SRC_DIR, 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(SRC_DIR, 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const root = source(ROOT_ROUTE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const MOTION_CONFIG_TAG = '<MotionConfig reducedMotion="user">{children}</MotionConfig>';

const lines = root.trimEnd().split('\n');
const indexOfLine = (needle: string) => {
  const index = lines.findIndex((line) => line.includes(needle));
  assert.ok(index >= 0, `the root document contains ${needle}`);
  return index;
};

function walkFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walkFiles(path);
    return /\.(?:ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

const otherSources = walkFiles(SRC_DIR)
  .filter((file) => file !== ROOT_ROUTE_FILE && !file.startsWith(MICHI_DIR))
  .map((file) => ({ file, text: source(file) }));
const michiSources = walkFiles(MICHI_DIR).map((file) => source(file));

describe('reduced motion: one MotionConfig at the app root', () => {
  it('imports MotionConfig once from framer-motion', () => {
    assert.ok(
      root.includes("import { MotionConfig } from 'framer-motion';"),
      'the import stays a named import',
    );
    assert.equal(count(root, /from 'framer-motion'/g), 1, 'only one framer-motion import');
    assert.equal(
      lines.filter((line) => line.includes('MotionConfig')).length,
      2,
      'one import line and one usage line',
    );
  });

  it('wraps children with reducedMotion="user" inside ThemeProvider', () => {
    assert.equal(root.includes(MOTION_CONFIG_TAG), true, 'the exact wrapping tag is rendered');
    assert.equal(count(root, /reducedMotion="user"/g), 1, 'the user preference is read once');
    assert.equal(count(root, /<MotionConfig\b/g), 1, 'a single MotionConfig opens');
    assert.equal(count(root, /<\/MotionConfig>/g), 1, 'it also closes once');
    assert.equal(count(root, /<ThemeProvider>/g), 1, 'the theme provider opens once');
    assert.equal(count(root, /<\/ThemeProvider>/g), 1, 'it also closes once');
    assert.ok(
      root.indexOf('<ThemeProvider>') < root.indexOf(MOTION_CONFIG_TAG) &&
        root.indexOf(MOTION_CONFIG_TAG) < root.indexOf('</ThemeProvider>'),
      'the motion config sits inside the theme provider',
    );
  });

  it('keeps the root document order and structure untouched', () => {
    const body = indexOfLine('<body ');
    const skipLink = indexOfLine('<SkipLink />');
    const theme = indexOfLine('<ThemeProvider>');
    const motion = indexOfLine(MOTION_CONFIG_TAG);
    const themeClose = indexOfLine('</ThemeProvider>');
    const announcer = indexOfLine('<RouteAnnouncer />');
    const scripts = indexOfLine('<Scripts />');
    assert.ok(body < skipLink, 'the skip link is still the first body child');
    assert.ok(skipLink < theme, 'the theme provider follows the skip link');
    assert.equal(motion, theme + 1, 'the motion config is the theme provider child');
    assert.equal(themeClose, motion + 1, 'the theme provider closes right after it');
    assert.ok(themeClose < announcer, 'the announcer stays after the provider');
    assert.ok(announcer < scripts, 'Scripts stays last');
    assert.equal(count(root, /<SkipLink \/>/g), 1, 'the skip link renders once');
    assert.equal(count(root, /<RouteAnnouncer \/>/g), 1, 'the announcer renders once');
    assert.equal(count(root, /<Scripts \/>/g), 1, 'Scripts renders once');
    assert.ok(root.includes('NO_FLASH_SCRIPT'), 'the no-flash script stays');
    assert.ok(root.includes('<html lang="en" suppressHydrationWarning>'), 'the html element stays');
    assert.ok(
      root.includes('<body className="min-h-screen bg-background antialiased">'),
      'the body classes stay',
    );
  });

  it('keeps RootComponent and the routes unchanged', () => {
    assert.ok(root.includes('function RootComponent() {'), 'RootComponent stays');
    assert.ok(root.includes('const { user } = Route.useRouteContext();'), 'it still reads the user');
    assert.ok(root.includes('<DBProvider key={user.id}'), 'the keyed provider stays');
    assert.ok(root.includes('seedDemoData={user.id !== \'local-japanese-owner\'}'), 'the seed flag stays');
    assert.equal(count(root, /createRootRouteWithContext<RouterContext>/g), 1, 'one root route');
    assert.equal(count(root, /PUBLIC_PATHS/g), 3, 'the public paths set and its two checks stay');
  });
});

describe('reduced motion: no per-component or duplicate wiring', () => {
  it('adds no hook, state or provider around the motion config', () => {
    assert.doesNotMatch(root, /useReducedMotion/);
    assert.doesNotMatch(root, /\buseState\b|\buseMemo\b|\buseContext\b/);
    assert.equal(count(root, /ThemeProvider/g), 4, 'import path, import name, opening and closing tags');
    assert.equal(count(root, /MotionConfig/g), 3, 'import plus opening and closing tags only');
  });

  it('keeps MotionConfig and useReducedMotion out of every other module', () => {
    for (const { file, text } of otherSources) {
      assert.equal(text.includes('MotionConfig'), false, `${file} gained a motion config`);
      assert.equal(text.includes('useReducedMotion'), false, `${file} gained a reduced-motion hook`);
    }
    for (const text of michiSources) {
      assert.equal(text.includes('MotionConfig'), false, 'the Michi contract stays untouched');
      assert.equal(text.includes('useReducedMotion'), false, 'the Michi contract stays untouched');
    }
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas/.test(root), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('MotionConfig'), false, `${file} gained a motion config`);
      assert.equal(other.includes('reducedMotion'), false, `${file} gained reduced-motion wiring`);
    }
  });
});

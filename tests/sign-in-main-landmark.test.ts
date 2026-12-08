/**
 * `/sign-in` is a `<main>` landmark (`src/routes/sign-in.tsx`).
 *
 * `SkipLink` (`src/components/SkipLink.tsx`) moves focus with
 * `document.querySelector('main')`, and every route rendered a `<main>` except
 * `/sign-in` — the only page reachable without an account. There the first Tab
 * stop ("Skip to content") found no target and the sign-in card was outside any
 * landmark. The card is now `<main>` while its outer wrapper stays `<div>`.
 *
 * This file locks the single `<main>` with its exact class, the unchanged outer
 * wrapper and every piece of the card (heading, form, three labelled inputs,
 * submit + mode toggle, both links, error alert, busy status), that `SkipLink`
 * still targets `main` and is rendered once from the root, the file-wide
 * counts, and that no server function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'sign-in.tsx');
const ROOT_FILE = join(ROOT, 'src', 'routes', '__root.tsx');
const SKIP_LINK_FILE = join(ROOT, 'src', 'components', 'SkipLink.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const CARD_CLASS = 'w-full max-w-sm glass-card p-8';
const OUTER_OPEN = '<div className="min-h-screen flex items-center justify-center bg-background px-4">';

const mainOpen = page.indexOf('<main');
const mainClose = page.indexOf('</main>');
const outerStart = page.indexOf(OUTER_OPEN);
const outerEnd = page.lastIndexOf('</div>');

/** The whole `<main>` element, from its opening to its closing tag. */
const MAIN = page.slice(mainOpen, mainClose + '</main>'.length);

describe('/sign-in: the card is the page main landmark', () => {
  it('renders exactly one <main> with the unchanged card class', () => {
    assert.equal(count(page, /<main/g), 1, 'one main landmark');
    assert.equal(count(page, /<\/main>/g), 1, 'the main landmark closes once');
    assert.equal(count(page, /<div/g), 7, 'the surrounding divs are unchanged');
    assert.equal(count(page, /<\/div>/g), 7, 'the div closings are unchanged');
    assert.ok(page.includes(`<main className="${CARD_CLASS}">`), 'the card keeps its exact classes as main');
    assert.equal(count(page, /glass-card/g), 1, 'the card class is used once');
  });

  it('sits directly inside the unchanged outer wrapper', () => {
    assert.ok(outerStart >= 0, 'the outer wrapper is present');
    assert.ok(mainOpen > outerStart, 'the main comes after the outer wrapper opens');
    assert.ok(outerEnd > mainClose, 'the outer wrapper closes after main');
    assert.equal(
      page.slice(outerStart + OUTER_OPEN.length, mainOpen).trim(),
      '',
      'the main is the first child of the outer wrapper',
    );
    assert.ok(
      page.slice(mainClose + '</main>'.length, outerEnd).trim() === '',
      'main is the only child before the outer wrapper closes',
    );
  });

  it('keeps the heading, form and both visible states inside main', () => {
    assert.ok(MAIN.includes('<h1 className="text-xl font-semibold">LearnGraph</h1>'), 'the heading stays inside main');
    assert.ok(MAIN.includes('<form onSubmit={onSubmit} className="space-y-4" noValidate>'), 'the form stays inside main');
    assert.ok(MAIN.includes("mode === 'sign-in' ? 'Sign in to your workspace' : 'Create your account'"), 'the subtitle stays');
  });

  it('keeps the three labelled inputs and both buttons inside main', () => {
    assert.equal(count(MAIN, /<input/g), 3, 'three inputs stay inside main');
    for (const id of ['name', 'email', 'password']) {
      assert.ok(MAIN.includes(`htmlFor="${id}"`), `the ${id} label stays bound`);
      assert.ok(MAIN.includes(`id="${id}"`), `the ${id} input keeps its id`);
    }
    assert.equal(count(MAIN, /<button/g), 2, 'the submit and toggle stay inside main');
    assert.ok(MAIN.includes('type="submit"'), 'the submit button stays');
    assert.ok(MAIN.includes('type="button"'), 'the mode toggle stays a plain button');
    assert.ok(MAIN.includes('disabled={pending}'), 'the submit stays guarded');
    assert.ok(MAIN.includes('aria-busy={pending}'), 'the submit keeps its busy marker');
    assert.ok(MAIN.includes("mode === 'sign-in' ? 'Sign in' : 'Create account'"), 'the submit label stays');
  });

  it('keeps the error alert, busy status, mode toggle copy and both links inside main', () => {
    assert.ok(MAIN.includes('<p role="alert" id="sign-in-error" className="form-error">'), 'the error alert stays');
    assert.ok(MAIN.includes('<p role="status" aria-live="polite" className="sr-only">'), 'the busy status stays');
    assert.ok(
      MAIN.includes("{pending ? (mode === 'sign-in' ? 'Signing in…' : 'Creating account…') : ''}"),
      'the busy copy stays',
    );
    assert.ok(MAIN.includes('onClick={() => {'), 'the toggle keeps its handler');
    assert.ok(MAIN.includes('setMode(mode === \'sign-in\' ? \'sign-up\' : \'sign-in\');'), 'the toggle keeps switching mode');
    assert.ok(MAIN.includes('<Link to="/forgot-password"'), 'the forgot-password link stays');
    assert.ok(MAIN.includes('<Link to="/privacy"'), 'the privacy link stays');
    assert.equal(count(MAIN, /<Link/g), 2, 'both links stay inside main');
  });

  it('adds no new landmark attribute, tab stop or state', () => {
    const opening = page.slice(mainOpen, page.indexOf('>', mainOpen) + 1);
    assert.equal(opening.includes('tabIndex'), false, 'the skip link supplies tabindex at runtime');
    assert.equal(opening.includes('aria-'), false, 'no landmark label is added');
    assert.equal(opening.includes('id='), false, 'no id is added to main');
  });
});

describe('/sign-in: Skip to content still reaches the landmark', () => {
  it('SkipLink keeps targeting main and is rendered once from the root', () => {
    const skip = source(SKIP_LINK_FILE);
    assert.ok(skip.includes("document.querySelector('main')"), 'the skip link still finds main');
    assert.ok(skip.includes('href="#main"'), 'the skip link still points at #main');
    const root = source(ROOT_FILE);
    assert.equal(count(root, /<SkipLink \/>/g), 1, 'the root renders SkipLink once');
    assert.ok(root.includes("import { SkipLink } from '@/components/SkipLink';"), 'the root imports SkipLink');
    assert.ok(root.indexOf('<SkipLink />') < root.indexOf('<RouteAnnouncer'), 'the skip link stays the first control');
  });
});

describe('/sign-in: the file-wide contract', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /<main/g), 1, 'one main landmark');
    assert.equal(count(page, /<\/main>/g), 1, 'one main closing');
    assert.equal(count(page, /<div/g), 7, 'seven divs remain');
    assert.equal(count(page, /<\/div>/g), 7, 'seven div closings remain');
    assert.equal(count(page, /focus-visible/g), 8, 'the focus styles are unchanged');
    assert.equal(count(page, /<button/g), 2, 'two buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /type="button"/g), 1, 'one plain button');
    assert.equal(count(page, /aria-busy/g), 1, 'one busy marker');
    assert.equal(count(page, /aria-live/g), 1, 'one live region');
    assert.equal(count(page, /role=/g), 2, 'the alert and status roles');
    assert.equal(count(page, /disabled=/g), 1, 'one guarded control');
    assert.equal(count(page, /className="sr-only"/g), 1, 'one hidden status');
    assert.equal(count(page, /<Link/g), 2, 'two router links');
    assert.equal(count(page, /<input/g), 3, 'three inputs');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('sign-in-main'), false, `${file} gained the landmark`);
      assert.equal(source(file).includes('glass-card'), false, `${file} gained the card class`);
    }
  });
});

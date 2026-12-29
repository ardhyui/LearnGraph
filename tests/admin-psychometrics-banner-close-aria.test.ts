/**
 * The two icon-only banner-close buttons of admin → Psychometrics carry an
 * accessible name.
 *
 * `src/routes/admin/psychometrics.tsx` renders one close button per banner
 * (error and success). Both contained only a lucide `X` icon with no text,
 * so a screen reader announced them as a bare "button" with no name. This
 * cycle adds `aria-label="Dismiss error message"` /
 * `aria-label="Dismiss success message"` right after `type="button"` and
 * hides the now-redundant icons with `aria-hidden="true"` as their last
 * attribute, completing the icon audit of PR #273: all fifteen lucide icons
 * of the page are now hidden from assistive technology.
 *
 * This file locks exactly those four additions: each button keeps
 * `type="button"` first, then its exact `aria-label`, then its handler,
 * then its exact class string with the focus pair; each `X` icon carries
 * `aria-hidden="true"` exactly once as the last attribute and the version
 * without it is gone; both banners keep their `AnimatePresence`/
 * `motion.div` wrappers, icons and message text; the file-wide attribute
 * counts stay; and no data path was added. Keyboard focus stays locked by
 * `tests/admin-psychometrics-button-focus.test.ts`, the other decorative
 * icons by `tests/admin-psychometrics-icon-aria-hidden.test.ts`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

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

const BANNER = buttonAt("onClick={() => dismissBanner('error')}");
const SUCCESS = buttonAt("onClick={() => dismissBanner('success')}");

const HIDDEN_X = '<X className="w-4 h-4" aria-hidden="true" />';

/** The two close buttons with their exact label, handler and class string. */
const BUTTONS: Array<{ name: string; element: string; label: string; handler: string; className: string }> = [
  {
    name: 'error banner close',
    element: BANNER,
    label: 'aria-label="Dismiss error message"',
    handler: "onClick={() => dismissBanner('error')}",
    className: `ml-auto text-destructive/70 hover:text-destructive ${FOCUS_PAIR}`,
  },
  {
    name: 'success banner close',
    element: SUCCESS,
    label: 'aria-label="Dismiss success message"',
    handler: "onClick={() => dismissBanner('success')}",
    className: `ml-auto text-emerald-500/70 hover:text-emerald-500 ${FOCUS_PAIR}`,
  },
];

describe('/admin/psychometrics: the banner-close buttons carry an accessible name', () => {
  it('each button declares type, aria-label, handler and class in order', () => {
    for (const { name, element, label, handler, className } of BUTTONS) {
      const typeAt = element.indexOf('type="button"');
      const labelAt = element.indexOf(label);
      const handlerAt = element.indexOf(handler);
      const classAt = element.indexOf(`className="${className}"`);
      assert.ok(typeAt >= 0, `${name} keeps type="button"`);
      assert.ok(labelAt > typeAt, `${name} puts its aria-label right after the type`);
      assert.ok(handlerAt > labelAt, `${name} puts its handler after the aria-label`);
      assert.ok(classAt > handlerAt, `${name} puts its class after the handler`);
      assert.match(element, /^<button\s+type="button"/, `${name} still starts with its type`);
      assert.equal(element.split(label).length - 1, 1, `${name} carries its aria-label exactly once`);
    }
  });

  it('each button keeps its exact class string with the focus pair at the end', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('hides each X icon exactly once, with the attribute last', () => {
    for (const { name, element } of BUTTONS) {
      assert.equal(element.split(HIDDEN_X).length - 1, 1, `${name} hides its X icon exactly once`);
      assert.equal(count(HIDDEN_X, /aria-hidden/g), 1, 'the tag carries the attribute exactly once');
      assert.ok(
        HIDDEN_X.endsWith('aria-hidden="true" />'),
        'the attribute is the last one before the self-closing bracket',
      );
    }
    assert.equal(count(page, /<X className="w-4 h-4" aria-hidden/g), 2, 'both banner-close icons are hidden');
  });

  it('no longer renders the X icons without aria-hidden', () => {
    assert.equal(
      page.split('<X className="w-4 h-4" />').length - 1,
      0,
      'the unhidden X icon is gone from the whole page',
    );
  });

  it('keeps the two close-button names alongside the score slider name', () => {
    assert.equal(count(page, /aria-label=/g), 4, 'the two close buttons, the slider and the score progressbar are named');
    for (const { label } of BUTTONS) {
      assert.equal(page.split(label).length - 1, 1, `${label} appears exactly once`);
    }
  });
});

describe('/admin/psychometrics: both banners keep their structure and text', () => {
  it('keeps the error banner with its icon, message and animations', () => {
    assert.ok(page.includes('{error && ('), 'the error banner still renders conditionally');
    assert.ok(page.includes('<AnimatePresence>'), 'the AnimatePresence wrapper stays');
    assert.ok(
      page.includes('<AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />'),
      'the error banner icon stays hidden',
    );
    assert.ok(page.includes('<span className="text-destructive">{error}</span>'), 'the error message stays');
    assert.ok(
      page.includes('className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-3"'),
      'the error banner classes stay',
    );
  });

  it('keeps the success banner with its icon, message and animations', () => {
    assert.ok(page.includes('{success && ('), 'the success banner still renders conditionally');
    assert.ok(
      page.includes('<CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />'),
      'the success banner icon stays hidden',
    );
    assert.ok(
      page.includes('<span className="text-emerald-600 dark:text-emerald-400">{success}</span>'),
      'the success message stays',
    );
    assert.ok(
      page.includes('className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3"'),
      'the success banner classes stay',
    );
  });

  it('keeps the exit animations of both banners', () => {
    assert.equal(count(page, /exit=\{\{ opacity: 0, y: -10 \}\}/g), 2, 'both banners keep their exit animation');
    assert.equal(count(page, /initial=\{\{ opacity: 0, y: -10 \}\}/g), 2, 'both banners keep their entrance');
  });

  it('keeps the banner state and its two sources', () => {
    assert.ok(page.includes("const [error, setError] = useState('')"), 'the error state stays');
    assert.ok(page.includes("const [success, setSuccess] = useState('')"), 'the success state stays');
    assert.ok(page.includes('setError(err instanceof Error ? err.message'), 'setError keeps its catch usage');
    assert.ok(page.includes('setSuccess('), 'setSuccess keeps its usage');
  });
});

describe('/admin/psychometrics: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 15, 'every lucide icon of the page is now hidden');
    const ariaHiddenLines = page.split('\n').filter((line) => line.includes('aria-hidden')).length;
    assert.equal(ariaHiddenLines, 15, 'fifteen lines carry the attribute');
    assert.equal(count(page, /aria-label=/g), 4, 'the two close buttons, the score slider and the score progressbar carry their names');
    assert.equal(count(page, /aria-expanded/g), 1, 'only the accordion header is expandable');
    assert.equal(count(page, /focus-visible/g), 13, 'the focus pairs of the five buttons and the slider stay');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all five are plain buttons');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /role=/g), 4, 'the status, error-alert, success-status and progressbar roles stay');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
    assert.equal(count(page, /aria-controls/g), 1, 'the category header controls its panel');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        source(file).includes('admin-psychometrics-banner-close'),
        false,
        `${file} gained page attributes`,
      );
      assert.equal(source(file).includes('Dismiss error message'), false, `${file} gained button names`);
    }
  });
});

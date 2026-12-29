/**
 * Keyboard focus is visible on all five buttons of admin → Psychometrics
 * (`src/routes/admin/psychometrics.tsx`).
 *
 * The page renders five buttons: the error banner close, the success banner
 * close, **Compute Profiles**, **Save Scores** and the domain category header.
 * None of them had a `:focus-visible` style, while `src/styles.css` has no
 * global rule, so a keyboard user tabbing through the page saw no focus
 * indicator. None of them had a `type` either, which would make them submit
 * buttons if they ever moved inside a form. This file locks `type="button"`
 * first on all five, the exact class string with the two focus classes appended
 * at the end, each handler, icon and label, the existing
 * `disabled`/`aria-busy` wiring and the file-wide counts. The category header
 * carries the `aria-expanded` added by the accordion-a11y cycle (locked in
 * detail by `tests/admin-psychometrics-accordion-a11y.test.ts`) and still no
 * `aria-controls`. The banner-close buttons also carry the `aria-label` and
 * hidden `X` icons of the banner-close-aria cycle (locked in detail by
 * `tests/admin-psychometrics-banner-close-aria.test.ts`). No server function,
 * RPC schema or migration is added.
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
const COMPUTE = buttonAt('onClick={handleComputeProfiles}');
const SAVE = buttonAt('onClick={handleSaveScores}');
const CATEGORY = buttonAt('onClick={() => toggleCategory(category)}');

/** The five buttons with their exact class string and first-attribute type. */
const BUTTONS: Array<{ name: string; element: string; className: string }> = [
  {
    name: 'error banner close',
    element: BANNER,
    className: `ml-auto text-destructive/70 hover:text-destructive ${FOCUS_PAIR}`,
  },
  {
    name: 'success banner close',
    element: SUCCESS,
    className: `ml-auto text-emerald-500/70 hover:text-emerald-500 ${FOCUS_PAIR}`,
  },
  {
    name: 'Compute Profiles',
    element: COMPUTE,
    className: `btn btn-secondary flex items-center gap-2 disabled:opacity-50 ${FOCUS_PAIR}`,
  },
  {
    name: 'Save Scores',
    element: SAVE,
    className: `btn btn-success flex items-center gap-2 disabled:opacity-50 ${FOCUS_PAIR}`,
  },
  {
    name: 'category header',
    element: CATEGORY,
    className: `w-full px-6 py-4 flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition-colors ${FOCUS_PAIR}`,
  },
];

describe('/admin/psychometrics: every button shows keyboard focus', () => {
  it('each button carries its exact class string with the focus pair at the end', () => {
    for (const { name, element, className } of BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
    }
  });

  it('each button carries the focus pair exactly once', () => {
    for (const { name, element } of BUTTONS) {
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each button declares type="button" as the first attribute', () => {
    for (const { name, element } of BUTTONS) {
      assert.match(element, /^<button\s+type="button"/, `${name} starts with type="button"`);
    }
  });

  it('keeps type before the handler and the class string', () => {
    for (const { name, element } of BUTTONS) {
      const typeAt = element.indexOf('type="button"');
      assert.ok(typeAt > 0, `${name} declares its type`);
      assert.ok(typeAt < element.indexOf('onClick='), `${name} puts type before its handler`);
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
    }
  });
});

describe('/admin/psychometrics: the buttons keep their behaviour', () => {
  it('both banner closes still clear their message', () => {
    assert.ok(BANNER.includes("onClick={() => dismissBanner('error')}"), 'the error dismiss handler stays');
    assert.ok(BANNER.includes('<X className="w-4 h-4" aria-hidden="true" />'), 'the error X icon stays hidden');
    assert.ok(SUCCESS.includes("onClick={() => dismissBanner('success')}"), 'the success dismiss handler stays');
    assert.ok(SUCCESS.includes('<X className="w-4 h-4" aria-hidden="true" />'), 'the success X icon stays hidden');
  });

  it('Compute Profiles keeps its guard, busy marker, icon and label', () => {
    assert.ok(COMPUTE.includes('onClick={handleComputeProfiles}'), 'the compute handler stays');
    assert.ok(COMPUTE.includes('disabled={saving || !hasScores}'), 'the compute guard stays');
    assert.ok(COMPUTE.includes('aria-busy={computing}'), 'the compute busy marker keeps computing');
    assert.ok(
      COMPUTE.indexOf('onClick=') < COMPUTE.indexOf('disabled={saving || !hasScores}') &&
        COMPUTE.indexOf('disabled={saving || !hasScores}') < COMPUTE.indexOf('aria-busy={computing}'),
      'onClick, disabled and aria-busy stay in order',
    );
    assert.ok(
      COMPUTE.includes("<RefreshCw className={cn('w-4 h-4', saving && 'animate-spin')} aria-hidden=\"true\" />"),
      'the spinning RefreshCw icon stays',
    );
    assert.ok(COMPUTE.includes('Compute Profiles'), 'the Compute Profiles label stays');
  });

  it('Save Scores keeps its guard, busy marker, icon and label', () => {
    assert.ok(SAVE.includes('onClick={handleSaveScores}'), 'the save handler stays');
    assert.ok(
      SAVE.includes('disabled={saving || Object.keys(editedScores).length === 0}'),
      'the save guard stays',
    );
    assert.ok(SAVE.includes('aria-busy={savingScores}'), 'the save busy marker keeps savingScores');
    assert.ok(
      SAVE.indexOf('onClick=') < SAVE.indexOf('disabled={saving || Object.keys(editedScores).length === 0}') &&
        SAVE.indexOf('disabled={saving || Object.keys(editedScores).length === 0}') <
          SAVE.indexOf('aria-busy={savingScores}'),
      'onClick, disabled and aria-busy stay in order',
    );
    assert.ok(SAVE.includes('<Save className="w-4 h-4" aria-hidden="true" />'), 'the Save icon stays');
    assert.ok(SAVE.includes('Save Scores'), 'the Save Scores label stays');
  });

  it('the category header keeps its toggle and both chevrons', () => {
    assert.ok(CATEGORY.includes('onClick={() => toggleCategory(category)}'), 'the toggle handler stays');
    assert.ok(
      CATEGORY.includes('<ChevronDown className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'ChevronDown stays hidden',
    );
    assert.ok(
      CATEGORY.includes('<ChevronRight className="w-5 h-5 text-muted-foreground" aria-hidden="true" />'),
      'ChevronRight stays hidden',
    );
    assert.ok(CATEGORY.includes('{category}'), 'the category name stays');
    assert.ok(CATEGORY.includes('({domains.length} domains)'), 'the domain count stays');
    assert.equal(
      CATEGORY.includes('aria-expanded={expandedCategories.has(category)}'),
      true,
      'the accordion cycle keeps its aria-expanded on the header',
    );
    assert.equal(
      CATEGORY.includes('aria-controls={expandedCategories.has(category) ? `psychometrics-category-${index}` : undefined}'),
      true,
      'the accordion header points at its expanded panel',
    );
  });
});

describe('/admin/psychometrics: the page structure stays', () => {
  it('keeps the status line, score progress and handlers', () => {
    assert.ok(
      page.includes("{computing ? 'Computing profiles…' : savingScores ? 'Saving scores…' : psychometricData && !error ? `${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains scored` : ''}"),
      'the computing/saving status line stays',
    );
    assert.ok(page.includes('Scores: {psychometricData.scoreCount} / {psychometricData.totalDomains} domains'), 'the Score Progress copy stays');
    assert.ok(page.includes('const hasScores = Object.keys(editedScores).length > 0;'), 'hasScores stays');
    assert.ok(page.includes('async function handleComputeProfiles() {'), 'handleComputeProfiles stays');
    assert.ok(page.includes('async function handleSaveScores() {'), 'handleSaveScores stays');
    assert.ok(page.includes('function toggleCategory(category: string) {'), 'toggleCategory stays');
    assert.ok(page.includes('const [expandedCategories, setExpandedCategories]'), 'expandedCategories stays');
    assert.ok(page.includes('type="range"'), 'the score sliders stay');
  });
});

describe('/admin/psychometrics: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 13, 'a focus pair on each of the five buttons plus the slider trio');
    assert.equal(count(page, /<button/g), 5, 'the five buttons stay');
    assert.equal(count(page, /type="button"/g), 5, 'all five are plain buttons');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-expanded/g), 1, 'the category header keeps its single aria-expanded');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /role=/g), 4, 'the status, error-alert, success-status and progressbar roles stay');
    assert.equal(count(page, /className="sr-only"/g), 1, 'the single sr-only node stays');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
    assert.equal(count(page, /aria-label=/g), 4, 'the two banner-close buttons, the score slider and the score progressbar are named');
    assert.equal(count(page, /aria-controls/g), 1, 'the category header controls its panel');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

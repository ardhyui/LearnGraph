/**
 * The toolbar learner select of `/admin/psychometrics` is wired to its
 * visible label (`src/routes/admin/psychometrics.tsx`).
 *
 * The learner selection toolbar renders one label/select pair — the
 * **Select Learner:** label and the learner `<select>` — that until this
 * cycle only relied on being siblings: the label had no `htmlFor` and the
 * select had no `id`, so a screen reader announced a nameless "combo box"
 * and clicking the visible label did not focus the select (WCAG 1.3.1/
 * 4.1.2).
 *
 * The pair is now wired through one generated id:
 *
 * - `const learnerSelectId = useId();` lives right after the last state
 *   declaration (`editedScores`), before `const fetchPsychometricData`
 *   (the pattern of the `filterSelectId` in `admin/concepts.tsx`, PR #299),
 * - the label gains `htmlFor={learnerSelectId}` as its first attribute
 *   before `className`,
 * - the select gains `id={learnerSelectId}` as its first attribute before
 *   `value`.
 *
 * The `User` icon box in front of the label (already `aria-hidden`, PR
 * #273), the **Save Scores** domain slider (named via `aria-label`, PR
 * #302), the select behaviour (`value`/`onChange`/`className`/options and
 * `learners.map`), the visible label copy, the banners, the category
 * accordion headers, the buttons, the card structure and the absent new
 * data path stay untouched.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'psychometrics.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The whole `<select …>…</select>` element of the learner picker. */
const selectOf = () => {
  const binding = 'value={selectedUserId}';
  assert.equal(page.split(binding).length - 1, 1, 'the learner select binding appears once');
  const open = page.lastIndexOf('<select', page.indexOf(binding));
  assert.ok(open >= 0, 'the learner select has an opening tag');
  const close = page.indexOf('</select>', open);
  assert.ok(close > open, 'the learner select is closed');
  return page.slice(open, close + '</select>'.length);
};

describe('/admin/psychometrics: the toolbar learner select is named by its visible label', () => {
  it('wires the visible label to the select through the same generated id', () => {
    const label = '<label htmlFor={learnerSelectId} className="text-sm font-medium text-foreground">Select Learner:</label>';
    assert.equal(page.split(label).length - 1, 1, 'the label carries htmlFor={learnerSelectId} first');
    const select = selectOf();
    assert.ok(
      /^<select\s+id=\{learnerSelectId\}/.test(select),
      'the select carries id={learnerSelectId} as its first attribute',
    );
    assert.equal(count(select, /id=\{learnerSelectId\}/g), 1, 'the select has exactly one generated id');
  });

  it('keeps the visible label copy and the decorative icon box', () => {
    assert.equal(
      page.split('Select Learner:</label>').length - 1,
      1,
      'the Select Learner: copy stays',
    );
    assert.ok(
      page.includes('<User className="w-5 h-5 text-blue-500" aria-hidden="true" />'),
      'the User icon stays hidden from the accessible tree',
    );
    assert.ok(
      page.includes('<div className="p-2 rounded-lg bg-blue-500/10">'),
      'the icon box keeps its styling',
    );
  });

  it('declares the id right after the last state declaration', () => {
    assert.ok(
      page.includes("import { useState, useEffect, useCallback, useId, useRef } from 'react';"),
      'useId is imported once from react',
    );
    assert.equal(count(page, /from 'react'/g), 1, 'there is a single react import');
    assert.equal(
      page.split('const learnerSelectId = useId();').length - 1,
      1,
      'learnerSelectId is declared exactly once',
    );
    const callAt = page.indexOf('const learnerSelectId = useId();');
    const lastStateAt = page.indexOf('const [editedScores, setEditedScores] = useState<Record<string, number>>({});');
    const handlerAt = page.indexOf('const fetchPsychometricData');
    assert.ok(lastStateAt >= 0 && callAt > lastStateAt, 'the id follows the last state declaration');
    assert.ok(handlerAt > callAt, 'the id comes before fetchPsychometricData');
  });
});

describe('/admin/psychometrics: learner select behaviour stays locked', () => {
  it('keeps the select core', () => {
    const select = selectOf();
    assert.ok(select.includes('value={selectedUserId}'), 'the value binding stays');
    assert.ok(
      select.includes('onChange={(e) => setSelectedUserId(e.target.value)}'),
      'the change handler stays',
    );
    assert.ok(select.includes('className="form-input flex-1 max-w-md"'), 'the styling stays');
    assert.ok(select.includes('<option value="">Choose a learner...</option>'), 'the placeholder option stays');
    assert.ok(select.includes('learners.map((l) => ('), 'the options still list every learner');
    assert.ok(
      select.includes('<option key={l.userId} value={l.userId}>'),
      'the option markup stays',
    );
    assert.ok(select.includes('{l.name || l.userId}'), 'the option text stays');
  });

  it('does not replace the visible label with aria-label or aria-labelledby', () => {
    const select = selectOf();
    assert.equal(select.includes('aria-label='), false, 'the select gains no aria-label');
    assert.equal(select.includes('aria-labelledby='), false, 'the select gains no aria-labelledby');
    assert.equal(select.includes('role='), false, 'the select gains no role');
    assert.equal(select.includes('name='), false, 'the select gains no name');
    assert.equal(select.includes('tabIndex'), false, 'the select gains no tab order change');
  });

  it('leaves the Save Scores domain slider untouched', () => {
    const sliderName = 'aria-label={`${getDomainName(domain)} score`}';
    assert.equal(page.split(sliderName).length - 1, 1, 'the slider keeps its aria-label name');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    const open = page.indexOf('<input');
    const end = page.indexOf('/>', open);
    const slider = page.slice(open, end + 2);
    assert.equal(slider.includes('htmlFor='), false, 'the slider gains no htmlFor');
    assert.equal(slider.includes(' id='), false, 'the slider gains no id');
  });
});

describe('/admin/psychometrics: file-wide counts and no new data path', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /htmlFor=/g), 1, 'one label points at its field');
    assert.equal(count(page, / id=/g), 4, 'the learner select, the score panel and the two metadata paragraphs each carry an id');
    assert.equal(count(page, /useId/g), 2, 'one import plus one useId call');
    assert.equal(count(page, /useId\(\)/g), 1, 'the single useId call stays');
    assert.equal(count(page, /<label/g), 1, 'the single label stays');
    assert.equal(count(page, /<select/g), 1, 'the single select stays');
    assert.equal(count(page, /<input/g), 1, 'the single slider input stays');
    assert.equal(count(page, /type="range"/g), 1, 'the single slider stays');
    assert.equal(count(page, /type="button"/g), 5, 'five plain buttons stay');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy/g), 2, 'the compute and save busy markers stay');
    assert.equal(count(page, /aria-live/g), 1, 'the single polite status line stays');
    assert.equal(count(page, /disabled=/g), 2, 'both score buttons keep their guards');
    assert.equal(count(page, /aria-label=/g), 4, 'the two banner closes, the slider and the score progressbar stay named');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(
        readFileSync(file, 'utf8').includes('learnerSelectId'),
        false,
        `${file} gained learner select ids`,
      );
    }
  });
});

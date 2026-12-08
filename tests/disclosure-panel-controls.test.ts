/**
 * Open disclosure buttons name the panel they control.
 *
 * Three learner-visible disclosures already announced whether they were open
 * (`aria-expanded`) but never told assistive technology which element the
 * state described: the profile category accordion in `src/routes/profile.tsx`
 * and the subject editors opened from `LearningOverview.tsx` and
 * `StudyToday.tsx`. A screen-reader user heard "expanded" without being able
 * to jump to the revealed content.
 *
 * This cycle adds `aria-controls` on each toggle only while its panel is
 * rendered (the panels are conditional, so an id must not point at a missing
 * element), gives the category panel and the `FocusEditor` form those ids, and
 * adds an optional `panelId` prop to `FocusEditor`. Handlers, labels,
 * `aria-expanded`, focus return, classes and copy are untouched, and no data
 * path or state is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PROFILE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const OVERVIEW_FILE = join(ROOT, 'src', 'components', 'LearningOverview.tsx');
const TODAY_FILE = join(ROOT, 'src', 'components', 'StudyToday.tsx');
const EDITOR_FILE = join(ROOT, 'src', 'components', 'FocusEditor.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const profile = source(PROFILE_FILE);
const overview = source(OVERVIEW_FILE);
const today = source(TODAY_FILE);
const editor = source(EDITOR_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (text: string, anchor: string) => {
  assert.equal(text.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = text.indexOf(anchor);
  const open = text.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = text.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return text.slice(open, close + '</button>'.length);
};

const CATEGORY_ANCHOR = 'onClick={() => toggleCategory(category.id)}';
const CATEGORY = buttonAt(profile, CATEGORY_ANCHOR);
const CATEGORY_CONTROLS = 'aria-controls={isExpanded ? `profile-category-panel-${category.id}` : undefined}';
const CATEGORY_PANEL = '<div id={`profile-category-panel-${category.id}`} className="px-5 pb-5 space-y-3">';

const OVERVIEW_ANCHOR = 'onClick={() => (editing ? closeEditor() : setEditing(true))}';
const OVERVIEW = buttonAt(overview, OVERVIEW_ANCHOR);
const OVERVIEW_CONTROLS = "aria-controls={editing ? 'my-learning-focus-editor' : undefined}";

const TODAY_ANCHOR = 'onClick={() => (editingFocus ? closeFocusEditor() : setEditingFocus(true))}';
const TODAY = buttonAt(today, TODAY_ANCHOR);
const TODAY_CONTROLS = "aria-controls={editingFocus ? 'study-today-focus-editor' : undefined}";

describe('profile category accordion: the toggle controls its panel', () => {
  it('puts the conditional aria-controls right after aria-expanded', () => {
    assert.equal(CATEGORY.split(CATEGORY_CONTROLS).length - 1, 1, 'aria-controls appears exactly once');
    const handlerAt = CATEGORY.indexOf(CATEGORY_ANCHOR);
    const expandedAt = CATEGORY.indexOf('aria-expanded={isExpanded}');
    const controlsAt = CATEGORY.indexOf(CATEGORY_CONTROLS);
    const classAt = CATEGORY.indexOf('className="w-full p-5');
    assert.ok(expandedAt > handlerAt, 'aria-expanded stays after the handler');
    assert.ok(controlsAt > expandedAt, 'aria-controls sits after aria-expanded');
    assert.ok(classAt > controlsAt, 'aria-controls sits before the class');
    assert.ok(CATEGORY.includes('type="button"'), 'the toggle stays a plain button');
  });

  it('renders the panel with the matching id inside the expanded branch', () => {
    assert.equal(profile.split(CATEGORY_PANEL).length - 1, 1, 'the panel id appears exactly once');
    const panelAt = profile.indexOf(CATEGORY_PANEL);
    const expandedAt = profile.lastIndexOf('{isExpanded && (', panelAt);
    assert.ok(expandedAt > 0, 'the panel sits in the isExpanded branch');
    assert.ok(panelAt > expandedAt, 'the id is inside that branch');
    assert.ok(
      profile.indexOf('{category.domains.map((domain) => {', panelAt) > panelAt,
      'the panel id wraps the category content',
    );
    assert.equal(count(profile, /aria-controls=/g), 1, 'one aria-controls in the profile page');
    assert.equal(count(profile, /profile-category-panel-/g), 2, 'the id template appears twice');
  });
});

describe('subject editors: the toggles control the editor form', () => {
  it('LearningOverview points Change subjects at the editor only while open', () => {
    assert.equal(OVERVIEW.split(OVERVIEW_CONTROLS).length - 1, 1, 'aria-controls appears exactly once');
    assert.ok(
      OVERVIEW.indexOf(OVERVIEW_CONTROLS) > OVERVIEW.indexOf('aria-expanded={editing}'),
      'aria-controls follows aria-expanded',
    );
    assert.ok(
      OVERVIEW.indexOf(OVERVIEW_CONTROLS) < OVERVIEW.indexOf('className='),
      'aria-controls sits before the class',
    );
    assert.ok(
      overview.includes('<FocusEditor'),
      'the editor stays',
    );
    assert.equal(
      overview.split('panelId="my-learning-focus-editor"').length - 1,
      1,
      'the editor receives the matching panel id',
    );
    const overviewEditorAt = overview.indexOf('<FocusEditor');
    const overviewPanelAt = overview.indexOf('panelId="my-learning-focus-editor"');
    assert.ok(
      overview.lastIndexOf('{editing && (', overviewEditorAt) > 0,
      'the editor is rendered only while editing',
    );
    assert.ok(overviewPanelAt > overviewEditorAt, 'the id is passed to the editor in that branch');
    assert.equal(count(overview, /my-learning-focus-editor/g), 2, 'the id appears on toggle and editor');
  });

  it('StudyToday points its toggle at the editor only while open', () => {
    assert.equal(TODAY.split(TODAY_CONTROLS).length - 1, 1, 'aria-controls appears exactly once');
    assert.ok(
      TODAY.indexOf(TODAY_CONTROLS) > TODAY.indexOf('aria-expanded={editingFocus}'),
      'aria-controls follows aria-expanded',
    );
    assert.ok(
      TODAY.indexOf(TODAY_CONTROLS) < TODAY.indexOf('className='),
      'aria-controls sits before the class',
    );
    assert.equal(
      today.split('panelId="study-today-focus-editor"').length - 1,
      1,
      'the editor receives the matching panel id',
    );
    assert.equal(count(today, /study-today-focus-editor/g), 2, 'the id appears on toggle and editor');
  });

  it('FocusEditor accepts an optional panel id and puts it on the form', () => {
    assert.ok(editor.includes('panelId?: string;'), 'the prop is optional');
    assert.ok(
      editor.includes('export function FocusEditor({ learnerId, learnerName, focus, onSaved, onCancel, panelId }: FocusEditorProps)'),
      'the component reads the prop',
    );
    const formOpen = editor.indexOf('<form');
    assert.ok(formOpen > 0, 'the form is rendered');
    assert.ok(
      editor.indexOf('aria-labelledby={ids.heading}') < editor.indexOf('id={panelId}'),
      'the id follows the existing heading label',
    );
    assert.ok(editor.indexOf('id={panelId}') > formOpen, 'the id sits on the form tag');
    assert.equal(count(editor, /<form/g), 1, 'the editor keeps one form');
    assert.equal(count(editor, /aria-labelledby=/g), 1, 'the form keeps one heading label');
    assert.equal(count(editor, /data-testid="focus-editor"/g), 1, 'the form keeps its test id');
  });
});

describe('disclosure panel controls: the surrounding behaviour stays locked', () => {
  it('keeps the handlers, labels, expanded state and focus return', () => {
    assert.ok(CATEGORY.includes(CATEGORY_ANCHOR), 'the category handler stays');
    assert.ok(CATEGORY.includes('aria-expanded={isExpanded}'), 'the category state stays');
    assert.ok(OVERVIEW.includes(OVERVIEW_ANCHOR), 'the overview handler stays');
    assert.ok(OVERVIEW.includes('aria-expanded={editing}'), 'the overview state stays');
    assert.ok(TODAY.includes(TODAY_ANCHOR), 'the today handler stays');
    assert.ok(TODAY.includes('aria-expanded={editingFocus}'), 'the today state stays');
    assert.ok(
      overview.includes("{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}"),
      'the overview label stays',
    );
    assert.ok(
      today.includes("{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}"),
      'the today label stays',
    );
    assert.ok(overview.includes('requestAnimationFrame(() => changeRef.current?.focus());'), 'overview focus return stays');
    assert.ok(
      today.includes('requestAnimationFrame(() => changeSubjectsRef.current?.focus());'),
      'today focus return stays',
    );
  });

  it('adds no state, effect or data path', () => {
    for (const [name, text] of [
      ['profile', profile],
      ['LearningOverview', overview],
      ['StudyToday', today],
      ['FocusEditor', editor],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas/.test(text), false, `${name} adds no server call`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('focus-editor'), false, `${file} gained no editor id`);
      assert.equal(other.includes('profile-category-panel'), false, `${file} gained no panel id`);
    }
  });
});

/**
 * Disclosure buttons point at the panel they open (`aria-controls`).
 *
 * Three buttons already announced open/closed with `aria-expanded`, but did
 * not name the element whose appearance they control, so a screen reader had
 * no way to move to the revealed content: the profile category accordion
 * (`src/routes/profile.tsx`), and the "Change subjects" / "Choose subjects"
 * editors on My learning (`src/components/LearningOverview.tsx`) and the Today
 * panel (`src/components/StudyToday.tsx`). The shared editor
 * `src/components/FocusEditor.tsx` takes an optional `panelId` and uses it as
 * the root `<form>` id.
 *
 * This file locks the conditional `aria-controls`/id pairing, where it sits,
 * the optional `panelId` prop and its `id={panelId}` use, the untouched
 * `aria-expanded`/handlers/labels/focus-return refs, and that no new state,
 * data path or migration was added.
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
const count = (text: string, pattern: RegExp | string) =>
  typeof pattern === 'string' ? text.split(pattern).length - 1 : (text.match(pattern) ?? []).length;

const profile = source(PROFILE_FILE);
const overview = source(OVERVIEW_FILE);
const today = source(TODAY_FILE);
const editor = source(EDITOR_FILE);

/** The opening tag of the element (default `<button>`) whose text contains `anchor`. */
const openingTagAt = (text: string, anchor: string, tag = 'button') => {
  const anchorIdx = text.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = text.lastIndexOf(`<${tag}`, anchorIdx);
  assert.ok(open > 0, `the "${anchor}" anchor has a <${tag}> opening tag`);
  assert.equal(text.slice(open, anchorIdx).includes(`</${tag}>`), false, `the "${anchor}" anchor is inside its tag`);
  const close = text.indexOf('>', anchorIdx);
  assert.ok(close > anchorIdx, `the "${anchor}" tag is closed`);
  return text.slice(open, close + 1);
};

const assertInOrder = (tag: string, first: string, second: string, label: string) => {
  const firstAt = tag.indexOf(first);
  const secondAt = tag.indexOf(second);
  assert.ok(firstAt > 0, `${label}: "${first}" is present`);
  assert.ok(secondAt > 0, `${label}: "${second}" is present`);
  assert.ok(firstAt < secondAt, `${label}: "${first}" comes before "${second}"`);
};

describe('disclosure panels: the profile category accordion names its panel', () => {
  const button = openingTagAt(profile, 'toggleCategory(category.id)');
  const controls = 'aria-controls={isExpanded ? `profile-category-panel-${category.id}` : undefined}';

  it('keeps aria-expanded and adds the conditional aria-controls right after it', () => {
    assert.ok(button.includes('aria-expanded={isExpanded}'), 'the expanded state stays');
    assert.ok(button.includes(controls), 'the button controls its own panel only while open');
    assertInOrder(button, 'aria-expanded={isExpanded}', 'aria-controls=', 'profile category');
    assert.equal(count(button, 'aria-controls='), 1, 'one controls reference per category button');
  });

  it('puts the matching id on the content panel that only renders when open', () => {
    const openAt = profile.indexOf('{isExpanded && (');
    const panel = '<div id={`profile-category-panel-${category.id}`} className="px-5 pb-5 space-y-3">';
    const panelAt = profile.indexOf(panel);
    assert.ok(openAt > 0, 'the panel stays behind `isExpanded &&`');
    assert.ok(panelAt > openAt, 'the panel id is inside the conditional block');
    assert.equal(count(profile, panel), 1, 'the panel id is attached exactly once');
    assert.equal(count(profile, 'profile-category-panel-${category.id}'), 2, 'one template in the button and one in the panel');
  });

  it('renders no hidden panel and leaves the toggle alone', () => {
    assert.equal(count(profile, 'aria-controls='), 1, 'only the category button gained a controls reference');
    assert.ok(profile.includes('onClick={() => toggleCategory(category.id)}'), 'the handler stays');
    assert.equal(count(profile, 'aria-expanded={isExpanded}'), 1, 'the expanded state is unchanged');
    assert.equal(count(profile, 'profile-category-panel-${category.id}'), 2, 'no extra panel markup');
  });
});

describe('disclosure panels: both FocusEditor disclosures name their panel', () => {
  const cases = [
    {
      name: 'My learning',
      text: overview,
      anchor: "{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}",
      expanded: 'aria-expanded={editing}',
      controls: "aria-controls={editing ? 'my-learning-focus-editor' : undefined}",
      id: 'my-learning-focus-editor',
      ref: 'ref={changeRef}',
    },
    {
      name: 'Today',
      text: today,
      anchor: "{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}",
      expanded: 'aria-expanded={editingFocus}',
      controls: "aria-controls={editingFocus ? 'study-today-focus-editor' : undefined}",
      id: 'study-today-focus-editor',
      ref: 'ref={changeSubjectsRef}',
    },
  ] as const;

  for (const c of cases) {
    it(`${c.name}: the toggle keeps aria-expanded and adds the conditional aria-controls`, () => {
      const button = openingTagAt(c.text, c.anchor);
      assert.ok(button.includes(c.expanded), `${c.name}: the expanded state stays`);
      assert.ok(button.includes(c.controls), `${c.name}: the toggle controls its editor while open`);
      assertInOrder(button, c.expanded, 'aria-controls=', c.name);
      assert.ok(button.includes(c.ref), `${c.name}: the focus-return ref stays`);
      assert.equal(count(c.text, 'aria-controls='), 1, `${c.name}: only this toggle gained a controls reference`);
    });

    it(`${c.name}: FocusEditor receives the matching panelId exactly once`, () => {
      const start = c.text.indexOf('<FocusEditor');
      assert.ok(start > 0, `${c.name}: the editor is rendered`);
      const end = c.text.indexOf('/>', start);
      const props = c.text.slice(start, end);
      assert.equal(count(props, `panelId="${c.id}"`), 1, `${c.name}: the toggle id is passed to the editor`);
      assert.equal(count(c.text, c.id), 2, `${c.name}: the id appears in the toggle and the prop only`);
      assert.ok(c.text.includes('{editing') || c.text.includes('{editingFocus'), `${c.name}: the editor stays conditional`);
    });
  }
});

describe('FocusEditor: optional panelId becomes the form id', () => {
  it('declares the prop as optional and destructures it', () => {
    assert.ok(editor.includes('panelId?: string;'), 'the prop is optional');
    const signature = editor.slice(editor.indexOf('export function FocusEditor'), editor.indexOf(') {', editor.indexOf('export function FocusEditor')));
    assert.ok(signature.includes('panelId'), 'the component reads the prop');
  });

  it('puts id={panelId} on the one root form, right after aria-labelledby', () => {
    const formAt = editor.indexOf('<form');
    assert.ok(formAt > 0, 'there is a root form');
    const formTag = editor.slice(formAt, editor.indexOf('>', formAt) + 1);
    assert.ok(formTag.includes('aria-labelledby={ids.heading}'), 'the form keeps its label');
    assert.ok(formTag.includes('id={panelId}'), 'the form takes the panel id');
    assertInOrder(formTag, 'aria-labelledby={ids.heading}', 'id={panelId}', 'FocusEditor form');
    assert.equal(count(editor, /<form/g), 1, 'the editor still renders one form');
  });

  it('keeps the submit, cancel, status and flow untouched', () => {
    assert.ok(editor.includes('onSubmit={submit}'), 'the submit handler stays');
    assert.ok(editor.includes('type="submit"'), 'save stays a submit button');
    assert.ok(editor.includes('onClick={onCancel}'), 'cancel stays wired');
    assert.ok(editor.includes("{saving ? 'Saving your subjects…' : ''}"), 'the busy status stays');
    assert.equal(count(editor, 'aria-busy={saving}'), 1, 'save keeps its busy marker');
  });
});

describe('disclosure panels: no new data path or side effects', () => {
  it('adds no server function, RPC schema or migration', () => {
    for (const [name, text] of [
      ['profile.tsx', profile],
      ['LearningOverview.tsx', overview],
      ['StudyToday.tsx', today],
      ['FocusEditor.tsx', editor],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas/.test(text), false, `${name} gains no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      for (const marker of ['profile-category-panel-', 'my-learning-focus-editor', 'study-today-focus-editor', 'panelId']) {
        assert.equal(other.includes(marker), false, `${file} gained ${marker}`);
      }
    }
  });

  it('introduces no state or extra controls wiring', () => {
    assert.equal(count(overview, 'aria-controls='), 1, 'My learning adds one controls reference');
    assert.equal(count(today, 'aria-controls='), 1, 'Today adds one controls reference');
    assert.equal(count(profile, 'aria-controls='), 1, 'profile adds one controls reference');
    assert.doesNotMatch(overview, /useState\([^)]*[Cc]ontrols/, 'no new controls state');
    assert.doesNotMatch(today, /useState\([^)]*[Cc]ontrols/, 'no new controls state');
  });
});

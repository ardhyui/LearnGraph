/**
 * Disclosure buttons name the panel they open (`aria-controls`).
 *
 * Three buttons already announce whether their panel is open with
 * `aria-expanded`, but a screen reader still could not tell *which* element
 * appears: the category accordion on My Profile and the "Change subjects"
 * editor on the Today panel and in My Learning had no `aria-controls`. Each
 * button now points at its panel only while that panel is rendered, and each
 * panel has the matching `id` (the focus editor receives it through a new
 * optional `panelId` prop).
 *
 * This file locks the conditional `aria-controls` value on each button, the
 * matching `id` on the content that is rendered only when open, the optional
 * `panelId` prop on `FocusEditor`, the untouched handlers/labels/expanded
 * state/focus return, the per-file attribute counts, and that no server
 * function, RPC schema or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PROFILE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const EDITOR_FILE = join(ROOT, 'src', 'components', 'FocusEditor.tsx');
const OVERVIEW_FILE = join(ROOT, 'src', 'components', 'LearningOverview.tsx');
const TODAY_FILE = join(ROOT, 'src', 'components', 'StudyToday.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');

const profile = source(PROFILE_FILE);
const editor = source(EDITOR_FILE);
const overview = source(OVERVIEW_FILE);
const today = source(TODAY_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The opening tag of the button whose handler contains `needle`. */
const buttonOf = (text: string, needle: string) => {
  const at = text.indexOf(needle);
  assert.ok(at > 0, `${needle} is rendered`);
  const open = text.lastIndexOf('<button', at);
  assert.ok(open > 0, `${needle} sits in a button`);
  return text.slice(open, text.indexOf('>', at) + 1);
};

const PROFILE_CONTROLS =
  'aria-controls={isExpanded ? `profile-category-panel-${category.id}` : undefined}';
const PROFILE_PANEL = '<div id={`profile-category-panel-${category.id}`} className="px-5 pb-5 space-y-3">';
const OVERVIEW_CONTROLS = "aria-controls={editing ? 'my-learning-focus-editor' : undefined}";
const TODAY_CONTROLS = "aria-controls={editingFocus ? 'study-today-focus-editor' : undefined}";

describe('disclosure panels: each button names its own panel once', () => {
  it('points the category header at the panel id while expanded', () => {
    const button = buttonOf(profile, 'toggleCategory(category.id)');
    assert.equal(count(button, /aria-controls=/g), 1, 'one aria-controls on the category header');
    assert.ok(button.includes(PROFILE_CONTROLS), 'the category header uses the conditional panel id');
    assert.ok(button.includes('aria-expanded={isExpanded}'), 'the expanded state stays');
    assert.ok(
      button.indexOf('aria-expanded={isExpanded}') < button.indexOf('aria-controls='),
      'aria-controls follows aria-expanded',
    );
    assert.equal(count(profile, /profile-category-panel-\$\{category\.id\}/g), 2, 'one id on the button and one on the panel');
  });

  it('gives the category content that matching id, rendered only when expanded', () => {
    const controlsAt = profile.indexOf(PROFILE_CONTROLS);
    const expandedAt = profile.indexOf('{isExpanded && (', controlsAt);
    const panelAt = profile.indexOf(PROFILE_PANEL);
    assert.ok(controlsAt > 0 && expandedAt > controlsAt, 'the content is behind the expanded flag');
    assert.ok(panelAt > expandedAt, 'the id sits on the content inside the expanded block');
    assert.equal(count(profile, /profile-category-panel-\$\{category\.id\}/g), 2, 'no extra panel id is rendered');
  });

  it('points Change subjects in My Learning at the editor while editing', () => {
    const button = buttonOf(overview, 'setEditing(true)');
    assert.equal(count(button, /aria-controls=/g), 1, 'one aria-controls on the toggle');
    assert.ok(button.includes(OVERVIEW_CONTROLS), 'the toggle uses the conditional editor id');
    assert.ok(button.includes('aria-expanded={editing}'), 'the expanded state stays');
    assert.ok(overview.includes('panelId="my-learning-focus-editor"'), 'the editor receives the same id');
    assert.equal(count(overview, /my-learning-focus-editor/g), 2, 'one id on the button and one on the editor');
  });

  it('points Change subjects on Today at its own editor while editing', () => {
    const button = buttonOf(today, 'setEditingFocus(true)');
    assert.equal(count(button, /aria-controls=/g), 1, 'one aria-controls on the toggle');
    assert.ok(button.includes(TODAY_CONTROLS), 'the toggle uses the conditional editor id');
    assert.ok(button.includes('aria-expanded={editingFocus}'), 'the expanded state stays');
    assert.ok(today.includes('panelId="study-today-focus-editor"'), 'the editor receives the same id');
    assert.equal(count(today, /study-today-focus-editor/g), 2, 'one id on the button and one on the editor');
  });
});

describe('disclosure panels: the editor exposes an optional panel id', () => {
  it('declares panelId as optional and puts it on the form', () => {
    assert.ok(editor.includes('panelId?: string;'), 'panelId is an optional prop');
    assert.ok(editor.includes('onCancel, panelId }'), 'the component reads panelId');
    assert.ok(editor.includes('id={panelId}'), 'the form takes the panel id');
    assert.ok(
      editor.indexOf('aria-labelledby={ids.heading}') < editor.indexOf('id={panelId}'),
      'the id follows the heading label',
    );
    assert.ok(
      editor.indexOf('id={panelId}') < editor.indexOf('className="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-4"'),
      'the id sits before the form class',
    );
    assert.equal(count(editor, /<form/g), 1, 'the editor still renders one form');
  });

  it('keeps both callers passing the id only to the editor', () => {
    assert.equal(count(overview, /panelId=/g), 1, 'My Learning passes one panel id');
    assert.equal(count(today, /panelId=/g), 1, 'Today passes one panel id');
    assert.equal(count(overview, /aria-controls=/g), 1, 'My Learning adds no other aria-controls');
    assert.equal(count(today, /aria-controls=/g), 1, 'Today adds no other aria-controls');
    assert.equal(count(profile, /aria-controls=/g), 1, 'My Profile adds no other aria-controls');
  });
});

describe('disclosure panels: handlers, labels and focus return stay', () => {
  it('keeps the category toggle, label and chevron', () => {
    const button = buttonOf(profile, 'toggleCategory(category.id)');
    assert.ok(button.includes('type="button"'), 'the header stays a plain button');
    assert.ok(button.includes('onClick={() => toggleCategory(category.id)}'), 'the toggle handler stays');
    assert.ok(profile.includes('{copy.name}'), 'the category name still comes from the copy helper');
    assert.ok(profile.includes('<ChevronRight'), 'the chevron stays');
    assert.ok(profile.includes("isExpanded && 'rotate-90'"), 'the chevron still follows the open state');
  });

  it('keeps the My Learning toggle handlers, label and focus return', () => {
    const button = buttonOf(overview, 'setEditing(true)');
    assert.ok(button.includes('ref={changeRef}'), 'the focus return ref stays');
    assert.ok(button.includes('onClick={() => (editing ? closeEditor() : setEditing(true))}'), 'the toggle handler stays');
    assert.ok(overview.includes("{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}"), 'the label stays');
    assert.ok(overview.includes('<Pencil className="h-3.5 w-3.5" aria-hidden="true" />'), 'the icon stays');
    assert.ok(overview.includes('onCancel={closeEditor}'), 'Cancel still closes the editor');
  });

  it('keeps the Today toggle handlers, label and focus return', () => {
    const button = buttonOf(today, 'setEditingFocus(true)');
    assert.ok(button.includes('ref={changeSubjectsRef}'), 'the focus return ref stays');
    assert.ok(
      button.includes('onClick={() => (editingFocus ? closeFocusEditor() : setEditingFocus(true))}'),
      'the toggle handler stays',
    );
    assert.ok(today.includes("{focus.length > 0 ? 'Change subjects' : 'Choose subjects'}"), 'the label stays');
    assert.ok(today.includes('<Pencil className="h-3 w-3" aria-hidden="true" />'), 'the icon stays');
    assert.ok(today.includes('onCancel={closeFocusEditor}'), 'Cancel still closes the editor');
  });

  it('keeps the editors behind their own open flags', () => {
    assert.ok(overview.includes('{editing && ('), 'My Learning only renders the editor while editing');
    assert.ok(today.includes('{editingFocus && activeLearner && ('), 'Today only renders the editor while editing');
    assert.ok(overview.indexOf('{editing && (') < overview.indexOf('panelId="my-learning-focus-editor"'), 'the id is inside the conditional block');
    assert.ok(today.indexOf('{editingFocus && activeLearner && (') < today.indexOf('panelId="study-today-focus-editor"'), 'the id is inside the conditional block');
  });
});

describe('disclosure panels: no new data path', () => {
  it('adds no server function, RPC schema or migration', () => {
    for (const text of [profile, editor, overview, today]) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(text), false);
    }
    assert.equal(source(MIGRATIONS_FILE).includes('profile-category-panel'), false);
    assert.equal(source(SCHEMAS_FILE).includes('my-learning-focus-editor'), false);
  });
});

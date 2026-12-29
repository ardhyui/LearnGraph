/**
 * Icon-only buttons in `src/components/` carry an accessible name.
 *
 * Audit 2026-12-23 (after PR #474): every `<button>` in `src/components/`
 * (outside the Michi contract) whose visible content is only a decorative
 * icon already carries `aria-label`/`aria-labelledby` — the close button of
 * the graph detail panel, the open/close buttons of the mobile sidebar, the
 * refresh button of the **Today** card, and both states of `ThemeToggle`.
 * There was no static guard locking this inventory, so a later change could
 * silently add an unnamed icon-only button. This file locks the inventory
 * (button + its label), the per-file `aria-label=` counts, and that no data
 * path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const GRAPH_DETAIL_FILE = join(ROOT, 'src', 'components', 'GraphDetailPanel.tsx');
const SIDEBAR_FILE = join(ROOT, 'src', 'components', 'Sidebar.tsx');
const STUDY_TODAY_FILE = join(ROOT, 'src', 'components', 'StudyToday.tsx');
const THEME_TOGGLE_FILE = join(ROOT, 'src', 'components', 'ui', 'theme-toggle.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const graphDetail = source(GRAPH_DETAIL_FILE);
const sidebar = source(SIDEBAR_FILE);
const studyToday = source(STUDY_TODAY_FILE);
const themeToggle = source(THEME_TOGGLE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

describe('src/components: icon-only buttons carry an accessible name', () => {
  it('locks the graph detail panel close button', () => {
    assert.ok(graphDetail.includes('aria-label="Close details"'), 'Close details button keeps its label');
    assert.equal(count(graphDetail, /aria-label=/g), 1, 'GraphDetailPanel keeps one aria-label');
  });

  it('locks the mobile sidebar open and close buttons', () => {
    assert.ok(sidebar.includes('aria-label="Open menu"'), 'Open menu button keeps its label');
    assert.ok(sidebar.includes('aria-label="Close menu"'), 'Close menu button keeps its label');
    assert.equal(count(sidebar, /aria-label=/g), 5, 'Sidebar keeps its aria-label count');
  });

  it('locks the Today card refresh button', () => {
    assert.ok(studyToday.includes('aria-label="Refresh study plan"'), 'Refresh study plan button keeps its label');
    assert.equal(count(studyToday, /aria-label=/g), 10, 'StudyToday keeps its aria-label count');
  });

  it('locks both states of the theme toggle', () => {
    assert.equal(count(themeToggle, /aria-label="Toggle theme"/g), 2, 'both theme toggle states keep their label');
    assert.equal(count(themeToggle, /aria-label=/g), 2, 'ThemeToggle keeps its aria-label count');
  });
});

describe('src/components: no new data path', () => {
  it('adds no server function, RPC schema or migration', () => {
    for (const [name, page] of [
      ['GraphDetailPanel', graphDetail],
      ['Sidebar', sidebar],
      ['StudyToday', studyToday],
      ['ThemeToggle', themeToggle],
    ] as const) {
      assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false, `${name} adds no data path`);
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('aria-label="Close details"'), false, `${file} gained the close-details label`);
      assert.equal(other.includes('aria-label="Open menu"'), false, `${file} gained the open-menu label`);
    }
  });
});
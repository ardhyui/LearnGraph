/**
 * Opening and closing the graph details panel keeps keyboard and screen-reader
 * users oriented (`/graph` and `/domains`, `GraphDetailPanel`).
 *
 * React Flow nodes are focusable (`tabIndex={0}`) and receive `onNodeClick`
 * with `event.currentTarget` as the node element. Before this change the
 * details panel appeared without moving focus to its heading, and closing it
 * (via "Close details" or Escape) removed the focused button from the DOM so
 * focus fell to `<body>`. Now the panel heading briefly takes programmatic
 * focus when the panel opens, and closing returns focus to the triggering
 * node through the stored `event.currentTarget`. This file locks the refs,
 * the effect order (focus before the Escape listener), the exact heading and
 * close-button markup, the stored trigger in both routes, the untouched
 * handlers/logic/copy, the file-wide counts, and that no data path or
 * dependency was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PANEL_FILE = join(ROOT, 'src', 'components', 'GraphDetailPanel.tsx');
const GRAPH_FILE = join(ROOT, 'src', 'routes', 'graph.tsx');
const DOMAINS_FILE = join(ROOT, 'src', 'routes', 'domains.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const panel = source(PANEL_FILE);
const graph = source(GRAPH_FILE);
const domains = source(DOMAINS_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const HEADING =
  '<h3 id={headingId} ref={headingRef} tabIndex={-1} className="text-lg font-bold text-foreground focus:outline-none">';

const closeDetailsOf = (page: string) => {
  const start = page.indexOf('const closeDetails = useCallback(() => {');
  assert.ok(start > 0, 'closeDetails is declared as a callback');
  const end = page.indexOf('}, [setNodes]);', start);
  assert.ok(end > start, 'closeDetails closes after its setNodes dependency');
  return page.slice(start, end + '}, [setNodes]);'.length);
};

const onNodeClickOf = (page: string) => {
  const start = page.indexOf('const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {');
  assert.ok(start > 0, 'onNodeClick is declared as a callback');
  const end = page.indexOf('}, [', start);
  assert.ok(end > start, 'onNodeClick ends its callback');
  return page.slice(start, end);
};

describe('GraphDetailPanel: opening focuses the heading before Escape is wired', () => {
  it('imports useRef and declares headingRef right after headingId', () => {
    assert.match(
      panel,
      /import \{ useEffect, useId, useRef, useState, type ReactNode \} from 'react';/,
      'useRef is imported from react',
    );
    const headingIdAt = panel.indexOf('const headingId = useId();');
    const headingRefAt = panel.indexOf('const headingRef = useRef<HTMLHeadingElement>(null);');
    assert.ok(headingIdAt > 0 && headingRefAt > 0, 'the heading id and ref are declared');
    assert.ok(headingRefAt > headingIdAt, 'headingRef follows headingId');
    assert.equal(
      panel.slice(headingIdAt + 'const headingId = useId();'.length, headingRefAt).trim(),
      '',
      'headingRef is declared immediately after headingId',
    );
  });

  it('requests animation-frame focus inside the open effect before the Escape listener', () => {
    const effectAt = panel.indexOf('useEffect(() => {\n    if (!open) return;');
    assert.ok(effectAt > 0, 'the open effect is present');
    const guardAt = panel.indexOf('if (!open) return;', effectAt);
    const focusAt = panel.indexOf('requestAnimationFrame(() => headingRef.current?.focus());', guardAt);
    const listenerAt = panel.indexOf("window.addEventListener('keydown', onKey);", guardAt);
    assert.ok(focusAt > guardAt, 'heading focus runs after the open guard');
    assert.ok(listenerAt > focusAt, 'focus is requested before adding the Escape listener');
    assert.ok(
      panel.includes("window.removeEventListener('keydown', onKey);"),
      'the Escape listener cleanup stays',
    );
  });

  it('makes the heading focusable with the exact classes and keeps the close button', () => {
    assert.ok(panel.includes(HEADING), 'the heading carries id, ref, tabIndex -1 and classes');
    assert.ok(HEADING.endsWith('focus:outline-none">'), 'the heading suppresses the default focus ring');
    assert.ok(panel.includes('{title}'), 'the heading still renders the title');
    assert.ok(
      panel.includes('onClick={onClose}') &&
        panel.includes('aria-label="Close details"') &&
        panel.includes('<X size={18} aria-hidden="true" />'),
      'the close button stays as it was',
    );
  });

  it('keeps the panel identity, motion layout and children', () => {
    assert.ok(panel.includes('aria-labelledby={headingId}'), 'the panel keeps its accessible name');
    assert.ok(panel.includes('data-testid="graph-detail-panel"'), 'the panel test id stays');
    assert.ok(panel.includes("data-layout={wide ? 'side' : 'sheet'}"), 'the layout marker stays');
    assert.ok(panel.includes('{...motionProps}'), 'motion props still spread onto the section');
    assert.ok(panel.includes('{children}'), 'the panel still renders children');
    assert.ok(panel.includes('<AnimatePresence>'), 'AnimatePresence stays');
  });
});

describe('/graph and /domains: the triggering node takes focus back on close', () => {
  for (const [name, page] of [
    ['graph.tsx', graph],
    ['domains.tsx', domains],
  ] as const) {
    it(`${name} declares detailTriggerRef and stores event.currentTarget first in onNodeClick`, () => {
      assert.ok(
        page.includes('const detailTriggerRef = useRef<HTMLElement | null>(null);'),
        'the trigger ref is declared as the stored node element',
      );
      const body = onNodeClickOf(page);
      const signatureEnd = body.indexOf('{') + 1;
      const firstStatement = body.slice(signatureEnd).trimStart();
      assert.ok(
        firstStatement.startsWith('detailTriggerRef.current = event.currentTarget as HTMLElement;'),
        'the trigger is stored before any early return or detail work',
      );
      assert.ok(
        page.includes('event: React.MouseEvent, node: Node'),
        'the handler still receives the click event and node',
      );
    });

    it(`${name} returns focus to the trigger in closeDetails after resetting state`, () => {
      const close = closeDetailsOf(page);
      const resetAt = close.indexOf('setSelected');
      const nodesAt = close.indexOf('setNodes(');
      const focusAt = close.indexOf('requestAnimationFrame(() => detailTriggerRef.current?.focus());');
      assert.ok(resetAt > 0 && nodesAt > 0, 'the selection reset and node un-highlight stay');
      assert.ok(focusAt > resetAt && focusAt > nodesAt, 'focus is requested after the state reset');
      assert.ok(close.includes('}, [setNodes]);'), 'closeDetails keeps its dependencies');
      assert.equal(count(close, /requestAnimationFrame/g), 1, 'one focus request in closeDetails');
    });

    it(`${name} keeps the panel wiring and selection branch intact`, () => {
      assert.ok(page.includes('onClose={closeDetails}'), 'the panel still closes through closeDetails');
      assert.ok(page.includes('open={!!selected'), 'the panel still opens from the selected item');
      assert.ok(page.includes('setSelected'), 'selection state stays');
      assert.ok(page.includes('isSelected:'), 'node highlight logic stays');
      assert.ok(page.includes('<GraphDetailPanel'), 'the panel stays rendered');
    });
  }

  it('domains.tsx imports useRef without changing the other React imports', () => {
    assert.ok(
      domains.includes("import { useState, useEffect, useCallback, useMemo, useRef } from 'react';"),
      'useRef joins the existing React import',
    );
    assert.equal(count(domains, /useRef/g), 2, 'one import and one declaration');
    assert.ok(domains.includes("if (node.type === 'subscale') return;"), 'the subscale guard stays');
  });

  it('graph.tsx keeps its existing refs and useRef import', () => {
    assert.ok(graph.includes('const buildSeq = useRef(0);'), 'the build sequence ref stays');
    assert.ok(
      graph.includes("import { useState, useEffect, useCallback, useId, useMemo, useRef } from 'react';"),
      'the React import stays',
    );
  });
});

describe('graph detail focus: logic stays and counts are locked', () => {
  it('keeps the panel and graph selection logic unchanged', () => {
    assert.ok(
      panel.includes('const onKey = (e: KeyboardEvent) => {') &&
        panel.includes("if (e.key === 'Escape') onClose();"),
      'Escape still closes the panel',
    );
    assert.ok(
      panel.includes('const WIDE = \'(min-width: 768px)\';') && panel.includes('const wide = useWide();'),
      'the wide/sheet switch stays',
    );
    const graphClick = onNodeClickOf(graph);
    assert.ok(graphClick.includes('const prerequisites = edges'), 'graph prerequisite computation stays');
    assert.ok(graphClick.includes('setSelectedConcept(conceptDetails);'), 'graph still selects details');
    const domainsClick = onNodeClickOf(domains);
    assert.ok(domainsClick.includes("if (node.type === 'subscale') return;"), 'subscale nodes still return early');
    assert.ok(domainsClick.includes('setSelectedDomain(details);'), 'domains still select details');
  });

  it('matches the panel file-wide counts', () => {
    assert.equal(count(panel, /useRef/g), 2, 'import and headingRef declaration');
    assert.equal(count(panel, /headingRef/g), 3, 'declaration, focus effect and ref attribute');
    assert.equal(count(panel, /requestAnimationFrame/g), 1, 'one focus request on open');
    assert.equal(count(panel, /tabIndex=\{?-1\}?/g), 1, 'the heading is programmatically focusable');
    assert.equal(count(panel, /focus:outline-none/g), 1, 'the heading suppresses its outline');
  });

  it('matches the route file-wide counts', () => {
    assert.equal(count(graph, /detailTriggerRef/g), 3, 'declaration, store in onNodeClick and focus on close');
    assert.equal(count(graph, /requestAnimationFrame/g), 1, 'one new focus request on close');
    assert.equal(count(domains, /useRef/g), 2, 'import and declaration');
    assert.equal(count(domains, /detailTriggerRef/g), 3, 'declaration, store in onNodeClick and focus on close');
    assert.equal(count(domains, /requestAnimationFrame/g), 1, 'one new focus request on close');
  });

  it('adds no server function, RPC schema, dependency or migration', () => {
    for (const [name, text] of [
      ['GraphDetailPanel.tsx', panel],
      ['graph.tsx', graph],
      ['domains.tsx', domains],
    ] as const) {
      assert.equal(
        /createServerFn|graphCall|rpc-schemas|migrat/i.test(text),
        false,
        `${name} adds no data path`,
      );
    }
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('detailTriggerRef'), false, `${file} gained focus wiring`);
      assert.equal(other.includes('headingRef'), false, `${file} gained heading focus`);
    }
  });
});

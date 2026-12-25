/**
 * Decorative lucide icons on `/edu-psychology` are hidden from screen readers.
 *
 * `src/routes/edu-psychology.tsx` renders six literal lucide icons. Two were
 * already decorative and hidden (the `Icon` prop of `ExpandableSection` and its
 * `ChevronDown`), but four sat next to text that already carries the meaning:
 * **ArrowRight** beside "Higher-order thinking" in `BloomsPyramid`, **Code**
 * beside "Where it lives in LearnGraph" in `CodeLocation`, **Brain** beside the
 * `<h1>Educational Psychology</h1>` page header, and **RefreshCw** beside
 * "✓ Implemented in Phase 5". Assistive technology announced each icon name
 * again next to that text. This file locks the four tags with
 * `aria-hidden="true"` as their last attribute, the six `aria-hidden` that
 * existed before, the absence of any literal lucide icon without
 * `aria-hidden`, the accordion buttons with their `aria-expanded`/
 * `aria-controls` wiring, `PsychometricWheel`, the `/gaps` link, the copy next
 * to the icons, the file-wide counts, and that no data path was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'edu-psychology.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The four decorative icons that gained `aria-hidden="true"` this cycle. */
const HIDDEN_NOW = [
  '<ArrowRight className="rotate-[-90deg]" size={16} aria-hidden="true" />',
  '<Code size={16} className="text-green-400" aria-hidden="true" />',
  '<Brain className="w-8 h-8 text-purple-500" aria-hidden="true" />',
  '<RefreshCw size={16} aria-hidden="true" />',
];

/** The same tags without the attribute, which must no longer be rendered. */
const UNHIDDEN_BEFORE = [
  '<ArrowRight className="rotate-[-90deg]" size={16} />',
  '<Code size={16} className="text-green-400" />',
  '<Brain className="w-8 h-8 text-purple-500" />',
  '<RefreshCw size={16} />',
];

/** Icons, emoji spans and colour dots that were already hidden before. */
const ALREADY_HIDDEN = [
  '<span className="text-2xl" aria-hidden="true">{category.icon}</span>',
  'className="w-3 h-3 rounded-full"\n                aria-hidden="true"',
  'className="text-3xl" aria-hidden="true"',
  'className="w-2 h-2 rounded-full flex-shrink-0"\n                    aria-hidden="true"',
  '<Icon size={24} className="text-white" aria-hidden="true" />',
  '<ChevronDown size={24} aria-hidden="true"',
];

/** Every literal lucide icon rendered by the page (imported but non-literal
 * icons such as `Layers`, `Clock`, `BookOpen` and `Target` are passed as the
 * `icon` prop and rendered through `<Icon ...>` above). */
const LUCIDE_ICONS = /<(ArrowRight|Code|Brain|RefreshCw|Icon|ChevronDown)\b[^>]*\/>/g;

describe('EduPsychology: decorative icons are hidden from screen readers', () => {
  it('hides each of the four icons that gained aria-hidden exactly once', () => {
    for (const tag of HIDDEN_NOW) {
      assert.equal(page.split(tag).length - 1, 1, `${tag} appears once with its aria-hidden attribute`);
    }
  });

  it('no longer renders the four tags without aria-hidden', () => {
    for (const tag of UNHIDDEN_BEFORE) {
      assert.equal(page.split(tag).length - 1, 0, `${tag} is gone`);
    }
  });

  it('keeps the six already-hidden icons, emoji spans and colour dots unchanged', () => {
    for (const fragment of ALREADY_HIDDEN) {
      assert.equal(page.split(fragment).length - 1, 1, `${fragment} stays as it was`);
    }
  });

  it('leaves no literal lucide icon without aria-hidden', () => {
    const icons = page.match(LUCIDE_ICONS) ?? [];
    assert.equal(icons.length, 6, 'six literal lucide icons are rendered');
    const unhidden = icons.filter((icon) => !icon.includes('aria-hidden="true"'));
    assert.deepEqual(unhidden, [], 'every literal lucide icon is decorative and hidden');
  });

  it('keeps the classes, sizes and text next to the icons', () => {
    assert.ok(page.includes('<ArrowRight className="rotate-[-90deg]" size={16} aria-hidden="true" />'), 'the pyramid arrow keeps its rotation');
    assert.ok(page.includes('<Code size={16} className="text-green-400" aria-hidden="true" />'), 'the code icon keeps its size and colour');
    assert.ok(page.includes('<Brain className="w-8 h-8 text-purple-500" aria-hidden="true" />'), 'the header brain keeps its size and colour');
    assert.ok(page.includes('<span>Higher-order thinking</span>'), 'the arrow label stays');
    assert.ok(page.includes('<span className="text-green-400 font-mono text-sm">Where it lives in LearnGraph</span>'), 'the code label stays');
    assert.ok(page.includes('<h1 className="text-3xl font-bold text-foreground">Educational Psychology</h1>'), 'the page title stays');
    assert.ok(page.includes('<span className="font-medium">✓ Implemented in Phase 5</span>'), 'the phase badge stays');
  });
});

describe('EduPsychology: the surrounding behaviour stays locked', () => {
  it('keeps the accordion and category buttons with their aria wiring', () => {
    assert.equal(count(page, /<button/g), 2, 'the two buttons stay');
    assert.equal(count(page, /type="button"/g), 2, 'both buttons stay plain buttons');
    assert.ok(page.includes('onClick={() => setIsOpen(!isOpen)}'), 'the accordion toggle stays');
    assert.ok(page.includes('aria-expanded={isOpen}'), 'the accordion state stays');
    assert.ok(page.includes('aria-controls={contentId}'), 'the accordion panel stays');
    assert.ok(
      page.includes('aria-expanded={expandedCategory === categoryName}'),
      'the category state stays',
    );
    assert.ok(
      page.includes('aria-controls="psychometric-category-detail"'),
      'the category panel stays',
    );
    assert.equal(count(page, /aria-expanded/g), 2, 'both expanded states stay');
    assert.equal(count(page, /aria-controls/g), 2, 'both controlled panels stay');
  });

  it('keeps the wheel, the visuals and the /gaps link', () => {
    assert.ok(page.includes('function PsychometricWheel('), 'the wheel component stays');
    assert.ok(page.includes('const ALL_PSYCHOMETRIC_DOMAINS'), 'the domain catalogue stays');
    for (const name of [
      'function ZPDDiagram()',
      'function BloomsPyramid()',
      'function ScaffoldingVisual()',
      'function ForgettingCurve()',
      'function CodeLocation(',
    ]) {
      assert.ok(page.includes(name), `${name} stays`);
    }
    assert.ok(
      page.includes('<a href="/gaps" className="underline font-medium hover:text-green-800 dark:hover:text-green-200 focus-visible:outline-2 focus-visible:outline-primary">/gaps</a>'),
      'the /gaps link stays',
    );
    assert.ok(page.includes('<Sidebar />'), 'the sidebar stays');
    assert.ok(page.includes('<EtherealShadow'), 'the background effect stays');
    assert.ok(page.includes("head: () => pageHead('/edu-psychology')"), 'the page head stays');
  });

  it('adds no new attribute, handler or focus change', () => {
    assert.equal(count(page, /aria-busy/g), 0, 'no busy state is added');
    assert.equal(count(page, /aria-live/g), 0, 'no live region is added');
    // Only the three chart svgs carry a role/label (2026-12-25); nothing else does.
    assert.equal(count(page, /role=/g), 3, 'the three chart svg roles stay');
    assert.equal(count(page, /role="img"/g), 3, 'every role is a chart img role');
    assert.equal(count(page, /aria-label=/g), 3, 'the three chart svg labels stay');
    assert.equal(count(page, /tabIndex/g), 0, 'no tab order change is added');
    assert.equal(count(page, /aria-pressed/g), 0, 'no pressed toggle is added');
    assert.equal(count(page, /focus-visible/g), 6, 'the two button focus pairs plus the /gaps link pair stay');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /aria-hidden/g), 10, 'six old plus four new aria-hidden attributes');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migrat/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes('aria-hidden="true"'), false, `${file} gained page icons`);
    }
  });
});

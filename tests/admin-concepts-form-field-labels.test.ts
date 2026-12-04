/**
 * The six Concept form fields on `/admin/concepts` are wired to their visible
 * labels (`src/routes/admin/concepts.tsx`).
 *
 * The Create/Update Concept form rendered **Concept ID**, **Name**,
 * **Domain**, **Subdomain**, **Description** and **Tags** with a sibling
 * `<label className="form-label">` that had no `htmlFor`, while each field had
 * no `id`. A screen reader therefore announced "edit text"/"combo box" with no
 * field name and clicking a label did not focus its field (WCAG 1.3.1/4.1.2).
 *
 * Six ids are now generated in one `const ids = {...}` object right after the
 * existing `filterSelectId`, each label carries `htmlFor` as its first
 * attribute and each field carries `id` as its first attribute, using the same
 * key. This file locks the six pairings, the untouched visible labels
 * (including the required `*`), each field's `type`/`value`/`onChange`/
 * `required`/`disabled`/`className`/placeholder core, the three sliders from
 * PR #298, the untouched filter select, the file-wide counts, and that no
 * server function, RPC schema, migration or extra naming attribute was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'admin', 'concepts.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const page = readFileSync(PAGE_FILE, 'utf8');
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The end of the opening tag that starts at `start`, respecting JSX braces. */
const tagEnd = (text: string, start: number) => {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === '{') {
      depth += 1;
      continue;
    }
    if (c === '}') {
      depth -= 1;
      continue;
    }
    if (c === '>' && depth === 0) return i;
  }
  throw new Error(`unclosed tag at ${start}`);
};

const tagAt = (anchor: string, tagName: string) => {
  const at = page.indexOf(anchor);
  assert.ok(at > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf(`<${tagName}`, at);
  assert.ok(open >= 0, `the anchor sits inside a <${tagName}>`);
  assert.equal(page.slice(open, at).includes(`</${tagName}>`), false, `the anchor is inside its opening tag`);
  const end = tagEnd(page, open);
  return page.slice(open, end + 1);
};

type Field = {
  key: string;
  label: string;
  tag: string;
  kind: 'input' | 'select' | 'textarea';
  visible: string;
  core: string[];
};

const FIELD_ANCHORS: Array<[string, string]> = [
  ['conceptId', 'value={formData.conceptId}'],
  ['name', 'value={formData.name}'],
  ['domain', 'value={formData.domain}'],
  ['subdomain', 'value={formData.subdomain}'],
  ['description', 'value={formData.description}'],
  ['tags', 'value={formData.tags}'],
];

const FIELDS: Field[] = [
  {
    key: 'conceptId',
    label: tagAt('htmlFor={ids.conceptId}', 'label'),
    tag: tagAt('id={ids.conceptId}', 'input'),
    kind: 'input',
    visible: 'Concept ID <span className="text-destructive">*</span>',
    core: [
      'type="text"',
      'onChange={(e) => setFormData({ ...formData, conceptId: e.target.value })}',
      'disabled={!!editingConcept}',
      'required',
      'className="form-input disabled:opacity-50"',
      'placeholder="e.g., linear-equations"',
    ],
  },
  {
    key: 'name',
    label: tagAt('htmlFor={ids.name}', 'label'),
    tag: tagAt('id={ids.name}', 'input'),
    kind: 'input',
    visible: 'Name <span className="text-destructive">*</span>',
    core: [
      'type="text"',
      'onChange={(e) => setFormData({ ...formData, name: e.target.value })}',
      'required',
      'className="form-input"',
      'placeholder="e.g., Linear Equations"',
    ],
  },
  {
    key: 'domain',
    label: tagAt('htmlFor={ids.domain}', 'label'),
    tag: tagAt('id={ids.domain}', 'select'),
    kind: 'select',
    visible: 'Domain <span className="text-destructive">*</span>',
    core: [
      'onChange={(e) => setFormData({ ...formData, domain: e.target.value })}',
      'required',
      'className="form-input"',
    ],
  },
  {
    key: 'subdomain',
    label: tagAt('htmlFor={ids.subdomain}', 'label'),
    tag: tagAt('id={ids.subdomain}', 'input'),
    kind: 'input',
    visible: 'Subdomain',
    core: [
      'type="text"',
      'onChange={(e) => setFormData({ ...formData, subdomain: e.target.value })}',
      'className="form-input"',
      'placeholder="e.g., Algebra"',
    ],
  },
  {
    key: 'description',
    label: tagAt('htmlFor={ids.description}', 'label'),
    tag: tagAt('id={ids.description}', 'textarea'),
    kind: 'textarea',
    visible: 'Description',
    core: [
      'onChange={(e) => setFormData({ ...formData, description: e.target.value })}',
      'className="form-input min-h-[80px] resize-none"',
      'placeholder="Describe what this concept covers..."',
    ],
  },
  {
    key: 'tags',
    label: tagAt('htmlFor={ids.tags}', 'label'),
    tag: tagAt('id={ids.tags}', 'input'),
    kind: 'input',
    visible: 'Tags (comma-separated)',
    core: [
      'type="text"',
      'onChange={(e) => setFormData({ ...formData, tags: e.target.value })}',
      'className="form-input"',
      'placeholder="e.g., algebra, equations, foundational"',
    ],
  },
];

describe('/admin/concepts: the six Concept form fields are labelled', () => {
  it('declares six ids in one object right after filterSelectId', () => {
    const filterCall = 'const filterSelectId = useId();';
    assert.equal(page.split(filterCall).length - 1, 1, 'the filter id call stays');
    const block = page.slice(page.indexOf(filterCall) + filterCall.length);
    const match = block.match(/^\n\s*const ids = \{([\s\S]*?)\n\s*\};/);
    assert.ok(match, 'a single ids object follows the filter call');
    const body = match[1];
    assert.equal(count(body, /useId\(\)/g), 6, 'the object generates six ids');
    for (const { key } of FIELDS) {
      assert.match(body, new RegExp(`\\b${key}: useId\\(\\)`), `the ${key} id is generated`);
    }
    const idsAt = page.indexOf('const ids = {');
    const memoAt = page.indexOf('const filteredConcepts = useMemo');
    assert.ok(idsAt > page.indexOf(filterCall), 'the ids object follows the filter id');
    assert.ok(idsAt < memoAt, 'the ids object precedes the filter logic');
    assert.ok(page.includes('const filterSelectId = useId();'), 'filterSelectId is untouched');
  });

  it('pairs each label and field with the same id, label htmlFor first', () => {
    for (const { key, label, tag } of FIELDS) {
      assert.ok(
        label.startsWith(`<label htmlFor={ids.${key}}`),
        `the ${key} label starts with its htmlFor`,
      );
      assert.match(
        tag,
        new RegExp(`^<${FIELDS.find((f) => f.key === key)!.kind}\\s+id=\\{ids\\.${key}\\}`),
        `the ${key} field starts with its matching id`,
      );
      assert.ok(label.includes('className="form-label"'), `the ${key} label keeps its class`);
    }
  });

  it('keeps every visible label intact, including the required star', () => {
    for (const { key, visible } of FIELDS) {
      const start = page.indexOf(`<label htmlFor={ids.${key}}`);
      const end = page.indexOf('</label>', start) + '</label>'.length;
      const flat = page.slice(start, end).replace(/\s+/g, ' ');
      assert.ok(flat.includes(visible.replace(/\s+/g, ' ')), `the ${key} visible label stays`);
    }
    assert.equal(count(page, /<span className="text-destructive">\*<\/span>/g), 3, 'three required stars stay');
  });

  it('keeps each field core untouched', () => {
    for (const { key, tag, core } of FIELDS) {
      for (const part of core) {
        assert.ok(tag.includes(part), `the ${key} field keeps ${part}`);
      }
    }
    for (const [key, binding] of FIELD_ANCHORS) {
      assert.equal(count(page, new RegExp(binding.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')), 1, `${key} keeps one value binding`);
    }
  });

  it('adds no extra naming attribute to the six fields', () => {
    for (const { key, tag } of FIELDS) {
      assert.equal(tag.includes('aria-label='), false, `${key} gains no aria-label`);
      assert.equal(tag.includes('aria-labelledby='), false, `${key} gains no aria-labelledby`);
      assert.equal(tag.includes('name='), false, `${key} gains no name`);
      assert.equal(tag.includes('role='), false, `${key} gains no role`);
      assert.equal(tag.includes('tabIndex'), false, `${key} gains no tab order`);
    }
  });
});

describe('/admin/concepts: the surrounding form stays locked', () => {
  it('keeps the domain filter labelled and the sliders named by PR #298', () => {
    assert.ok(page.includes('<label htmlFor={filterSelectId}'), 'the filter label stays wired');
    assert.equal(count(page, /id=\{filterSelectId\}/g), 1, 'the filter select keeps its id');
    assert.equal(count(page, /type="range"/g), 3, 'the three sliders stay');
    assert.equal(count(page, /aria-label=/g), 7, 'four icon buttons plus three sliders');
    for (const name of ['Difficulty (1-10)', 'Cognitive load', 'Abstractness']) {
      assert.ok(page.includes(`aria-label="${name}"`), `${name} keeps its accessible name`);
    }
    assert.equal(count(page, /id=\{ids\./g), 6, 'the sliders gain no form-field id');
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /htmlFor/g), 7, 'the filter label plus six form labels');
    assert.equal(count(page, / id=/g), 7, 'the filter select plus six form fields');
    assert.equal(count(page, /useId\(\)/g), 7, 'the filter id plus six form ids');
    assert.equal(count(page, /aria-label=/g), 7, 'four icon buttons plus three sliders');
    assert.equal(count(page, /type="range"/g), 3, 'three sliders');
    assert.equal(count(page, /<input/g), 7, 'four text inputs plus three sliders');
    assert.equal(count(page, /type="button"/g), 7, 'seven plain buttons');
    assert.equal(count(page, /type="submit"/g), 1, 'one submit button');
    assert.equal(count(page, /aria-busy/g), 2, 'the save and delete markers stay');
    assert.equal(count(page, /aria-live/g), 2, 'the two status lines stay');
    assert.equal(count(page, /disabled=/g), 4, 'the id, save and delete guards stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(readFileSync(file, 'utf8').includes('form-field-labels'), false, `${file} gained label wiring`);
    }
  });
});

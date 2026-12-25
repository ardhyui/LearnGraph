/**
 * The decorative SVG behind `EtherealShadow` is hidden from assistive tech.
 *
 * `src/components/ui/ethereal-shadow.tsx` renders `<svg style={{ position:
 * 'absolute' }}>` as the filter backdrop for the animated hue-rotate effect.
 * Without `aria-hidden`, a screen reader can announce the decorative
 * feTurbulence/feColorMatrix filter nodes when the backdrop is on screen.
 * This file locks `aria-hidden="true"` on that `<svg>`, the untouched filter
 * nodes and instance id, and that no server function, RPC schema or migration
 * was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FILE = join(ROOT, 'src', 'components', 'ui', 'ethereal-shadow.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const component = source(FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

describe('EtherealShadow: the decorative svg is hidden from assistive tech', () => {
  it('marks the single svg as aria-hidden', () => {
    assert.equal(count(component, /<svg/g), 1, 'the component renders one svg');
    assert.equal(count(component, /aria-hidden="true"/g), 1, 'the svg is marked aria-hidden');
    assert.ok(
      component.includes('<svg style={{ position: \'absolute\' }} aria-hidden="true">'),
      'aria-hidden is added without changing the style',
    );
  });

  it('keeps the filter nodes and instance id untouched', () => {
    assert.ok(component.includes('<feTurbulence'), 'feTurbulence stays');
    assert.ok(component.includes('<feColorMatrix'), 'feColorMatrix stays');
    assert.ok(component.includes('useId()'), 'useId stays');
    assert.ok(component.includes('shadowoverlay-'), 'the instance id prefix stays');
  });
});

describe('EtherealShadow: no new data path', () => {
  it('adds no server function, RPC call or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(component), false, 'the component adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('ethereal-shadow'), false, `${file} gained shadow wiring`);
    }
  });
});
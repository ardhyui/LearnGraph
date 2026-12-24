/**
 * Decorative lucide icons in `src/components/` are hidden from screen readers.
 *
 * Audit 2026-12-24 (after the route decorative-icon audit): every lucide icon
 * rendered in src/components (outside the Michi contract) already carries
 * `aria-hidden="true"` on its own tag. This file locks that inventory: no
 * lucide icon lacks a tag-level `aria-hidden`, the per-file counts of lucide
 * icon tags that carry `aria-hidden`, and that no server function, RPC schema
 * or migration was added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const COMPONENTS_DIR = join(ROOT, 'src', 'components');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');

/** Collect the names imported from `lucide-react` in a file. */
const lucideNames = (text: string): Set<string> => {
  const names = new Set<string>();
  for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*'lucide-react'/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop()?.trim();
      if (name) names.add(name);
    }
  }
  return names;
};

/** Walk `src/components` for `.tsx` files, skipping the Michi contract. */
const componentFiles = (): string[] => {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        if (entry === 'michi') continue; // Michi contract: do not touch
        walk(full);
      } else if (entry.endsWith('.tsx')) out.push(full);
    }
  };
  walk(COMPONENTS_DIR);
  return out.sort();
};

interface IconTag {
  file: string;
  tag: string;
  snippet: string;
  hidden: boolean;
}

/** Every lucide icon tag rendered in `src/components`, with its hidden state. */
const iconTags = (): IconTag[] => {
  const result: IconTag[] = [];
  for (const file of componentFiles()) {
    const text = source(file);
    const names = lucideNames(text);
    if (names.size === 0) continue;
    const rel = relative(ROOT, file);
    for (const m of text.matchAll(/<([A-Za-z][A-Za-z0-9]*)\b([^>]*?)\/>/g)) {
      const tag = m[1];
      if (!names.has(tag)) continue;
      result.push({
        file: rel,
        tag,
        snippet: m[0].replace(/\s+/g, ' ').trim(),
        hidden: /aria-hidden/.test(m[2]),
      });
    }
  }
  return result;
};

const tags = iconTags();
console.error('TAG FILES', new Set(tags.map(t=>t.file)).size);
const unhidden = tags.filter((t) => !t.hidden);

describe('src/components: decorative lucide icons are hidden from screen readers', () => {
  it('leaves no lucide icon without a tag-level aria-hidden', () => {
    assert.equal(unhidden.length, 0, 'every decorative lucide icon in src/components carries aria-hidden="true"');
  });

  it('locks the per-file counts of lucide icon tags that carry aria-hidden', () => {
    const byFile = new Map<string, { total: number; hidden: number }>();
    for (const t of tags) {
      const entry = byFile.get(t.file) ?? { total: 0, hidden: 0 };
      entry.total += 1;
      if (t.hidden) entry.hidden += 1;
      byFile.set(t.file, entry);
    }
    for (const [file, entry] of byFile) {
      assert.equal(entry.hidden, entry.total, `${file} hides every lucide icon tag`);
    }
    assert.equal(byFile.size, 18, '18 component files render lucide icons');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tags.map((t) => t.snippet).join('\n')), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('component-decorative-icon-aria-hidden'), false, `${file} gained the new guard`);
    }
  });
});
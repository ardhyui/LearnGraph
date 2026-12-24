/**
 * Decorative lucide icons in `src/routes/` are hidden from screen readers.
 *
 * Audit 2026-12-23 (after the route icon-button `aria-label` audit): every
 * lucide icon rendered in src/routes (outside the Michi contract)
 * already carries `aria-hidden="true"` on its own tag, except for a single
 * `BarChart3` in `src/routes/progress.tsx` (~135) that sits inside a
 * `<div aria-hidden="true">` container and therefore needs no attribute of its
 * own. This file locks that inventory: the one icon that is intentionally left
 * without a tag-level `aria-hidden` (and that it stays inside an
 * `aria-hidden` container), the per-file counts of lucide icon tags that carry
 * `aria-hidden`, and that no server function, RPC schema or migration was
 * added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const ROUTES_DIR = join(ROOT, 'src', 'routes');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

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

/** Walk `src/routes` for `.tsx` files. */
const routeFiles = (): string[] => {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry.endsWith('.tsx')) out.push(full);
    }
  };
  walk(ROUTES_DIR);
  return out.sort();
};

interface IconTag {
  file: string;
  tag: string;
  snippet: string;
  hidden: boolean;
}

/** Every lucide icon tag rendered in `src/routes`, with its hidden state. */
const iconTags = (): IconTag[] => {
  const result: IconTag[] = [];
  for (const file of routeFiles()) {
    const text = source(file);
    const names = lucideNames(text);
    if (names.size === 0) continue;
    const rel = relative(ROOT, file);
    // self-closing tags only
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
const unhidden = tags.filter((t) => !t.hidden);

describe('src/routes: decorative lucide icons are hidden from screen readers', () => {
  it('leaves exactly one icon without a tag-level aria-hidden, and it is nested in an aria-hidden container', () => {
    assert.equal(unhidden.length, 1, 'only one lucide icon lacks aria-hidden on its own tag');
    assert.equal(unhidden[0].file, 'src/routes/progress.tsx', 'the unhidden icon is in progress.tsx');
    assert.equal(unhidden[0].tag, 'BarChart3', 'the unhidden icon is BarChart3');
    assert.equal(
      unhidden[0].snippet,
      '<BarChart3 className="w-6 h-6 text-white" />',
      'the unhidden icon keeps its exact tag',
    );
    const progress = source(join(ROUTES_DIR, 'progress.tsx'));
    assert.ok(
      progress.includes('aria-hidden="true"\n            >\n              <BarChart3 className="w-6 h-6 text-white" />'),
      'that BarChart3 stays inside an aria-hidden container',
    );
  });

  it('locks the per-file counts of lucide icon tags that carry aria-hidden', () => {
    const byFile = new Map<string, { total: number; hidden: number }>();
    for (const t of tags) {
      const entry = byFile.get(t.file) ?? { total: 0, hidden: 0 };
      entry.total += 1;
      if (t.hidden) entry.hidden += 1;
      byFile.set(t.file, entry);
    }
    // Every route file that renders lucide icons has all of them hidden,
    // except progress.tsx which keeps one icon inside an aria-hidden container.
    for (const [file, entry] of byFile) {
      if (file === 'src/routes/progress.tsx') {
        assert.equal(entry.total, 8, `${file} keeps 8 lucide icon tags`);
        assert.equal(entry.hidden, 7, `${file} keeps 7 tag-level aria-hidden icons`);
      } else {
        assert.equal(entry.hidden, entry.total, `${file} hides every lucide icon tag`);
      }
    }
    assert.equal(byFile.size, 25, '25 route files render lucide icons');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(tags.map((t) => t.snippet).join('\n')), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('route-decorative-icon-aria-hidden'), false, `${file} gained the new guard`);
    }
  });
});
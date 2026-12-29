/**
 * Finishing the profile save is announced (/profile).
 *
 * The polite status line in the **My learning** card used to go quiet after
 * "Saving your profile…": a screen reader user heard the busy phase and then
 * silence, and never learned that saving finished (WCAG 4.1.3 Status
 * Messages). The completion was only visible in the success banner
 * (`data-testid="profile-success"`), never announced.
 *
 * This file locks the status expression: the busy branch keeps its copy, the
 * idle branch announces "Profile saved." when `success` is set, and the line
 * still clears otherwise, so the region never announces something that is not
 * on screen. The line keeps `role="status"`, `aria-live="polite"` and
 * `sr-only`, remains the card's only polite live region, and no state,
 * handler, live region, focus move, server function, RPC schema or migration
 * is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'profile.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const saveIdx = page.indexOf('onClick={saveProfile}');
assert.ok(saveIdx > 0, 'the Save Profile button is rendered');
const statusStart = page.indexOf('<p role="status" aria-live="polite"', saveIdx);
assert.ok(statusStart > saveIdx, 'the status line follows the Save Profile button');
const statusEnd = page.indexOf('</p>', statusStart) + '</p>'.length;
const STATUS = page.slice(statusStart, statusEnd);
const statusFlat = STATUS.replace(/\s*\n\s*/g, ' ');

describe('/profile: the save status line announces the finished result', () => {
  it('keeps the sr-only polite status line', () => {
    assert.ok(
      STATUS.startsWith('<p role="status" aria-live="polite" className="sr-only">'),
      'the line is a sr-only paragraph carrying role and politeness',
    );
    assert.ok(STATUS.endsWith('</p>'), 'the line stays a single paragraph');
    assert.equal(count(page, /aria-live="polite"/g), 3, 'three polite live regions on the page');
    assert.equal(count(page, /role="status"/g), 4, 'four status lines on the page');
    assert.equal(count(page, /role="alert"/g), 1, 'the one existing alert role stays');
  });

  it('keeps the busy branch and announces the result when saving finishes', () => {
    assert.ok(
      statusFlat.includes("{saving ? 'Saving your profile…' : success ? 'Profile saved.' : ''}"),
      'the busy copy stays, then the result is announced, otherwise the line clears',
    );
    assert.equal(count(page, /Saving your profile…/g), 1, 'the saving copy appears once');
    assert.equal(count(page, /Profile saved\./g), 1, 'the result copy appears once');
  });

  it('takes the result from success', () => {
    assert.ok(statusFlat.includes('success ?'), 'the result is only announced when success is set');
    assert.ok(statusFlat.includes("'Profile saved.'"), 'the announcement uses the saved copy');
  });

  it('stays silent while saving or when nothing succeeded', () => {
    assert.ok(statusFlat.includes('saving ?'), 'the saving branch takes over while saving');
    assert.ok(statusFlat.includes(": ''}"), 'the fallback stays empty');
  });
});

describe('/profile: the announcement adds no new wiring', () => {
  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migration/i.test(page), false);
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      const other = source(file);
      assert.equal(other.includes('Profile saved.'), false, `${file} gained the announcement copy`);
    }
  });
});
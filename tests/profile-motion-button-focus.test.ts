/**
 * Keyboard focus is visible on the three `<motion.button>` of `/profile`
 * (`src/routes/profile.tsx`).
 *
 * The cards that pick how the learning-style profile is filled in, plus
 * **Surprise Me!** and **Save Profile**, are motion buttons with literal or
 * `cn(...)` classes and no `type` or `:focus-visible` style — and
 * `src/styles.css` has no global rule — so a keyboard user tabbing through the
 * mode cards or the save footer saw no focus indicator, and the buttons could
 * act as submits if the markup ever moved inside a form. The two icons also had
 * no `aria-hidden`, so screen readers read decorative names next to the labels.
 *
 * This file locks the exact focus wiring of the three buttons (the mode card's
 * `type="button"` right after its `key`, the other two starting with it; the
 * focus pair as the last `cn(...)` argument after the conditional with a
 * closing comma, and at the end of the two literal classes), both icons hidden
 * from assistive tech, the untouched handlers/`disabled`/`aria-busy`/
 * `aria-pressed`/labels/locked-card flow, the file-wide counts, and that no
 * server function, RPC schema or migration was added.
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

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The whole `<motion.button>` element that contains `anchor`. */
const motionButtonAt = (anchor: string): string => {
  const anchorIdx = page.indexOf(anchor);
  assert.ok(anchorIdx > 0, `the "${anchor}" anchor is rendered`);
  const open = page.lastIndexOf('<motion.button', anchorIdx);
  assert.ok(open >= 0, 'the anchor has a motion-button opening tag');
  const close = page.indexOf('</motion.button>', open) + '</motion.button>'.length;
  return page.slice(open, close);
};

const MODE_CARD = motionButtonAt('key={mode}');
const SURPRISE = motionButtonAt('onClick={handleSurpriseMe}');
const SAVE = motionButtonAt('onClick={saveProfile}');

describe('/profile motion buttons: each shows keyboard focus', () => {
  it('the mode card adds type="button" right after key, before motion and handler', () => {
    assert.match(MODE_CARD, /key=\{mode\}\s+type="button"/, 'type follows the key');
    const typeAt = MODE_CARD.indexOf('type="button"');
    assert.ok(typeAt < MODE_CARD.indexOf('whileHover='), 'type comes before whileHover');
    assert.ok(typeAt < MODE_CARD.indexOf('whileTap='), 'type comes before whileTap');
    assert.ok(typeAt < MODE_CARD.indexOf('onClick='), 'type comes before the handler');
    assert.ok(typeAt < MODE_CARD.indexOf('className='), 'type comes before the class');
  });

  it('the mode card ends its cn(...) with the focus pair after the conditional', () => {
    assert.ok(
      MODE_CARD.includes(
        "'p-4 rounded-xl border transition-all duration-200 text-left relative',",
      ),
      'the base class stays',
    );
    assert.ok(
      MODE_CARD.includes(
        '`bg-gradient-to-br ${config.color} text-white border-transparent shadow-lg`',
      ),
      'the active branch stays',
    );
    assert.ok(
      MODE_CARD.includes("'bg-muted/50 border-border opacity-50 cursor-not-allowed'"),
      'the locked branch stays',
    );
    assert.ok(
      MODE_CARD.includes(
        "'bg-secondary/50 hover:bg-secondary border-border',\n                      'focus-visible:outline-2 focus-visible:outline-primary',\n                    )}",
      ),
      'the idle branch is comma-closed and followed by the focus pair as the last argument',
    );
    assert.equal(count(MODE_CARD, /focus-visible/g), 2, 'the mode card has both focus classes once');
  });

  it('Surprise Me! and Save Profile start with type="button" and end with the focus pair', () => {
    for (const [name, element, className] of [
      [
        'Surprise Me!',
        SURPRISE,
        'px-5 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-medium shadow-lg shadow-pink-500/25 flex items-center gap-2',
      ],
      [
        'Save Profile',
        SAVE,
        'px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-purple-500 text-white font-medium shadow-lg shadow-primary/25 flex items-center gap-2 disabled:opacity-50',
      ],
    ] as const) {
      assert.match(element, /^<motion\.button\s+type="button"/, `${name} starts with its type`);
      assert.ok(
        element.indexOf('type="button"') < element.indexOf('whileHover='),
        `${name} puts type before whileHover`,
      );
      assert.ok(
        element.indexOf('type="button"') < element.indexOf('className='),
        `${name} puts type before its class`,
      );
      assert.ok(element.includes(`className="${className} ${FOCUS_PAIR}"`), `${name} keeps its exact classes`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes once`);
    }
  });

  it('both icons are hidden from assistive technology', () => {
    assert.ok(SURPRISE.includes('<Shuffle className="w-5 h-5" aria-hidden="true" />'), 'the Surprise Me! icon stays hidden');
    assert.ok(SAVE.includes('<Save className="w-5 h-5" aria-hidden="true" />'), 'the Save Profile icon stays hidden');
  });
});

describe('/profile motion buttons: behaviour and copy stay locked', () => {
  it('keeps the mode-card handlers, pressed state and locked flow', () => {
    assert.ok(MODE_CARD.includes('whileHover={!isLocked ? { scale: 1.02 } : {}}'), 'the hover motion stays');
    assert.ok(MODE_CARD.includes('whileTap={!isLocked ? { scale: 0.98 } : {}}'), 'the tap motion stays');
    assert.ok(
      MODE_CARD.includes('onClick={() => !isLocked && setActiveMode(mode)}'),
      'the mode handler stays guarded',
    );
    assert.ok(MODE_CARD.includes('disabled={!!isLocked}'), 'locked cards stay disabled');
    assert.ok(MODE_CARD.includes('aria-pressed={isActive}'), 'the pressed state stays');
    assert.ok(MODE_CARD.includes('{config.label}'), 'the card label stays');
    assert.ok(MODE_CARD.includes('<Lock className="w-3 h-3 text-muted-foreground" aria-hidden="true" />'), 'the lock marker stays hidden');
  });

  it('keeps the Surprise Me! handler and leaves it without busy wiring', () => {
    assert.ok(SURPRISE.includes('whileHover={{ scale: 1.02 }}'), 'the hover motion stays');
    assert.ok(SURPRISE.includes('whileTap={{ scale: 0.98 }}'), 'the tap motion stays');
    assert.ok(SURPRISE.includes('onClick={handleSurpriseMe}'), 'the handler stays');
    assert.ok(SURPRISE.includes('Surprise Me!'), 'the label stays');
    assert.equal(SURPRISE.includes('disabled'), false, 'Surprise Me! gains no disabled');
    assert.equal(SURPRISE.includes('aria-busy'), false, 'Surprise Me! gains no aria-busy');
  });

  it('keeps the Save Profile handler, disabled/aria-busy and label', () => {
    assert.ok(SAVE.includes('onClick={saveProfile}'), 'the save handler stays');
    assert.ok(SAVE.includes('disabled={saving}'), 'disabled stays driven by saving');
    assert.ok(SAVE.includes('aria-busy={saving}'), 'aria-busy stays driven by saving');
    assert.ok(
      SAVE.indexOf('disabled={saving}') < SAVE.indexOf('aria-busy={saving}'),
      'aria-busy stays right after disabled',
    );
    assert.ok(SAVE.includes("{saving ? 'Saving...' : 'Save Profile'}"), 'the label stays');
  });

  it('keeps the save block and its status line untouched', () => {
    assert.ok(
      page.includes("{saving ? 'Saving your profile…' : success ? 'Profile saved.' : ''}"),
      'the Saves status line stays',
    );
    assert.ok(
      page.includes('<p role="status" aria-live="polite" className="sr-only">'),
      'the polite status line stays',
    );
  });

  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 60, '43 old focus classes plus the three new pairs plus the setup link\'s two plus the three slider trios');
    assert.equal(count(page, /<button/g), 20, 'the plain buttons stay');
    assert.equal(count(page, /<motion\.button/g), 3, 'the mode card, Surprise Me! and Save stay');
    assert.equal(count(page, /type="button"/g), 23, '20 old plus the three motion buttons');
    assert.equal(count(page, /type="submit"/g), 0, 'no submit button is introduced');
    assert.equal(count(page, /aria-busy=/g), 6, 'the existing busy markers stay');
    assert.equal(count(page, /aria-hidden/g), 35, 'thirty old plus the five status icons hidden by the later audit');
    assert.equal(count(page, /aria-pressed/g), 7, 'the existing pressed states stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(/createServerFn|graphCall|rpc-schemas|migrat/i.test(page), false, 'the page adds no data path');
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained profile focus styles`);
    }
  });
});

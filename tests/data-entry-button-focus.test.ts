/**
 * Keyboard focus is visible on all ten buttons of the data entry page
 * (`src/routes/data-entry.tsx`).
 *
 * The page renders ten buttons: the two empty-state shortcuts **Add your
 * first learner** and **Add your first concept**, the Form and JSON input mode
 * toggles, the psychometric category accordion header, the **Clear scores**
 * draft shortcut and the four form submits (learner, concept, prerequisite and
 * knowledge state). None of them had a `:focus-visible` style, while
 * `src/styles.css` has no global rule, so a keyboard user tabbing through the
 * page saw no focus indicator. The two empty state buttons also had no `type`,
 * which would make them submit buttons if they ever moved inside a form. This
 * file locks **type** first on all ten, the exact class string or `cn(...)`
 * argument with the two focus classes appended at the end, each handler, icon
 * and label, the existing `disabled`/`aria-busy` wiring and the file-wide
 * counts. No server function, RPC schema or migration is added.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PAGE_FILE = join(ROOT, 'src', 'routes', 'data-entry.tsx');
const MIGRATIONS_FILE = join(ROOT, 'src', 'lib', 'migrations.ts');
const SCHEMAS_FILE = join(ROOT, 'src', 'lib', 'graph', 'rpc-schemas.ts');

const source = (file: string) => readFileSync(file, 'utf8');
const page = source(PAGE_FILE);

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

const FOCUS_PAIR = 'focus-visible:outline-2 focus-visible:outline-primary';

/** The whole `<button>...</button>` element around a unique anchor. */
const buttonAt = (anchor: string) => {
  assert.equal(page.split(anchor).length - 1, 1, `the "${anchor}" anchor appears once`);
  const idx = page.indexOf(anchor);
  const open = page.lastIndexOf('<button', idx);
  assert.ok(open >= 0, `the "${anchor}" button has an opening tag`);
  const close = page.indexOf('</button>', open);
  assert.ok(close > open, `the "${anchor}" button is closed`);
  return page.slice(open, close + '</button>'.length);
};

const ADD_LEARNER = buttonAt('Add your first learner');
const ADD_CONCEPT = buttonAt('Add your first concept');
const FORM_TOGGLE = buttonAt("onClick={() => setLearnerInputMode('form')}");
const JSON_TOGGLE = buttonAt("onClick={() => setLearnerInputMode('json')}");
const CATEGORY = buttonAt('onClick={() => toggleCategory(category)}');
const CLEAR_SCORES = buttonAt('onClick={() => setPsychometricScores({})}');
const LEARNER_SUBMIT = buttonAt('disabled={savingLearner}');
const CONCEPT_SUBMIT = buttonAt('disabled={savingConcept}');
const PREREQ_SUBMIT = buttonAt('disabled={savingPrerequisite}');
const STATE_SUBMIT = buttonAt('disabled={savingKnowledgeState}');

/** Literal-class buttons: exact class string with the focus pair at the end. */
const LITERAL_BUTTONS: Array<{ name: string; element: string; className: string; type: string }> = [
  {
    name: 'empty state Add your first learner',
    element: ADD_LEARNER,
    className: `text-emerald-500 text-sm hover:underline flex items-center gap-1 mx-auto ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'empty state Add your first concept',
    element: ADD_CONCEPT,
    className: `text-purple-500 text-sm hover:underline flex items-center gap-1 mx-auto ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'psychometric category header',
    element: CATEGORY,
    className: `w-full px-3 py-2 flex items-center justify-between text-left hover:bg-accent transition-colors ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'clear scores shortcut',
    element: CLEAR_SCORES,
    className: `rounded px-1.5 py-0.5 font-medium text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_PAIR}`,
    type: 'button',
  },
  {
    name: 'learner submit',
    element: LEARNER_SUBMIT,
    className: `btn btn-success w-full ${FOCUS_PAIR}`,
    type: 'submit',
  },
  {
    name: 'concept submit',
    element: CONCEPT_SUBMIT,
    className: `btn w-full bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-600/20 ${FOCUS_PAIR}`,
    type: 'submit',
  },
  {
    name: 'prerequisite submit',
    element: PREREQ_SUBMIT,
    className: `btn w-full bg-amber-600 text-white hover:bg-amber-700 shadow-lg shadow-amber-600/20 ${FOCUS_PAIR}`,
    type: 'submit',
  },
  {
    name: 'knowledge state submit',
    element: STATE_SUBMIT,
    className: `btn w-full bg-cyan-600 text-white hover:bg-cyan-700 shadow-lg shadow-cyan-600/20 ${FOCUS_PAIR}`,
    type: 'submit',
  },
];

/** `cn(...)` toggle buttons: focus pair as the last argument after the conditional. */
const CN_BUTTONS: Array<{ name: string; element: string; mode: string; base: string }> = [
  {
    name: 'Form toggle',
    element: FORM_TOGGLE,
    mode: 'form',
    base: 'px-3 py-1.5 text-xs font-medium rounded-md transition-all',
  },
  {
    name: 'JSON toggle',
    element: JSON_TOGGLE,
    mode: 'json',
    base: 'px-3 py-1.5 text-xs font-medium rounded-md transition-all',
  },
];

describe('/data-entry: every button shows keyboard focus', () => {
  it('each literal class ends with the focus pair exactly once', () => {
    for (const { name, element, className } of LITERAL_BUTTONS) {
      assert.ok(element.includes(`className="${className}"`), `${name} keeps its exact classes`);
      assert.ok(className.endsWith(FOCUS_PAIR), `${name} ends with the focus pair`);
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('both toggles pass the focus pair as the last cn() argument', () => {
    for (const { name, element, mode, base } of CN_BUTTONS) {
      const classAt = element.indexOf('className={cn(');
      assert.ok(classAt > 0, `${name} still uses cn(...)`);
      const cnBody = element.slice(classAt, element.indexOf(')}', classAt));
      assert.ok(cnBody.includes(`'${base}',`), `${name} keeps its base classes`);
      assert.ok(
        cnBody.includes(`learnerInputMode === '${mode}'`),
        `${name} keeps its conditional branch`,
      );
      assert.match(
        cnBody,
        new RegExp(`\\n\\s*'${FOCUS_PAIR}',\\n\\s*$`),
        `${name} ends cn() with the focus pair as the last argument`,
      );
      assert.equal(count(element, /focus-visible/g), 2, `${name} has both focus classes`);
    }
  });

  it('each button declares its type as the first attribute', () => {
    for (const { name, element, type } of [...LITERAL_BUTTONS, ...CN_BUTTONS.map((b) => ({ ...b, type: 'button' }))]) {
      assert.match(element, new RegExp(`^<button\\s+type="${type}"`), `${name} starts with its type`);
    }
  });

  it('keeps type before the handler and the class', () => {
    for (const { name, element } of [...LITERAL_BUTTONS, ...CN_BUTTONS]) {
      const typeAt = element.indexOf('type="');
      assert.ok(typeAt > 0, `${name} declares its type`);
      if (element.includes('onClick=')) {
        assert.ok(typeAt < element.indexOf('onClick='), `${name} puts type before its handler`);
      }
      assert.ok(typeAt < element.indexOf('className='), `${name} puts type before its class`);
    }
  });
});

describe('/data-entry: the buttons keep their behaviour', () => {
  it('the empty state shortcuts still switch tabs', () => {
    assert.ok(ADD_LEARNER.includes("onClick={() => setActiveTab('learners')}"), 'learner switches tab');
    assert.ok(ADD_LEARNER.includes('Add your first learner'), 'learner keeps its label');
    assert.ok(ADD_CONCEPT.includes("onClick={() => setActiveTab('concepts')}"), 'concept switches tab');
    assert.ok(ADD_CONCEPT.includes('Add your first concept'), 'concept keeps its label');
    for (const [name, element] of [
      ['learner', ADD_LEARNER],
      ['concept', ADD_CONCEPT],
    ] as const) {
      assert.ok(element.includes('<Plus className="w-3 h-3" aria-hidden="true" />'), `${name} keeps its icon`);
    }
    assert.equal(ADD_LEARNER.includes('disabled='), false, 'the learner shortcut stays unconditional');
    assert.equal(ADD_CONCEPT.includes('disabled='), false, 'the concept shortcut stays unconditional');
  });

  it('both toggles still switch the learner input mode', () => {
    for (const { name, element, mode } of CN_BUTTONS) {
      assert.ok(
        element.includes(`onClick={() => setLearnerInputMode('${mode}')}`),
        `${name} keeps its handler`,
      );
    }
    assert.ok(FORM_TOGGLE.includes('<FileText className="w-3 h-3 inline mr-1" aria-hidden="true" />'), 'Form keeps its icon');
    assert.ok(FORM_TOGGLE.includes('\n                        Form\n'), 'Form keeps its label');
    assert.ok(JSON_TOGGLE.includes('<Code className="w-3 h-3 inline mr-1" aria-hidden="true" />'), 'JSON keeps its icon');
    assert.ok(JSON_TOGGLE.includes('\n                        JSON\n'), 'JSON keeps its label');
  });

  it('the category header keeps its toggle, state, icons and counts', () => {
    assert.ok(CATEGORY.includes('onClick={() => toggleCategory(category)}'), 'the toggle stays');
    assert.ok(
      CATEGORY.includes('aria-expanded={expandedCategories.includes(category)}'),
      'the expanded state is announced',
    );
    assert.ok(CATEGORY.includes('<ChevronDown className="w-4 h-4" aria-hidden="true" />'), 'the open chevron stays');
    assert.ok(CATEGORY.includes('<ChevronRight className="w-4 h-4" aria-hidden="true" />'), 'the closed chevron stays');
    assert.ok(
      CATEGORY.includes('{domains.filter(d => psychometricScores[d.id]).length}/{domains.length}'),
      'the score count stays',
    );
    assert.equal(CATEGORY.includes('aria-expanded'), true, 'aria-expanded stays on the header');
  });

  it('the four submits keep their classes, labels and busy wiring in order', () => {
    const labels: Array<[string, ReturnType<typeof buttonAt>, string, string]> = [
      ['learner', LEARNER_SUBMIT, "{learnerInputMode === 'json' ? 'Submit JSON' : 'Add Learner'}", 'savingLearner'],
      ['concept', CONCEPT_SUBMIT, 'Add Concept', 'savingConcept'],
      ['prerequisite', PREREQ_SUBMIT, 'Add Prerequisite Edge', 'savingPrerequisite'],
      ['knowledge state', STATE_SUBMIT, 'Save Knowledge State', 'savingKnowledgeState'],
    ];
    for (const [name, element, label, state] of labels) {
      assert.ok(element.includes(label), `${name} keeps its label`);
      assert.ok(element.includes(`disabled={${state}}`), `${name} disabled is driven by ${state}`);
      assert.ok(element.includes(`aria-busy={${state}}`), `${name} aria-busy is driven by ${state}`);
      const classAt = element.indexOf('className=');
      const disabledAt = element.indexOf(`disabled={${state}}`);
      const busyAt = element.indexOf(`aria-busy={${state}}`);
      assert.ok(classAt < disabledAt && disabledAt < busyAt, `${name} keeps class, disabled, aria-busy order`);
    }
  });
});

describe('/data-entry: the page structure stays', () => {
  it('keeps the four forms, their status lines and the data lists', () => {
    for (const handler of ['handleAddLearner', 'handleAddConcept', 'handleAddPrerequisite', 'handleAddKnowledgeState']) {
      assert.ok(page.includes(`<form onSubmit={${handler}}`), `the ${handler} form stays`);
    }
    for (const status of [
      "{savingLearner ? 'Adding the learner…' : ''}",
      "{savingConcept ? 'Adding the concept…' : ''}",
      "{savingPrerequisite ? 'Adding the prerequisite…' : ''}",
      "{savingKnowledgeState ? 'Saving the knowledge state…' : ''}",
    ]) {
      assert.ok(page.includes(status), `the status line ${status} stays`);
    }
    assert.ok(page.includes('aria-label="Recent learners"'), 'the learner list stays');
    assert.ok(page.includes('aria-label="Recent concepts"'), 'the concept list stays');
    assert.ok(page.includes("const [learnerInputMode, setLearnerInputMode] = useState"), 'the input mode state stays');
  });
});

describe('/data-entry: the file counts stay locked', () => {
  it('matches the file-wide counts', () => {
    assert.equal(count(page, /focus-visible/g), 30, 'a focus pair on the ten buttons and five motion buttons');
    assert.equal(count(page, /<button/g), 10, 'the ten buttons stay');
    assert.equal(count(page, /type="button"/g), 11, 'six plain buttons and five motion buttons');
    assert.equal(count(page, /type="submit"/g), 4, 'four submit buttons');
    assert.equal(count(page, /aria-busy/g), 4, 'the four submit markers stay');
    assert.equal(count(page, /aria-live/g), 5, 'the five status lines stay');
    assert.equal(count(page, /aria-expanded/g), 1, 'the accordion header is the one expandable button');
    assert.equal(count(page, /disabled=/g), 4, 'the four submit guards stay');
    assert.equal(count(page, /aria-label=/g), 5, 'the list and panel labels stay');
    assert.equal(count(page, /className="sr-only"/g), 4, 'the four sr-only status nodes stay');
  });

  it('adds no server function, RPC schema or migration', () => {
    assert.equal(
      /createServerFn|graphCall|rpc-schemas|migration/i.test(page),
      false,
      'the page adds no data path',
    );
    for (const file of [MIGRATIONS_FILE, SCHEMAS_FILE]) {
      assert.equal(source(file).includes(FOCUS_PAIR), false, `${file} gained page focus styles`);
    }
  });
});

import { STORAGE_KEY, blankRecords, parseRecords, demoRecords } from './records.mjs';
import { calculateCourse, calculateGpa, courseLetter, DEFAULT_GPA, DEFAULT_THRESHOLDS, LETTERS, STATUSES, validThresholds } from './grades.mjs';
import { createQuarter, createCourse, moveQuarter } from './model.mjs';

const navigation = document.querySelector('#navigation');
const view = document.querySelector('#view');
let state = blankRecords();
let storageReady = true;
const notice = document.querySelector('#notice');

function announce(message) {
  notice.textContent = message;
  notice.hidden = !message;
}

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) state = parseRecords(saved);
} catch {
  storageReady = false;
  announce('Saved records could not be opened. Import a backup or load demo data to start over.');
}

function persist() {
  if (!storageReady) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    announce('Browser storage is unavailable. Export a JSON backup to keep your changes.');
  }
}

function replaceRecords(records, message) {
  state = records;
  active = null;
  opened.clear();
  policiesOpened.clear();
  calculatorsOpened.clear();
  storageReady = true;
  announce(message);
  persist();
  render();
}
let active = null;

function element(tag, content, attributes = {}) {
  const node = document.createElement(tag);
  node.textContent = content;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function button(label, action) {
  const node = element('button', label, { type: 'button' });
  node.addEventListener('click', action);
  if (label.startsWith('+')) node.classList.add('primary');
  if (/^(Delete|Reset)/.test(label)) node.classList.add('danger');
  return node;
}

function field(label, value, update, options = {}) {
  const wrapper = element('label', label);
  const input = element(options.tag ?? 'input', options.tag === 'textarea' ? value : '');
  if (options.tag === 'select') {
    for (const [key, text] of options.choices) input.append(element('option', text, { value: key }));
  } else if (!options.tag) {
    input.type = options.type ?? 'text';
  }
  if (options.type === 'number') {
    input.min = options.min ?? 0;
    input.step = 'any';
  }
  input.value = value ?? '';
  input.addEventListener('input', () => {
    if (!input.validity.valid) return;
    update(options.type === 'number' && input.value !== '' ? input.valueAsNumber : input.value);
    persist();
    refresh();
  });
  wrapper.append(input);
  return wrapper;
}

const opened = new Set();
const policiesOpened = new Set();
const calculatorsOpened = new Set();

function addNamed(label, action) {
  return button(label, () => {
    const name = window.prompt(label)?.trim();
    if (!name) return;
    action(name);
    render();
  });
}

const percent = value => value === null ? '—' : `${value.toFixed(2)}%`;

function table(headers) {
  const node = element('table', '');
  const head = node.createTHead().insertRow();
  for (const label of headers) head.append(element('th', label, { scope: 'col' }));
  const wrapper = element('div', '', { class: 'table-scroll' });
  wrapper.append(node);
  return { wrapper, body: node.createTBody() };
}

const gpaText = gpa => gpa === null ? '—' : gpa.toFixed(2);
const totalUnits = courses => courses.reduce((total, course) => total + course.units, 0);

const gpaSummaries = [
  ['graded', 'Graded GPA'],
  ['projected', 'Projected GPA'],
  ['planned', 'Planned GPA'],
];

function gpaMetrics(courses, compact = false) {
  const stats = element('div', '', { class: compact ? 'gpa-summary' : 'metrics overview' });
  for (const [mode, label] of gpaSummaries) {
    const { gpa, units } = calculateGpa(courses, state.gpaScale, mode);
    const unitLabel = `${units} ${mode} ${units === 1 ? 'unit' : 'units'}`;
    if (compact) {
      stats.append(element('span', `${label} ${gpaText(gpa)} (${unitLabel})`));
    } else {
      const group = element('div', '', { class: 'metric' });
      group.append(element('span', label), element('strong', gpaText(gpa)), element('span', unitLabel));
      stats.append(group);
    }
  }
  return stats;
}

function renderCumulative() {
  const courses = state.quarters.flatMap(quarter => quarter.courses);
  view.append(gpaMetrics(courses));
  if (!state.quarters.length) {
    const empty = element('div', '', { class: 'empty' });
    empty.append(element('p', 'Add a quarter to start tracking your academic record.'), button('Load demo data', loadDemo));
    view.append(empty);
    return;
  }
  for (const quarter of state.quarters) {
    const group = element('section', '', { class: 'quarter-group' });
    group.append(element('h2', quarter.name));
    group.append(gpaMetrics(quarter.courses, true), element('p', `${totalUnits(quarter.courses)} total units`));
    if (quarter.courses.length) {
      const grid = table(['Course name', 'Units', 'Letter grade', 'GPA points', 'Course status']);
      for (const course of quarter.courses) {
        const row = grid.body.insertRow();
        const letter = courseLetter(course, 'planned');
        const points = state.gpaScale[letter];
        const gradeType = course.status === 'in-progress' ? 'projected' : course.status;
        const label = letter && gradeType !== 'completed' ? `${letter} (${gradeType})` : letter;
        for (const value of [course.name, course.units, label || '—', points?.toFixed(2) ?? '—', STATUSES[course.status]]) {
          row.insertCell().textContent = value;
        }
      }
      group.append(grid.wrapper);
    } else {
      group.append(element('p', 'No courses yet.'));
    }
    view.append(group);
  }
}

function calculator(course) {
  const section = element('section', '', { 'aria-label': 'Course grade calculator' });
  const grid = table(['Category', 'Earned points', 'Maximum points', 'Weight (%)', 'Category grade', 'Weighted contribution', 'Actions']);
  const metrics = element('div', '', { class: 'metrics' });
  const results = ['Final grade', 'Current grade', 'Weighted points earned', 'Maximum achievable'].map(label => {
    const group = element('div', '', { class: 'metric' });
    const value = element('strong', '—');
    group.append(element('span', label), value);
    metrics.append(group);
    return value;
  });
  const warning = element('p', '', { class: 'warning', role: 'status' });
  const rowOutputs = course.categories.map((category, index) => {
    const row = grid.body.insertRow();
    const fields = [['Category', 'name'], ['Earned points', 'earned'], ['Maximum points', 'maximum'], ['Weight (%)', 'weight']];
    for (const [label, key] of fields) {
      const control = field(label, category[key], value => { category[key] = value; },
        { type: key === 'name' ? 'text' : 'number' });
      control.firstChild.replaceWith(element('span', `${label}, row ${index + 1}`, { class: 'sr-only' }));
      row.insertCell().append(control);
    }
    const grade = row.insertCell();
    const contribution = row.insertCell();
    row.insertCell().append(button('Remove', () => {
      if (!window.confirm('Remove this grading category?')) return;
      course.categories.splice(index, 1);
      render();
    }));
    return [grade, contribution];
  });
  const controls = element('div', '', { class: 'calculator-actions' });
  controls.append(button('+ Add category', () => {
      course.categories.push({ name: '', earned: '', maximum: '', weight: '' });
      render();
    }), field('Extra credit (percentage points)', course.extraCredit,
      value => { course.extraCredit = value === '' ? 0 : value; }, { type: 'number' }));
  section.append(element('h2', 'Grade calculator'), metrics, grid.wrapper, warning, controls);
  section.refresh = calculation => {
    const values = [calculation.final, calculation.current, calculation.earned, calculation.maximum];
    results.forEach((node, index) => { node.textContent = percent(values[index]); });
    calculation.rows.forEach((row, index) => {
      rowOutputs[index][0].textContent = percent(row.percent);
      rowOutputs[index][1].textContent = percent(row.contribution);
    });
    warning.hidden = course.categories.length === 0 && hasOfficialGrade(course);
    const messages = [`Total weight: ${Number(calculation.weight.toFixed(6))}%`];
    if (!calculation.validWeights) messages.push('Weights must total 100%.');
    if (calculation.rows.some(row => !row.valid)) messages.push('Enter positive maximum points and valid weights for every category.');
    warning.textContent = messages.join(' · ');
    warning.classList.toggle('warning', !calculation.validWeights || calculation.rows.some(row => !row.valid));
  };
  return section;
}

function hasOfficialGrade(course) {
  return course.status === 'completed' && LETTERS.includes(course.manualGrade);
}

function courseCard(quarter, course) {
  const card = element('details', '', { class: 'course' });
  card.open = opened.has(course.id);
  card.addEventListener('toggle', () => {
    if (!card.isConnected) return;
    if (card.open) opened.add(course.id);
    else opened.delete(course.id);
  });
  const body = element('div', '', { class: 'course-body' });
  const fields = element('div', '', { class: 'fields' });
  fields.append(
    field('Course name', course.name, value => { course.name = value.trim() || 'Untitled course'; }),
    field('Units', course.units, value => { course.units = value === '' ? 0 : value; }, { type: 'number' }),
  );
  const gradeOptions = { tag: 'select', choices: [['', 'Use calculated grade'], ...LETTERS.map(letter => [letter, letter])] };
  const final = field('Official letter grade', course.manualGrade, value => { course.manualGrade = value; }, gradeOptions);
  const projected = field('Projected letter grade', course.projectedGrade, value => { course.projectedGrade = value; }, gradeOptions);
  const planned = field('Planned letter grade', course.plannedGrade, value => { course.plannedGrade = value; }, {
    tag: 'select', choices: [['', 'No hypothetical grade'], ...gradeOptions.choices.slice(1)],
  });
  fields.append(field('Status', course.status, value => { course.status = value; },
    { tag: 'select', choices: Object.entries(STATUSES) }), final, projected, planned);
  const policy = element('details', '', { class: 'policy' });
  policy.open = policiesOpened.has(course.id);
  policy.addEventListener('toggle', () => {
    if (!policy.isConnected) return;
    if (policy.open) policiesOpened.add(course.id);
    else policiesOpened.delete(course.id);
  });
  const thresholdFields = element('div', '', { class: 'scale' });
  for (const letter of LETTERS) {
    thresholdFields.append(field(`${letter} minimum (%)`, course.thresholds[letter],
      value => { course.thresholds[letter] = value; }, { type: 'number' }));
  }
  const thresholdWarning = element('p', 'Enter strictly descending thresholds from 100% or below down to F at 0%.',
    { class: 'warning', role: 'status' });
  policy.append(element('summary', 'Letter grade thresholds'), thresholdFields, thresholdWarning,
    button('Restore default thresholds', () => {
      course.thresholds = { ...DEFAULT_THRESHOLDS };
      render();
    }));
  const gradeCalculator = calculator(course);
  const gradingDetails = element('div', '', { class: 'grading-details' });
  gradingDetails.append(gradeCalculator, policy);

  const optional = element('details', '', { class: 'optional-calculator' });
  optional.append(element('summary', 'Detailed grade calculator (optional)'));
  optional.hidden = true;
  optional.addEventListener('toggle', () => {
    if (!optional.isConnected || optional.hidden) return;
    if (optional.open) calculatorsOpened.add(course.id);
    else calculatorsOpened.delete(course.id);
  });

  body.append(fields, optional, gradingDetails,
    field('Grading notes', course.notes, value => { course.notes = value; }, { tag: 'textarea' }), button('Delete course', () => {
    if (!window.confirm(`Delete “${course.name}”?`)) return;
    quarter.courses = quarter.courses.filter(item => item !== course);
    opened.delete(course.id);
    calculatorsOpened.delete(course.id);
    policiesOpened.delete(course.id);
    render();
  }));
  let previousMode;
  card.refresh = result => {
    const official = hasOfficialGrade(course);
    const mode = official ? 'official' : course.status === 'planned' ? 'planned' : 'expanded';
    if (previousMode !== mode) {
      if (previousMode !== undefined) calculatorsOpened.delete(course.id);
      optional.hidden = mode === 'expanded';
      optional.open = !optional.hidden && calculatorsOpened.has(course.id);
      if (optional.hidden) optional.after(gradingDetails);
      else optional.append(gradingDetails);
      previousMode = mode;
    }
    final.hidden = course.status !== 'completed';
    projected.hidden = course.status !== 'in-progress';
    planned.hidden = course.status !== 'planned';
    thresholdWarning.hidden = validThresholds(course.thresholds);
    gradeCalculator.refresh(result);
  };
  card.append(element('summary', `${course.name} · ${course.units} units`, { 'data-course': course.id }), body);
  return card;
}

function renderQuarter(quarter) {
  const index = state.quarters.indexOf(quarter);
  const actions = element('div', '', { class: 'actions' });
  const earlier = button('Move earlier', () => { moveQuarter(state.quarters, index, -1); render(); });
  const later = button('Move later', () => { moveQuarter(state.quarters, index, 1); render(); });
  earlier.disabled = index === 0;
  later.disabled = index === state.quarters.length - 1;
  actions.append(addNamed('Rename quarter', name => { quarter.name = name; }), earlier, later,
    button('Delete quarter', () => {
      if (!window.confirm(`Delete “${quarter.name}” and all its courses?`)) return;
      state.quarters.splice(index, 1);
      active = null;
      render();
    }));
  view.append(actions, element('div', '', { id: 'quarter-summary' }),
    addNamed('+ Add course', name => {
      const course = createCourse(name);
      quarter.courses.push(course);
      opened.add(course.id);
    }), ...quarter.courses.map(course => courseCard(quarter, course)));
}

function refresh() {
  const quarter = state.quarters.find(item => item.id === active);
  if (!quarter) return;
  const summary = document.querySelector('#quarter-summary');
  summary.replaceChildren(gpaMetrics(quarter.courses),
    element('p', `${totalUnits(quarter.courses)} total units · ${quarter.courses.length} ${quarter.courses.length === 1 ? 'course' : 'courses'}`));
  for (const summary of view.querySelectorAll('[data-course]')) {
    const course = quarter.courses.find(item => item.id === summary.dataset.course);
    const result = calculateCourse(course.categories, course.extraCredit);
    const parts = [course.name, `${course.units} units`];
    if (!hasOfficialGrade(course)) {
      if (result.final !== null) parts.push(`Final ${percent(result.final)}`);
      else if (result.current !== null) parts.push(`Current ${percent(result.current)}`);
    }
    const letter = courseLetter(course, 'planned');
    if (letter) {
      const gradeType = course.status === 'in-progress' ? 'projected' : course.status;
      parts.push(gradeType === 'completed' ? letter : `${letter} ${gradeType}`);
    }
    summary.textContent = parts.join(' · ');
    summary.parentElement.refresh(result);
  }
}

function render(save = true) {
  if (save) persist();
  const pages = [{ id: null, name: 'Cumulative' }, ...state.quarters];
  navigation.replaceChildren(...pages.map(page => {
    const tab = button(page.name, () => {
      active = page.id;
      render();
      navigation.querySelector('[aria-current]').focus();
    });
    if (page.id === active) tab.setAttribute('aria-current', 'page');
    return tab;
  }));
  const addQuarter = addNamed('+ Add quarter', name => {
    const quarter = createQuarter(name);
    state.quarters.push(quarter);
    active = quarter.id;
  });
  addQuarter.classList.add('add-quarter');
  navigation.append(addQuarter);
  view.replaceChildren(element('h1', pages.find(page => page.id === active).name, { id: 'view-title' }));
  const quarter = state.quarters.find(item => item.id === active);
  if (quarter) renderQuarter(quarter);
  else renderCumulative();
  refresh();
}

function loadDemo() {
  if (state.quarters.length && !window.confirm('Replace your academic records and GPA scale with fictional demo data?')) return;
  replaceRecords(demoRecords(), 'Fictional demo data loaded.');
}

function exportRecords() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = element('a', '', { href: url, download: 'gradetrack-backup.json' });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importRecords(input, dialog) {
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  const feedback = dialog.querySelector('[data-import-status]');
  try {
    const records = parseRecords(await file.text());
    if (!dialog.open) return;
    if (!window.confirm('Replace your academic records and GPA scale with this backup?')) return;
    dialog.close();
    replaceRecords(records, 'Backup imported.');
  } catch {
    feedback.textContent = 'Import failed. Choose a valid GradeTrack JSON backup.';
  }
}

const settings = document.querySelector('#settings');
settings.hidden = false;

settings.addEventListener('click', () => {
  const dialog = element('dialog', '', { 'aria-labelledby': 'settings-title' });
  const form = element('form', '', { method: 'dialog' });
  const fields = element('div', '', { class: 'scale' });
  const inputs = LETTERS.map(letter => {
    const input = element('input', '', { type: 'number', min: '0', step: 'any', required: '' });
    input.value = state.gpaScale[letter];
    const label = element('label', letter);
    label.append(input);
    fields.append(label);
    return input;
  });
  const save = element('button', 'Save GPA scale', { type: 'submit' });
  form.append(element('h2', 'Settings', { id: 'settings-title' }), element('h3', 'Global GPA scale'), fields,
    button('Use default values', () => { inputs.forEach((input, index) => { input.value = DEFAULT_GPA[LETTERS[index]]; }); }),
    button('Close', () => dialog.close()), save);
  form.addEventListener('submit', event => {
    event.preventDefault();
    state.gpaScale = Object.fromEntries(LETTERS.map((letter, index) => [letter, inputs[index].valueAsNumber]));
    dialog.close();
    render();
  });
  const file = element('input', '', { type: 'file', accept: '.json,application/json' });
  const importLabel = element('label', 'Import JSON backup');
  importLabel.append(file);
  file.addEventListener('change', () => importRecords(file, dialog));
  const data = element('section', '', { class: 'data-actions' });
  data.append(element('h3', 'Academic records'), importLabel,
    element('p', '', { 'data-import-status': '', role: 'status', class: 'warning' }),
    button('Export JSON', exportRecords), button('Load demo data', () => {
      loadDemo();
      dialog.close();
    }), button('Reset all data', () => {
      if (!window.confirm('Permanently delete all academic records and restore the default GPA scale?')) return;
      dialog.close();
      replaceRecords(blankRecords(), 'All academic records reset.');
    }));
  dialog.append(form, data);
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.showModal();
});

const theme = document.querySelector('#theme');
let preference;
try { preference = localStorage.getItem('gradetrack.theme'); } catch { /* Use the system preference. */ }

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
}

applyTheme(preference ? preference === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
theme.addEventListener('click', () => {
  const dark = theme.getAttribute('aria-pressed') !== 'true';
  applyTheme(dark);
  try { localStorage.setItem('gradetrack.theme', dark ? 'dark' : 'light'); } catch { /* Keep the current theme. */ }
});

render(false);

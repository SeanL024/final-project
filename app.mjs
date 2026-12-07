import { calculateCourse, calculateGpa, courseLetter, DEFAULT_GPA } from './grades.mjs';
import { createQuarter, createCourse, moveQuarter } from './model.mjs';

const navigation = document.querySelector('#navigation');
const view = document.querySelector('#view');
const state = { quarters: [] };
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
    refresh();
  });
  wrapper.append(input);
  return wrapper;
}

const opened = new Set();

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

function metric(label, value) {
  const group = element('div', '', { class: 'metric' });
  group.append(element('span', label), element('strong', value));
  return group;
}

function renderCumulative() {
  const courses = state.quarters.flatMap(quarter => quarter.courses);
  const completed = calculateGpa(courses);
  const stats = element('div', '', { class: 'metrics overview' });
  stats.append(metric('Cumulative GPA', gpaText(completed.gpa)), metric('Total graded units', completed.units));
  view.append(stats);
  if (!state.quarters.length) {
    view.append(element('p', 'Add a quarter to start tracking your academic record.', { class: 'empty' }));
    return;
  }
  for (const quarter of state.quarters) {
    const group = element('section', '', { class: 'quarter-group' });
    group.append(element('h2', quarter.name));
    const summary = calculateGpa(quarter.courses);
    group.append(element('p', `Quarterly GPA ${gpaText(summary.gpa)} · ${totalUnits(quarter.courses)} total units`));
    if (quarter.courses.length) {
      const grid = table(['Course name', 'Units', 'Letter grade', 'GPA points', 'Course status']);
      for (const course of quarter.courses) {
        const row = grid.body.insertRow();
        const letter = courseLetter(course);
        const points = DEFAULT_GPA[letter];
        for (const value of [course.name, course.units, letter || '—', points?.toFixed(1) ?? '—', 'Completed']) {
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
  section.append(element('h2', 'Grade calculator'), metrics, grid.wrapper, warning,
    button('+ Add category', () => {
      course.categories.push({ name: '', earned: '', maximum: '', weight: '' });
      render();
    }), field('Extra credit (percentage points)', course.extraCredit,
      value => { course.extraCredit = value === '' ? 0 : value; }, { type: 'number' }));
  section.refresh = calculation => {
    const values = [calculation.final, calculation.current, calculation.earned, calculation.maximum];
    results.forEach((node, index) => { node.textContent = percent(values[index]); });
    calculation.rows.forEach((row, index) => {
      rowOutputs[index][0].textContent = percent(row.percent);
      rowOutputs[index][1].textContent = percent(row.contribution);
    });
    const messages = [`Total weight: ${Number(calculation.weight.toFixed(6))}%`];
    if (!calculation.validWeights) messages.push('Weights must total 100%.');
    if (calculation.rows.some(row => !row.valid)) messages.push('Enter positive maximum points and valid weights for every category.');
    warning.textContent = messages.join(' · ');
    warning.classList.toggle('warning', !calculation.validWeights || calculation.rows.some(row => !row.valid));
  };
  section.dataset.calculator = course.id;
  return section;
}

function courseCard(quarter, course) {
  const card = element('details', '', { class: 'course' });
  card.open = opened.has(course.id);
  card.addEventListener('toggle', () => {
    if (card.open) opened.add(course.id);
    else opened.delete(course.id);
  });
  const body = element('div', '', { class: 'course-body' });
  const fields = element('div', '', { class: 'fields' });
  fields.append(
    field('Course name', course.name, value => { course.name = value.trim() || 'Untitled course'; }),
    field('Units', course.units, value => { course.units = value === '' ? 0 : value; }, { type: 'number' }),
  );
  body.append(fields, calculator(course), button('Delete course', () => {
    if (!window.confirm(`Delete “${course.name}”?`)) return;
    quarter.courses = quarter.courses.filter(item => item !== course);
    opened.delete(course.id);
    render();
  }));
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
  summary.className = 'metrics';
  summary.replaceChildren(metric('Quarterly GPA', gpaText(calculateGpa(quarter.courses).gpa)),
    metric('Total units', totalUnits(quarter.courses)), metric('Courses', quarter.courses.length));
  for (const summary of view.querySelectorAll('[data-course]')) {
    const course = quarter.courses.find(item => item.id === summary.dataset.course);
    const result = calculateCourse(course.categories, course.extraCredit);
    const score = result.final === null ? `Current ${percent(result.current)}` : `Final ${percent(result.final)}`;
    summary.textContent = `${course.name} · ${course.units} units · ${score}`;
    summary.parentElement.querySelector('[data-calculator]').refresh(result);
  }
}

function render() {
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
  navigation.append(addNamed('+ Add quarter', name => {
    const quarter = createQuarter(name);
    state.quarters.push(quarter);
    active = quarter.id;
  }));
  view.replaceChildren(element('h1', pages.find(page => page.id === active).name, { id: 'view-title' }));
  const quarter = state.quarters.find(item => item.id === active);
  if (quarter) renderQuarter(quarter);
  else renderCumulative();
  refresh();
}

render();

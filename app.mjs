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
  body.append(fields, button('Delete course', () => {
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
  view.append(actions, element('p', '', { id: 'quarter-summary' }),
    addNamed('+ Add course', name => {
      const course = createCourse(name);
      quarter.courses.push(course);
      opened.add(course.id);
    }), ...quarter.courses.map(course => courseCard(quarter, course)));
}

function refresh() {
  const quarter = state.quarters.find(item => item.id === active);
  if (!quarter) return;
  const units = quarter.courses.reduce((total, course) => total + course.units, 0);
  document.querySelector('#quarter-summary').textContent = `${units} units · ${quarter.courses.length} courses`;
  for (const summary of view.querySelectorAll('[data-course]')) {
    const course = quarter.courses.find(item => item.id === summary.dataset.course);
    summary.textContent = `${course.name} · ${course.units} units`;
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
  else view.append(element('p', 'Add a quarter to start tracking your academic record.'));
  refresh();
}

render();

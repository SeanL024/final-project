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
  view.replaceChildren(element('h1', pages.find(page => page.id === active).name, { id: 'view-title' }));
}

render();

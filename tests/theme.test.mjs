import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../theme.js', import.meta.url), 'utf8');

function loadTheme(storage, systemDark = false) {
  const root = { dataset: {} };
  const pageEvents = new Map();
  const button = { setAttribute: (name, value) => { button[name] = value; } };
  runInNewContext(source, {
    localStorage: storage,
    matchMedia: () => ({ matches: systemDark }),
    document: {
      documentElement: root,
      addEventListener: pageEvents.set.bind(pageEvents),
      querySelector: () => ({ ...button, addEventListener: pageEvents.set.bind(pageEvents) }),
    },
    window: { addEventListener: pageEvents.set.bind(pageEvents) },
  });
  return { root, button, pageEvents };
}

test('saved theme applies before DOM readiness and follows navigation and history', () => {
  const values = new Map([['gradetrack.theme', 'dark']]);
  const storage = { getItem: values.get.bind(values), setItem: values.set.bind(values) };
  const app = loadTheme(storage);
  assert.equal(app.root.dataset.theme, 'dark');
  app.pageEvents.get('DOMContentLoaded')();
  assert.equal(app.button['aria-pressed'], 'true');

  const guide = loadTheme(storage);
  assert.equal(guide.root.dataset.theme, 'dark');
  guide.pageEvents.get('DOMContentLoaded')();
  guide.pageEvents.get('click')();
  assert.equal(values.get('gradetrack.theme'), 'light');
  assert.equal(guide.button['aria-pressed'], 'false');
  app.pageEvents.get('pageshow')();
  assert.equal(app.root.dataset.theme, 'light');
});

test('theme falls back to the system preference when storage is unavailable', () => {
  const blocked = () => { throw new Error('Storage unavailable'); };
  const { root, pageEvents } = loadTheme({ getItem: blocked, setItem: blocked }, true);
  assert.equal(root.dataset.theme, 'dark');
  pageEvents.get('DOMContentLoaded')();
  pageEvents.get('click')();
  assert.equal(root.dataset.theme, 'light');
});
